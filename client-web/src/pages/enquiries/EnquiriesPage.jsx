import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, XCircle } from 'lucide-react';
import { enquiryService, settingsService, userService } from '../../api';
import { Badge, Button, DataTable, Modal } from '../../components/ui';
import { useToast } from '../../context';
import { usePermission, usePersistedState } from '../../hooks';
import { formatCurrency, formatDateShort } from '../../utils';

const STATUS_TONE = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
};

const CATEGORY_TONE = {
  'Cow Food': 'pasture',
  Loan: 'info',
  Advance: 'neutral',
};

export function EnquiriesPage() {
  const { canApprove, canCreate } = usePermission('enquiries');
  const toast = useToast();
  const [enquiries, setEnquiries] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [filterCategory, setFilterCategory, resetFilterCategory] = usePersistedState('mtcrm_enquiries_category', 'ALL');
  const [newModalOpen, setNewModalOpen] = useState(false);

  // Approval linking modal state (Third-Party Cow Food Dealer OR Loan/Advance)
  const [approvingItem, setApprovingItem] = useState(null);
  const [approvalForm, setApprovalForm] = useState({
    dealerId: '',
    foodId: '',
    packetCount: '5',
    unitPrice: '460',
    approvedAmount: '',
    cycleDeductionAmount: '',
    paymentMode: 'Cycle Deduction',
    route: 'North Meadow Van-01',
    remarks: '',
  });

  const [newForm, setNewForm] = useState({
    clientName: '',
    category: 'Cow Food',
    itemDetail: '',
    amount: '',
    deductionPlan: '2 Cycles',
    notes: '',
  });

  useEffect(() => {
    enquiryService.list().then(setEnquiries);
    settingsService.getSettings().then((s) => {
      setDealers(s?.thirdPartyCowFoodDealers || []);
    });
    userService.listByGroup().then((u) => {
      const cls = u?.clients || [];
      setClientsList(cls);
      setNewForm((prev) => ({
        ...prev,
        clientName: prev.clientName || cls[0]?.name || '',
      }));
    });
  }, []);

  const filtered = useMemo(() => {
    if (filterCategory === 'ALL') return enquiries;
    return enquiries.filter((item) => item.category === filterCategory);
  }, [enquiries, filterCategory]);

  const selectedDealer = useMemo(
    () => dealers.find((d) => d.id === approvalForm.dealerId) || dealers[0],
    [dealers, approvalForm.dealerId]
  );

  const openApprovalModal = (enquiry) => {
    const defaultDealer = dealers[0];
    const defaultFood = defaultDealer?.foods?.[0];
    const matchCount = String(enquiry.itemDetail || '').match(/(\d+)\s*Bags/i);
    const packets = matchCount ? Number(matchCount[1]) : 5;
    const unitPrice = defaultFood?.ratePerBag || 460;
    const totalCowFood = packets * unitPrice;

    setApprovingItem(enquiry);
    setApprovalForm({
      dealerId: defaultDealer?.id || '',
      foodId: defaultFood?.id || '',
      packetCount: String(packets),
      unitPrice: String(unitPrice),
      approvedAmount: String(enquiry.category === 'Cow Food' ? totalCowFood : enquiry.amount),
      cycleDeductionAmount: String(
        enquiry.category === 'Cow Food'
          ? Math.round(totalCowFood / 2)
          : Math.round((enquiry.amount || 0) / 4)
      ),
      paymentMode: enquiry.category === 'Cow Food' ? 'Cycle Deduction' : 'Bank / UPI',
      route: 'North Meadow Van-01',
      remarks: '',
    });
  };

  const handleConfirmApproval = async (e) => {
    e.preventDefault();
    if (!approvingItem) return;

    const isCowFood = approvingItem.category === 'Cow Food';
    const packets = Number(approvalForm.packetCount || 0);
    const unitPrice = Number(approvalForm.unitPrice || 0);
    const totalAmount = isCowFood ? packets * unitPrice : Number(approvalForm.approvedAmount || 0);
    const selectedFood = (selectedDealer?.foods || []).find((f) => f.id === approvalForm.foodId);

    const details = {
      dealerName: selectedDealer?.dealerName || 'AVS Cow Store',
      feedName: selectedFood?.name || approvingItem.itemDetail,
      packetCount: isCowFood ? packets : 0,
      unitPrice: isCowFood ? unitPrice : 0,
      approvedAmount: totalAmount,
      cycleDeductionAmount: Number(approvalForm.cycleDeductionAmount || totalAmount),
      paymentMode: approvalForm.paymentMode,
      route: approvalForm.route,
    };

    await enquiryService.decide(approvingItem.id, 'Approved', approvalForm.remarks || 'Approved & Linked', details);
    toast.success(`Enquiry ${approvingItem.id} approved and linked.`);
    setEnquiries((prev) =>
      prev.map((item) =>
        item.id === approvingItem.id
          ? {
              ...item,
              status: 'Approved',
              amount: totalAmount,
              ...(isCowFood
                ? { itemDetail: `${packets} Bags × ${details.feedName} from ${details.dealerName}` }
                : {}),
            }
          : item
      )
    );
    setApprovingItem(null);
  };

  const handleReject = async (id) => {
    await enquiryService.decide(id, 'Rejected', 'Rejected by approver');
    setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'Rejected' } : e)));
    toast.info(`Enquiry ${id} rejected.`);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const created = await enquiryService.create({
      requestedAt: new Date().toISOString().slice(0, 10),
      clientCode: clientsList.find((c) => c.name === newForm.clientName)?.id,
      clientName: newForm.clientName,
      category: newForm.category,
      itemDetail: newForm.itemDetail,
      amount: Number(newForm.amount || 0),
      deductionPlan: newForm.deductionPlan,
      notes: newForm.notes,
    });
    setEnquiries((prev) => [created, ...prev]);
    setNewModalOpen(false);
    setNewForm({ clientName: clientsList[0]?.name || '', category: 'Cow Food', itemDetail: '', amount: '', deductionPlan: '2 Cycles', notes: '' });
    toast.success(`Enquiry ${created.id} submitted.`);
  };

  const columns = [
    { key: 'id', header: 'Req ID' },
    { key: 'requestedAt', header: 'Date', render: (r) => formatDateShort(r.requestedAt) },
    { key: 'clientName', header: 'Farmer / Client' },
    {
      key: 'category',
      header: 'Type',
      render: (r) => <Badge tone={CATEGORY_TONE[r.category] || 'neutral'}>{r.category}</Badge>,
    },
    { key: 'itemDetail', header: 'Request Details' },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => formatCurrency(r.amount) },
    { key: 'deductionPlan', header: 'Recovery Plan' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge tone={STATUS_TONE[r.status] || 'neutral'}>{r.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Approval',
      render: (r) =>
        r.status === 'Pending' && canApprove ? (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="primary"
              onClick={(ev) => {
                ev.stopPropagation();
                openApprovalModal(r);
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={(ev) => {
                ev.stopPropagation();
                handleReject(r.id);
              }}
            >
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">{r.status === 'Pending' ? 'View Only' : 'Processed'}</span>
        ),
    },
  ];

  const cowFoodComputedTotal =
    Number(approvalForm.packetCount || 0) * Number(approvalForm.unitPrice || 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Enquiries &amp; Approval Queue</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Approve third-party cow food purchases (linked from Settings stores), cattle loans, and cash advances.
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => setNewModalOpen(true)}>
            <Plus className="w-4 h-4" />
            New Request
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'Cow Food', 'Loan', 'Advance'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              filterCategory === cat
                ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]'
            }`}
          >
            {cat === 'ALL' ? 'All Requests' : cat}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        storageKey="mtcrm_enquiries_table"
        hasExtraActiveFilters={filterCategory !== 'ALL'}
        onResetExtra={resetFilterCategory}
        searchPlaceholder="Search farmer name, item, or request ID..."
      />

      {/* Approve & Link to Third-Party Store / Accounts Modal */}
      <Modal
        open={Boolean(approvingItem)}
        onClose={() => setApprovingItem(null)}
        title={approvingItem ? `Approve ${approvingItem.category} · ${approvingItem.clientName}` : 'Approve'}
        subtitle="Links purchase/loan directly to Accounts & Ledger with editable per-cycle deduction."
      >
        {approvingItem && (
          <form onSubmit={handleConfirmApproval} className="space-y-4">
            {approvingItem.category === 'Cow Food' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Third-Party Cow Food Store *
                    </label>
                    <select
                      value={approvalForm.dealerId}
                      onChange={(e) => {
                        const nextDealer = dealers.find((d) => d.id === e.target.value);
                        const firstFood = nextDealer?.foods?.[0];
                        setApprovalForm((p) => ({
                          ...p,
                          dealerId: e.target.value,
                          foodId: firstFood?.id || '',
                          unitPrice: String(firstFood?.ratePerBag || p.unitPrice),
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                    >
                      {dealers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.dealerName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Food Type *
                    </label>
                    <select
                      value={approvalForm.foodId}
                      onChange={(e) => {
                        const pickedFood = (selectedDealer?.foods || []).find((f) => f.id === e.target.value);
                        setApprovalForm((p) => ({
                          ...p,
                          foodId: e.target.value,
                          unitPrice: String(pickedFood?.ratePerBag || p.unitPrice),
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                    >
                      {(selectedDealer?.foods || []).map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} (₹{f.ratePerBag}/Bag)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Packet / Bag Count *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={approvalForm.packetCount}
                      onChange={(e) => setApprovalForm({ ...approvalForm, packetCount: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      Rate Per Packet (₹) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={approvalForm.unitPrice}
                      onChange={(e) => setApprovalForm({ ...approvalForm, unitPrice: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[var(--color-pasture-50)] dark:bg-[var(--color-pasture-900)]/40 border border-[var(--color-pasture-200)] dark:border-[var(--color-pasture-700)] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Total Buyed ({approvalForm.packetCount || 0} Bags from {selectedDealer?.dealerName})
                  </span>
                  <span className="text-lg font-extrabold text-[var(--accent-primary)]">
                    {formatCurrency(cowFoodComputedTotal)}
                  </span>
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Approved Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={approvalForm.approvedAmount}
                  onChange={(e) => setApprovalForm({ ...approvalForm, approvedAmount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Payment / Recovery Mode
                </label>
                <select
                  value={approvalForm.paymentMode}
                  onChange={(e) => setApprovalForm({ ...approvalForm, paymentMode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
                >
                  {approvingItem.category === 'Cow Food' ? (
                    <>
                      <option value="Cycle Deduction">Deduct from Payout Cycle</option>
                      <option value="Hand Cash">Paid by Hand Cash</option>
                    </>
                  ) : (
                    <>
                      <option value="Bank / UPI">Bank / UPI Transfer</option>
                      <option value="Hand Cash">Hand Cash Paid</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Cycle Deduction Amount (Editable ₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={approvalForm.cycleDeductionAmount}
                  onChange={(e) => setApprovalForm({ ...approvalForm, cycleDeductionAmount: e.target.value })}
                  placeholder="Partial deduction per cycle"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setApprovingItem(null)}>
                Cancel
              </Button>
              <Button type="submit">
                <CheckCircle2 className="w-4 h-4" />
                Approve &amp; Link to Accounts
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Submit Farmer Credit / Feed Enquiry"
        subtitle="Approved requests automatically link with Third-Party Cow Food stores and Accounts & Ledger."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Farmer / Client</label>
            {clientsList.length > 0 ? (
              <select
                required
                value={newForm.clientName}
                onChange={(e) => setNewForm({ ...newForm, clientName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                {clientsList.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} ({c.id})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                value={newForm.clientName}
                onChange={(e) => setNewForm({ ...newForm, clientName: e.target.value })}
                placeholder="e.g. Ramasamy Dairy Farm"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Category</label>
              <select
                value={newForm.category}
                onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              >
                <option value="Cow Food">Cow Food</option>
                <option value="Advance">Advance</option>
                <option value="Loan">Loan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Estimated Amount (₹)</label>
              <input
                type="number"
                required
                value={newForm.amount}
                onChange={(e) => setNewForm({ ...newForm, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Item / Loan Purpose</label>
            <input
              type="text"
              required
              value={newForm.itemDetail}
              onChange={(e) => setNewForm({ ...newForm, itemDetail: e.target.value })}
              placeholder="e.g. 5 Bags × Ganga Premium Cattle Mash"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Cycle Deduction Plan</label>
            <input
              type="text"
              required
              value={newForm.deductionPlan}
              onChange={(e) => setNewForm({ ...newForm, deductionPlan: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setNewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Request</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
