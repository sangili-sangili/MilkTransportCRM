import React, { useEffect, useRef, useState } from 'react';
import { Building2, Check, History, ImagePlus, IndianRupee, Mail, MapPin, Plus, Save, Send, Store, Trash2, X } from 'lucide-react';
import { auditService, routeService, settingsService } from '../../api';
import { Badge, Button, Modal } from '../../components/ui';
import { useToast } from '../../context';
import { usePermission } from '../../hooks';
import { formatCurrency } from '../../utils';

export function SettingsPage() {
  const { canEdit } = usePermission('settings');
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState(false);

  // Add Third-Party Dealer Modal
  const [dealerModalOpen, setDealerModalOpen] = useState(false);
  const [newDealer, setNewDealer] = useState({ dealerName: '', location: '', phone: '' });

  // Add Food Type Modal (for a specific dealer)
  const [foodTargetDealerId, setFoodTargetDealerId] = useState(null);
  const [newFood, setNewFood] = useState({ name: '', ratePerBag: '' });

  // Routes & Audit Trail
  const [routesList, setRoutesList] = useState([]);
  const [newRouteForm, setNewRouteForm] = useState({ name: '', vehicleNo: '' });
  const [auditLogs, setAuditLogs] = useState([]);

  // Branding Logo Upload & SMTP Test Mail
  const logoInputRef = useRef(null);
  const [smtpPassInput, setSmtpPassInput] = useState('');
  const [testMailTo, setTestMailTo] = useState('');
  const [sendingTestMail, setSendingTestMail] = useState(false);

  useEffect(() => {
    settingsService.getSettings().then(setSettings);
    routeService.list().then((r) => setRoutesList(r || [])).catch(() => {});
    auditService.list({ limit: 15 }).then((a) => setAuditLogs(a || [])).catch(() => {});
  }, []);

  if (!settings) {
    return <div className="py-16 text-center text-sm text-[var(--text-muted)]">Loading settings...</div>;
  }

  const dealers = settings.thirdPartyCowFoodDealers || [];

  const updateCycleRule = (field, val) => {
    setSettings((prev) => ({
      ...prev,
      cycleRules: { ...prev.cycleRules, [field]: val },
    }));
  };

  const buildSavePayload = (sourceSettings = settings) => {
    const payload = JSON.parse(JSON.stringify(sourceSettings));
    if (payload.cycleRules) {
      delete payload.cycleRules.smtpPassSet;
      delete payload.cycleRules.smtpConfigured;
      if (smtpPassInput.trim()) {
        payload.cycleRules.smtpPass = smtpPassInput.trim();
      } else {
        delete payload.cycleRules.smtpPass;
      }
    }
    return payload;
  };

  const persistImmediately = async (nextSettings) => {
    const savedSettings = await settingsService.saveSettings(buildSavePayload(nextSettings));
    setSettings(savedSettings || nextSettings);
    setSmtpPassInput('');
    setSaved(true);
    toast.success('Settings updated.');
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSave = async () => {
    const savedSettings = await settingsService.saveSettings(buildSavePayload(settings));
    if (savedSettings) setSettings(savedSettings);
    setSmtpPassInput('');
    setSaved(true);
    toast.success('System settings saved to MySQL.');
    setTimeout(() => setSaved(false), 2500);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a PNG, JPG, WebP, or SVG image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo image must be smaller than 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      if (file.type === 'image/svg+xml') {
        updateCycleRule('companyLogo', result);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/png', 0.9);
        updateCycleRule('companyLogo', compressed);
        toast.success('Logo loaded. Click "Save Configuration" to apply across payslips & sidebar.');
      };
      img.onerror = () => toast.error('Could not process the selected image.');
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleSendTestEmail = async () => {
    const target = testMailTo.trim() || settings.cycleRules.companyEmail || settings.cycleRules.smtpUser;
    if (!target) {
      toast.error('Enter a recipient email address to send a test mail.');
      return;
    }
    setSendingTestMail(true);
    try {
      await settingsService.saveSettings(buildSavePayload(settings));
      setSmtpPassInput('');
      const res = await settingsService.sendTestMail(target);
      toast.success(`Test email delivered to ${res.sentTo}!`);
    } finally {
      setSendingTestMail(false);
    }
  };

  const handleAddDealer = async (e) => {
    e.preventDefault();
    const created = {
      id: `DLR-${Date.now().toString().slice(-4)}`,
      dealerName: newDealer.dealerName.trim(),
      location: newDealer.location.trim(),
      phone: newDealer.phone.trim(),
      foods: [],
    };
    await persistImmediately({
      ...settings,
      thirdPartyCowFoodDealers: [...dealers, created],
    });
    setNewDealer({ dealerName: '', location: '', phone: '' });
    setDealerModalOpen(false);
  };

  const handleDeleteDealer = async (dealerId) => {
    await persistImmediately({
      ...settings,
      thirdPartyCowFoodDealers: dealers.filter((d) => d.id !== dealerId),
    });
  };

  const handleAddFoodToDealer = async (e) => {
    e.preventDefault();
    if (!foodTargetDealerId) return;
    const foodEntry = {
      id: `TPF-${Date.now().toString().slice(-4)}`,
      name: newFood.name.trim(),
      ratePerBag: Number(newFood.ratePerBag || 0),
    };
    await persistImmediately({
      ...settings,
      thirdPartyCowFoodDealers: dealers.map((d) =>
        d.id === foodTargetDealerId ? { ...d, foods: [...(d.foods || []), foodEntry] } : d
      ),
    });
    setNewFood({ name: '', ratePerBag: '' });
    setFoodTargetDealerId(null);
  };

  const handleRemoveFood = async (dealerId, foodId) => {
    await persistImmediately({
      ...settings,
      thirdPartyCowFoodDealers: dealers.map((d) =>
        d.id === dealerId
          ? { ...d, foods: (d.foods || []).filter((f) => f.id !== foodId) }
          : d
      ),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Milk Rates, Third-Party Feed &amp; Cycle Rules</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Configure standard per-liter milk rates, third-party cow food stores &amp; food types, and settlement cycle rules.
          </p>
        </div>
        {canEdit && (
          <Button onClick={handleSave}>
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Settings Saved' : 'Save Configuration'}
          </Button>
        )}
      </div>

      {/* Company Branding & Payslip Header */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Company Branding, Logo &amp; Payslip Header
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Displayed on all Client &amp; Staff Payslips, printed PDFs, outgoing emails, and the navigation sidebar.
              </p>
            </div>
          </div>
          {canEdit && (
            <Button size="sm" onClick={handleSave}>
              {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              Save Company Branding
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Logo Preview & Uploader */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)]/55 border border-[var(--border-subtle)] flex flex-col items-center text-center gap-3">
            <div className="w-24 h-24 rounded-2xl bg-white dark:bg-[#142a21] border border-[var(--border-subtle)] flex items-center justify-center overflow-hidden p-2 shadow-2xs">
              {settings.cycleRules.companyLogo ? (
                <img
                  src={settings.cycleRules.companyLogo}
                  alt={settings.cycleRules.companyName || 'Company Logo'}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center">
                  <div className="w-10 h-10 mx-auto rounded-xl bg-[#184332] text-white font-extrabold text-lg flex items-center justify-center">
                    {(settings.cycleRules.companyName || 'M')[0].toUpperCase()}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] mt-1">Default Emblem</div>
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-bold text-[var(--text-primary)]">
                {settings.cycleRules.companyName || 'MilkTransportCRM'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">PNG, JPG, WebP or SVG (max 2MB)</div>
            </div>

            {canEdit && (
              <div className="flex items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <Button size="sm" variant="secondary" onClick={() => logoInputRef.current?.click()}>
                  <ImagePlus className="w-3.5 h-3.5" />
                  {settings.cycleRules.companyLogo ? 'Change Logo' : 'Upload Logo'}
                </Button>
                {settings.cycleRules.companyLogo && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => updateCycleRule('companyLogo', '')}
                    title="Remove custom logo"
                  >
                    <X className="w-3.5 h-3.5 text-rose-600" />
                    Remove
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Company Text Fields */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Company / Dairy Name *
              </label>
              <input
                type="text"
                maxLength={150}
                disabled={!canEdit}
                value={settings.cycleRules.companyName || ''}
                onChange={(e) => updateCycleRule('companyName', e.target.value)}
                placeholder="e.g. Kongu Green Dairy & Milk Transport Pvt. Ltd."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Company Contact Phone
              </label>
              <input
                type="text"
                maxLength={30}
                disabled={!canEdit}
                value={settings.cycleRules.companyPhone || ''}
                onChange={(e) => updateCycleRule('companyPhone', e.target.value)}
                placeholder="e.g. +91 98422 10203"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Company Official Email
              </label>
              <input
                type="email"
                maxLength={150}
                disabled={!canEdit}
                value={settings.cycleRules.companyEmail || ''}
                onChange={(e) => updateCycleRule('companyEmail', e.target.value)}
                placeholder="e.g. accounts@milktransport.in"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Registered Dairy / Office Address (Shown on Payslip)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                disabled={!canEdit}
                value={settings.cycleRules.companyAddress || ''}
                onChange={(e) => updateCycleRule('companyAddress', e.target.value)}
                placeholder="e.g. 42, Pollachi Main Road, Coimbatore - 641021, Tamil Nadu"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] resize-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Email / SMTP Payslip Mail Configuration */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-100/80 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Payslip Email Delivery (SMTP Configuration)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Configure outgoing SMTP credentials (Gmail App Password, Zoho, AWS SES, or custom SMTP) to email Staff &amp; Client payslips.
              </p>
            </div>
          </div>
          <Badge tone={settings.cycleRules.smtpConfigured ? 'success' : 'warning'}>
            {settings.cycleRules.smtpConfigured ? 'SMTP Configured' : 'SMTP Not Configured'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">SMTP Host</label>
            <input
              type="text"
              disabled={!canEdit}
              value={settings.cycleRules.smtpHost || ''}
              onChange={(e) => updateCycleRule('smtpHost', e.target.value)}
              placeholder="smtp.gmail.com"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Port</label>
            <input
              type="number"
              disabled={!canEdit}
              value={settings.cycleRules.smtpPort ?? 587}
              onChange={(e) => updateCycleRule('smtpPort', Number(e.target.value || 587))}
              placeholder="587"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">SMTP Username</label>
            <input
              type="text"
              disabled={!canEdit}
              value={settings.cycleRules.smtpUser || ''}
              onChange={(e) => updateCycleRule('smtpUser', e.target.value)}
              placeholder="yourname@gmail.com"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              SMTP Password / App Key
            </label>
            <input
              type="password"
              disabled={!canEdit}
              value={smtpPassInput}
              onChange={(e) => setSmtpPassInput(e.target.value)}
              placeholder={settings.cycleRules.smtpPassSet ? '•••••••• (Saved — leave blank to keep)' : 'App Password'}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">From Email</label>
            <input
              type="email"
              disabled={!canEdit}
              value={settings.cycleRules.smtpFromEmail || ''}
              onChange={(e) => updateCycleRule('smtpFromEmail', e.target.value)}
              placeholder="payroll@company.in"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            />
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="email"
                value={testMailTo}
                onChange={(e) => setTestMailTo(e.target.value)}
                placeholder="Test recipient email..."
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs w-60"
              />
              <Button size="sm" variant="secondary" onClick={handleSendTestEmail} loading={sendingTestMail}>
                <Send className="w-3.5 h-3.5" />
                Save &amp; Send Test Mail
              </Button>
            </div>
            <span className="text-[11px] text-[var(--text-muted)]">
              Tip: Port 465 uses SSL/TLS; Port 587 uses STARTTLS.
            </span>
          </div>
        )}
      </section>

      {/* Standard Milk Rates (Client & Retail) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#e6f4ec] dark:bg-[#1e3d2f] text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-center">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">Standard In-House Milk Rates (Per Liter)</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Applied uniformly across all farmer clients and retail customers.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[var(--bg-surface-muted)]/60 border border-[var(--border-subtle)]">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Every Client Milk Rate (₹/L)
            </label>
            <input
              type="number"
              step="0.5"
              disabled={!canEdit}
              value={settings.cycleRules.clientInhouseRatePerLiter ?? 42.5}
              onChange={(e) => updateCycleRule('clientInhouseRatePerLiter', Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-semibold"
            />
            <p className="text-[11px] text-[var(--text-muted)] mt-1.5">
              Used for all farmer client procurement &amp; payout calculations.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-surface-muted)]/60 border border-[var(--border-subtle)]">
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              In-House Retail Customer Milk Rate (₹/L)
            </label>
            <input
              type="number"
              step="0.5"
              disabled={!canEdit}
              value={settings.cycleRules.retailInhouseRatePerLiter ?? 54}
              onChange={(e) => updateCycleRule('retailInhouseRatePerLiter', Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)]/40 border border-[var(--border-subtle)] font-semibold"
            />
            <p className="text-[11px] text-[var(--text-muted)] mt-1.5">
              Used for retail buyers; factory buyers use their own provided rate.
            </p>
          </div>
        </div>
      </section>

      {/* Third-Party Cow Food Dealers & Food Types */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-[#D97736] flex items-center justify-center">
              <Store className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Third-Party Cow Food Dealers &amp; Feed Types
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Clients buy cow food directly from linked third-party stores (no in-house warehouse); amounts link to Accounts &amp; cycle deductions.
              </p>
            </div>
          </div>

          {canEdit && (
            <Button size="sm" variant="secondary" onClick={() => setDealerModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add Third-Party Store
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dealers.map((dealer) => (
            <div
              key={dealer.id}
              className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-[var(--text-primary)]">{dealer.dealerName}</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {dealer.location} · {dealer.phone}
                  </div>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setFoodTargetDealerId(dealer.id)}
                    >
                      <Plus className="w-3 h-3" />
                      Food Type
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDealer(dealer.id)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                      title="Delete dealer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                {(dealer.foods || []).length === 0 ? (
                  <div className="text-xs text-[var(--text-muted)] italic">No food types added yet.</div>
                ) : (
                  (dealer.foods || []).map((food) => (
                    <div
                      key={food.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                    >
                      <span className="font-medium text-[var(--text-primary)]">{food.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge tone="pasture">{formatCurrency(food.ratePerBag)} / Bag</Badge>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleRemoveFood(dealer.id, food.id)}
                            className="text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                            title="Remove food type"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cycle Rules */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[var(--text-primary)]">Settlement Cycle &amp; Deduction Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Default Farmer Payout Cycle
            </label>
            <select
              disabled={!canEdit}
              value={settings.cycleRules.defaultCycle}
              onChange={(e) => updateCycleRule('defaultCycle', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            >
              <option value="15_DAY">15-Day Bi-Monthly (1–15 / 16–End)</option>
              <option value="30_DAY">30-Day Monthly</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Max Advance Limit (% of Cycle Milk)
            </label>
            <input
              type="number"
              disabled={!canEdit}
              value={settings.cycleRules.maxAdvancePercentOfCycleMilk}
              onChange={(e) => updateCycleRule('maxAdvancePercentOfCycleMilk', Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Shrinkage Alert Threshold (%)
            </label>
            <input
              type="number"
              step="0.1"
              disabled={!canEdit}
              value={settings.cycleRules.shrinkageAlertThresholdPercent}
              onChange={(e) => updateCycleRule('shrinkageAlertThresholdPercent', Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={settings.cycleRules.autoDeductFeed}
              onChange={(e) => updateCycleRule('autoDeductFeed', e.target.checked)}
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
            <span>Allow partial/editable cow food deductions on payout</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={settings.cycleRules.autoDeductLoans}
              onChange={(e) => updateCycleRule('autoDeductLoans', e.target.checked)}
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
            <span>Allow partial/editable cattle loan EMIs on payout</span>
          </label>
        </div>
      </section>

      {/* Routes & Transport Vans Management */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[var(--accent-primary)]" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">Collection Routes &amp; Transport Vans</h2>
          </div>
          {canEdit && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newRouteForm.name.trim()) return;
                await routeService.create(newRouteForm);
                setNewRouteForm({ name: '', vehicleNo: '' });
                const fresh = await routeService.list();
                setRoutesList(fresh || []);
                toast.success('Route added successfully.');
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                required
                placeholder="Route name (e.g. Pollachi South Van-06)"
                value={newRouteForm.name}
                onChange={(e) => setNewRouteForm({ ...newRouteForm, name: e.target.value })}
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs"
              />
              <input
                type="text"
                placeholder="Vehicle # (optional)"
                value={newRouteForm.vehicleNo}
                onChange={(e) => setNewRouteForm({ ...newRouteForm, vehicleNo: e.target.value })}
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs w-36"
              />
              <Button size="sm" type="submit">
                <Plus className="w-3.5 h-3.5" />
                Add Route
              </Button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {routesList.map((rt) => (
            <div
              key={rt.id}
              className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/55 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)] truncate">{rt.name}</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {rt.vehicleNo || 'No Vehicle Assigned'} · {rt.clientCount} Clients
                </div>
              </div>
              <Badge tone={rt.isActive ? 'success' : 'neutral'}>{rt.isActive ? 'Active' : 'Inactive'}</Badge>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Audit Trail */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[var(--accent-primary)]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">Recent System Audit Trail</h2>
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No audit events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Entity</th>
                  <th className="py-2 pr-3">Record</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Edited By</th>
                  <th className="py-2 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-3 font-semibold">{log.entityType}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{log.entityId}</td>
                    <td className="py-2 pr-3">
                      <Badge tone="info">{log.action}</Badge>
                    </td>
                    <td className="py-2 pr-3">{log.editedByName}</td>
                    <td className="py-2 text-right text-[var(--text-muted)]">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Third-Party Dealer Modal */}
      <Modal
        open={dealerModalOpen}
        onClose={() => setDealerModalOpen(false)}
        maxWidth="max-w-md"
        title="Add Third-Party Cow Food Store"
      >
        <form onSubmit={handleAddDealer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Store / Dealer Name *</label>
            <input
              type="text"
              required
              value={newDealer.dealerName}
              onChange={(e) => setNewDealer({ ...newDealer, dealerName: e.target.value })}
              placeholder="e.g. AVS Cow Store"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Location</label>
            <input
              type="text"
              value={newDealer.location}
              onChange={(e) => setNewDealer({ ...newDealer, location: e.target.value })}
              placeholder="e.g. Pollachi Main Road"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone</label>
            <input
              type="text"
              value={newDealer.phone}
              onChange={(e) => setNewDealer({ ...newDealer, phone: e.target.value })}
              placeholder="e.g. 98422 90101"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDealerModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Store</Button>
          </div>
        </form>
      </Modal>

      {/* Add Food Type Modal */}
      <Modal
        open={Boolean(foodTargetDealerId)}
        onClose={() => setFoodTargetDealerId(null)}
        maxWidth="max-w-md"
        title="Add Cow Food Type"
        subtitle="Add a feed product & per-bag rate offered by this third-party dealer."
      >
        <form onSubmit={handleAddFoodToDealer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Food Name / Brand *</label>
            <input
              type="text"
              required
              value={newFood.name}
              onChange={(e) => setNewFood({ ...newFood, name: e.target.value })}
              placeholder="e.g. Ganga Premium Cattle Mash (50kg)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Rate Per Packet / Bag (₹) *</label>
            <input
              type="number"
              min="1"
              required
              value={newFood.ratePerBag}
              onChange={(e) => setNewFood({ ...newFood, ratePerBag: e.target.value })}
              placeholder="e.g. 460"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm font-semibold"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setFoodTargetDealerId(null)}>
              Cancel
            </Button>
            <Button type="submit">Add Food Type</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
