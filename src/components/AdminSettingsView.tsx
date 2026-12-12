import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Mail,
  Sliders,
  Package,
  Plus,
  Pencil,
  Trash2,
  Download,
  Send,
  ShieldCheck,
  CheckCircle2,
  X,
  RefreshCw,
} from 'lucide-react';
import type {
  PackageTemplate,
  SalespersonPerformance,
  SystemSettings,
  UserAccount,
  UserRole,
} from '../types';
import { api } from '../lib/api';
import { formatINR, getRoleLabel } from '../lib/format';

interface AdminSettingsViewProps {
  currentUser: UserAccount;
  leaderboard?: SalespersonPerformance[];
  onGlobalRefresh: () => void;
}

type AdminSection = 'staff' | 'email' | 'rules' | 'templates';

export function AdminSettingsView({
  currentUser,
  leaderboard = [],
  onGlobalRefresh,
}: AdminSettingsViewProps) {
  const [section, setSection] = useState<AdminSection>('staff');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [templates, setTemplates] = useState<PackageTemplate[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [smtpPassInput, setSmtpPassInput] = useState('');

  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);

  // Staff modal
  const [staffModal, setStaffModal] = useState<{
    mode: 'add' | 'edit';
    user?: UserAccount;
  } | null>(null);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'salesperson' as UserRole,
    password: '',
    is_active: true,
  });

  // Template modal
  const [tplModal, setTplModal] = useState<{
    mode: 'add' | 'edit';
    tpl?: PackageTemplate;
  } | null>(null);
  const [tplForm, setTplForm] = useState({
    name: '',
    destination: 'Goa',
    duration_nights: 3,
    price_per_person: 5555,
    resort_name: '',
    alternate_resort: '',
    meal_plan: 'MAP (Breakfast & Dinner)',
    activities: '',
    sightseeing: '',
    itinerary: '',
  });

  const loadAll = useCallback(async () => {
    const [u, s, t] = await Promise.all([
      api.getUsers(),
      api.getSettings(),
      api.getTemplates(),
    ]);
    setUsers(u);
    setSettings(s);
    setTemplates(t);
  }, []);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  function flash(kind: 'ok' | 'err', text: string) {
    setNotice({ kind, text });
    setTimeout(() => setNotice(null), 5000);
  }

  async function saveSettings(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    try {
      const updated = await api.updateSettings({
        ...settings,
        ...(smtpPassInput.trim() ? { smtp_pass: smtpPassInput.trim() } : {}),
      });
      setSettings(updated);
      setSmtpPassInput('');
      flash('ok', 'Admin settings saved successfully.');
      onGlobalRefresh();
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleTestEmail() {
    if (!settings) return;
    setTestingEmail(true);
    try {
      const res = await api.sendTestEmail(settings.service_manager_email);
      flash(
        res.delivery_status === 'failed' ? 'err' : 'ok',
        `Test email (${res.delivery_status}): ${res.delivery_note}`
      );
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to send test email');
    } finally {
      setTestingEmail(false);
    }
  }

  async function handleExportCsv() {
    try {
      await api.downloadBookingsCsv();
      flash('ok', 'Exported all bookings to CSV.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'CSV export failed');
    }
  }

  function openAddStaff() {
    setStaffForm({
      name: '',
      email: '',
      phone: '',
      role: 'salesperson',
      password: '',
      is_active: true,
    });
    setStaffModal({ mode: 'add' });
  }

  function openEditStaff(u: UserAccount) {
    setStaffForm({
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      password: '',
      is_active: u.is_active,
    });
    setStaffModal({ mode: 'edit', user: u });
  }

  async function submitStaff(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (staffModal?.mode === 'add') {
        await api.createUser({
          name: staffForm.name,
          email: staffForm.email,
          phone: staffForm.phone,
          role: staffForm.role,
          password: staffForm.password,
        });
        flash('ok', `Created account for ${staffForm.name}.`);
      } else if (staffModal?.user) {
        await api.updateUser(staffModal.user.id, {
          name: staffForm.name,
          email: staffForm.email,
          phone: staffForm.phone,
          role: staffForm.role,
          is_active: staffForm.is_active,
          ...(staffForm.password.trim() ? { password: staffForm.password.trim() } : {}),
        });
        flash('ok', `Updated account for ${staffForm.name}.`);
      }
      setStaffModal(null);
      await loadAll();
      onGlobalRefresh();
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Staff update failed');
    }
  }

  async function handleDeleteStaff(u: UserAccount) {
    if (!window.confirm(`Delete staff account "${u.name}"? Their existing bookings remain preserved.`)) return;
    try {
      await api.deleteUser(u.id);
      flash('ok', `Removed ${u.name}.`);
      await loadAll();
      onGlobalRefresh();
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Delete failed');
    }
  }

  function openAddTemplate() {
    setTplForm({
      name: '',
      destination: 'Goa',
      duration_nights: 3,
      price_per_person: 5999,
      resort_name: '',
      alternate_resort: '',
      meal_plan: 'MAP (Breakfast & Dinner)',
      activities: '',
      sightseeing: '',
      itinerary: '',
    });
    setTplModal({ mode: 'add' });
  }

  function openEditTemplate(t: PackageTemplate) {
    setTplForm({
      name: t.name,
      destination: t.destination,
      duration_nights: t.duration_nights,
      price_per_person: t.price_per_person,
      resort_name: t.resort_name,
      alternate_resort: t.alternate_resort,
      meal_plan: t.meal_plan,
      activities: t.activities,
      sightseeing: t.sightseeing,
      itinerary: t.itinerary,
    });
    setTplModal({ mode: 'edit', tpl: t });
  }

  async function submitTemplate(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (tplModal?.mode === 'add') {
        await api.createTemplate(tplForm);
        flash('ok', `Added template "${tplForm.name}".`);
      } else if (tplModal?.tpl) {
        await api.updateTemplate(tplModal.tpl.id, tplForm);
        flash('ok', `Updated template "${tplForm.name}".`);
      }
      setTplModal(null);
      await loadAll();
      onGlobalRefresh();
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to save template');
    }
  }

  async function deleteTemplate(t: PackageTemplate) {
    if (!window.confirm(`Delete template "${t.name}"?`)) return;
    await api.deleteTemplate(t.id);
    flash('ok', `Deleted template "${t.name}".`);
    await loadAll();
    onGlobalRefresh();
  }

  const tabs: Array<{ key: AdminSection; label: string; icon: typeof Users }> = [
    { key: 'staff', label: 'Staff & Permissions', icon: Users },
    { key: 'email', label: 'Email & SMTP', icon: Mail },
    { key: 'rules', label: 'Rules, Points & Export', icon: Sliders },
    { key: 'templates', label: 'Package Templates', icon: Package },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-slate-900 p-5 text-white sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <ShieldCheck className="h-4 w-4" />
            Admin Full Control Center
          </div>
          <h1 className="mt-1 font-display text-xl font-bold sm:text-2xl">
            System Settings, Staff Accounts &amp; Automation
          </h1>
          <p className="mt-0.5 text-xs text-slate-300">
            Manage salespeople, permissions, SMTP email delivery, points formulas, locking policy &amp; templates
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
        >
          <Download className="h-4 w-4" />
          Export All Bookings CSV
        </button>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold ${
            notice.kind === 'ok'
              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
              : 'bg-rose-50 text-rose-800 ring-1 ring-rose-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = section === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setSection(t.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: STAFF & PERMISSIONS */}
      {section === 'staff' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-600">
              Total Accounts: <strong>{users.length}</strong> · Active:{' '}
              <strong>{users.filter((u) => u.is_active).length}</strong>
            </div>
            <button
              onClick={openAddStaff}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              <Plus className="h-4 w-4" />
              Add Staff Account
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {users.map((u) => {
              const perf = leaderboard.find((l) => l.user_id === u.id);
              const isSelf = u.id === currentUser.id;
              return (
                <div
                  key={u.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold text-slate-900">
                          {u.name}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                        <div className="text-xs text-slate-500">{u.phone || 'No phone'}</div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          u.role === 'admin'
                            ? 'bg-slate-900 text-white'
                            : u.role === 'service_manager'
                            ? 'bg-teal-100 text-teal-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {getRoleLabel(u.role)}
                      </span>
                    </div>

                    {perf && (
                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                        <div>
                          <div className="text-[10px] text-slate-500">Bookings</div>
                          <div className="font-bold text-slate-900">{perf.total_bookings}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Revenue</div>
                          <div className="font-bold text-emerald-700">
                            {formatINR(perf.total_revenue)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Points</div>
                          <div className="font-bold text-amber-700">{perf.total_points}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Disabled'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEditStaff(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit / Reset Password
                      </button>
                      {!isSelf && (
                        <button
                          onClick={() => handleDeleteStaff(u)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          title="Delete Account"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: EMAIL & SMTP CONTROLS */}
      {section === 'email' && settings && (
        <form
          onSubmit={saveSettings}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Service Manager Email * (Receives Internal Booking Alerts &amp; 1-Day Reminders)
              </label>
              <input
                type="email"
                required
                value={settings.service_manager_email}
                onChange={(e) =>
                  setSettings({ ...settings, service_manager_email: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Admin CC Email (Optional — receives copy of all Manager alerts)
              </label>
              <input
                type="email"
                placeholder="admin@vistaraholiday.in"
                value={settings.admin_cc_email}
                onChange={(e) => setSettings({ ...settings, admin_cc_email: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Automation Toggles */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={settings.auto_send_customer_email}
                onChange={(e) =>
                  setSettings({ ...settings, auto_send_customer_email: e.target.checked })
                }
                className="h-4 w-4 rounded text-teal-700"
              />
              Auto-Email Customer on Submit
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={settings.auto_send_manager_email}
                onChange={(e) =>
                  setSettings({ ...settings, auto_send_manager_email: e.target.checked })
                }
                className="h-4 w-4 rounded text-teal-700"
              />
              Auto-Email Service Manager on Submit
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={settings.auto_travel_reminders}
                onChange={(e) =>
                  setSettings({ ...settings, auto_travel_reminders: e.target.checked })
                }
                className="h-4 w-4 rounded text-teal-700"
              />
              Auto 1-Day-Before Travel Reminders
            </label>
          </div>

          {/* SMTP Server Settings */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                SMTP Mail Server Configuration (Gmail / Zoho / Hostinger / Custom SMTP)
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  settings.smtp_host && settings.smtp_user && settings.smtp_pass_configured
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {settings.smtp_host && settings.smtp_user && settings.smtp_pass_configured
                  ? 'SMTP Configured'
                  : 'Outbox Simulation Mode (Enter SMTP to send live)'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">SMTP Host</label>
                <input
                  placeholder="smtp.gmail.com"
                  value={settings.smtp_host}
                  onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Port</label>
                <input
                  type="number"
                  value={settings.smtp_port}
                  onChange={(e) => setSettings({ ...settings, smtp_port: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  SMTP Username
                </label>
                <input
                  placeholder="vistaraholidays0@gmail.com"
                  value={settings.smtp_user}
                  onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  App Password {settings.smtp_pass_configured ? '(Saved)' : ''}
                </label>
                <input
                  type="password"
                  placeholder={settings.smtp_pass_configured ? '•••••••• (unchanged)' : 'Enter password'}
                  value={smtpPassInput}
                  onChange={(e) => setSmtpPassInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                From Display Address
              </label>
              <input
                placeholder='"Vistara Holidays" <vistaraholidays0@gmail.com>'
                value={settings.smtp_from}
                onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:max-w-md"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleTestEmail}
              disabled={testingEmail}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Send className="h-3.5 w-3.5 text-teal-700" />
              {testingEmail ? 'Sending...' : 'Send Test Email to Manager'}
            </button>
            <button
              type="submit"
              disabled={savingSettings}
              className="rounded-xl bg-teal-700 px-6 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {savingSettings ? 'Saving...' : 'Save Email & SMTP Settings'}
            </button>
          </div>
        </form>
      )}

      {/* SECTION 3: RULES, POINTS & DATA CONTROLS */}
      {section === 'rules' && settings && (
        <form
          onSubmit={saveSettings}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Company Name
              </label>
              <input
                value={settings.company_name}
                onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Website URL
              </label>
              <input
                value={settings.website_url}
                onChange={(e) => setSettings({ ...settings, website_url: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Support Phone Numbers
              </label>
              <input
                value={settings.support_phone}
                onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-amber-950">
                Auto Points per ₹1,000 Revenue
              </label>
              <input
                type="number"
                min={0}
                value={settings.points_per_1000_inr}
                onChange={(e) =>
                  setSettings({ ...settings, points_per_1000_inr: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-amber-950">
                Minimum Points / Booking
              </label>
              <input
                type="number"
                min={0}
                value={settings.min_points_per_booking}
                onChange={(e) =>
                  setSettings({ ...settings, min_points_per_booking: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-bold"
              />
            </div>
            <div className="flex items-center pt-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-amber-950">
                <input
                  type="checkbox"
                  checked={settings.lock_salesperson_bookings}
                  onChange={(e) =>
                    setSettings({ ...settings, lock_salesperson_bookings: e.target.checked })
                  }
                  className="h-4 w-4 rounded text-teal-700"
                />
                Lock Salesperson Bookings on Submit
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export All Bookings (CSV)
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await api.runReminderSweep();
                  flash(
                    'ok',
                    `Reminder sweep checked ${res.checked_for_date}: ${res.triggered.length} new reminder(s) triggered.`
                  );
                  onGlobalRefresh();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Run 1-Day Reminder Check
              </button>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="rounded-xl bg-teal-700 px-6 py-2 text-sm font-bold text-white hover:bg-teal-800"
            >
              {savingSettings ? 'Saving...' : 'Save System Rules'}
            </button>
          </div>
        </form>
      )}

      {/* SECTION 4: PACKAGE TEMPLATES */}
      {section === 'templates' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-600">
              Salespeople can 1-click auto-fill these Vistara packages inside the Booking Form.
            </div>
            <button
              onClick={openAddTemplate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              <Plus className="h-4 w-4" />
              Add Package Template
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {templates.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                        {t.destination} · {t.duration_nights}N
                      </span>
                      <h3 className="mt-1 font-display text-sm font-bold text-slate-900">
                        {t.name}
                      </h3>
                    </div>
                    <div className="font-display text-base font-extrabold text-teal-800">
                      {formatINR(t.price_per_person)}
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-slate-600">
                    <div>Resort: <strong>{t.resort_name}</strong></div>
                    <div className="line-clamp-2 text-slate-500 mt-0.5">{t.activities}</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-2.5">
                  <button
                    onClick={() => openEditTemplate(t)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => deleteTemplate(t)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STAFF ADD/EDIT MODAL */}
      {staffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                {staffModal.mode === 'add' ? 'Create Staff Account' : `Edit ${staffModal.user?.name}`}
              </h3>
              <button
                onClick={() => setStaffModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitStaff} className="space-y-3 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
                <input
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                <input
                  type="email"
                  required
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Role</label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as UserRole })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="salesperson">Salesperson</option>
                    <option value="service_manager">Service Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {staffModal.mode === 'add' ? 'Password *' : 'New Password (leave blank to keep)'}
                </label>
                <input
                  type="password"
                  required={staffModal.mode === 'add'}
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {staffModal.mode === 'edit' && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={staffForm.is_active}
                    onChange={(e) => setStaffForm({ ...staffForm, is_active: e.target.checked })}
                    className="h-4 w-4 rounded text-teal-700"
                  />
                  Account Enabled (Allow Login)
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStaffModal(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEMPLATE ADD/EDIT MODAL */}
      {tplModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                {tplModal.mode === 'add' ? 'Add Package Template' : 'Edit Package Template'}
              </h3>
              <button
                onClick={() => setTplModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitTemplate} className="space-y-3 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Template Name *
                  </label>
                  <input
                    required
                    value={tplForm.name}
                    onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Destination *
                  </label>
                  <input
                    required
                    value={tplForm.destination}
                    onChange={(e) => setTplForm({ ...tplForm, destination: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Nights</label>
                    <input
                      type="number"
                      min={1}
                      value={tplForm.duration_nights}
                      onChange={(e) =>
                        setTplForm({ ...tplForm, duration_nights: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Price/Pax (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={tplForm.price_per_person}
                      onChange={(e) =>
                        setTplForm({ ...tplForm, price_per_person: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Resort Name
                  </label>
                  <input
                    value={tplForm.resort_name}
                    onChange={(e) => setTplForm({ ...tplForm, resort_name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Alternate Resort
                  </label>
                  <input
                    value={tplForm.alternate_resort}
                    onChange={(e) => setTplForm({ ...tplForm, alternate_resort: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Meal Plan
                  </label>
                  <input
                    value={tplForm.meal_plan}
                    onChange={(e) => setTplForm({ ...tplForm, meal_plan: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Activities
                  </label>
                  <textarea
                    rows={2}
                    value={tplForm.activities}
                    onChange={(e) => setTplForm({ ...tplForm, activities: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Sightseeing
                  </label>
                  <textarea
                    rows={2}
                    value={tplForm.sightseeing}
                    onChange={(e) => setTplForm({ ...tplForm, sightseeing: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Default Itinerary
                  </label>
                  <textarea
                    rows={4}
                    value={tplForm.itinerary}
                    onChange={(e) => setTplForm({ ...tplForm, itinerary: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTplModal(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Save Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
