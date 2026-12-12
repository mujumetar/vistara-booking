import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, UserCheck, Briefcase } from 'lucide-react';
import type { UserAccount } from '../types';
import { api, setStoredToken } from '../lib/api';
import { VistaraLogo } from './VistaraLogo';

interface LoginViewProps {
  onLoggedIn: (user: UserAccount) => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    name: 'Mirza Saghir Ali',
    email: 'admin@vistaraholiday.in',
    pass: 'Admin@123',
    desc: 'Full control, salesperson accounts & business reports',
    icon: ShieldCheck,
    badge: 'bg-slate-900 text-white',
  },
  {
    label: 'Service Manager',
    name: 'Ramesh Nair',
    email: 'manager@vistaraholiday.in',
    pass: 'Manager@123',
    desc: 'Edit bookings, internal charges, payments & 1-day reminders',
    icon: Briefcase,
    badge: 'bg-teal-700 text-white',
  },
  {
    label: 'Salesperson',
    name: 'Sai Kiran Reddy',
    email: 'sai@vistaraholiday.in',
    pass: 'Sales@123',
    desc: 'Create bookings, view own history (locked read-only after submit)',
    icon: UserCheck,
    badge: 'bg-amber-500 text-slate-950',
  },
  {
    label: 'Salesperson',
    name: 'Aravind Murugan',
    email: 'aravind@vistaraholiday.in',
    pass: 'Sales@123',
    desc: 'Individual salesperson portal & points dashboard',
    icon: UserCheck,
    badge: 'bg-amber-500 text-slate-950',
  },
];

export function LoginView({ onLoggedIn }: LoginViewProps) {
  const [email, setEmail] = useState('sai@vistaraholiday.in');
  const [password, setPassword] = useState('Sales@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function doLogin(loginEmail: string, loginPassword: string) {
    setLoading(true);
    setError('');
    try {
      const res = await api.login(loginEmail, loginPassword);
      setStoredToken(res.token);
      onLoggedIn(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    doLogin(email, password);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-4">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">
        {/* Left: Login Form */}
        <div className="p-6 sm:p-8 flex flex-col justify-center">
          <VistaraLogo />
          <h1 className="mt-6 font-display text-2xl font-extrabold text-slate-900">
            Booking Management Portal
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Sign in with your Salesperson, Service Manager, or Admin account.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Right: 1-Click Role Access */}
        <div className="border-t border-slate-200 bg-slate-50 p-6 sm:p-8 md:border-l md:border-t-0">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Quick Demo Role Access
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Test role-based permissions, booking locking, email separation, and travel reminders in 1 click:
          </p>

          <div className="mt-4 space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    doLogin(acc.email, acc.pass);
                  }}
                  className="flex w-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-teal-500 hover:shadow-xs"
                >
                  <div className={`mt-0.5 rounded-xl p-2 ${acc.badge}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {acc.name}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                        {acc.label}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{acc.desc}</div>
                    <div className="mt-1 font-mono text-[10px] text-teal-700">{acc.email}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
