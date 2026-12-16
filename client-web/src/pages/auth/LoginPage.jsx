import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PastureLogo } from '../../assets/PastureLogo';
import { LeafWatermark } from '../../assets/PastureArt';
import { Button } from '../../components/ui';
import { useAuth, useToast } from '../../context';

export function LoginPage() {
  const { login, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login({ email, password });
      toast.success('Welcome back to MilkTransportCRM.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const apiMsg = err?.response?.data?.message;
      const isProxyDown = !err?.response || (err.response.status >= 500 && !apiMsg);
      setError(
        apiMsg ||
          (isProxyDown
            ? 'Cannot connect to backend server on port 5000. Please start the backend (`cd server; npm run dev`).'
            : 'Unable to sign in. Please verify credentials.')
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] p-4 relative overflow-hidden">
      <div className="absolute -top-16 -right-16 text-[var(--color-pasture-500)] pointer-events-none">
        <LeafWatermark className="w-72 h-72 opacity-10" />
      </div>
      <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-8 shadow-xl relative z-10">
        <div className="mb-6">
          <PastureLogo showText />
          <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-5">Welcome back</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Sign in to manage daily milk procurement, factory dispatches, and 15/30-day payouts.
          </p>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Work Email
            </label>
            <input
              type="email"
              required
              minLength={5}
              maxLength={150}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/35"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={4}
              maxLength={100}
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/35"
            />
          </div>

          <Button type="submit" loading={loading} className="w-full py-2.5">
            Sign in to Pasture CRM
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
            Seeded Admin Panel Credentials (Click to fill)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[
              { label: 'Admin', mail: 'admin@gmail.com', pass: 'Admin@123' },
              { label: 'Sub Admin', mail: 'subadmin@milktransportcrm.in', pass: 'Admin@123' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setEmail(preset.mail);
                  setPassword(preset.pass);
                }}
                className="text-left p-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-[var(--text-primary)]">{preset.label}</div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">{preset.mail}</div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Password: <span className="font-mono font-semibold text-[var(--text-primary)]">{preset.pass}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
