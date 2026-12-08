'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Cell = string | number | null;
type Inventory = {
  sourceKey: string;
  sourceTitle: string;
  importedAt: string;
  associatedUser: { fullName: string } | null;
  data: { sheet: string; headers: string[]; rows: Cell[][]; otherRows: Cell[][]; sourceFile: string; note: string };
};

const tabs = [
  { key: 'acrpf-brick-inventory-2026', label: 'Brick Inventory' },
  { key: 'acrpf-clay-inventory-2026', label: 'Clay Mixture Inventory' },
  { key: 'acrpf-raw-materials-2026', label: 'Raw Materials Inventory' },
];
const pageSize = 25;

function SheetTable({ headers, rows, showFuture = false }: { headers: string[]; rows: Cell[][]; showFuture?: boolean }) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return (
    <div className="max-h-[520px] overflow-auto rounded-lg border border-border">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 z-10 bg-background"><tr className="border-b border-border">
          {headers.map((header, i) => <th key={i} scope="col" className="min-w-[95px] p-2 align-bottom font-semibold">{header}</th>)}
          {showFuture && <th scope="col" className="min-w-[100px] p-2">Record status</th>}
        </tr></thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={String(row[0]) + '-' + idx} className="border-b border-border odd:bg-muted/20">
              {headers.map((_, i) => <td key={i} className="p-2 align-top whitespace-pre-wrap tabular-nums">{row[i] == null ? '—' : String(row[i])}</td>)}
              {showFuture && <td className="p-2">{typeof row[1] === 'string' && row[1] > today ? 'Future-dated' : 'Source entry'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SharedInventoryPanel() {
  const [selected, setSelected] = useState(tabs[0].key);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: ['acrpf-shared-inventories-2026'],
    queryFn: async (): Promise<{ inventories: Inventory[] }> => {
      const response = await fetch('/api/acrpf/shared-inventories', { cache: 'no-store' });
      if (!response.ok) throw new Error('Unable to load shared inventory.');
      return response.json();
    },
  });
  const inventories = query.data?.inventories ?? [];
  const inventory = inventories.find(item => item.sourceKey === selected);
  const rows = inventory?.data.rows ?? [];
  const term = search.trim().toLowerCase();
  const filtered = term ? rows.filter(row => row.some(value => value != null && String(value).toLowerCase().includes(term))) : rows;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  return (
    <Card className="mb-5">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="font-display text-xl font-extrabold text-foreground">2026 Shared Facility Inventories</h2>
          <p className="text-xs text-muted-foreground">Read-only spreadsheet records for authorized ReefTrack users. Source balances are separate from the editable operational ledgers.</p>
          <p className="mt-1 text-xs text-muted-foreground">2025 inventory and Schedule of Activities excluded. Future-dated entries are not confirmed production.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Inventory worksheet">
          {tabs.map(tab => {
            const count = inventories.find(item => item.sourceKey === tab.key)?.data.rows.length;
            return <Button key={tab.key} size="sm" variant={selected === tab.key ? 'default' : 'outline'} aria-pressed={selected === tab.key} onClick={() => { setSelected(tab.key); setPage(0); setSearch(''); }}>{tab.label}{count != null ? ' (' + count + ')' : ''}</Button>;
          })}
        </div>
        {query.isPending && <p className="text-sm text-muted-foreground">Loading 2026 inventory records…</p>}
        {query.isError && <p role="alert" className="text-sm text-muted-foreground">Unable to load the inventory. Please refresh.</p>}
        {!query.isPending && !query.isError && !inventory && <p className="text-sm text-muted-foreground">No imported records for this worksheet.</p>}
        {inventory && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">{inventory.sourceTitle}</h3>
                <p className="text-xs text-muted-foreground">{rows.length} dated rows · Source: {inventory.data.sourceFile}{inventory.associatedUser ? ' · Associated account: ' + inventory.associatedUser.fullName : ''}</p>
              </div>
              <Input className="w-full sm:w-64" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} placeholder="Search date, material or remarks" aria-label="Search inventory" />
            </div>
            <SheetTable headers={inventory.data.headers} rows={visible} showFuture />
            {filtered.length === 0 && <p className="text-sm text-muted-foreground">No matching rows.</p>}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">{filtered.length ? currentPage * pageSize + 1 : 0}–{Math.min((currentPage + 1) * pageSize, filtered.length)} of {filtered.length} rows</p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</Button>
                <span className="text-xs">Page {currentPage + 1} of {pages}</span>
                <Button variant="outline" size="sm" disabled={currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)}>Next</Button>
              </div>
            </div>
            {inventory.data.otherRows.length > 0 && (
              <details className="rounded-lg border border-border p-3">
                <summary className="cursor-pointer text-sm font-semibold">Source summary and audit rows ({inventory.data.otherRows.length})</summary>
                <p className="my-2 text-xs text-muted-foreground">Non-dated summary rows are retained as originally recorded, including any Excel serial date values.</p>
                <SheetTable headers={inventory.data.headers} rows={inventory.data.otherRows} />
              </details>
            )}
            <p className="text-xs text-muted-foreground">{inventory.data.note}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
