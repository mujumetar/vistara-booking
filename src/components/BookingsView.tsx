import { useState } from 'react';
import {
  Search,
  Plus,
  Lock,
  Pencil,
  Eye,
  IndianRupee,
  Calendar,
  MapPin,
  Phone,
  Trash2,
} from 'lucide-react';
import type { Booking, BookingStatus, UserRole } from '../types';
import { formatDate, formatINR, getStatusBadgeClass } from '../lib/format';
import { api } from '../lib/api';

interface BookingsViewProps {
  bookings: Booking[];
  userRole: UserRole;
  onRefresh: () => void;
  onNewBooking: () => void;
  onOpenBooking: (b: Booking) => void;
  onRecordPayment: (b: Booking) => void;
}

const STATUSES: Array<'All' | BookingStatus> = [
  'All',
  'Pending',
  'Confirmed',
  'Payment Pending',
  'Completed',
  'Cancelled',
];

export function BookingsView({
  bookings,
  userRole,
  onRefresh,
  onNewBooking,
  onOpenBooking,
  onRecordPayment,
}: BookingsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [salespersonFilter, setSalespersonFilter] = useState<string>('All');
  const isPrivileged = userRole === 'admin' || userRole === 'service_manager';

  const salespeopleNames = Array.from(
    new Set(bookings.map((b) => b.salesperson_name).filter(Boolean))
  );

  const filtered = bookings.filter((b) => {
    if (statusFilter !== 'All' && b.status !== statusFilter) return false;
    if (isPrivileged && salespersonFilter !== 'All' && b.salesperson_name !== salespersonFilter)
      return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        b.booking_ref.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        b.resort_name.toLowerCase().includes(q) ||
        b.salesperson_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleStatusChange(b: Booking, next: BookingStatus) {
    await api.updateBookingStatus(b.id, next);
    onRefresh();
  }

  async function handleDelete(b: Booking) {
    if (!window.confirm(`Delete booking ${b.booking_ref}?`)) return;
    await api.deleteBooking(b.id);
    onRefresh();
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
            {isPrivileged ? 'Centralized Bookings Management' : 'My Submitted Bookings'}
          </h1>
          <p className="text-xs text-slate-500">
            {isPrivileged
              ? 'Full Service Manager & Admin access: edit details, update status, track payments & internal margins'
              : 'Your submitted bookings are permanently locked in read-only mode. Contact Service Manager/Admin for changes.'}
          </p>
        </div>
        <button
          onClick={onNewBooking}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-800 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          New Booking
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-1 sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search Booking ID, Customer, Phone, Resort..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          {isPrivileged && salespeopleNames.length > 0 && (
            <select
              value={salespersonFilter}
              onChange={(e) => setSalespersonFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
            >
              <option value="All">All Salespeople</option>
              {salespeopleNames.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {STATUSES.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No bookings found.
          </div>
        ) : (
          filtered.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-teal-800">
                      {b.booking_ref}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      <Lock className="h-2.5 w-2.5" /> Locked
                    </span>
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-bold text-slate-900">
                    {b.customer_name}
                  </h3>
                </div>
                {isPrivileged ? (
                  <select
                    value={b.status}
                    onChange={(e) => handleStatusChange(b, e.target.value as BookingStatus)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                      b.status
                    )}`}
                  >
                    {STATUSES.filter((s) => s !== 'All').map((s) => (
                      <option key={s} value={s} className="bg-white text-slate-900">
                        {s}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                      b.status
                    )}`}
                  >
                    {b.status}
                  </span>
                )}
              </div>

              <div className="space-y-1 text-xs text-slate-600">
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    {b.destination}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-teal-600" />
                    Travel {formatDate(b.travel_date)}
                  </span>
                </div>
                <div>
                  Resort: <strong className="text-slate-800">{b.resort_name || 'TBA'}</strong> ·{' '}
                  {b.passengers_count} Pax
                </div>
                <a
                  href={`tel:${b.phone}`}
                  className="inline-flex items-center gap-1 font-medium text-teal-800"
                >
                  <Phone className="h-3 w-3" /> {b.phone}
                </a>
                {isPrivileged && (
                  <div className="text-[11px] text-slate-500">
                    Salesperson: <strong>{b.salesperson_name}</strong> · Points: {b.points ?? 0}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Total</div>
                  <div className="font-bold text-slate-900">{formatINR(b.total_amount)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Advance</div>
                  <div className="font-bold text-emerald-700">{formatINR(b.advance_paid)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Balance</div>
                  <div className="font-bold text-rose-600">{formatINR(b.balance_amount)}</div>
                </div>
              </div>

              <div className="flex gap-2 border-t border-slate-100 pt-2.5">
                <button
                  onClick={() => onOpenBooking(b)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
                >
                  {isPrivileged ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {isPrivileged ? 'View / Edit' : 'View Read-Only'}
                </button>
                {isPrivileged && (
                  <button
                    onClick={() => onRecordPayment(b)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    Pay
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Booking ID &amp; Customer</th>
                <th className="px-4 py-3.5">Travel &amp; Resort</th>
                <th className="px-4 py-3.5">Package &amp; Payment</th>
                {isPrivileged && <th className="px-4 py-3.5">Internal &amp; Salesperson</th>}
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={isPrivileged ? 6 : 5}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No bookings match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-teal-800">
                          {b.booking_ref}
                        </span>
                        <span title="Submitted Booking Locked">
                          <Lock className="h-3 w-3 text-slate-400" />
                        </span>
                      </div>
                      <div className="mt-0.5 font-semibold text-slate-900">{b.customer_name}</div>
                      <div className="text-xs text-slate-500">
                        {b.phone} · {b.email}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs">
                      <div className="font-semibold text-slate-900">
                        {b.destination} · {formatDate(b.travel_date)}
                      </div>
                      <div className="text-slate-600">
                        {formatDate(b.check_in)} → {formatDate(b.check_out)}
                      </div>
                      <div className="mt-0.5 text-slate-500">{b.resort_name || 'Resort TBA'}</div>
                    </td>

                    <td className="px-4 py-3.5 align-top text-xs">
                      <div className="font-bold text-slate-900">
                        {formatINR(b.total_amount)} ({b.passengers_count} Pax)
                      </div>
                      <div className="text-emerald-700">Paid: {formatINR(b.advance_paid)}</div>
                      <div className="font-semibold text-rose-600">
                        Balance: {formatINR(b.balance_amount)}
                      </div>
                    </td>

                    {isPrivileged && (
                      <td className="px-4 py-3.5 align-top text-xs">
                        <div className="font-semibold text-slate-800">{b.salesperson_name}</div>
                        <div className="text-slate-500">
                          Early Check-in: <strong>{b.early_checkin_paid || 'No'}</strong>
                        </div>
                        <div className="text-slate-500">
                          Travel: {formatINR(b.travel_charges)} · Svc: {formatINR(b.service_charge)} ·{' '}
                          <span className="font-semibold text-amber-700">{b.points ?? 0} pts</span>
                        </div>
                      </td>
                    )}

                    <td className="px-4 py-3.5 align-top">
                      {isPrivileged ? (
                        <select
                          value={b.status}
                          onChange={(e) => handleStatusChange(b, e.target.value as BookingStatus)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                            b.status
                          )}`}
                        >
                          {STATUSES.filter((s) => s !== 'All').map((s) => (
                            <option key={s} value={s} className="bg-white text-slate-900">
                              {s}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                            b.status
                          )}`}
                        >
                          {b.status}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onOpenBooking(b)}
                          title={isPrivileged ? 'Edit Booking' : 'View Read-Only'}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {isPrivileged ? (
                            <>
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" /> View
                            </>
                          )}
                        </button>
                        {isPrivileged && (
                          <button
                            onClick={() => onRecordPayment(b)}
                            title="Add Payment"
                            className="rounded-lg bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100"
                          >
                            <IndianRupee className="h-4 w-4" />
                          </button>
                        )}
                        {userRole === 'admin' && (
                          <button
                            onClick={() => handleDelete(b)}
                            title="Delete Booking"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
