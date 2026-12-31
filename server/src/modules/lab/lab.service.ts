import type { Prisma } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { deriveBagEligibility } from './lab.rules.js';
import type {
  BagFilter,
  CreateLabTestsInput,
  LabTestItemInput,
} from './lab.schemas.js';

const bagListInclude = {
  donationEvent: {
    select: {
      id: true,
      eventDate: true,
      donor: { select: { id: true, code: true, fullName: true } },
    },
  },
  labTests: {
    orderBy: [{ testedAt: 'desc' }, { id: 'desc' }],
    take: 1,
    select: { id: true, testName: true, result: true, testedAt: true },
  },
  _count: { select: { labTests: true, components: true } },
} satisfies Prisma.WholeBloodBagInclude;

const bagDetailInclude = {
  donationEvent: {
    select: {
      id: true,
      eventDate: true,
      hemoglobin: true,
      systolic: true,
      diastolic: true,
      volume: true,
      donor: {
        select: { id: true, code: true, fullName: true, bloodGroup: true, rhesus: true },
      },
    },
  },
  labTests: {
    orderBy: [{ testedAt: 'desc' }, { id: 'desc' }],
    include: {
      testedBy: { select: { id: true, name: true, email: true } },
    },
  },
  components: { orderBy: { id: 'asc' } },
} satisfies Prisma.WholeBloodBagInclude;

function normalizeTests(input: CreateLabTestsInput): LabTestItemInput[] {
  return 'tests' in input ? input.tests : [input];
}

export async function listBags(
  ctx: AppContext,
  filter: BagFilter,
  pagination: { page: number; pageSize: number },
) {
  const where: Prisma.WholeBloodBagWhereInput = {
    ...(filter.eligibility ? { eligibility: filter.eligibility } : {}),
  };
  const skip = (pagination.page - 1) * pagination.pageSize;
  const [total, bags] = await Promise.all([
    ctx.prisma.wholeBloodBag.count({ where }),
    ctx.prisma.wholeBloodBag.findMany({
      where,
      include: bagListInclude,
      orderBy: [{ collectedAt: 'desc' }, { id: 'desc' }],
      skip,
      take: pagination.pageSize,
    }),
  ]);
  return { data: bags, page: pagination.page, pageSize: pagination.pageSize, total };
}

export async function getBagDetail(ctx: AppContext, id: number) {
  const bag = await ctx.prisma.wholeBloodBag.findUnique({
    where: { id },
    include: bagDetailInclude,
  });
  if (!bag) {
    throw new AppError(404, 'BAG_NOT_FOUND', 'Kantong darah tidak ditemukan');
  }
  return bag;
}

export async function createLabTests(
  ctx: AppContext,
  bagId: number,
  input: CreateLabTestsInput,
  actorUserId: number,
) {
  const bag = await ctx.prisma.wholeBloodBag.findUnique({
    where: { id: bagId },
    include: { labTests: { select: { result: true } } },
  });
  if (!bag) {
    throw new AppError(404, 'BAG_NOT_FOUND', 'Kantong darah tidak ditemukan');
  }

  const now = ctx.clock.now();
  const items = normalizeTests(input);
  let bloodGroup = bag.bloodGroup;
  let rhesus = bag.rhesus;
  for (const item of items) {
    if (item.confirmedBloodGroup) bloodGroup = item.confirmedBloodGroup;
    if (item.confirmedRhesus) rhesus = item.confirmedRhesus;
  }
  const eligibility = deriveBagEligibility([
    ...bag.labTests.map((test) => test.result),
    ...items.map((item) => item.result),
  ]);

  await ctx.prisma.$transaction(async (tx) => {
    await tx.labTest.createMany({
      data: items.map((item) => ({
        bagId,
        testName: item.testName,
        result: item.result,
        confirmedBloodGroup: item.confirmedBloodGroup ?? null,
        confirmedRhesus: item.confirmedRhesus ?? null,
        testedAt: item.testedAt ?? now,
        testedById: actorUserId,
        note: item.note ?? null,
      })),
    });
    await tx.wholeBloodBag.update({
      where: { id: bagId },
      data: { bloodGroup, rhesus, eligibility },
    });
  });

  await ctx.events.emit('bag.tested', {
    bagId,
    eligibility,
    bloodGroup,
    rhesus,
    occurredAt: now.toISOString(),
  });

  return getBagDetail(ctx, bagId);
}
