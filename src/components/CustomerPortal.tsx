import React, { useEffect, useState } from 'react';
import {
  Check,
  MapPin,
  Phone,
  Search,
  Sparkles,
  Calendar,
  Users,
  MessageCircle,
  Printer,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { Booking, Payment, TourPackage } from '../types';
import { api } from '../lib/api';
import {
  buildWhatsAppConfirmation,
  formatDate,
  formatINR,
  getStatusBadgeClass,
  openWhatsApp,
} from '../lib/format';
import { VistaraLogo } from './VistaraLogo';

interface CustomerPortalProps {
  initialMode?: 'packages' | 'track';
  onModeChange?: (mode: 'packages' | 'track') => void;
  onSwitchToAdmin: () => void;
}

export function CustomerPortal({
  initialMode = 'packages',
  onModeChange,
  onSwitchToAdmin,
}: CustomerPortalProps) {
  const [mode, setMode] = useState<'packages' | 'track'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  function switchMode(next: 'packages' | 'track') {
    setMode(next);
    onModeChange?.(next);
  }
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [destFilter, setDestFilter] = useState('All');
  const [selectedPkg, setSelectedPkg] = useState<TourPackage | null>(null);
  const [detailPkg, setDetailPkg] = useState<TourPackage | null>(null);

  // Booking Form State
  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    email: '',
    origin_city: 'Hyderabad',
    preferred_language: 'Telugu',
    adults: 2,
    children: 0,
    check_in: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
    discount_code: '',
    special_requests: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [bookError, setBookError] = useState('');

  // Track Booking State
  const [trackRef, setTrackRef] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [tracked, setTracked] = useState<(Booking & { payments: Payment[] }) | null>(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    api.getPublicPackages().then(setPackages).catch(() => {});
  }, []);

  const filteredPkgs = packages.filter(
    (p) => destFilter === 'All' || p.destination === destFilter
  );

  async function handlePublicBook(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPkg) return;
    setSubmitting(true);
    setBookError('');
    try {
      const booking = await api.submitPublicBooking({
        ...form,
        package_id: selectedPkg.id,
        destination: selectedPkg.destination,
        adults: Number(form.adults),
        children: Number(form.children),
      });
      setCreatedBooking(booking);
      setSelectedPkg(null);
    } catch (err) {
      setBookError(err instanceof Error ? err.message : 'Booking submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTrack(e?: React.FormEvent, overrideRef?: string, overridePhone?: string) {
    if (e) e.preventDefault();
    const ref = (overrideRef ?? trackRef).trim();
    const ph = (overridePhone ?? trackPhone).trim();
    if (!ref || !ph) return;
    setTracking(true);
    setTrackError('');
    setTracked(null);
    try {
      const res = await api.trackPublicBooking(ref, ph);
      setTracked(res);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Booking not found');
    } finally {
      setTracking(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="sm:hidden">
            <VistaraLogo compact />
          </div>
          <div className="hidden sm:block">
            <VistaraLogo />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              onClick={() => {
                switchMode('packages');
                setCreatedBooking(null);
              }}
              className={`rounded-xl px-2.5 py-2 text-xs font-semibold sm:px-3.5 sm:text-sm ${
                mode === 'packages'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Packages
            </button>
            <button
              onClick={() => switchMode('track')}
              className={`rounded-xl px-2.5 py-2 text-xs font-semibold sm:px-3.5 sm:text-sm ${
                mode === 'track'
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Track Booking
            </button>
            <button
              onClick={onSwitchToAdmin}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Staff BMS</span>
              <span className="sm:hidden">BMS</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3.5 py-5 sm:px-6 sm:py-8">
        {mode === 'packages' && (
          <div className="space-y-6 sm:space-y-8">
            {/* Hero */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-900 via-cyan-900 to-slate-900 p-5 text-white shadow-lg sm:rounded-3xl sm:p-8">
              <div className="max-w-2xl space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30 sm:text-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  Official Online Booking Portal · vistaraholiday.in
                </div>
                <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-4xl">
                  Curated Goa &amp; Manali Holiday Packages
                </h1>
                <p className="text-sm text-cyan-100/90 sm:text-base">
                  Luxury Mandovi dinner cruises, adventure boat parties, Hyderabad AC sleeper &amp;
                  Delhi Volvo tours with dedicated Telugu, Tamil, Hindi &amp; English coordinators.
                </p>
                <div className="flex flex-wrap gap-3 pt-2 text-xs font-medium text-cyan-100">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-amber-400" /> +91 97056 76863
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-amber-400" /> +91 77290 31603
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-amber-400" /> Calangute-Baga Road, Goa
                  </span>
                </div>
              </div>
            </div>

            {/* Confirmation Banner after booking */}
            {createdBooking && (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 shadow-xs">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Booking Request Submitted!
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                      Reference ID: <span className="font-mono text-teal-800">{createdBooking.booking_ref}</span>
                    </h2>
                    <p className="mt-1 text-sm text-slate-700">
                      Thank you <strong>{createdBooking.customer_name}</strong>! Your request for{' '}
                      <strong>{createdBooking.package_name}</strong> ({formatDate(createdBooking.check_in)}) is
                      saved. Total estimate: <strong>{formatINR(createdBooking.total_amount)}</strong> (Token advance{' '}
                      {formatINR(createdBooking.token_required)}).
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        openWhatsApp('919705676863', buildWhatsAppConfirmation(createdBooking))
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Confirm on WhatsApp
                    </button>
                    <button
                      onClick={() => {
                        setMode('track');
                        setTrackRef(createdBooking.booking_ref);
                        setTrackPhone(createdBooking.phone);
                        handleTrack(undefined, createdBooking.booking_ref, createdBooking.phone);
                      }}
                      className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      Track Booking Status
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {['All', 'Goa', 'Manali'].map((dest) => (
                  <button
                    key={dest}
                    onClick={() => setDestFilter(dest)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                      destFilter === dest
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {dest === 'All' ? 'All Destinations' : `${dest} Packages`}
                  </button>
                ))}
              </div>
              <div className="text-xs font-medium text-slate-500">
                Use promo code <span className="font-mono font-bold text-amber-700">VH1500</span> for ₹1,500 off eligible packages
              </div>
            </div>

            {/* Package Cards */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredPkgs.map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="relative h-48 bg-slate-200">
                      {pkg.image_url && (
                        <img
                          src={pkg.image_url}
                          alt={pkg.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
                      <div className="absolute left-3 top-3 flex gap-1.5">
                        <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-900">
                          {pkg.destination}
                        </span>
                        <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                          {pkg.duration_nights}N / {pkg.duration_days}D
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <h3 className="font-display text-lg font-bold leading-snug">{pkg.name}</h3>
                        <p className="text-xs text-cyan-200">{pkg.hotel_tier}</p>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                        <div>
                          <span className="font-display text-2xl font-extrabold text-teal-800">
                            {formatINR(pkg.price_per_person)}
                          </span>
                          <span className="text-xs text-slate-500"> / person</span>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                          Min {pkg.min_pax} Pax
                        </span>
                      </div>

                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {pkg.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t border-slate-100 bg-slate-50 p-4">
                    <button
                      onClick={() => setDetailPkg(pkg)}
                      className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Itinerary
                    </button>
                    <button
                      onClick={() => {
                        setSelectedPkg(pkg);
                        setForm((prev) => ({ ...prev, adults: Math.max(prev.adults, pkg.min_pax) }));
                      }}
                      className="flex-1 rounded-xl bg-teal-700 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TRACK BOOKING VIEW */}
        {mode === 'track' && (
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="no-print rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Track Your Vistara Holidays Booking
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter your Booking Reference ID and registered phone number to view live dispatch,
                coordinator contact, itinerary &amp; payment receipts.
              </p>

              <form onSubmit={handleTrack} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Booking Ref (e.g. VH-2026-1001)"
                  value={trackRef}
                  onChange={(e) => setTrackRef(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-teal-600 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Phone (e.g. 9000123498)"
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={tracking}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  <Search className="h-4 w-4" />
                  {tracking ? 'Checking...' : 'Check Status'}
                </button>
              </form>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Demo lookup:</span>
                <button
                  type="button"
                  onClick={() => {
                    setTrackRef('VH-2026-1001');
                    setTrackPhone('9000123498');
                    handleTrack(undefined, 'VH-2026-1001', '9000123498');
                  }}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-semibold text-teal-800 hover:bg-slate-200"
                >
                  VH-2026-1001 · +91 90001 23498
                </button>
              </div>

              {trackError && (
                <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {trackError}
                </div>
              )}
            </div>

            {tracked && (
              <div className="print-container rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <div className="font-mono text-xs font-bold text-teal-800">
                      {tracked.booking_ref}
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {tracked.package_name}
                    </h3>
                    <div className="mt-1 text-xs text-slate-600">
                      Guest: <strong>{tracked.customer_name}</strong> · {tracked.adults} Adults
                      {tracked.children ? `, ${tracked.children} Children` : ''} ·{' '}
                      {formatDate(tracked.check_in)} to {formatDate(tracked.check_out)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusBadgeClass(
                        tracked.status
                      )}`}
                    >
                      {tracked.status}
                    </span>
                    <button
                      onClick={() => window.print()}
                      className="no-print inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print Voucher
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  <div className="rounded-xl bg-slate-50 p-4 space-y-1">
                    <div className="text-xs font-bold uppercase text-slate-500">
                      Stay &amp; Coordinator
                    </div>
                    <div className="font-semibold text-slate-900">
                      {tracked.hotel_name || 'Resort Assignment in Progress'}
                    </div>
                    <div className="text-xs text-slate-600">Meal Plan: {tracked.meal_plan}</div>
                    <div className="text-xs text-slate-600">
                      Coordinator:{' '}
                      <strong className="text-teal-800">
                        {tracked.coordinator_name || 'Assigned 24h before arrival'}
                      </strong>
                    </div>
                    {tracked.transport_details && (
                      <div className="text-xs text-slate-600">
                        Transit: {tracked.transport_details}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4 space-y-1">
                    <div className="text-xs font-bold uppercase text-slate-500">
                      Payment Summary
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Total Package:</span>
                      <strong>{formatINR(tracked.total_amount)}</strong>
                    </div>
                    <div className="flex justify-between text-xs text-emerald-700">
                      <span>Amount Paid:</span>
                      <strong>{formatINR(tracked.amount_paid)}</strong>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-rose-600 pt-1 border-t border-slate-200">
                      <span>Balance Due:</span>
                      <span>{formatINR(Math.max(0, tracked.total_amount - tracked.amount_paid))}</span>
                    </div>
                  </div>
                </div>

                {tracked.itinerary?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Your Trip Itinerary
                    </h4>
                    {tracked.itinerary.map((d) => (
                      <div key={d.day} className="rounded-xl border border-slate-200 p-3 text-xs">
                        <div className="font-bold text-teal-900">
                          Day {d.day}: {d.title}
                        </div>
                        <p className="mt-1 text-slate-600">{d.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-slate-500 border-t border-slate-200 pt-3">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Need changes? WhatsApp Vistara Holidays Support at +91 97056 76863 or +91 77290 31603.
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Package Itinerary Detail Modal */}
      {detailPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-bold uppercase text-teal-700">
                  {detailPkg.destination} · {detailPkg.duration_nights}N/{detailPkg.duration_days}D
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">{detailPkg.name}</h3>
              </div>
              <button
                onClick={() => setDetailPkg(null)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase text-slate-500">Day-Wise Plan</h4>
              {detailPkg.default_itinerary.map((d) => (
                <div key={d.day} className="rounded-xl border border-slate-200 p-3 text-xs">
                  <div className="font-bold text-slate-900">
                    Day {d.day} — {d.title}
                  </div>
                  <p className="mt-1 text-slate-600">{d.description}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-emerald-50/70 p-3">
                <div className="font-bold text-emerald-900 mb-1">Inclusions</div>
                <ul className="space-y-1 text-emerald-800">
                  {detailPkg.inclusions.map((inc, i) => (
                    <li key={i}>• {inc}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-rose-50/60 p-3">
                <div className="font-bold text-rose-900 mb-1">Exclusions</div>
                <ul className="space-y-1 text-rose-800">
                  {detailPkg.exclusions.map((exc, i) => (
                    <li key={i}>• {exc}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  const pkg = detailPkg;
                  setDetailPkg(null);
                  setSelectedPkg(pkg);
                  setForm((prev) => ({ ...prev, adults: Math.max(prev.adults, pkg.min_pax) }));
                }}
                className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
              >
                Book This Package ({formatINR(detailPkg.price_per_person)}/pax)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Public Booking Request Modal */}
      {selectedPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="border-b border-slate-200 pb-3">
              <div className="text-xs font-bold uppercase text-teal-700">Instant Trip Request</div>
              <h3 className="font-display text-lg font-bold text-slate-900">{selectedPkg.name}</h3>
              <div className="text-xs text-slate-500">
                {formatINR(selectedPkg.price_per_person)} / person · Token advance{' '}
                {formatINR(selectedPkg.token_per_person)} / person
              </div>
            </div>

            <form onSubmit={handlePublicBook} className="mt-4 space-y-3">
              {bookError && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {bookError}
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    placeholder="+91 98..."
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Departure City
                  </label>
                  <input
                    value={form.origin_city}
                    onChange={(e) => setForm({ ...form, origin_city: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Coordinator Language
                  </label>
                  <select
                    value={form.preferred_language}
                    onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Telugu">Telugu</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Hindi">Hindi</option>
                    <option value="English">English</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Check-in Date *
                    </span>
                  </label>
                  <input
                    type="date"
                    required
                    value={form.check_in}
                    onChange={(e) => setForm({ ...form, check_in: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" /> Adults
                      </span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.adults}
                      onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Children
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.children}
                      onChange={(e) => setForm({ ...form, children: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Promo Code (Optional — try VH1500)
                </label>
                <input
                  value={form.discount_code}
                  onChange={(e) => setForm({ ...form, discount_code: e.target.value })}
                  placeholder="VH1500"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Special Requests / Pickup Preference
                </label>
                <textarea
                  rows={2}
                  value={form.special_requests}
                  onChange={(e) => setForm({ ...form, special_requests: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-xl bg-teal-50 p-3 text-xs text-teal-950 flex items-center justify-between">
                <span>Estimated Total ({form.adults} Adults):</span>
                <span className="font-display text-base font-extrabold">
                  {formatINR(
                    Math.max(
                      0,
                      Math.round((form.adults + form.children * 0.5) * selectedPkg.price_per_person) -
                        (form.discount_code.trim().toUpperCase() === 'VH1500' ? 1500 : 0)
                    )
                  )}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPkg(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Booking Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
