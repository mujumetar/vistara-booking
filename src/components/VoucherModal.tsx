import { X, Printer, MessageCircle, CheckCircle2, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Booking, Payment } from '../types';
import {
  buildWhatsAppConfirmation,
  formatDate,
  formatINR,
  getStatusBadgeClass,
  openWhatsApp,
} from '../lib/format';
import { VistaraLogo } from './VistaraLogo';

interface VoucherModalProps {
  booking: Booking & { payments?: Payment[] };
  onClose: () => void;
}

export function VoucherModal({ booking, onClose }: VoucherModalProps) {
  const balanceDue = Math.max(0, booking.total_amount - booking.amount_paid);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-2 backdrop-blur-sm sm:p-4">
      <div className="print-container my-2 w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl sm:my-6">
        {/* Action Bar (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <span>Travel Confirmation Voucher &amp; Statement</span>
            <span className="rounded-md bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
              {booking.booking_ref}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openWhatsApp(booking.whatsapp || booking.phone, buildWhatsAppConfirmation(booking))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Share on WhatsApp
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Body */}
        <div className="space-y-5 p-4 sm:space-y-6 sm:p-8">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
            <div>
              <VistaraLogo />
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" />
                  Calangute-Baga Road, Goa, India
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-teal-600" />
                  +91 97056 76863 / +91 77290 31603
                </span>
                <span>vistaraholidays0@gmail.com</span>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Booking Reference
              </div>
              <div className="font-mono text-2xl font-bold text-teal-800">{booking.booking_ref}</div>
              <span
                className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                  booking.status
                )}`}
              >
                {booking.status}
              </span>
            </div>
          </div>

          {/* Guest & Trip Info Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Guest &amp; Party Details
              </h4>
              <div className="mt-2 space-y-1 text-sm">
                <div className="font-bold text-slate-900 text-base">{booking.customer_name}</div>
                <div className="text-slate-600">
                  Phone / WhatsApp: <span className="font-medium text-slate-800">{booking.phone}</span>
                </div>
                {booking.email && (
                  <div className="text-slate-600">
                    Email: <span className="font-medium text-slate-800">{booking.email}</span>
                  </div>
                )}
                <div className="text-slate-600">
                  Origin: <span className="font-medium text-slate-800">{booking.origin_city || 'India'}</span> ·
                  Language: <span className="font-medium text-slate-800">{booking.preferred_language}</span>
                </div>
                <div className="text-slate-600">
                  Travellers:{' '}
                  <span className="font-semibold text-slate-900">
                    {booking.adults} Adults{booking.children ? `, ${booking.children} Children` : ''}
                  </span>{' '}
                  · {booking.room_count} Room(s)
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Accommodation &amp; Dispatch
              </h4>
              <div className="mt-2 space-y-1 text-sm">
                <div className="font-bold text-teal-900 text-base">{booking.package_name}</div>
                <div className="text-slate-600">
                  Check-in: <span className="font-semibold text-slate-900">{formatDate(booking.check_in)}</span> ·
                  Check-out: <span className="font-semibold text-slate-900">{formatDate(booking.check_out)}</span>
                </div>
                <div className="text-slate-600">
                  Hotel / Resort: <span className="font-medium text-slate-800">{booking.hotel_name || 'TBA'}</span> ({booking.meal_plan})
                </div>
                <div className="text-slate-600">
                  Transport: <span className="font-medium text-slate-800">{booking.transport_mode}</span>
                </div>
                {booking.transport_details && (
                  <div className="text-xs text-slate-500">{booking.transport_details}</div>
                )}
                <div className="text-slate-600">
                  Tour Coordinator:{' '}
                  <span className="font-semibold text-teal-700">
                    {booking.coordinator_name || 'Assigned prior to arrival'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Cruise / Boat / Special Notes */}
          {(booking.cruise_slot || booking.boat_party_slot || booking.special_requests) && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm sm:grid-cols-2">
              {booking.cruise_slot && (
                <div>
                  <span className="text-xs font-semibold uppercase text-amber-800">Dinner Cruise Slot:</span>
                  <div className="font-medium text-slate-900">{booking.cruise_slot}</div>
                </div>
              )}
              {booking.boat_party_slot && (
                <div>
                  <span className="text-xs font-semibold uppercase text-amber-800">Boat Party / Water Sports:</span>
                  <div className="font-medium text-slate-900">{booking.boat_party_slot}</div>
                </div>
              )}
              {booking.special_requests && (
                <div className="sm:col-span-2">
                  <span className="text-xs font-semibold uppercase text-amber-800">Notes &amp; Special Requests:</span>
                  <div className="text-slate-800">{booking.special_requests}</div>
                </div>
              )}
            </div>
          )}

          {/* Day-by-Day Itinerary */}
          {booking.itinerary && booking.itinerary.length > 0 && (
            <div>
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Confirmed Day-Wise Itinerary
              </h4>
              <div className="space-y-2.5">
                {booking.itinerary.map((item) => (
                  <div
                    key={item.day}
                    className="flex gap-3 rounded-xl border border-slate-200 p-3.5"
                  >
                    <div className="flex h-8 w-14 shrink-0 items-center justify-center rounded-lg bg-teal-50 font-display text-xs font-bold text-teal-800">
                      DAY {item.day}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-slate-900 text-sm">{item.title}</div>
                        {item.meals && (
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            Meals: {item.meals}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Financial Summary */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white">
              Payment &amp; Billing Summary
            </div>
            <div className="p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  Base Package ({booking.adults} Adults
                  {booking.children ? ` + ${booking.children} Children` : ''} × {formatINR(booking.base_price_per_pax)})
                </span>
                <span className="font-medium text-slate-900">
                  {formatINR(
                    Math.round((booking.adults + booking.children * 0.5) * booking.base_price_per_pax)
                  )}
                </span>
              </div>
              {booking.addons?.map((a, idx) => (
                <div key={idx} className="flex justify-between text-slate-600">
                  <span>Add-on: {a.name}</span>
                  <span className="font-medium text-slate-900">+ {formatINR(a.price)}</span>
                </div>
              ))}
              {booking.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo / Discount {booking.discount_code ? `(${booking.discount_code})` : ''}</span>
                  <span className="font-medium">- {formatINR(booking.discount_amount)}</span>
                </div>
              )}
              {booking.gst_percent > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST ({booking.gst_percent}%)</span>
                  <span className="font-medium text-slate-900">Included in total</span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-bold text-slate-900">
                <span>Total Package Value</span>
                <span>{formatINR(booking.total_amount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Amount Paid</span>
                <span>{formatINR(booking.amount_paid)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-rose-600">
                <span>Balance Due (Payable before Check-in / Arrival)</span>
                <span>{formatINR(balanceDue)}</span>
              </div>
            </div>
          </div>

          {/* Payment History if any */}
          {booking.payments && booking.payments.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Transaction Receipts
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Receipt #</th>
                      <th className="px-3 py-2 font-semibold">Type</th>
                      <th className="px-3 py-2 font-semibold">Method</th>
                      <th className="px-3 py-2 font-semibold">Date</th>
                      <th className="px-3 py-2 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {booking.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-3 py-2 font-mono font-medium">{p.receipt_no}</td>
                        <td className="px-3 py-2">{p.payment_type}</td>
                        <td className="px-3 py-2">{p.method}</td>
                        <td className="px-3 py-2">{formatDate(p.paid_at)}</td>
                        <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                          {formatINR(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Terms Footer */}
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              <span>
                Carry original Govt. Photo ID (Aadhaar/Passport/DL) at check-in. Standard check-in 12:00 PM / check-out 11:00 AM.
              </span>
            </div>
            <div className="flex items-center gap-1 font-medium text-teal-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Vistara Holidays Authorised Voucher
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
