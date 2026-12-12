import {
  CalendarCheck2,
  IndianRupee,
  Award,
  CheckCircle2,
  XCircle,
  BellRing,
  History,
  Plus,
  Lock,
  TrendingUp,
  Settings,
} from 'lucide-react';
import type { Booking, DashboardResponse, UserAccount } from '../types';
import { formatDate, formatINR, getStatusBadgeClass } from '../lib/format';
import { api } from '../lib/api';

interface DashboardViewProps {
  user: UserAccount;
  data: DashboardResponse | null;
  onNewBooking: () => void;
  onOpenBooking: (b: Booking) => void;
  onRecordPayment: (b: Booking) => void;
  onRefresh: () => void;
  onNavigate: (tab: string) => void;
}

export function DashboardView({
  user,
  data,
  onNewBooking,
  onOpenBooking,
  onRecordPayment,
  onRefresh,
  onNavigate,
}: DashboardViewProps) {
  if (!data) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  const {
    summary,
    monthlyPerformance,
    salespersonLeaderboard,
    tomorrowReminders,
    recentBookings,
    recentAuditLogs,
  } = data;

  const isPrivileged = user.role === 'admin' || user.role === 'service_manager';

  async function markRead(id: number) {
    await api.markReminderRead(id);
    onRefresh();
  }

  const kpis = [
    {
      label: isPrivileged ? 'Total Bookings' : 'My Bookings Created',
      value: String(summary.totalBookings),
      sub: `${summary.pendingBookings} Pending / Payment Pending`,
      icon: CalendarCheck2,
      color: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Confirmed & Completed',
      value: String(summary.confirmedBookings),
      sub: `${summary.cancelledBookings} Cancelled`,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: isPrivileged ? 'Total Booking Revenue' : 'My Booking Revenue',
      value: formatINR(summary.totalRevenue),
      sub: `Collected ${formatINR(summary.totalCollected)} · Due ${formatINR(summary.totalBalance)}`,
      icon: IndianRupee,
      color: 'bg-cyan-50 text-cyan-700',
    },
    {
      label: isPrivileged ? 'Total Team Points' : 'My Points Earned',
      value: `${summary.totalPoints} pts`,
      sub: isPrivileged
        ? `Service Charges: ${formatINR(summary.totalServiceCharges || 0)}`
        : `${summary.cancelledBookings} Cancelled bookings`,
      icon: Award,
      color: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-teal-900 to-cyan-900 p-5 text-white shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            {user.role === 'salesperson'
              ? 'Salesperson Workspace · Personal Performance'
              : user.role === 'service_manager'
              ? 'Service Manager Dispatch & Operations'
              : 'Admin Executive Control Center'}
          </div>
          <h1 className="mt-1 font-display text-xl font-bold sm:text-2xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-xs text-cyan-100/80 sm:text-sm">
            {user.role === 'salesperson'
              ? 'Submit bookings once — customer & service manager emails fire automatically and records lock safely.'
              : 'Manage all bookings, internal charges, payments, modification audit logs & 1-day-before travel alerts.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.role === 'admin' && (
            <button
              onClick={() => onNavigate('settings')}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Settings className="h-4 w-4" />
              Admin Controls
            </button>
          )}
          <button
            onClick={onNewBooking}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            New Booking
          </button>
        </div>
      </div>

      {/* 1-Day-Before Automatic Travel Reminders Banner (Service Manager & Admin) */}
      {isPrivileged && tomorrowReminders.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-amber-500 p-2 text-slate-950">
                <BellRing className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-extrabold text-amber-950 sm:text-base">
                  Tomorrow&apos;s Travel Reminders ({tomorrowReminders.length})
                </h2>
                <p className="text-xs text-amber-800">
                  Automatically triggered 1 day before travel date (active non-cancelled bookings)
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('emails')}
              className="rounded-xl bg-amber-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-950"
            >
              View All Reminders &amp; Emails
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {tomorrowReminders.slice(0, 4).map((rem) => (
              <div
                key={rem.id}
                className="rounded-xl border border-amber-200 bg-white p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-teal-800">
                    {rem.booking_ref} · {rem.destination}
                  </span>
                  {!rem.is_read ? (
                    <button
                      onClick={() => markRead(rem.id)}
                      className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
                    >
                      Mark Read
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-emerald-700">✓ Acknowledged</span>
                  )}
                </div>
                <div className="font-bold text-slate-900 text-sm">
                  {rem.customer_name} ({rem.phone})
                </div>
                <div className="text-slate-600">
                  Resort: <strong>{rem.resort_name}</strong> · Travel: {formatDate(rem.travel_date)}
                </div>
                <div className="text-slate-600">
                  Check-in / Check-out: {formatDate(rem.check_in)} → {formatDate(rem.check_out)}
                </div>
                <div className="text-slate-600">
                  Pickup: {rem.pickup_location} ({rem.pickup_time}) · Drop: {rem.drop_location} ({rem.drop_time})
                </div>
                <div className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-700 space-y-0.5">
                  <div><strong>Activities:</strong> {rem.activities || '—'}</div>
                  <div><strong>Sightseeing:</strong> {rem.sightseeing || '—'}</div>
                  {rem.itinerary && (
                    <div className="line-clamp-2"><strong>Itinerary:</strong> {rem.itinerary}</div>
                  )}
                  {rem.internal_remarks && (
                    <div className="text-amber-900"><strong>Internal Remarks:</strong> {rem.internal_remarks}</div>
                  )}
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <span>
                    Paid: <strong className="text-emerald-700">{formatINR(rem.advance_paid)}</strong> ·
                    Balance: <strong className="text-rose-600">{formatINR(rem.balance_amount)}</strong>
                  </span>
                  <span className="text-slate-500">By {rem.salesperson_name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-500">{k.label}</div>
                  <div className="mt-1.5 font-display text-2xl font-extrabold text-slate-900">
                    {k.value}
                  </div>
                </div>
                <div className={`rounded-xl p-2.5 ${k.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-xs font-medium text-slate-500">{k.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Bookings */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              {isPrivileged ? 'Recent Bookings (All Salespeople)' : 'My Submitted Bookings'}
            </h2>
            <button
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900"
            >
              View All →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentBookings.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No bookings yet. Click &ldquo;+ New Booking&rdquo; to submit your first booking.
              </div>
            ) : (
              recentBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-800">
                        {b.booking_ref}
                      </span>
                      <span className="font-semibold text-slate-900 text-sm">{b.customer_name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                          b.status
                        )}`}
                      >
                        {b.status}
                      </span>
                      {user.role === 'salesperson' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500">
                          <Lock className="h-3 w-3" /> Read-Only
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {b.destination} · Travel {formatDate(b.travel_date)} · {b.passengers_count} Pax
                      {isPrivileged ? ` · By ${b.salesperson_name}` : ` · +${b.points ?? 0} pts`}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {isPrivileged && b.balance_amount > 0 && (
                      <button
                        onClick={() => onRecordPayment(b)}
                        className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        Due {formatINR(b.balance_amount)}
                      </button>
                    )}
                    <button
                      onClick={() => onOpenBooking(b)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {isPrivileged ? 'Manage' : 'View'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Monthly Performance + Audit Log */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-teal-600" />
              <h2 className="font-display text-sm font-bold text-slate-900">
                Monthly Booking Performance
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              {monthlyPerformance.length === 0 ? (
                <div className="text-xs text-slate-500">No monthly data yet.</div>
              ) : (
                monthlyPerformance.map((m) => (
                  <div key={m.month} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{m.month}</span>
                      <span>{formatINR(m.revenue)}</span>
                    </div>
                    <div className="mt-1 flex justify-between text-slate-500">
                      <span>{m.count} Booking(s)</span>
                      <span className="font-semibold text-amber-700">{m.points} pts</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {isPrivileged && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-amber-600" />
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Recent Modification Audit Log
                </h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {recentAuditLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="border-l-2 border-amber-500 pl-3 text-xs">
                    <div className="font-semibold text-slate-800">
                      {log.booking_ref} · {log.field_label}
                    </div>
                    <div className="text-slate-600">
                      {log.previous_value} → <strong>{log.new_value}</strong>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {log.changed_by} · {log.changed_at}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Admin / Service Manager Salesperson Performance Table */}
      {isPrivileged && salespersonLeaderboard && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Salesperson Performance Summary
            </h2>
            {user.role === 'admin' && (
              <button
                onClick={() => onNavigate('settings')}
                className="text-xs font-semibold text-teal-700 hover:text-teal-900"
              >
                Manage Accounts &amp; Controls →
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Salesperson</th>
                  <th className="px-4 py-3 text-center">Total</th>
                  <th className="px-4 py-3 text-center">Confirmed</th>
                  <th className="px-4 py-3 text-center">Cancelled</th>
                  <th className="px-4 py-3 text-right">Revenue</th>
                  <th className="px-4 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salespersonLeaderboard.map((sp) => (
                  <tr key={sp.user_id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{sp.name}</div>
                      <div className="text-[11px] text-slate-500">{sp.email}</div>
                      {sp.monthly?.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {sp.monthly.map((m) => (
                            <span
                              key={m.month}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                            >
                              {m.month}: {m.count} · {formatINR(m.revenue)}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-bold">{sp.total_bookings}</td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-700">
                      {sp.confirmed_bookings}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-rose-600">
                      {sp.cancelled_bookings > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <XCircle className="h-3.5 w-3.5" /> {sp.cancelled_bookings}
                        </span>
                      ) : (
                        0
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatINR(sp.total_revenue)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-amber-700">
                      {sp.total_points} pts
                    </td>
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
