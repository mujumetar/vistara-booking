import React, { useMemo, useState } from 'react';
import { X, Plus, Trash2, Sparkles, CalendarDays } from 'lucide-react';
import {
  Booking,
  BookingAddon,
  BookingStatus,
  Coordinator,
  ItineraryDay,
  TourPackage,
  Vendor,
} from '../types';
import { formatINR } from '../lib/format';
import { api } from '../lib/api';

interface BookingModalProps {
  booking: Booking | null;
  packages: TourPackage[];
  vendors: Vendor[];
  coordinators: Coordinator[];
  onClose: () => void;
  onSaved: () => void;
}

const PRESET_ADDONS: BookingAddon[] = [
  { name: 'Scuba Diving + Grande Island', price: 1600 },
  { name: 'Dudhsagar Falls Jeep Safari', price: 1800 },
  { name: 'Poolside Candlelight Dinner Setup', price: 1500 },
  { name: 'Atal Tunnel & Sissu Snow Cab', price: 3500 },
  { name: 'Two-Wheeler Rental (3 Days)', price: 1200 },
];

export function BookingModal({
  booking,
  packages,
  vendors,
  coordinators,
  onClose,
  onSaved,
}: BookingModalProps) {
  const isEdit = Boolean(booking);
  const hotels = vendors.filter((v) => v.type === 'Hotel');

  const defaultCheckIn = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const defaultCheckOut = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

  const [packageId, setPackageId] = useState<number | ''>(booking?.package_id ?? packages[0]?.id ?? '');
  const [packageName, setPackageName] = useState(
    booking?.package_name ?? packages[0]?.name ?? 'Custom Holiday Package'
  );
  const [destination, setDestination] = useState(
    booking?.destination ?? packages[0]?.destination ?? 'Goa'
  );
  const [customerName, setCustomerName] = useState(booking?.customer_name ?? '');
  const [phone, setPhone] = useState(booking?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(booking?.whatsapp ?? '');
  const [email, setEmail] = useState(booking?.email ?? '');
  const [originCity, setOriginCity] = useState(booking?.origin_city ?? 'Hyderabad');
  const [preferredLanguage, setPreferredLanguage] = useState(booking?.preferred_language ?? 'Telugu');

  const [adults, setAdults] = useState(booking?.adults ?? 2);
  const [children, setChildren] = useState(booking?.children ?? 0);
  const [checkIn, setCheckIn] = useState(booking?.check_in ?? defaultCheckIn);
  const [checkOut, setCheckOut] = useState(booking?.check_out ?? defaultCheckOut);
  const [roomCount, setRoomCount] = useState(booking?.room_count ?? 1);

  const [hotelId, setHotelId] = useState<number | ''>(booking?.hotel_id ?? hotels[0]?.id ?? '');
  const [hotelName, setHotelName] = useState(booking?.hotel_name ?? hotels[0]?.name ?? '');
  const [mealPlan, setMealPlan] = useState(booking?.meal_plan ?? 'MAP (Breakfast & Dinner)');
  const [transportMode, setTransportMode] = useState(
    booking?.transport_mode ?? 'Airport/Station Pickup & Drop'
  );
  const [transportDetails, setTransportDetails] = useState(booking?.transport_details ?? '');
  const [coordinatorId, setCoordinatorId] = useState<number | ''>(
    booking?.coordinator_id ?? coordinators[0]?.id ?? ''
  );
  const [coordinatorName, setCoordinatorName] = useState(
    booking?.coordinator_name ?? coordinators[0]?.name ?? ''
  );
  const [cruiseSlot, setCruiseSlot] = useState(
    booking?.cruise_slot ?? 'Day 1 · 8:30 PM Mandovi Royale Jetty'
  );
  const [boatPartySlot, setBoatPartySlot] = useState(
    booking?.boat_party_slot ?? 'Day 2 · 10:30 AM Britona Adventure Boat'
  );

  const [basePrice, setBasePrice] = useState(
    booking?.base_price_per_pax ?? packages[0]?.price_per_person ?? 5555
  );
  const [addons, setAddons] = useState<BookingAddon[]>(booking?.addons ?? []);
  const [customAddonName, setCustomAddonName] = useState('');
  const [customAddonPrice, setCustomAddonPrice] = useState(1000);
  const [discountCode, setDiscountCode] = useState(booking?.discount_code ?? '');
  const [discountAmount, setDiscountAmount] = useState(booking?.discount_amount ?? 0);
  const [gstPercent, setGstPercent] = useState(booking?.gst_percent ?? 0);
  const [initialPaid, setInitialPaid] = useState(booking?.amount_paid ?? 0);
  const [initialMethod, setInitialMethod] = useState<'UPI' | 'PayU' | 'Bank Transfer' | 'Cash'>('UPI');
  const [status, setStatus] = useState<BookingStatus>(booking?.status ?? 'Confirmed');
  const [idVerified, setIdVerified] = useState(Boolean(booking?.id_verified));
  const [specialRequests, setSpecialRequests] = useState(booking?.special_requests ?? '');
  const [itinerary, setItinerary] = useState<ItineraryDay[]>(
    booking?.itinerary ?? packages[0]?.default_itinerary ?? []
  );
  const [showItineraryEditor, setShowItineraryEditor] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function handlePackageChange(val: string) {
    if (!val) {
      setPackageId('');
      return;
    }
    const id = Number(val);
    const pkg = packages.find((p) => p.id === id);
    setPackageId(id);
    if (pkg) {
      setPackageName(pkg.name);
      setDestination(pkg.destination);
      setBasePrice(pkg.price_per_person);
      setItinerary(pkg.default_itinerary || []);
      if (checkIn) {
        const d = new Date(`${checkIn}T00:00:00`);
        d.setDate(d.getDate() + pkg.duration_nights);
        setCheckOut(d.toISOString().slice(0, 10));
      }
      if (pkg.destination === 'Manali') {
        const manaliHotel = hotels.find((h) => h.location.toLowerCase().includes('manali'));
        if (manaliHotel) {
          setHotelId(manaliHotel.id);
          setHotelName(manaliHotel.name);
        }
        setTransportMode('Delhi–Manali–Delhi AC Volvo');
        setCruiseSlot('N/A');
        setBoatPartySlot('N/A');
      } else {
        setTransportMode(
          pkg.code === 'HYD-GOA-CPL'
            ? 'HYD-GOA-HYD AC Sleeper Bus'
            : pkg.code === 'GOA-CPL-2W'
            ? 'Airport Pickup + 3-Day Two-Wheeler'
            : 'Airport/Station Pickup & Drop'
        );
      }
    }
  }

  function handleCheckInChange(newDate: string) {
    setCheckIn(newDate);
    const pkg = packages.find((p) => p.id === packageId);
    if (pkg && newDate) {
      const d = new Date(`${newDate}T00:00:00`);
      d.setDate(d.getDate() + pkg.duration_nights);
      setCheckOut(d.toISOString().slice(0, 10));
    }
  }

  const pricing = useMemo(() => {
    const billablePax = Math.max(1, Number(adults) + Number(children) * 0.5);
    const baseTotal = Math.round(billablePax * Number(basePrice || 0));
    const addonsTotal = addons.reduce((s, a) => s + Number(a.price || 0), 0);
    const subtotal = Math.max(0, baseTotal + addonsTotal - Number(discountAmount || 0));
    const gst = Math.round(subtotal * (Number(gstPercent || 0) / 100));
    const totalAmount = subtotal + gst;
    const pkg = packages.find((p) => p.id === packageId);
    const tokenPerPax = pkg ? pkg.token_per_person : 2500;
    const tokenRequired = Math.min(totalAmount, (Number(adults) + Number(children)) * tokenPerPax);
    return { baseTotal, addonsTotal, gst, totalAmount, tokenRequired };
  }, [adults, children, basePrice, addons, discountAmount, gstPercent, packageId, packages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        package_id: packageId || null,
        package_name: packageName,
        destination,
        customer_name: customerName,
        phone,
        whatsapp: whatsapp || phone,
        email,
        origin_city: originCity,
        preferred_language: preferredLanguage,
        adults: Number(adults),
        children: Number(children),
        check_in: checkIn,
        check_out: checkOut,
        room_count: Number(roomCount),
        hotel_id: hotelId || null,
        hotel_name: hotelName,
        meal_plan: mealPlan,
        transport_mode: transportMode,
        transport_details: transportDetails,
        coordinator_id: coordinatorId || null,
        coordinator_name: coordinatorName,
        cruise_slot: cruiseSlot,
        boat_party_slot: boatPartySlot,
        base_price_per_pax: Number(basePrice),
        addons,
        discount_code: discountCode,
        discount_amount: Number(discountAmount),
        gst_percent: Number(gstPercent),
        token_required: pricing.tokenRequired,
        status,
        id_verified: idVerified,
        special_requests: specialRequests,
        itinerary,
        ...(!isEdit
          ? {
              amount_paid: Number(initialPaid || 0),
              initial_payment_method: initialMethod,
            }
          : {}),
      };

      if (isEdit && booking) {
        await api.updateBooking(booking.id, payload);
      } else {
        await api.createBooking(payload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save booking');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-2 backdrop-blur-sm sm:p-4">
      <div className="my-2 w-full max-w-5xl rounded-2xl bg-white shadow-2xl sm:my-6">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {isEdit ? `Edit Booking · ${booking?.booking_ref}` : 'Create New Travel Booking'}
            </h2>
            <p className="text-xs text-slate-500">
              Configure guest details, package pricing, hotel/coordinator dispatch &amp; itinerary
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:space-y-6 sm:p-6">
          {error && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Section 1: Package & Dates */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Select Vistara Package
              </label>
              <select
                value={packageId}
                onChange={(e) => handlePackageChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium focus:border-teal-600 focus:outline-none"
              >
                <option value="">-- Custom Package --</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.duration_nights}N/{p.duration_days}D · {formatINR(p.price_per_person)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Destination</label>
              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="Goa">Goa</option>
                <option value="Manali">Manali</option>
                <option value="Kerala">Kerala</option>
                <option value="Araku">Araku / Vizag</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BookingStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold focus:border-teal-600 focus:outline-none"
              >
                <option value="Inquiry">Inquiry</option>
                <option value="Quoted">Quoted</option>
                <option value="Token Paid">Token Paid</option>
                <option value="Confirmed">Confirmed</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Display Package Title
              </label>
              <input
                type="text"
                required
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Check-in Date</label>
              <input
                type="date"
                required
                value={checkIn}
                onChange={(e) => handleCheckInChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Check-out Date</label>
              <input
                type="date"
                required
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 2: Guest Information */}
          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Primary Guest &amp; Group Details
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Guest / Group Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Karthik Reddy & Group"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="+91 98480..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">WhatsApp</label>
                <input
                  type="text"
                  placeholder="Same as phone if blank"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  placeholder="guest@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Origin City</label>
                <input
                  type="text"
                  placeholder="Hyderabad / Delhi / Chennai"
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Coordinator Language
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="Telugu">Telugu</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Hindi">Hindi</option>
                  <option value="English">English</option>
                  <option value="Kannada">Kannada</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Adults</label>
                  <input
                    type="number"
                    min={1}
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Child</label>
                  <input
                    type="number"
                    min={0}
                    value={children}
                    onChange={(e) => setChildren(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Rooms</label>
                  <input
                    type="number"
                    min={1}
                    value={roomCount}
                    onChange={(e) => setRoomCount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={idVerified}
                    onChange={(e) => setIdVerified(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  Govt ID / DL Verified
                </label>
              </div>
            </div>
          </div>

          {/* Section 3: Hotel, Transport & Coordinator Dispatch */}
          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Hotel, Transport &amp; Tour Coordinator Dispatch
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Partner Hotel / Resort
                </label>
                <select
                  value={hotelId}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : '';
                    setHotelId(id);
                    const found = hotels.find((h) => h.id === id);
                    if (found) setHotelName(found.name);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="">-- Custom / TBA --</option>
                  {hotels.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.location})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Meal Plan</label>
                <select
                  value={mealPlan}
                  onChange={(e) => setMealPlan(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="MAP (Breakfast & Dinner)">MAP (Breakfast &amp; Dinner)</option>
                  <option value="CP (Breakfast Only)">CP (Breakfast Only)</option>
                  <option value="EP (Room Only) + Cruise/Boat Meals">
                    EP (Room Only) + Cruise/Boat Meals
                  </option>
                  <option value="AP (All Meals)">AP (All Meals)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Assigned Tour Coordinator
                </label>
                <select
                  value={coordinatorId}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : '';
                    setCoordinatorId(id);
                    const found = coordinators.find((c) => c.id === id);
                    if (found) setCoordinatorName(found.name);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  <option value="">-- Assign Later --</option>
                  {coordinators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.languages})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Transport Mode
                </label>
                <input
                  type="text"
                  value={transportMode}
                  onChange={(e) => setTransportMode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Bus PNR / Train / Flight / Pickup Vehicle Details
                </label>
                <input
                  type="text"
                  placeholder="e.g. Volvo #DL1PC-9021 Seats 5-8 or 12779 Goa Exp + Ertiga"
                  value={transportDetails}
                  onChange={(e) => setTransportDetails(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Dinner Cruise Slot
                </label>
                <input
                  type="text"
                  value={cruiseSlot}
                  onChange={(e) => setCruiseSlot(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Boat Party / Water Sports Slot
                </label>
                <input
                  type="text"
                  value={boatPartySlot}
                  onChange={(e) => setBoatPartySlot(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Special Requests / Notes
                </label>
                <input
                  type="text"
                  placeholder="Anniversary decor, veg food, early check-in..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Pricing, Add-ons & Promo */}
          <div className="grid grid-cols-1 gap-5 rounded-xl border border-teal-200 bg-teal-50/40 p-4 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-teal-900">
                  Pricing &amp; Activity Add-Ons
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_ADDONS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setAddons([...addons, { ...preset }])}
                      className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-white px-2.5 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-100"
                    >
                      <Plus className="h-3 w-3" />
                      {preset.name} ({formatINR(preset.price)})
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Rate / Person (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={basePrice}
                    onChange={(e) => setBasePrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Coupon Code
                  </label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      placeholder="VH1500"
                      value={discountCode}
                      onChange={(e) => setDiscountCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm uppercase focus:border-teal-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountCode('VH1500');
                        setDiscountAmount(1500);
                      }}
                      title="Apply ₹1,500 Vistara Promotional Voucher"
                      className="rounded-lg bg-amber-100 px-2 text-xs font-bold text-amber-800 hover:bg-amber-200"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">GST %</label>
                  <select
                    value={gstPercent}
                    onChange={(e) => setGstPercent(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    <option value={0}>0% (Included)</option>
                    <option value={5}>5% Tour GST</option>
                    <option value={18}>18% GST</option>
                  </select>
                </div>
              </div>

              {/* Selected Addons List */}
              {addons.length > 0 && (
                <div className="space-y-1.5 rounded-lg bg-white p-3 border border-slate-200">
                  {addons.map((a, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{a.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-900">{formatINR(a.price)}</span>
                        <button
                          type="button"
                          onClick={() => setAddons(addons.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Custom Addon Input */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Custom add-on (e.g. Kayaking / Cake)"
                  value={customAddonName}
                  onChange={(e) => setCustomAddonName(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  value={customAddonPrice}
                  onChange={(e) => setCustomAddonPrice(Number(e.target.value))}
                  className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!customAddonName.trim()) return;
                    setAddons([...addons, { name: customAddonName.trim(), price: customAddonPrice }]);
                    setCustomAddonName('');
                  }}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
                >
                  + Add Item
                </button>
              </div>
            </div>

            {/* Live Total Card */}
            <div className="flex flex-col justify-between rounded-xl bg-slate-900 p-4 text-white">
              <div className="space-y-2 text-xs">
                <div className="font-bold uppercase tracking-wider text-cyan-300">
                  Live Quote Summary
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Base Package</span>
                  <span>{formatINR(pricing.baseTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Add-ons</span>
                  <span>+ {formatINR(pricing.addonsTotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount</span>
                    <span>- {formatINR(discountAmount)}</span>
                  </div>
                )}
                {gstPercent > 0 && (
                  <div className="flex justify-between text-slate-300">
                    <span>GST ({gstPercent}%)</span>
                    <span>+ {formatINR(pricing.gst)}</span>
                  </div>
                )}
                <div className="border-t border-slate-700 pt-2 flex justify-between text-base font-bold">
                  <span>Total Value</span>
                  <span className="text-amber-400">{formatINR(pricing.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Token Advance Req.</span>
                  <span>{formatINR(pricing.tokenRequired)}</span>
                </div>
              </div>

              {!isEdit && (
                <div className="mt-4 space-y-2 border-t border-slate-700 pt-3">
                  <label className="block text-[11px] font-semibold text-cyan-200">
                    Initial Token / Amount Collected Now (₹)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={initialPaid}
                      onChange={(e) => setInitialPaid(Number(e.target.value))}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-white"
                    />
                    <select
                      value={initialMethod}
                      onChange={(e) => setInitialMethod(e.target.value as typeof initialMethod)}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="UPI">UPI</option>
                      <option value="PayU">PayU</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 5: Collapsible Day-wise Itinerary */}
          <div className="rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setShowItineraryEditor(!showItineraryEditor)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-700 hover:bg-slate-50"
            >
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-teal-600" />
                Day-Wise Itinerary ({itinerary.length} Days) — Click to Customize
              </span>
              <span className="text-teal-700">{showItineraryEditor ? 'Hide' : 'Edit Days'}</span>
            </button>

            {showItineraryEditor && (
              <div className="space-y-3 border-t border-slate-200 p-4">
                {itinerary.map((day, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <span className="font-display text-xs font-bold text-teal-800 shrink-0">
                        DAY {day.day}
                      </span>
                      <input
                        type="text"
                        value={day.title}
                        onChange={(e) => {
                          const next = [...itinerary];
                          next[idx] = { ...day, title: e.target.value };
                          setItinerary(next);
                        }}
                        className="w-full flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                      />
                      <input
                        type="text"
                        placeholder="Meals"
                        value={day.meals}
                        onChange={(e) => {
                          const next = [...itinerary];
                          next[idx] = { ...day, meals: e.target.value };
                          setItinerary(next);
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs sm:w-40"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={day.description}
                      onChange={(e) => {
                        const next = [...itinerary];
                        next[idx] = { ...day, description: e.target.value };
                        setItinerary(next);
                      }}
                      className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setItinerary([
                      ...itinerary,
                      {
                        day: itinerary.length + 1,
                        title: 'Custom Leisure / Sightseeing Day',
                        description: '',
                        meals: 'Breakfast',
                        activities: [],
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Day
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Update Booking' : 'Create Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
