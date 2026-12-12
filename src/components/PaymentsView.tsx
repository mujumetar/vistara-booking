import { useState } from 'react';
import { IndianRupee, Search, CreditCard } from 'lucide-react';
import type { Booking, PaymentRecord, UserRole } from '../types';
import { formatDate, formatINR } from '../lib/format';

interface PaymentsViewProps {
  payments: PaymentRecord[];
  bookings: Booking[];
  userRole: UserRole;
  onRecordPayment: (booking: Booking) => void;
}

export function PaymentsView({
  payments,
  bookings,
  userRole,
  onRecordPayment,
}: PaymentsViewProps) {
  const [methodFilter, setMethodFilter] = useState('All');
  const [search, setSearch] = useState('');
  const isPrivileged = userRole === 'admin' || userRole === 'service_manager';

  const filtered = payments.filter((p) => {
    if (methodFilter !== 'All' && p.method !== methodFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.receipt_no.toLowerCase().includes(q) ||
        p.booking_ref.toLowerCase().includes(q) ||
        p.customer_name.toLowerCase().includes(q) ||
        p.transaction_ref.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalCollected = payments.reduce((s, p) => s + p.amount, 0);

  const byMethod = ['PayU', 'UPI', 'Bank Transfer', 'Cash'].map((m) => ({
    method: m,
    amount: payments.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0),
  }));

  const pendingBookings = bookings.filter(
    (b) => b.status !== 'Cancelled' && b.balance_amount > 0
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
            Payment Tracking &amp; History
          </h1>
          <p className="text-xs text-slate-500">
            {isPrivileged
              ? 'Record additional customer payments, track advances & auto-recalculate balance amounts'
              : 'View payment history for your submitted bookings (read-only)'}
          </p>
        </div>
        <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-left ring-1 ring-emerald-200 sm:text-right">
          <div className="text-[11px] font-semibold uppercase text-emerald-700">
            Total Collected
          </div>
          <div className="font-display text-lg font-extrabold text-emerald-900">
            {formatINR(totalCollected)}
          </div>
        </div>
      </div>

      {/* Method Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {byMethod.map((item) => (
          <div
            key={item.method}
            className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{item.method}</span>
              <CreditCard className="h-3.5 w-3.5 text-teal-600" />
            </div>
            <div className="mt-1 font-display text-base font-bold text-slate-900 sm:text-lg">
              {formatINR(item.amount)}
            </div>
          </div>
        ))}
      </div>

      {/* Pending Balance Quick Collect (Service Manager & Admin only) */}
      {isPrivileged && pendingBookings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 sm:p-4">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-amber-900">
            Bookings With Balance Remaining — Click to Record Payment
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingBookings.map((b) => (
              <button
                key={b.id}
                onClick={() => onRecordPayment(b)}
                className="inline-flex max-w-full items-center gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-2xs hover:border-teal-500"
              >
                <span className="font-mono text-teal-800">{b.booking_ref}</span>
                <span className="truncate">{b.customer_name}</span>
                <span className="shrink-0 rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">
                  Due {formatINR(b.balance_amount)}
                </span>
                <IndianRupee className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search Receipt #, Booking ID, UTR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['All', 'PayU', 'UPI', 'Bank Transfer', 'Cash'].map((m) => (
            <button
              key={m}
              onClick={() => setMethodFilter(m)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                methodFilter === m
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-bold text-slate-700">{p.receipt_no}</div>
                <div className="font-semibold text-slate-900 text-sm">{p.customer_name}</div>
                <div className="font-mono text-xs text-teal-800">{p.booking_ref}</div>
              </div>
              <div className="text-right">
                <div className="font-display text-base font-extrabold text-emerald-700">
                  {formatINR(p.amount)}
                </div>
                <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {p.method}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
              <span>By {p.recorded_by}</span>
              <span>{formatDate(p.payment_date)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Receipt #</th>
                <th className="px-4 py-3">Booking &amp; Customer</th>
                <th className="px-4 py-3">Method &amp; UTR</th>
                <th className="px-4 py-3">Recorded By</th>
                <th className="px-4 py-3">Payment Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800">
                    {p.receipt_no}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-semibold text-teal-800">
                      {p.booking_ref}
                    </div>
                    <div className="text-xs text-slate-700">{p.customer_name}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {p.method}
                    </span>
                    {p.transaction_ref && (
                      <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                        {p.transaction_ref}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{p.recorded_by}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.payment_date)}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">
                    {formatINR(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
