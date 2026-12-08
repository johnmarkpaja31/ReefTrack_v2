import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/rbac';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireApiSession();
  if (!auth.ok) return auth.response;
  const snapshot = await prisma.productionTargetSnapshot.findUnique({
    where: { sourceKey: 'acrpf-production-targets-2026' },
    select: {
      sourceTitle: true,
      data: true,
      importedAt: true,
      associatedUser: { select: { fullName: true } },
    },
  });
  return NextResponse.json({ snapshot }, { headers: { 'Cache-Control': 'private, no-store' } });
}
