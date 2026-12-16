import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { reportService } from '../../api';
import { Badge, Button, DataTable } from '../../components/ui';
import { exportToExcel, formatCompactCurrency, formatLiters } from '../../utils';

export function ReportsPage() {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    reportService.getAnalytics().then(setAnalytics);
  }, []);

  if (!analytics) {
    return <div className="py-16 text-center text-sm text-[var(--text-muted)]">Loading analytics...</div>;
  }

  const shrinkageColumns = [
    { key: 'route', header: 'Transport Van Route' },
    { key: 'collectedL', header: 'Procured', align: 'right', render: (r) => formatLiters(r.collectedL, 0) },
    { key: 'deliveredL', header: 'Factory Accepted', align: 'right', render: (r) => formatLiters(r.deliveredL, 0) },
    { key: 'shrinkageL', header: 'Loss (L)', align: 'right', render: (r) => formatLiters(r.shrinkageL, 0) },
    {
      key: 'shrinkagePct',
      header: 'Shrinkage %',
      align: 'right',
      render: (r) => (
        <Badge tone={r.shrinkagePct > 1.8 ? 'danger' : 'success'}>
          {r.shrinkagePct.toFixed(2)}%
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Financial &amp; Shrinkage Analytics</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Monthly gross margin trends and route-level transit milk loss monitoring.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => exportToExcel(analytics.shrinkageByRoute, 'route-shrinkage-analytics', 'Shrinkage')}
        >
          <Download className="w-4 h-4" />
          Export Shrinkage Report
        </Button>
      </div>

      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs">
        <h2 className="text-base font-bold text-[var(--text-primary)] mb-1">
          6-Month Procurement Cost vs Factory Revenue
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mb-4">
          All amounts in INR; net margin accounts for transport diesel and chilling fees.
        </p>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.monthlyFinancials}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} />
              <YAxis stroke="var(--text-muted)" fontSize={12} tickFormatter={(v) => formatCompactCurrency(v)} />
              <Tooltip
                formatter={(val) => formatCompactCurrency(val)}
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Bar dataKey="salesRevenue" name="Sales Revenue" fill="#42834a" radius={[6, 6, 0, 0]} />
              <Bar dataKey="procurementCost" name="Farmer Payouts" fill="#c88a2b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="netMargin" name="Net Margin" fill="#26532d" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[var(--text-primary)]">Route-wise Transit Shrinkage Audit</h2>
        <DataTable columns={shrinkageColumns} data={analytics.shrinkageByRoute} storageKey="mtcrm_reports_shrinkage" searchable={false} />
      </section>
    </div>
  );
}
