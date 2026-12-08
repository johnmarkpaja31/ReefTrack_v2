import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/rbac';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireApiSession();
  if (!auth.ok) return auth.response;
  const inventories = await prisma.productionTargetSnapshot.findMany({
    where: { sourceKey: { in: ['acrpf-brick-inventory-2026', 'acrpf-clay-inventory-2026', 'acrpf-raw-materials-2026'] } },
    select: { sourceKey: true, sourceTitle: true, data: true, importedAt: true, associatedUser: { select: { fullName: true } } },
  });
  return NextResponse.json({ inventories }, { headers: { 'Cache-Control': 'private, no-store' } });
}
