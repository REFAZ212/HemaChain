import type { RequestAllocatePayload } from '../../core/events.js';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { isCompatibleComponent, selectFefoComponents } from './compatibility.js';

export async function handleRequestAllocate(
  ctx: AppContext,
  payload: RequestAllocatePayload,
): Promise<void> {
  const strategy = ctx.allocationStrategy;
  if (strategy === 'MANUAL') {
    if (!payload.componentIds || payload.componentIds.length === 0) {
      throw new AppError(
        400,
        'COMPONENT_SELECTION_REQUIRED',
        'Alokasi manual wajib memilih komponen',
      );
    }
    if (new Set(payload.componentIds).size !== payload.componentIds.length) {
      throw new AppError(400, 'DUPLICATE_COMPONENT', 'Komponen yang dipilih tidak boleh duplikat');
    }
  } else if (payload.componentIds && payload.componentIds.length > 0) {
    throw new AppError(
      400,
      'MANUAL_ALLOCATION_NOT_ALLOWED',
      'Alokasi FEFO memilih komponen secara otomatis',
    );
  }

  const now = ctx.clock.now();
  await ctx.prisma.$transaction(async (tx) => {
    const line = await tx.bloodRequestLine.findUnique({
      where: { id: payload.requestLineId },
      include: {
        request: { select: { id: true, code: true, status: true } },
      },
    });
    if (!line || line.requestId !== payload.requestId) {
      throw new AppError(404, 'REQUEST_LINE_NOT_FOUND', 'Baris permintaan tidak ditemukan');
    }
    if (line.request.status === 'CANCELLED') {
      throw new AppError(409, 'REQUEST_CANCELLED', 'Permintaan sudah dibatalkan');
    }
    const remaining = line.quantity - line.fulfilledQuantity;
    if (remaining <= 0) {
      throw new AppError(409, 'LINE_ALREADY_FULFILLED', 'Baris permintaan sudah dipenuhi');
    }

    let selected: { id: number }[];
    if (strategy === 'MANUAL') {
      const componentIds = payload.componentIds ?? [];
      if (componentIds.length > remaining) {
        throw new AppError(
          400,
          'ALLOCATION_EXCEEDS_REMAINING',
          'Jumlah komponen yang dipilih melebihi sisa kebutuhan',
        );
      }
      const components = await tx.bloodComponent.findMany({
        where: { id: { in: componentIds } },
        select: {
          id: true,
          type: true,
          bloodGroup: true,
          rhesus: true,
          status: true,
          requestLineId: true,
          expiresAt: true,
        },
      });
      if (components.length !== componentIds.length) {
        throw new AppError(404, 'COMPONENT_NOT_FOUND', 'Sebagian komponen tidak ditemukan');
      }
      for (const component of components) {
        if (component.status !== 'AVAILABLE' || component.requestLineId !== null) {
          throw new AppError(
            409,
            'COMPONENT_NOT_AVAILABLE',
            `Komponen ${component.id} tidak tersedia untuk dialokasikan`,
          );
        }
        if (component.expiresAt.getTime() <= now.getTime()) {
          throw new AppError(
            409,
            'COMPONENT_EXPIRED',
            `Komponen ${component.id} sudah melewati tanggal kedaluwarsa`,
          );
        }
        const compatible = isCompatibleComponent(
          {
            componentType: component.type,
            bloodGroup: component.bloodGroup,
            rhesus: component.rhesus,
          },
          {
            componentType: line.componentType,
            bloodGroup: line.bloodGroup,
            rhesus: line.rhesus,
          },
        );
        if (!compatible) {
          throw new AppError(
            400,
            'COMPONENT_NOT_COMPATIBLE',
            `Komponen ${component.id} tidak cocok dengan kebutuhan permintaan`,
          );
        }
      }
      selected = components;
    } else {
      const candidates = await tx.bloodComponent.findMany({
        where: {
          status: 'AVAILABLE',
          requestLineId: null,
          type: line.componentType,
          bloodGroup: line.bloodGroup,
          rhesus: line.rhesus,
        },
        select: {
          id: true,
          type: true,
          bloodGroup: true,
          rhesus: true,
          expiresAt: true,
        },
      });
      selected = selectFefoComponents(
        candidates.map((candidate) => ({
          id: candidate.id,
          componentType: candidate.type,
          bloodGroup: candidate.bloodGroup,
          rhesus: candidate.rhesus,
          expiresAt: candidate.expiresAt,
        })),
        {
          componentType: line.componentType,
          bloodGroup: line.bloodGroup,
          rhesus: line.rhesus,
        },
        remaining,
        now,
      );
      if (selected.length === 0) {
        throw new AppError(
          409,
          'INSUFFICIENT_STOCK',
          'Tidak ada komponen tersedia yang cocok untuk dialokasikan',
        );
      }
    }

    for (const component of selected) {
      const updated = await tx.bloodComponent.updateMany({
        where: { id: component.id, status: 'AVAILABLE', requestLineId: null },
        data: { status: 'ALLOCATED', requestLineId: line.id },
      });
      if (updated.count !== 1) {
        throw new AppError(
          409,
          'COMPONENT_NOT_AVAILABLE',
          `Komponen ${component.id} tidak lagi tersedia`,
        );
      }
      await tx.componentStatusLog.create({
        data: {
          componentId: component.id,
          status: 'ALLOCATED',
          reason: `Dialokasikan ke permintaan ${line.request.code}`,
          changedById: payload.actorUserId,
          changedAt: now,
        },
      });
    }
    await tx.bloodRequestLine.update({
      where: { id: line.id },
      data: { fulfilledQuantity: { increment: selected.length } },
    });
  });
}
