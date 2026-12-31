import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import type {
  CreateDonationInput,
  CreateDonorInput,
  DonationFilter,
  DonorFilter,
  UpdateDonorInput,
} from './donors.schemas.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const donorListInclude = {
  donations: {
    orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
    take: 1,
    select: {
      id: true,
      eventDate: true,
      isAccepted: true,
      volume: true,
      wholeBloodBag: {
        select: { id: true, code: true, eligibility: true, volume: true, collectedAt: true },
      },
    },
  },
  _count: { select: { donations: true } },
} satisfies Prisma.DonorInclude;

const donorDetailInclude = {
  donations: {
    orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
    include: {
      recordedBy: { select: { id: true, name: true, email: true } },
      wholeBloodBag: true,
    },
  },
} satisfies Prisma.DonorInclude;

const donationInclude = {
  donor: { select: { id: true, code: true, fullName: true, bloodGroup: true, rhesus: true } },
  recordedBy: { select: { id: true, name: true, email: true } },
  wholeBloodBag: {
    include: {
      labTests: { orderBy: [{ testedAt: 'desc' }, { id: 'desc' }] },
      components: { orderBy: { id: 'asc' } },
    },
  },
} satisfies Prisma.DonationEventInclude;

const donationListInclude = {
  donor: { select: { id: true, code: true, fullName: true, bloodGroup: true, rhesus: true } },
  recordedBy: { select: { id: true, name: true, email: true } },
  wholeBloodBag: {
    select: {
      id: true,
      code: true,
      volume: true,
      collectedAt: true,
      eligibility: true,
    },
  },
} satisfies Prisma.DonationEventInclude;

function generateDonorCode(): string {
  return `DNR-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

function generateBagCode(): string {
  return `WB-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

export function nextEligibleDate(
  lastAcceptedAt: Date,
  minDonationIntervalDays: number,
): Date {
  return new Date(lastAcceptedAt.getTime() + minDonationIntervalDays * DAY_MS);
}

export function assertDonationInterval(
  lastAcceptedAt: Date | null,
  eventDate: Date,
  minDonationIntervalDays: number,
): void {
  if (!lastAcceptedAt) return;
  const nextEligible = nextEligibleDate(lastAcceptedAt, minDonationIntervalDays);
  if (eventDate.getTime() < nextEligible.getTime()) {
    throw new AppError(
      409,
      'DONATION_INTERVAL_NOT_MET',
      `Pendonor belum melewati interval donor minimal ${minDonationIntervalDays} hari. Boleh mendonor lagi mulai ${nextEligible.toISOString()}`,
    );
  }
}

export async function listDonors(
  ctx: AppContext,
  filter: DonorFilter,
  pagination: { page: number; pageSize: number },
) {
  const where: Prisma.DonorWhereInput = {
    ...(filter.isActive !== undefined ? { isActive: filter.isActive } : {}),
    ...(filter.search
      ? {
          OR: [
            { code: { contains: filter.search, mode: 'insensitive' } },
            { fullName: { contains: filter.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const skip = (pagination.page - 1) * pagination.pageSize;
  const [total, donors] = await Promise.all([
    ctx.prisma.donor.count({ where }),
    ctx.prisma.donor.findMany({
      where,
      include: donorListInclude,
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      skip,
      take: pagination.pageSize,
    }),
  ]);
  return { data: donors, page: pagination.page, pageSize: pagination.pageSize, total };
}

export async function getDonorDetail(ctx: AppContext, id: number) {
  const donor = await ctx.prisma.donor.findUnique({
    where: { id },
    include: donorDetailInclude,
  });
  if (!donor) {
    throw new AppError(404, 'DONOR_NOT_FOUND', 'Pendonor tidak ditemukan');
  }
  return donor;
}

export async function createDonor(ctx: AppContext, input: CreateDonorInput) {
  return ctx.prisma.donor.create({
    data: {
      code: input.code ?? generateDonorCode(),
      fullName: input.fullName,
      bloodGroup: input.bloodGroup,
      rhesus: input.rhesus,
      phone: input.phone ?? null,
      dateOfBirth: input.dateOfBirth ?? null,
      address: input.address ?? null,
      isActive: input.isActive ?? true,
    },
    include: donorListInclude,
  });
}

export async function updateDonor(ctx: AppContext, id: number, input: UpdateDonorInput) {
  const existing = await ctx.prisma.donor.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'DONOR_NOT_FOUND', 'Pendonor tidak ditemukan');
  }
  return ctx.prisma.donor.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.bloodGroup !== undefined ? { bloodGroup: input.bloodGroup } : {}),
      ...(input.rhesus !== undefined ? { rhesus: input.rhesus } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.dateOfBirth !== undefined ? { dateOfBirth: input.dateOfBirth } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: donorListInclude,
  });
}

export async function deactivateDonor(ctx: AppContext, id: number) {
  const existing = await ctx.prisma.donor.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'DONOR_NOT_FOUND', 'Pendonor tidak ditemukan');
  }
  if (!existing.isActive) {
    return getDonorDetail(ctx, id);
  }
  return ctx.prisma.donor.update({
    where: { id },
    data: { isActive: false },
    include: donorDetailInclude,
  });
}

export async function listDonations(
  ctx: AppContext,
  filter: DonationFilter,
  pagination: { page: number; pageSize: number },
) {
  const where: Prisma.DonationEventWhereInput = {
    ...(filter.donorId ? { donorId: filter.donorId } : {}),
  };
  const skip = (pagination.page - 1) * pagination.pageSize;
  const [total, donations] = await Promise.all([
    ctx.prisma.donationEvent.count({ where }),
    ctx.prisma.donationEvent.findMany({
      where,
      include: donationListInclude,
      orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
      skip,
      take: pagination.pageSize,
    }),
  ]);
  return { data: donations, page: pagination.page, pageSize: pagination.pageSize, total };
}

export async function getDonationDetail(ctx: AppContext, id: number) {
  const donation = await ctx.prisma.donationEvent.findUnique({
    where: { id },
    include: donationInclude,
  });
  if (!donation) {
    throw new AppError(404, 'DONATION_NOT_FOUND', 'Kegiatan donor tidak ditemukan');
  }
  return donation;
}

export async function createDonation(
  ctx: AppContext,
  input: CreateDonationInput,
  actorUserId: number,
) {
  const donor = await ctx.prisma.donor.findUnique({ where: { id: input.donorId } });
  if (!donor) {
    throw new AppError(404, 'DONOR_NOT_FOUND', 'Pendonor tidak ditemukan');
  }
  if (!donor.isActive) {
    throw new AppError(409, 'DONOR_INACTIVE', 'Pendonor nonaktif tidak dapat mendonor');
  }

  const now = ctx.clock.now();
  const eventDate = input.eventDate ?? now;
  const lastAccepted = await ctx.prisma.donationEvent.findFirst({
    where: { donorId: donor.id, isAccepted: true },
    orderBy: [{ eventDate: 'desc' }, { id: 'desc' }],
    select: { eventDate: true },
  });
  assertDonationInterval(
    lastAccepted?.eventDate ?? null,
    eventDate,
    ctx.rules.minDonationIntervalDays,
  );

  const donationId = await ctx.prisma.$transaction(async (tx) => {
    const donation = await tx.donationEvent.create({
      data: {
        donorId: donor.id,
        eventDate,
        hemoglobin: input.hemoglobin,
        systolic: input.systolic ?? null,
        diastolic: input.diastolic ?? null,
        volume: input.volume,
        isAccepted: true,
        recordedById: actorUserId,
      },
    });
    await tx.wholeBloodBag.create({
      data: {
        code: generateBagCode(),
        donationEventId: donation.id,
        bloodGroup: donor.bloodGroup,
        rhesus: donor.rhesus,
        volume: input.volume,
        collectedAt: eventDate,
        eligibility: 'PENDING',
      },
    });
    return donation.id;
  });

  return getDonationDetail(ctx, donationId);
}
