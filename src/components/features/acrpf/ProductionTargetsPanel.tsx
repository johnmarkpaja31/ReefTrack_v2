'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { SharedInventoryPanel } from './SharedInventoryPanel';

type Order = { name: string; start: string; end: string; target: number; actual: number };
type Snapshot = {
  sourceTitle: string;
  importedAt: string;
  associatedUser: { fullName: string } | null;
  data: {
    orders: Order[];
    weeklyRate: number;
    airDried: number;
    fired: number;
    delivered: number;
    totalProduced: number;
    finishTarget: string;
    sourceNote: string;
  };
};

const number = new Intl.NumberFormat('en-PH');
const day = (iso: string) => Date.parse(iso + 'T00:00:00Z') / 86400000;
const date = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-PH', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export function ProductionTargetsPanel() {
  const query = useQuery({
    queryKey: ['acrpf-production-targets'],
    queryFn: async (): Promise<{ snapshot: Snapshot | null }> => {
      const response = await fetch('/api/acrpf/production-targets', { cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to load production targets.');
      return response.json();
    },
  });

  if (query.isPending) return <p className="text-xs text-muted-foreground">Loading production targets…</p>;
  if (query.isError) return <p role="alert" className="text-sm text-muted-foreground">Unable to load production targets. Please refresh.</p>;
  const snapshot = query.data?.snapshot;
  if (!snapshot || !snapshot.data.orders.length) return null;

  const { data } = snapshot;
  const totalTarget = data.orders.reduce((n, order) => n + order.target, 0);
  const totalActual = data.orders.reduce((n, order) => n + order.actual, 0);
  const first = Math.min(...data.orders.map(order => day(order.start)));
  const last = Math.max(...data.orders.map(order => day(order.end)));
  const days = last - first + 1;

  return (
    <>
    <Card className="mb-5">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="font-display text-xl font-extrabold text-foreground">2026 Production Targets</h2>
          <p className="text-xs text-muted-foreground">{snapshot.sourceTitle} · Shared facility snapshot{snapshot.associatedUser ? ' · Associated account: ' + snapshot.associatedUser.fullName : ''}</p>
          <p className="mt-1 text-xs text-muted-foreground">Reported spreadsheet totals, not live daily-ledger balances. The inventory count date was not provided.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {[
            ['Total produced', number.format(data.totalProduced)],
            ['Air-dried bricks', number.format(data.airDried)],
            ['Fired bricks', number.format(data.fired)],
            ['Total delivered', number.format(data.delivered)],
            ['Weekly rate', number.format(data.weeklyRate) + ' bricks'],
            ['Finish target', date(data.finishTarget)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <caption className="sr-only">Reported order production targets and actual quantities</caption>
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              {['Order', 'Start', 'End', 'Target', 'Actual', 'Remaining', 'Progress'].map(label => <th key={label} scope="col" className="p-2">{label}</th>)}
            </tr></thead>
            <tbody>
              {data.orders.map(order => (
                <tr key={order.name} className="border-b border-border">
                  <th scope="row" className="p-2 font-medium">{order.name}</th>
                  <td className="p-2">{date(order.start)}</td><td className="p-2">{date(order.end)}</td>
                  <td className="p-2 tabular-nums">{number.format(order.target)}</td>
                  <td className="p-2 tabular-nums">{number.format(order.actual)}</td>
                  <td className="p-2 tabular-nums">{number.format(Math.max(0, order.target - order.actual))}</td>
                  <td className="p-2 font-medium text-emerald-700 dark:text-emerald-400">{order.target ? (100 * order.actual / order.target).toFixed(2) + '%' : '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="font-semibold">
              <td colSpan={3} className="p-2">Total orders</td>
              <td className="p-2">{number.format(totalTarget)}</td><td className="p-2">{number.format(totalActual)}</td>
              <td className="p-2">{number.format(Math.max(0, totalTarget - totalActual))}</td>
              <td className="p-2">{totalTarget ? (100 * totalActual / totalTarget).toFixed(2) + '%' : '—'}</td>
            </tr></tfoot>
          </table>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Production schedule (Gantt)</h3>
          <div className="flex justify-between pl-24 text-[11px] text-muted-foreground">
            <span>{date(new Date(first * 86400000).toISOString().slice(0, 10))}</span>
            <span>{date(new Date(last * 86400000).toISOString().slice(0, 10))}</span>
          </div>
          {data.orders.map(order => (
            <div key={order.name} className="flex items-center gap-2 text-xs">
              <span className="w-20 shrink-0">{order.name}</span>
              <div className="relative h-5 flex-1 rounded bg-muted" aria-label={order.name + ': ' + date(order.start) + ' to ' + date(order.end)}>
                <div className="absolute h-full rounded bg-emerald-600" style={{ left: 100 * (day(order.start) - first) / days + '%', width: 100 * (day(order.end) - day(order.start) + 1) / days + '%' }} />
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Source note (retained for context, not used to override completed order rows): {data.sourceNote}</p>
      </CardContent>
    </Card>
    <SharedInventoryPanel />
    </>
  );
}
