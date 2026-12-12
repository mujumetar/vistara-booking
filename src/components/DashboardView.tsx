import {
  CalendarCheck2,
  IndianRupee,
  Users,
  TrendingUp,
  Clock,
  ArrowRight,
  PlaneLanding,
  AlertCircle,
} from 'lucide-react';
import { Booking, DashboardSummary } from '../types';
import { formatDate, formatINR, getStatusBadgeClass } from '../lib/format';

interface DashboardViewProps {
  data: DashboardSummary | null;
  onNewBooking: () => void;
  onViewVoucher: (booking: Booking) => void;
  onRecordPayment: (booking: Booking) => void;
  onNavigate: (tab: string) => void;
}

export function DashboardView({
  data,
  onNewBooking,
  onViewVoucher,
  onRecordPayment,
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

  const { stats, upcomingBookings, pendingBalanceBookings, revenueByDestination, recentActivity } =
    data;

  const kpis = [
    {
      label: 'Active Tours & Confirmed',
      value: String(stats.activeBookings),
      sub: `${stats.upcomingArrivals7d} arriving in next 7 days`,
      icon: CalendarCheck2,
      color: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Total Revenue Booked',
      value: formatINR(stats.totalRevenueBooked),
      sub: `${stats.totalBookings} total bookings`,
      icon: TrendingUp,
      color: 'bg-cyan-50 text-cyan-700',
    },
    {
      label: 'Collected Payments',
      value: formatINR(stats.totalCollected),
      sub: `${formatINR(stats.pendingBalance)} balance pending`,
      icon: IndianRupee,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Open Leads Pipeline',
      value: String(stats.openLeads),
      sub: `${stats.conversionRate}% lead conversion rate`,
      icon: Users,
      color: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-teal-900 to-cyan-900 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            Vistara Holidays Operations Desk
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold">
            Live Bookings, Dispatch &amp; Revenue Overview
          </h1>
          <p className="mt-1 text-sm text-cyan-100/80">
            Manage Goa &amp; Manali packages, Mandovi cruises, regional coordinators &amp; PayU/UPI collections.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('leads')}
            className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
          >
            View Leads ({stats.openLeads})
          </button>
          <button
            onClick={onNewBooking}
            className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400"
          >
            + New Booking
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-200"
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

      {/* Main Two-Column Operational Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Arrivals */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <PlaneLanding className="h-4 w-4 text-teal-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Upcoming Arrivals &amp; Active Departures
              </h2>
            </div>
            <button
              onClick={() => onNavigate('bookings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
            >
              All Bookings <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingBookings.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No upcoming departures scheduled.
              </div>
            ) : (
              upcomingBookings.map((b) => {
                const balance = Math.max(0, b.total_amount - b.amount_paid);
                return (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-800">
                          {b.booking_ref}
                        </span>
                        <span className="font-semibold text-slate-900 text-sm">
                          {b.customer_name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                            b.status
                          )}`}
                        >
                          {b.status}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {b.package_name} ·{' '}
                        <span className="font-medium text-slate-700">
                          {formatDate(b.check_in)}
                        </span>{' '}
                        · {b.adults + b.children} Pax · Coord:{' '}
                        <span className="font-medium text-teal-700">
                          {b.coordinator_name || 'Unassigned'}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {balance > 0 && (
                        <button
                          onClick={() => onRecordPayment(b)}
                          className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          Due {formatINR(balance)}
                        </button>
                      )}
                      <button
                        onClick={() => onViewVoucher(b)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Voucher
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Pending Collections + Destination Breakdown */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Pending Balances
                </h2>
              </div>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                {formatINR(stats.pendingBalance)}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {pendingBalanceBookings.slice(0, 4).map((b) => {
                const due = Math.max(0, b.total_amount - b.amount_paid);
                return (
                  <div key={b.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {b.customer_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.booking_ref} · Arrival {formatDate(b.check_in)}
                      </div>
                    </div>
                    <button
                      onClick={() => onRecordPayment(b)}
                      className="shrink-0 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Collect {formatINR(due)}
                    </button>
                  </div>
                );
              })}
              {pendingBalanceBookings.length === 0 && (
                <div className="p-5 text-center text-xs text-slate-500">
                  All active bookings are 100% settled!
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Revenue by Destination
            </h2>
            <div className="mt-4 space-y-3">
              {revenueByDestination.map((d) => {
                const pct =
                  stats.totalRevenueBooked > 0
                    ? Math.round((d.total / stats.totalRevenueBooked) * 100)
                    : 0;
                return (
                  <div key={d.destination}>
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-700">
                        {d.destination} ({d.count} trips)
                      </span>
                      <span className="font-bold text-slate-900">{formatINR(d.total)}</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-teal-600 to-cyan-500"
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-400" />
              <h2 className="font-display text-sm font-bold text-slate-900">Recent Activity</h2>
            </div>
            <div className="mt-3 space-y-2.5">
              {recentActivity.slice(0, 5).map((act) => (
                <div key={act.id} className="border-l-2 border-teal-500 pl-3 text-xs">
                  <div className="font-semibold text-slate-800">{act.action}</div>
                  <div className="text-slate-500">{act.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
