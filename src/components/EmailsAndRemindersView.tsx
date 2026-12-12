import React, { useEffect, useState } from 'react';
import { Mail, BellRing, CheckCircle2, RefreshCw, ShieldCheck, Eye, History } from 'lucide-react';
import type { BookingAuditEntry, EmailDispatchLog, TravelReminderNotification } from '../types';
import { api } from '../lib/api';
import { formatDate, formatINR } from '../lib/format';

export function EmailsAndRemindersView() {
  const [subTab, setSubTab] = useState<'reminders' | 'emails' | 'audit'>('reminders');
  const [reminders, setReminders] = useState<TravelReminderNotification[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailDispatchLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<BookingAuditEntry[]>([]);
  const [managerEmail, setManagerEmail] = useState('manager@vistaraholiday.in');
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [previewEmail, setPreviewEmail] = useState<EmailDispatchLog | null>(null);
  const [savingEmail, setSavingEmail] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  async function load() {
    const [rem, em, aud] = await Promise.all([
      api.getReminders(),
      api.getEmails(),
      api.getAuditLogs(),
    ]);
    setReminders(rem);
    setEmailLogs(em.logs);
    setAuditLogs(aud);
    setManagerEmail(em.settings.service_manager_email);
    setSmtpConfigured(em.smtp_configured);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function handleSaveEmail(e: React.FormEvent) {
    e.preventDefault();
    setSavingEmail(true);
    try {
      await api.updateSettings({ service_manager_email: managerEmail });
      await load();
    } finally {
      setSavingEmail(false);
    }
  }

  async function handleManualSweep() {
    setSweeping(true);
    try {
      await api.runReminderSweep();
      await load();
    } finally {
      setSweeping(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
            Automated Emails &amp; 1-Day Travel Reminders
          </h1>
          <p className="text-xs text-slate-500">
            Inspect separated Customer vs Service Manager emails and tomorrow&apos;s travel notifications
          </p>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setSubTab('reminders')}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              subTab === 'reminders' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Travel Reminders ({reminders.length})
          </button>
          <button
            onClick={() => setSubTab('emails')}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              subTab === 'emails' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Email Dispatch Log ({emailLogs.length})
          </button>
          <button
            onClick={() => setSubTab('audit')}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              subTab === 'audit' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Activity Audit Log ({auditLogs.length})
          </button>
        </div>
      </div>

      {/* Service Manager Email Config & SMTP Status */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            SMTP Email Delivery:{' '}
            <span className={smtpConfigured ? 'text-emerald-700' : 'text-amber-700'}>
              {smtpConfigured
                ? 'Live SMTP Active'
                : 'Outbox Preview Mode (set SMTP_HOST, SMTP_USER, SMTP_PASS env vars for live inbox delivery)'}
            </span>
          </div>
        </div>
        <form onSubmit={handleSaveEmail} className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">Service Manager Email:</label>
          <input
            type="email"
            required
            value={managerEmail}
            onChange={(e) => setManagerEmail(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
          />
          <button
            type="submit"
            disabled={savingEmail}
            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            {savingEmail ? 'Saving...' : 'Save'}
          </button>
        </form>
      </div>

      {subTab === 'reminders' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-600">
              Reminders automatically fire 1 day prior to every non-cancelled booking&apos;s travel date (via daily Cron &amp; server scheduler).
            </div>
            <button
              onClick={handleManualSweep}
              disabled={sweeping}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${sweeping ? 'animate-spin' : ''}`} />
              Check Tomorrow Now
            </button>
          </div>

          {reminders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No active bookings scheduled for tomorrow yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-teal-800">
                      <BellRing className="h-4 w-4 text-amber-500" />
                      {rem.booking_ref} · {rem.destination}
                    </span>
                    {rem.is_read ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Read
                      </span>
                    ) : (
                      <button
                        onClick={async () => {
                          await api.markReminderRead(rem.id);
                          load();
                        }}
                        className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>

                  <div className="text-sm font-bold text-slate-900">
                    {rem.customer_name} · {rem.phone}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>Travel Date: <strong>{formatDate(rem.travel_date)}</strong></div>
                    <div>Check-in/out: {formatDate(rem.check_in)} → {formatDate(rem.check_out)}</div>
                    <div>Resort: <strong>{rem.resort_name}</strong></div>
                    <div>Salesperson: <strong>{rem.salesperson_name}</strong></div>
                    <div>Pickup: {rem.pickup_location} ({rem.pickup_time})</div>
                    <div>Drop: {rem.drop_location} ({rem.drop_time})</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 space-y-1">
                    <div><strong>Activities:</strong> {rem.activities || '—'}</div>
                    <div><strong>Sightseeing:</strong> {rem.sightseeing || '—'}</div>
                    {rem.itinerary && (
                      <div className="whitespace-pre-line"><strong>Itinerary:</strong> {rem.itinerary}</div>
                    )}
                    {rem.internal_remarks && (
                      <div className="text-amber-900">
                        <strong>Internal Remarks:</strong> {rem.internal_remarks}
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 text-xs font-semibold">
                    <span className="text-emerald-700">Advance Paid: {formatINR(rem.advance_paid)}</span>
                    <span className="text-rose-600">Balance Due: {formatINR(rem.balance_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'emails' && (
        <div className="space-y-3">
          {emailLogs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Submit a new booking to inspect the separated Customer Confirmation Email and Service Manager Internal Email here.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {emailLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          log.recipient_role === 'customer'
                            ? 'bg-cyan-50 text-cyan-800'
                            : 'bg-amber-50 text-amber-900'
                        }`}
                      >
                        {log.email_type.replace(/_/g, ' ')}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {log.delivery_status}
                      </span>
                    </div>
                    <div className="mt-2 font-semibold text-slate-900 text-sm">{log.subject}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      To: <strong>{log.recipient_email}</strong> · {log.sent_at}
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                    <span className="text-[11px] text-slate-500 truncate pr-2">{log.delivery_note}</span>
                    <button
                      onClick={() => setPreviewEmail(log)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview HTML
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'audit' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 flex items-center gap-2">
            <History className="h-4 w-4 text-amber-600" />
            <h2 className="font-display text-sm font-bold text-slate-900">
              Complete Modification Activity Log (All Bookings)
            </h2>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No modifications recorded yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="flex flex-col justify-between gap-1 px-5 py-3 text-xs sm:flex-row sm:items-center">
                  <div>
                    <span className="font-mono font-bold text-teal-800">{log.booking_ref}</span> ·{' '}
                    <strong className="text-slate-900">{log.field_label}</strong>:{' '}
                    <span className="text-rose-600 line-through">{log.previous_value}</span> →{' '}
                    <span className="font-semibold text-emerald-700">{log.new_value}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {log.changed_by} ({log.changed_by_role}) · {log.changed_at}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {previewEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Mail className="h-4 w-4 text-teal-600" />
                {previewEmail.subject}
              </div>
              <button
                onClick={() => setPreviewEmail(null)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
            <div
              className="p-4 sm:p-6"
              dangerouslySetInnerHTML={{ __html: previewEmail.html_body }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
