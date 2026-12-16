import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, ShieldCheck, Smartphone, Monitor } from 'lucide-react';
import { MENU_DEFINITIONS, APP_ROLES } from '../../api';
import { Badge, Button, SortableTh } from '../../components/ui';
import { usePermissionContext, useToast } from '../../context';
import { usePermission, useTableSort } from '../../hooks';

const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve'];

export function RbacPage() {
  const { roles, updateRolePermissions } = usePermissionContext();
  const { canEdit } = usePermission('rbac');
  const toast = useToast();
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id || '');
  const [draftMatrix, setDraftMatrix] = useState({});
  const [savedNotice, setSavedNotice] = useState(false);
  const { sortConfig, requestSort, sortRows, resetSort } = useTableSort(null, 'asc', 'mtcrm_rbac_table_sort');

  const activeRole = roles.find((r) => r.id === selectedRoleId) || roles[0];

  useEffect(() => {
    if (activeRole) {
      setDraftMatrix(structuredClone(activeRole.permissions));
    }
  }, [activeRole]);

  const toggleCell = (menuKey, action) => {
    if (!canEdit) return;
    setDraftMatrix((prev) => ({
      ...prev,
      [menuKey]: {
        ...(prev[menuKey] || {}),
        [action]: !prev[menuKey]?.[action],
      },
    }));
  };

  const handleSave = async () => {
    if (!activeRole) return;
    await updateRolePermissions(activeRole.id, draftMatrix);
    setSavedNotice(true);
    toast.success(`RBAC permissions saved for ${activeRole.displayName}.`);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Dynamic Role &amp; Menu Permission Matrix</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Configure menu visibility and action rights. Sidebar and route guards update immediately.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && (
            <Button onClick={handleSave}>
              {savedNotice ? <Check className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
              {savedNotice ? 'Matrix Saved' : 'Save Permissions'}
            </Button>
          )}
        </div>
      </div>

      {/* Role Architecture Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--text-primary)]">App Side Roles (3 Roles Only)</div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Mobile app accounts are strictly limited to{' '}
              {APP_ROLES.map((r, i) => (
                <React.Fragment key={r.code}>
                  <span className="font-semibold text-[var(--text-primary)]">{r.label}</span>
                  {i < APP_ROLES.length - 1 ? ', ' : '.'}
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            <Monitor className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--text-primary)]">Web Admin Panel Access (2 Roles Only)</div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Only <span className="font-semibold text-[var(--text-primary)]">Admin</span> and{' '}
              <span className="font-semibold text-[var(--text-primary)]">Sub Admin</span> can access this panel. Staff &amp; Client accounts are blocked.
            </p>
          </div>
        </div>
      </div>

      {/* Role Selector */}
      <div className="flex flex-wrap gap-2">
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setSelectedRoleId(r.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
              activeRole?.id === r.id
                ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            {r.displayName}
          </button>
        ))}
      </div>

      {activeRole && (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)]">{activeRole.displayName}</div>
              <div className="text-xs text-[var(--text-secondary)]">{activeRole.description}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetSort}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  sortConfig.key
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
                title="Reset table sorting"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
              <Badge tone="pasture">{activeRole.name}</Badge>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40">
                  <SortableTh
                    label="Menu Module"
                    sortKey="label"
                    sortConfig={sortConfig}
                    onSort={requestSort}
                    className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  />
                  {ACTIONS.map((action) => (
                    <th
                      key={action}
                      className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      {action}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {sortRows(MENU_DEFINITIONS).map((menu) => (
                  <tr key={menu.key} className="hover:bg-[var(--bg-surface-muted)]/30">
                    <td className="px-5 py-3.5 text-sm font-medium text-[var(--text-primary)]">
                      {menu.label}
                      <div className="text-[11px] text-[var(--text-muted)]">{menu.path}</div>
                    </td>
                    {ACTIONS.map((action) => {
                      const checked = Boolean(draftMatrix?.[menu.key]?.[action]);
                      return (
                        <td key={action} className="px-4 py-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!canEdit}
                            onChange={() => toggleCell(menu.key, action)}
                            aria-label={`${menu.label} ${action}`}
                            className="w-4 h-4 accent-[var(--accent-primary)] rounded cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
