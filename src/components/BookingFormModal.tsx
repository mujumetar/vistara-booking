import React, { useEffect, useMemo, useState } from 'react';
import { X, Lock, ShieldAlert, History, Receipt, Sparkles, CheckCircle2 } from 'lucide-react';
import type {
  Booking,
  BookingAuditEntry,
  BookingStatus,
  PackageTemplate,
  PaymentRecord,
  UserRole,
} from '../types';
import { formatDate, formatINR, getStatusBadgeClass } from '../lib/format';
import { api } from '../lib/api';

interface BookingFormModalProps {
  booking: Booking | null; // null = create new
  userRole: UserRole;
  templates: PackageTemplate[];
  onClose: () => void;
  onCreatedWithEmails: (result: {
    bookingRef: string;
    emails: Array<{ email_type: string; recipient_email: string; delivery_status: string }>;
  }) => void;
  onSaved: () => void;
}

export function BookingFormModal({
  booking,
  userRole,
  templates,
  onClose,
  onCreatedWithEmails,
  onSaved,
}: BookingFormModalProps) {
  const isNew = !booking;
  const isPrivileged = userRole === 'admin' || userRole === 'service_manager';
  const isReadOnly = !isNew && !isPrivileged; // Salesperson submitted bookings are permanently read-only!

  const today = new Date().toISOString().slice(0, 10);
  const in7Days = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const in10Days = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

  // A. Customer Details (1-5)
  const [customerName, setCustomerName] = useState(booking?.customer_name ?? '');
  const [phone, setPhone] = useState(booking?.phone ?? '');
  const [alternatePhone, setAlternatePhone] = useState(booking?.alternate_phone ?? '');
  const [email, setEmail] = useState(booking?.email ?? '');
  const [customerLocation, setCustomerLocation] = useState(booking?.customer_location ?? '');

  // B. Travel Details (6-13)
  const [destination, setDestination] = useState(booking?.destination ?? 'Goa');
  const [travelDate, setTravelDate] = useState(booking?.travel_date ?? in7Days);
  const [checkIn, setCheckIn] = useState(booking?.check_in ?? in7Days);
  const [checkOut, setCheckOut] = useState(booking?.check_out ?? in10Days);
  const [pickupLocation, setPickupLocation] = useState(booking?.pickup_location ?? '');
  const [pickupTime, setPickupTime] = useState(booking?.pickup_time ?? '08:00 AM');
  const [dropLocation, setDropLocation] = useState(booking?.drop_location ?? '');
  const [dropTime, setDropTime] = useState(booking?.drop_time ?? '05:00 PM');

  // C. Accommodation Details (14-17)
  const [resortName, setResortName] = useState(booking?.resort_name ?? '');
  const [alternateResort, setAlternateResort] = useState(booking?.alternate_resort ?? '');
  const [mealPlan, setMealPlan] = useState(booking?.meal_plan ?? 'MAP (Breakfast & Dinner)');
  const [earlyCheckinPaid, setEarlyCheckinPaid] = useState<'Yes' | 'No'>(
    booking?.early_checkin_paid ?? 'No'
  );

  // D. Package Details (18-24)
  const [activities, setActivities] = useState(booking?.activities ?? '');
  const [sightseeing, setSightseeing] = useState(booking?.sightseeing ?? '');
  const [itinerary, setItinerary] = useState(booking?.itinerary ?? '');
  const [passengersCount, setPassengersCount] = useState(booking?.passengers_count ?? 2);
  const [pricePerPerson, setPricePerPerson] = useState(booking?.package_price_per_person ?? 5555);
  const [advancePaid, setAdvancePaid] = useState(booking?.advance_paid ?? 0);

  // E. Internal Info (25-29 — Service Manager & Admin only)
  const [travelCharges, setTravelCharges] = useState(booking?.travel_charges ?? 0);
  const [perPersonTravelCharges, setPerPersonTravelCharges] = useState(
    booking?.per_person_travel_charges ?? 0
  );
  const [internalRemarks, setInternalRemarks] = useState(booking?.internal_remarks ?? '');
  const [serviceCharge, setServiceCharge] = useState(booking?.service_charge ?? 0);
  const [points, setPoints] = useState(booking?.points ?? 25);
  const [status, setStatus] = useState<BookingStatus>(booking?.status ?? 'Pending');

  const [paymentHistory, setPaymentHistory] = useState<PaymentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<BookingAuditEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (booking) {
      api
        .getBooking(booking.id)
        .then((res) => {
          setPaymentHistory(res.payments || []);
          setAuditLogs(res.auditLogs || []);
        })
        .catch(() => {});
    }
  }, [booking]);

  const totalAmount = useMemo(
    () => Math.round(Math.max(1, Number(passengersCount || 1)) * Math.max(0, Number(pricePerPerson || 0))),
    [passengersCount, pricePerPerson]
  );
  const balanceAmount = useMemo(
    () => Math.max(0, totalAmount - Math.max(0, Number(advancePaid || 0))),
    [totalAmount, advancePaid]
  );

  function applyTemplate(tplId: string) {
    const tpl = templates.find((t) => t.id === Number(tplId));
    if (!tpl) return;
    setDestination(tpl.destination);
    setPricePerPerson(tpl.price_per_person);
    setResortName(tpl.resort_name);
    setAlternateResort(tpl.alternate_resort);
    setMealPlan(tpl.meal_plan);
    setActivities(tpl.activities);
    setSightseeing(tpl.sightseeing);
    setItinerary(tpl.itinerary);
    if (checkIn) {
      const d = new Date(`${checkIn}T00:00:00`);
      d.setDate(d.getDate() + tpl.duration_nights);
      setCheckOut(d.toISOString().slice(0, 10));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isReadOnly) return;
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        customer_name: customerName,
        phone,
        alternate_phone: alternatePhone,
        email,
        customer_location: customerLocation,
        destination,
        travel_date: travelDate,
        check_in: checkIn,
        check_out: checkOut,
        pickup_location: pickupLocation,
        pickup_time: pickupTime,
        drop_location: dropLocation,
        drop_time: dropTime,
        resort_name: resortName,
        alternate_resort: alternateResort,
        meal_plan: mealPlan,
        activities,
        sightseeing,
        itinerary,
        passengers_count: Number(passengersCount),
        package_price_per_person: Number(pricePerPerson),
        advance_paid: Number(advancePaid),
      };

      if (isPrivileged) {
        payload.status = status;
        payload.early_checkin_paid = earlyCheckinPaid;
        payload.travel_charges = Number(travelCharges);
        payload.per_person_travel_charges = Number(perPersonTravelCharges);
        payload.internal_remarks = internalRemarks;
        payload.service_charge = Number(serviceCharge);
        payload.points = Number(points);
      }

      if (isNew) {
        const res = await api.createBooking(payload);
        onCreatedWithEmails({
          bookingRef: res.booking.booking_ref,
          emails: res.emails_triggered,
        });
      } else if (booking) {
        await api.updateBooking(booking.id, payload);
        onSaved();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save booking');
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/65 p-2 backdrop-blur-sm sm:p-4">
      <div className="my-2 w-full max-w-5xl rounded-2xl bg-white shadow-2xl sm:my-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isNew
                  ? 'Submit New Customer Booking'
                  : `Booking ${booking.booking_ref} — ${booking.customer_name}`}
              </h2>
              {!isNew && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getStatusBadgeClass(
                    booking.status
                  )}`}
                >
                  {booking.status}
                </span>
              )}
              {!isNew && booking.is_locked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  <Lock className="h-3 w-3 text-amber-600" />
                  Locked Record
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {isNew
                ? 'On submission, booking locks permanently and automated emails are sent to both Customer and Service Manager.'
                : isReadOnly
                ? `Submitted on ${formatDate(booking.created_at)} · Read-only for Salesperson. Contact Service Manager or Admin for changes.`
                : `Salesperson: ${booking.salesperson_name} · All edits are logged with before/after values.`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Read-Only Banner for Salespeople */}
        {isReadOnly && (
          <div className="mx-4 mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:mx-6">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <strong>Official Locked Record:</strong> Submitted bookings cannot be edited or
              deleted by salespeople. Contact the <strong>Service Manager</strong> or{' '}
              <strong>Admin</strong> if any details need modification.
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:p-6">
          {error && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Quick Package Template Fill (New Booking only) */}
          {isNew && templates.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-900">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Quick Auto-Fill from Vistara Package Template (Optional):
              </div>
              <select
                defaultValue=""
                onChange={(e) => applyTemplate(e.target.value)}
                className="rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="">-- Choose Goa / Manali Template --</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {formatINR(t.price_per_person)}/pax
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* A. Customer Details */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">
              A. Customer Details
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  1. Customer Name *
                </label>
                <input
                  required
                  disabled={isReadOnly}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  2. Phone Number *
                </label>
                <input
                  required
                  disabled={isReadOnly}
                  placeholder="+91 98..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  3. Alternate Phone Number
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="Optional"
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  4. Email ID * (Receives Confirmation)
                </label>
                <input
                  type="email"
                  required
                  disabled={isReadOnly}
                  placeholder="customer@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  5. Customer Location
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="e.g. Hyderabad, Telangana"
                  value={customerLocation}
                  onChange={(e) => setCustomerLocation(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          {/* B. Travel Details */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">
              B. Travel Details
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  6. Destination / Location *
                </label>
                <input
                  required
                  disabled={isReadOnly}
                  placeholder="Goa / Manali"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  7. Travel Date * (Triggers 1-Day Reminder)
                </label>
                <input
                  type="date"
                  required
                  disabled={isReadOnly}
                  min={isNew ? today : undefined}
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  8. Check-in Date *
                </label>
                <input
                  type="date"
                  required
                  disabled={isReadOnly}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  9. Check-out Date *
                </label>
                <input
                  type="date"
                  required
                  disabled={isReadOnly}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  10. Pickup Location
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="Airport / Railway / Bus Stand"
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  11. Pickup Time
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="06:30 AM"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  12. Drop Location
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="Airport / Station"
                  value={dropLocation}
                  onChange={(e) => setDropLocation(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  13. Drop Time
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="04:30 PM"
                  value={dropTime}
                  onChange={(e) => setDropTime(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          {/* C. Accommodation Details */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">
              C. Accommodation Details
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  14. Resort Name
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="e.g. Sea Breeze Calangute Resort"
                  value={resortName}
                  onChange={(e) => setResortName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  15. Alternate Resort
                </label>
                <input
                  disabled={isReadOnly}
                  placeholder="Backup resort"
                  value={alternateResort}
                  onChange={(e) => setAlternateResort(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  16. Meal Plan
                </label>
                <select
                  disabled={isReadOnly}
                  value={mealPlan}
                  onChange={(e) => setMealPlan(e.target.value)}
                  className={inputCls}
                >
                  <option value="MAP (Breakfast & Dinner)">MAP (Breakfast &amp; Dinner)</option>
                  <option value="MAP (Breakfast & Dinner) + Cruise Meals">
                    MAP (Breakfast &amp; Dinner) + Cruise Meals
                  </option>
                  <option value="CP (Breakfast Only)">CP (Breakfast Only)</option>
                  <option value="EP (Room Only)">EP (Room Only)</option>
                  <option value="AP (All Meals)">AP (All Meals)</option>
                </select>
              </div>
              {isPrivileged && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-800">
                    17. Early Check-in Paid (Manager Only)
                  </label>
                  <select
                    value={earlyCheckinPaid}
                    onChange={(e) => setEarlyCheckinPaid(e.target.value as 'Yes' | 'No')}
                    className="w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
              )}
            </div>
          </section>

          {/* D. Package Details & Auto Calculations */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">
              D. Package Details &amp; Automatic Pricing
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  18. Activities
                </label>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  placeholder="Dinner Cruise, Boat Party, Water Sports..."
                  value={activities}
                  onChange={(e) => setActivities(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  19. Sightseeing
                </label>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  placeholder="North Goa / South Goa / Solang Valley..."
                  value={sightseeing}
                  onChange={(e) => setSightseeing(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  20. Itinerary
                </label>
                <textarea
                  rows={4}
                  disabled={isReadOnly}
                  placeholder="Day 1: ...&#10;Day 2: ..."
                  value={itinerary}
                  onChange={(e) => setItinerary(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Passengers *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  disabled={isReadOnly}
                  value={passengersCount}
                  onChange={(e) => setPassengersCount(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  21. Price / Person (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  disabled={isReadOnly}
                  value={pricePerPerson}
                  onChange={(e) => setPricePerPerson(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  22. Total Amount (Auto)
                </label>
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-extrabold text-slate-900">
                  {formatINR(totalAmount)}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  23. Advance Paid (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={isReadOnly}
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(Number(e.target.value))}
                  className={inputCls}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  24. Balance (Auto)
                </label>
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-extrabold text-rose-700">
                  {formatINR(balanceAmount)}
                </div>
              </div>
            </div>
          </section>

          {/* E. Internal Information — Strictly Service Manager & Admin Only */}
          {isPrivileged && (
            <section className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  E. Internal Information (Confidential — Service Manager &amp; Admin Only)
                </h3>
                <div>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as BookingStatus)}
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                  >
                    <option value="Pending">Status: Pending</option>
                    <option value="Confirmed">Status: Confirmed</option>
                    <option value="Payment Pending">Status: Payment Pending</option>
                    <option value="Completed">Status: Completed</option>
                    <option value="Cancelled">Status: Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-amber-950">
                    25. Travel Charges (Bus/Train/Flight ₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={travelCharges}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTravelCharges(val);
                      if (passengersCount > 0) {
                        setPerPersonTravelCharges(Math.round(val / passengersCount));
                      }
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-amber-950">
                    26. Per Person Travel Charges (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={perPersonTravelCharges}
                    onChange={(e) => setPerPersonTravelCharges(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-amber-950">
                    28. Service Charge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={serviceCharge}
                    onChange={(e) => setServiceCharge(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-amber-950">
                    29. Salesperson Points
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="mb-1 block text-xs font-semibold text-amber-950">
                    27. Internal Remarks
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Driver contact, early check-in payment note, vendor confirmation..."
                    value={internalRemarks}
                    onChange={(e) => setInternalRemarks(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            </section>
          )}

          {/* Payment History & Audit Log (Existing Booking) */}
          {!isNew && (paymentHistory.length > 0 || (isPrivileged && auditLogs.length > 0)) && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {paymentHistory.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-600">
                    <Receipt className="h-3.5 w-3.5 text-teal-600" />
                    Payment History
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    {paymentHistory.map((p) => (
                      <div key={p.id} className="flex justify-between border-b border-slate-100 pb-1 last:border-0">
                        <div>
                          <span className="font-mono font-semibold">{p.receipt_no}</span> ·{' '}
                          {formatDate(p.payment_date)} ({p.method})
                        </div>
                        <span className="font-bold text-emerald-700">{formatINR(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isPrivileged && auditLogs.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-600">
                    <History className="h-3.5 w-3.5 text-amber-600" />
                    Modification Activity Log
                  </h4>
                  <div className="max-h-40 space-y-2 overflow-y-auto text-xs">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="border-l-2 border-amber-500 pl-2.5">
                        <div className="font-semibold text-slate-800">
                          {log.field_label}: <span className="text-rose-600 line-through">{log.previous_value}</span> →{' '}
                          <span className="text-emerald-700">{log.new_value}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          By {log.changed_by} · {log.changed_at}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-200 pt-4 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {isReadOnly ? 'Close' : 'Cancel'}
            </button>
            {!isReadOnly && (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving
                  ? 'Saving & Sending Emails...'
                  : isNew
                  ? 'Submit & Lock Booking'
                  : 'Save Changes (Audit Logged)'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
