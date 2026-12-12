import { useState } from 'react';
import {
  Search,
  Plus,
  FileText,
  IndianRupee,
  MessageCircle,
  Pencil,
  Trash2,
  ShieldCheck,
  Phone,
  Calendar,
  MapPin,
} from 'lucide-react';
import { Booking, BookingStatus } from '../types';
import {
  buildWhatsAppConfirmation,
  formatDate,
  formatINR,
  getStatusBadgeClass,
  openWhatsApp,
} from '../lib/format';
import { api } from '../lib/api';

interface BookingsViewProps {
  bookings: Booking[];
  onRefresh: () => void;
  onNewBooking: () => void;
  onEditBooking: (b: Booking) => void;
  onViewVoucher: (b: Booking) => void;
  onRecordPayment: (b: Booking) => void;
}

const STATUSES: Array<'All' | BookingStatus> = [
  'All',
  'Inquiry',
  'Quoted',
  'Token Paid',
  'Confirmed',
  'In Progress',
  'Completed',
  'Cancelled',
];

export function BookingsView({
  bookings,
  onRefresh,
  onNewBooking,
  onEditBooking,
  onViewVoucher,
  onRecordPayment,
}: BookingsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [destFilter, setDestFilter] = useState<string>('All');

  const filtered = bookings.filter((b) => {
    if (statusFilter !== 'All' && b.status !== statusFilter) return false;
    if (destFilter !== 'All' && b.destination !== destFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        b.booking_ref.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.package_name.toLowerCase().includes(q) ||
        b.origin_city.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleQuickStatus(b: Booking, nextStatus: BookingStatus) {
    await api.updateBookingStatus(b.id, nextStatus);
    onRefresh();
  }

  async function handleDelete(b: Booking) {
    if (!window.confirm(`Delete booking ${b.booking_ref} for ${b.customer_name}?`)) return;
    await api.deleteBooking(b.id);
    onRefresh();
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
            Bookings Management
          </h1>
          <p className="text-xs text-slate-500">
            Track reservations, hotel &amp; coordinator dispatch, token payments, and print vouchers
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
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-1 sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search Ref, Guest, Phone, City..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <select
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            <option value="All">All Destinations</option>
            <option value="Goa">Goa</option>
            <option value="Manali">Manali</option>
          </select>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {STATUSES.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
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

      {/* Mobile Card List (visible on < md) */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No bookings match your current filter.
          </div>
        ) : (
          filtered.map((b) => {
            const balance = Math.max(0, b.total_amount - b.amount_paid);
            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-teal-800">
                        {b.booking_ref}
                      </span>
                      {b.id_verified ? (
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      ) : null}
                    </div>
                    <h3 className="mt-0.5 truncate font-display text-base font-bold text-slate-900">
                      {b.customer_name}
                    </h3>
                  </div>
                  <select
                    value={b.status}
                    onChange={(e) => handleQuickStatus(b, e.target.value as BookingStatus)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold focus:outline-none ${getStatusBadgeClass(
                      b.status
                    )}`}
                  >
                    {STATUSES.filter((s) => s !== 'All').map((s) => (
                      <option key={s} value={s} className="bg-white text-slate-900">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  <div className="font-semibold text-slate-800">{b.package_name}</div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-teal-600" />
                      {formatDate(b.check_in)} → {formatDate(b.check_out)}
                    </span>
                    <span>
                      {b.adults}A{b.children ? `/${b.children}C` : ''} · {b.room_count} Rm
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <a
                      href={`tel:${b.phone}`}
                      className="inline-flex items-center gap-1 font-medium text-teal-800 underline decoration-teal-300"
                    >
                      <Phone className="h-3 w-3" />
                      {b.phone}
                    </a>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      {b.origin_city || 'India'} ({b.preferred_language})
                    </span>
                  </div>
                  <div className="text-slate-500">
                    Hotel: <strong className="text-slate-700">{b.hotel_name || 'TBA'}</strong> ·
                    Coord: <strong className="text-teal-700">{b.coordinator_name || 'TBA'}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Total</div>
                    <div className="font-bold text-slate-900">{formatINR(b.total_amount)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Paid</div>
                    <div className="font-bold text-emerald-700">{formatINR(b.amount_paid)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-slate-500">Balance</div>
                    <div className={`font-bold ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {balance > 0 ? formatINR(balance) : 'Settled'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-2.5">
                  <button
                    onClick={() => onViewVoucher(b)}
                    className="col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-teal-50 py-2 text-xs font-semibold text-teal-800"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Voucher
                  </button>
                  <button
                    onClick={() => onRecordPayment(b)}
                    className="inline-flex items-center justify-center rounded-lg bg-amber-50 py-2 text-xs font-semibold text-amber-800"
                    title="Collect Payment"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      openWhatsApp(b.whatsapp || b.phone, buildWhatsAppConfirmation(b))
                    }
                    className="inline-flex items-center justify-center rounded-lg bg-emerald-50 py-2 text-xs font-semibold text-emerald-700"
                    title="WhatsApp"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onEditBooking(b)}
                    className="inline-flex items-center justify-center rounded-lg bg-slate-100 py-2 text-xs font-semibold text-slate-700"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Bookings Table (hidden on < md) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Booking &amp; Guest</th>
                <th className="px-4 py-3.5">Package &amp; Dates</th>
                <th className="px-4 py-3.5">Hotel &amp; Coordinator</th>
                <th className="px-4 py-3.5">Payment Status</th>
                <th className="px-4 py-3.5">Stage</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                    No bookings match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const balance = Math.max(0, b.total_amount - b.amount_paid);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-teal-800">
                            {b.booking_ref}
                          </span>
                          {b.id_verified ? (
                            <span title="Govt ID Verified" className="text-emerald-600">
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-900">{b.customer_name}</div>
                        <div className="text-xs text-slate-500">
                          {b.phone} · {b.origin_city || 'India'} ({b.preferred_language})
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-slate-900">{b.package_name}</div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          {formatDate(b.check_in)} → {formatDate(b.check_out)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {b.adults} Adults{b.children ? `, ${b.children} Child` : ''} · {b.room_count}{' '}
                          Room(s)
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="text-xs font-semibold text-slate-800">
                          {b.hotel_name || 'Hotel TBA'}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">{b.transport_mode}</div>
                        <div className="mt-0.5 text-xs font-medium text-teal-700">
                          Coord: {b.coordinator_name || 'Unassigned'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-slate-900">{formatINR(b.total_amount)}</div>
                        <div className="text-xs text-emerald-700">
                          Paid: {formatINR(b.amount_paid)}
                        </div>
                        {balance > 0 ? (
                          <div className="text-xs font-semibold text-rose-600">
                            Due: {formatINR(balance)}
                          </div>
                        ) : (
                          <div className="text-[11px] font-semibold text-emerald-600">
                            Fully Settled
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <select
                          value={b.status}
                          onChange={(e) => handleQuickStatus(b, e.target.value as BookingStatus)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold focus:outline-none ${getStatusBadgeClass(
                            b.status
                          )}`}
                        >
                          {STATUSES.filter((s) => s !== 'All').map((s) => (
                            <option key={s} value={s} className="bg-white text-slate-900">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            onClick={() => onViewVoucher(b)}
                            title="View & Print Voucher"
                            className="rounded-lg p-1.5 text-teal-700 hover:bg-teal-50"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onRecordPayment(b)}
                            title="Record Payment"
                            className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-50"
                          >
                            <IndianRupee className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() =>
                              openWhatsApp(b.whatsapp || b.phone, buildWhatsAppConfirmation(b))
                            }
                            title="Send WhatsApp Update"
                            className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onEditBooking(b)}
                            title="Edit Booking"
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(b)}
                            title="Delete Booking"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
