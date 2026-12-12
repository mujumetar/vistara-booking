import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { getStore, saveStore, StoreBooking } from './store.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

function nowIso(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function logActivity(
  entityType: string,
  entityId: number,
  action: string,
  details: string,
  actor = 'Staff'
) {
  const store = getStore();
  store.counters.activity += 1;
  store.activity_logs.push({
    id: store.counters.activity,
    entity_type: entityType,
    entity_id: entityId,
    action,
    details,
    actor,
    created_at: nowIso(),
  });
}

function nextBookingRef(): string {
  const store = getStore();
  const year = new Date().getFullYear();
  let num = 1001 + store.bookings.length;
  const existing = new Set(store.bookings.map((b) => b.booking_ref));
  while (existing.has(`VH-${year}-${num}`)) {
    num += 1;
  }
  return `VH-${year}-${num}`;
}

function nextLeadCode(): string {
  const store = getStore();
  let num = 1001 + store.leads.length;
  const existing = new Set(store.leads.map((l) => l.lead_code));
  while (existing.has(`LD-${num}`)) {
    num += 1;
  }
  return `LD-${num}`;
}

function nextReceiptNo(): string {
  const store = getStore();
  const year = new Date().getFullYear();
  let num = 501 + store.payments.length;
  const existing = new Set(store.payments.map((p) => p.receipt_no));
  while (existing.has(`RCP-${year}-${num}`)) {
    num += 1;
  }
  return `RCP-${year}-${num}`;
}

function computeBookingFinancials(input: {
  adults: number;
  children: number;
  base_price_per_pax: number;
  addons: Array<{ name: string; price: number }>;
  discount_amount: number;
  gst_percent: number;
  token_per_pax?: number;
}) {
  const billablePax = Math.max(1, Number(input.adults || 0) + Number(input.children || 0) * 0.5);
  const baseTotal = Math.round(billablePax * Number(input.base_price_per_pax || 0));
  const addonsTotal = (input.addons || []).reduce((acc, a) => acc + Number(a.price || 0), 0);
  const subtotal = Math.max(0, baseTotal + addonsTotal - Number(input.discount_amount || 0));
  const gst = Math.round(subtotal * (Number(input.gst_percent || 0) / 100));
  const totalAmount = subtotal + gst;
  const tokenPerPax = input.token_per_pax ?? 2500;
  const totalPax = Math.max(1, Number(input.adults || 0) + Number(input.children || 0));
  const tokenRequired = Math.min(totalAmount, totalPax * tokenPerPax);
  return { addonsTotal, totalAmount, tokenRequired };
}

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

// Health
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'vistara-holidays-bms', runtime: process.env.VERCEL ? 'vercel' : 'local' });
});

// Dashboard Summary
app.get('/api/dashboard', (_req, res) => {
  const store = getStore();
  const allBookings = [...store.bookings].sort((a, b) => a.check_in.localeCompare(b.check_in));
  const leads = store.leads;
  const recentPayments = [...store.payments]
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at) || b.id - a.id)
    .slice(0, 6);
  const recentActivity = [...store.activity_logs].sort((a, b) => b.id - a.id).slice(0, 10);

  const nonCancelled = allBookings.filter((b) => b.status !== 'Cancelled');
  const activeStatuses = new Set(['Token Paid', 'Confirmed', 'In Progress']);
  const activeBookings = allBookings.filter((b) => activeStatuses.has(b.status));

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const in7Days = new Date(now);
  in7Days.setDate(in7Days.getDate() + 7);
  const in7DaysStr = in7Days.toISOString().slice(0, 10);

  const upcomingBookings = nonCancelled
    .filter((b) => b.check_in >= todayStr && b.status !== 'Completed')
    .slice(0, 8);

  const upcomingArrivals7d = nonCancelled.filter(
    (b) => b.check_in >= todayStr && b.check_in <= in7DaysStr
  ).length;

  const pendingBalanceBookings = nonCancelled
    .filter((b) => b.total_amount - b.amount_paid > 0)
    .sort((a, b) => a.check_in.localeCompare(b.check_in));

  const totalRevenueBooked = nonCancelled.reduce((s, b) => s + Number(b.total_amount || 0), 0);
  const totalCollected = nonCancelled.reduce((s, b) => s + Number(b.amount_paid || 0), 0);
  const pendingBalance = Math.max(0, totalRevenueBooked - totalCollected);

  const openLeads = leads.filter((l) => !['Converted', 'Lost'].includes(l.stage)).length;
  const convertedLeads = leads.filter((l) => l.stage === 'Converted').length;
  const conversionRate = leads.length ? Math.round((convertedLeads / leads.length) * 100) : 0;

  const statusCounts: Record<string, number> = {};
  for (const b of allBookings) {
    statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
  }

  const destMap = new Map<string, { destination: string; total: number; count: number }>();
  for (const b of nonCancelled) {
    const cur = destMap.get(b.destination) || { destination: b.destination, total: 0, count: 0 };
    cur.total += Number(b.total_amount || 0);
    cur.count += 1;
    destMap.set(b.destination, cur);
  }

  res.json({
    stats: {
      totalBookings: allBookings.length,
      activeBookings: activeBookings.length,
      upcomingArrivals7d,
      openLeads,
      totalRevenueBooked,
      totalCollected,
      pendingBalance,
      conversionRate,
    },
    statusCounts,
    revenueByDestination: Array.from(destMap.values()),
    upcomingBookings,
    pendingBalanceBookings,
    recentPayments,
    recentActivity,
  });
});

// Packages
app.get('/api/packages', (_req, res) => {
  const store = getStore();
  res.json([...store.packages].sort((a, b) => a.id - b.id));
});

app.post('/api/packages', (req, res) => {
  const store = getStore();
  const p = req.body;
  store.counters.package += 1;
  const id = store.counters.package;
  const code =
    p.code?.trim() ||
    `${String(p.destination || 'TRP').slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const pkg = {
    id,
    code,
    name: p.name,
    destination: p.destination,
    category: p.category || 'Custom',
    duration_nights: Number(p.duration_nights || 2),
    duration_days: Number(p.duration_days || 3),
    price_per_person: Number(p.price_per_person || 5555),
    min_pax: Number(p.min_pax || 2),
    token_per_person: Number(p.token_per_person || 2500),
    hotel_tier: p.hotel_tier || '3-Star Resort',
    highlights: Array.isArray(p.highlights) ? p.highlights : [],
    inclusions: Array.isArray(p.inclusions) ? p.inclusions : [],
    exclusions: Array.isArray(p.exclusions) ? p.exclusions : [],
    default_itinerary: Array.isArray(p.default_itinerary) ? p.default_itinerary : [],
    image_url:
      p.image_url ||
      'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
    is_active: p.is_active ?? 1,
    created_at: nowIso(),
  };
  store.packages.push(pkg);
  logActivity('package', id, 'Package Created', `Added package ${p.name}`);
  saveStore();
  res.status(201).json(pkg);
});

app.put('/api/packages/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const idx = store.packages.findIndex((x) => x.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Package not found' });
  const p = req.body;
  store.packages[idx] = {
    ...store.packages[idx],
    name: p.name ?? store.packages[idx].name,
    destination: p.destination ?? store.packages[idx].destination,
    category: p.category ?? store.packages[idx].category,
    duration_nights: Number(p.duration_nights ?? store.packages[idx].duration_nights),
    duration_days: Number(p.duration_days ?? store.packages[idx].duration_days),
    price_per_person: Number(p.price_per_person ?? store.packages[idx].price_per_person),
    min_pax: Number(p.min_pax ?? store.packages[idx].min_pax),
    token_per_person: Number(p.token_per_person ?? store.packages[idx].token_per_person),
    hotel_tier: p.hotel_tier ?? store.packages[idx].hotel_tier,
    highlights: p.highlights ?? store.packages[idx].highlights,
    inclusions: p.inclusions ?? store.packages[idx].inclusions,
    exclusions: p.exclusions ?? store.packages[idx].exclusions,
    default_itinerary: p.default_itinerary ?? store.packages[idx].default_itinerary,
    image_url: p.image_url ?? store.packages[idx].image_url,
    is_active: p.is_active ?? store.packages[idx].is_active,
  };
  saveStore();
  res.json(store.packages[idx]);
});

app.delete('/api/packages/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  store.packages = store.packages.filter((p) => p.id !== id);
  saveStore();
  res.json({ ok: true });
});

// Leads
app.get('/api/leads', (_req, res) => {
  const store = getStore();
  const pkgMap = new Map(store.packages.map((p) => [p.id, p.name]));
  const rows = [...store.leads]
    .sort((a, b) => b.id - a.id)
    .map((l) => ({
      ...l,
      package_name: l.package_id ? pkgMap.get(l.package_id) : undefined,
    }));
  res.json(rows);
});

app.post('/api/leads', (req, res) => {
  const store = getStore();
  const l = req.body;
  store.counters.lead += 1;
  const id = store.counters.lead;
  const leadCode = nextLeadCode();
  const now = nowIso();
  const created = {
    id,
    lead_code: leadCode,
    customer_name: l.customer_name,
    phone: l.phone,
    whatsapp: l.whatsapp || l.phone,
    email: l.email || '',
    origin_city: l.origin_city || '',
    preferred_language: l.preferred_language || 'Telugu',
    source: l.source || 'WhatsApp',
    package_id: l.package_id || null,
    destination: l.destination || 'Goa',
    travel_date: l.travel_date || '',
    pax_count: Number(l.pax_count || 2),
    budget_per_person: Number(l.budget_per_person || 0),
    stage: l.stage || 'New',
    notes: l.notes || '',
    assigned_to: l.assigned_to || 'Sai Kiran Reddy',
    created_at: now,
    updated_at: now,
  };
  store.leads.push(created);
  logActivity('lead', id, 'Lead Added', `${leadCode} — ${l.customer_name} (${created.destination})`);
  saveStore();
  const pkg = created.package_id ? store.packages.find((p) => p.id === created.package_id) : undefined;
  res.status(201).json({ ...created, package_name: pkg?.name });
});

app.put('/api/leads/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const idx = store.leads.findIndex((x) => x.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Lead not found' });
  const l = req.body;
  store.leads[idx] = {
    ...store.leads[idx],
    customer_name: l.customer_name ?? store.leads[idx].customer_name,
    phone: l.phone ?? store.leads[idx].phone,
    whatsapp: l.whatsapp || l.phone || store.leads[idx].whatsapp,
    email: l.email ?? store.leads[idx].email,
    origin_city: l.origin_city ?? store.leads[idx].origin_city,
    preferred_language: l.preferred_language ?? store.leads[idx].preferred_language,
    source: l.source ?? store.leads[idx].source,
    package_id: l.package_id !== undefined ? l.package_id : store.leads[idx].package_id,
    destination: l.destination ?? store.leads[idx].destination,
    travel_date: l.travel_date ?? store.leads[idx].travel_date,
    pax_count: Number(l.pax_count ?? store.leads[idx].pax_count),
    budget_per_person: Number(l.budget_per_person ?? store.leads[idx].budget_per_person),
    stage: l.stage ?? store.leads[idx].stage,
    notes: l.notes ?? store.leads[idx].notes,
    assigned_to: l.assigned_to ?? store.leads[idx].assigned_to,
    updated_at: nowIso(),
  };
  saveStore();
  const pkg = store.leads[idx].package_id
    ? store.packages.find((p) => p.id === store.leads[idx].package_id)
    : undefined;
  res.json({ ...store.leads[idx], package_name: pkg?.name });
});

app.delete('/api/leads/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  store.leads = store.leads.filter((l) => l.id !== id);
  saveStore();
  res.json({ ok: true });
});

app.post('/api/leads/:id/convert', (req, res) => {
  const store = getStore();
  const leadId = Number(req.params.id);
  const lead = store.leads.find((l) => l.id === leadId);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });

  const pkg = lead.package_id
    ? store.packages.find((p) => p.id === lead.package_id)
    : store.packages.find((p) => p.destination === lead.destination);

  const checkIn =
    lead.travel_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const nights = pkg ? pkg.duration_nights : 3;
  const checkOutDate = new Date(`${checkIn}T00:00:00`);
  checkOutDate.setDate(checkOutDate.getDate() + nights);
  const checkOut = checkOutDate.toISOString().slice(0, 10);

  const adults = Number(lead.pax_count || 2);
  const basePrice = pkg ? pkg.price_per_person : Number(lead.budget_per_person || 5555);
  const tokenPerPax = pkg ? pkg.token_per_person : 2500;
  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults,
    children: 0,
    base_price_per_pax: basePrice,
    addons: [],
    discount_amount: 0,
    gst_percent: 0,
    token_per_pax: tokenPerPax,
  });

  store.counters.booking += 1;
  const id = store.counters.booking;
  const bookingRef = nextBookingRef();
  const now = nowIso();

  const created: StoreBooking = {
    id,
    booking_ref: bookingRef,
    lead_id: lead.id,
    package_id: pkg ? pkg.id : null,
    package_name: pkg ? pkg.name : `${lead.destination} Custom Package`,
    destination: lead.destination,
    customer_name: lead.customer_name,
    phone: lead.phone,
    whatsapp: lead.whatsapp || lead.phone,
    email: lead.email || '',
    origin_city: lead.origin_city || '',
    preferred_language: lead.preferred_language || 'Telugu',
    adults,
    children: 0,
    check_in: checkIn,
    check_out: checkOut,
    room_count: Math.max(1, Math.ceil(adults / 3)),
    hotel_id: null,
    hotel_name:
      pkg?.destination === 'Manali'
        ? 'Snow Crest Mountain View Resort'
        : 'Sea Breeze Calangute Resort',
    meal_plan: 'MAP (Breakfast & Dinner)',
    transport_mode:
      pkg?.destination === 'Manali'
        ? 'Delhi–Manali–Delhi AC Volvo'
        : 'Airport/Station Pickup & Drop',
    transport_details: '',
    coordinator_id: null,
    coordinator_name: lead.assigned_to || 'Sai Kiran Reddy',
    cruise_slot: '',
    boat_party_slot: '',
    base_price_per_pax: basePrice,
    addons: [],
    addons_total: addonsTotal,
    discount_code: '',
    discount_amount: 0,
    gst_percent: 0,
    total_amount: totalAmount,
    token_required: tokenRequired,
    amount_paid: 0,
    status: 'Quoted',
    id_verified: 0,
    special_requests: lead.notes || '',
    itinerary: pkg ? pkg.default_itinerary : [],
    created_at: now,
    updated_at: now,
  };

  store.bookings.push(created);
  lead.stage = 'Converted';
  lead.updated_at = now;
  logActivity(
    'booking',
    id,
    'Lead Converted',
    `Converted lead ${lead.lead_code} to booking ${bookingRef}`
  );
  saveStore();
  res.status(201).json(created);
});

// Bookings
app.get('/api/bookings', (req, res) => {
  const store = getStore();
  const { status, destination, q } = req.query;
  let rows = [...store.bookings].sort((a, b) => b.id - a.id);

  if (status && status !== 'All') {
    rows = rows.filter((b) => b.status === status);
  }
  if (destination && destination !== 'All') {
    rows = rows.filter((b) => b.destination === destination);
  }
  if (q && typeof q === 'string' && q.trim()) {
    const term = q.trim().toLowerCase();
    rows = rows.filter(
      (b) =>
        b.booking_ref.toLowerCase().includes(term) ||
        b.customer_name.toLowerCase().includes(term) ||
        b.phone.toLowerCase().includes(term) ||
        b.package_name.toLowerCase().includes(term) ||
        b.origin_city.toLowerCase().includes(term)
    );
  }
  res.json(rows);
});

app.get('/api/bookings/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const row = store.bookings.find((b) => b.id === id);
  if (!row) return res.status(404).json({ error: 'Booking not found' });
  const payments = store.payments
    .filter((p) => p.booking_id === id)
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at));
  res.json({ ...row, payments });
});

app.post('/api/bookings', (req, res) => {
  const store = getStore();
  const b = req.body;
  const bookingRef = nextBookingRef();
  const pkg = b.package_id
    ? store.packages.find((p) => p.id === Number(b.package_id))
    : undefined;

  const addons = Array.isArray(b.addons) ? b.addons : [];
  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults: Number(b.adults || 2),
    children: Number(b.children || 0),
    base_price_per_pax: Number(b.base_price_per_pax ?? pkg?.price_per_person ?? 5555),
    addons,
    discount_amount: Number(b.discount_amount || 0),
    gst_percent: Number(b.gst_percent || 0),
    token_per_pax: pkg ? pkg.token_per_person : 2500,
  });

  const itinerary =
    Array.isArray(b.itinerary) && b.itinerary.length > 0
      ? b.itinerary
      : pkg
      ? pkg.default_itinerary
      : [];

  const hotelRow = b.hotel_id
    ? store.vendors.find((v) => v.id === Number(b.hotel_id))
    : undefined;
  const coordRow = b.coordinator_id
    ? store.coordinators.find((c) => c.id === Number(b.coordinator_id))
    : undefined;

  store.counters.booking += 1;
  const newId = store.counters.booking;
  const now = nowIso();

  const created: StoreBooking = {
    id: newId,
    booking_ref: bookingRef,
    lead_id: b.lead_id || null,
    package_id: b.package_id || null,
    package_name: b.package_name || pkg?.name || 'Custom Holiday Package',
    destination: b.destination || pkg?.destination || 'Goa',
    customer_name: b.customer_name,
    phone: b.phone,
    whatsapp: b.whatsapp || b.phone,
    email: b.email || '',
    origin_city: b.origin_city || '',
    preferred_language: b.preferred_language || 'Telugu',
    adults: Number(b.adults || 2),
    children: Number(b.children || 0),
    check_in: b.check_in,
    check_out: b.check_out,
    room_count: Number(b.room_count || 1),
    hotel_id: b.hotel_id || null,
    hotel_name: b.hotel_name || hotelRow?.name || '',
    meal_plan: b.meal_plan || 'MAP (Breakfast & Dinner)',
    transport_mode: b.transport_mode || 'Airport/Station Pickup & Drop',
    transport_details: b.transport_details || '',
    coordinator_id: b.coordinator_id || null,
    coordinator_name: b.coordinator_name || coordRow?.name || '',
    cruise_slot: b.cruise_slot || '',
    boat_party_slot: b.boat_party_slot || '',
    base_price_per_pax: Number(b.base_price_per_pax ?? pkg?.price_per_person ?? 5555),
    addons,
    addons_total: addonsTotal,
    discount_code: b.discount_code || '',
    discount_amount: Number(b.discount_amount || 0),
    gst_percent: Number(b.gst_percent || 0),
    total_amount: totalAmount,
    token_required: b.token_required !== undefined ? Number(b.token_required) : tokenRequired,
    amount_paid: Number(b.amount_paid || 0),
    status: b.status || 'Confirmed',
    id_verified: b.id_verified ? 1 : 0,
    special_requests: b.special_requests || '',
    itinerary,
    created_at: now,
    updated_at: now,
  };

  store.bookings.push(created);

  if (Number(b.amount_paid || 0) > 0) {
    store.counters.payment += 1;
    store.payments.push({
      id: store.counters.payment,
      receipt_no: nextReceiptNo(),
      booking_id: newId,
      booking_ref: bookingRef,
      customer_name: b.customer_name,
      amount: Number(b.amount_paid),
      payment_type: 'Token Advance',
      method: b.initial_payment_method || 'UPI',
      transaction_ref: b.initial_transaction_ref || '',
      status: 'Paid',
      paid_at: now,
      notes: 'Initial booking payment',
    });
  }

  logActivity(
    'booking',
    newId,
    'Booking Created',
    `${bookingRef} created for ${b.customer_name} (${created.adults}A/${created.children}C)`
  );
  saveStore();
  res.status(201).json(created);
});

app.put('/api/bookings/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const idx = store.bookings.findIndex((x) => x.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Booking not found' });
  const existing = store.bookings[idx];
  const b = req.body;

  const addons = Array.isArray(b.addons) ? b.addons : existing.addons;
  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults: Number(b.adults ?? existing.adults),
    children: Number(b.children ?? existing.children),
    base_price_per_pax: Number(b.base_price_per_pax ?? existing.base_price_per_pax),
    addons,
    discount_amount: Number(b.discount_amount ?? existing.discount_amount),
    gst_percent: Number(b.gst_percent ?? existing.gst_percent),
  });

  const hotelRow = b.hotel_id
    ? store.vendors.find((v) => v.id === Number(b.hotel_id))
    : undefined;
  const coordRow = b.coordinator_id
    ? store.coordinators.find((c) => c.id === Number(b.coordinator_id))
    : undefined;

  store.bookings[idx] = {
    ...existing,
    package_id: b.package_id !== undefined ? b.package_id : existing.package_id,
    package_name: b.package_name ?? existing.package_name,
    destination: b.destination ?? existing.destination,
    customer_name: b.customer_name ?? existing.customer_name,
    phone: b.phone ?? existing.phone,
    whatsapp: b.whatsapp ?? existing.whatsapp,
    email: b.email ?? existing.email,
    origin_city: b.origin_city ?? existing.origin_city,
    preferred_language: b.preferred_language ?? existing.preferred_language,
    adults: Number(b.adults ?? existing.adults),
    children: Number(b.children ?? existing.children),
    check_in: b.check_in ?? existing.check_in,
    check_out: b.check_out ?? existing.check_out,
    room_count: Number(b.room_count ?? existing.room_count),
    hotel_id: b.hotel_id !== undefined ? b.hotel_id : existing.hotel_id,
    hotel_name: b.hotel_name ?? hotelRow?.name ?? existing.hotel_name,
    meal_plan: b.meal_plan ?? existing.meal_plan,
    transport_mode: b.transport_mode ?? existing.transport_mode,
    transport_details: b.transport_details ?? existing.transport_details,
    coordinator_id: b.coordinator_id !== undefined ? b.coordinator_id : existing.coordinator_id,
    coordinator_name: b.coordinator_name ?? coordRow?.name ?? existing.coordinator_name,
    cruise_slot: b.cruise_slot ?? existing.cruise_slot,
    boat_party_slot: b.boat_party_slot ?? existing.boat_party_slot,
    base_price_per_pax: Number(b.base_price_per_pax ?? existing.base_price_per_pax),
    addons,
    addons_total: addonsTotal,
    discount_code: b.discount_code ?? existing.discount_code,
    discount_amount: Number(b.discount_amount ?? existing.discount_amount),
    gst_percent: Number(b.gst_percent ?? existing.gst_percent),
    total_amount: totalAmount,
    token_required: b.token_required !== undefined ? Number(b.token_required) : tokenRequired,
    status: b.status ?? existing.status,
    id_verified: b.id_verified !== undefined ? (b.id_verified ? 1 : 0) : existing.id_verified,
    special_requests: b.special_requests ?? existing.special_requests,
    itinerary: b.itinerary ?? existing.itinerary,
    updated_at: nowIso(),
  };

  logActivity(
    'booking',
    id,
    'Booking Updated',
    `Updated ${existing.booking_ref} (${store.bookings[idx].status})`
  );
  saveStore();
  res.json(store.bookings[idx]);
});

app.patch('/api/bookings/:id/status', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  booking.status = req.body.status;
  booking.updated_at = nowIso();
  logActivity('booking', id, 'Status Changed', `${booking.booking_ref} marked as ${req.body.status}`);
  saveStore();
  res.json(booking);
});

app.delete('/api/bookings/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  store.bookings = store.bookings.filter((b) => b.id !== id);
  store.payments = store.payments.filter((p) => p.booking_id !== id);
  saveStore();
  res.json({ ok: true });
});

// Payments
app.get('/api/payments', (_req, res) => {
  const store = getStore();
  res.json(
    [...store.payments].sort((a, b) => b.paid_at.localeCompare(a.paid_at) || b.id - a.id)
  );
});

app.post('/api/payments', (req, res) => {
  const store = getStore();
  const p = req.body;
  const booking = store.bookings.find((b) => b.id === Number(p.booking_id));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const amount = Number(p.amount || 0);
  if (amount <= 0) return res.status(400).json({ error: 'Amount must be greater than zero' });

  store.counters.payment += 1;
  const id = store.counters.payment;
  const receiptNo = nextReceiptNo();
  const isRefund = p.payment_type === 'Refund';

  const payment = {
    id,
    receipt_no: receiptNo,
    booking_id: booking.id,
    booking_ref: booking.booking_ref,
    customer_name: booking.customer_name,
    amount,
    payment_type: p.payment_type || 'Balance Payment',
    method: p.method || 'UPI',
    transaction_ref: p.transaction_ref || '',
    status: (isRefund ? 'Refunded' : 'Paid') as 'Paid' | 'Refunded',
    paid_at: nowIso(),
    notes: p.notes || '',
  };

  store.payments.push(payment);

  const netPaid = store.payments
    .filter((item) => item.booking_id === booking.id)
    .reduce(
      (sum, item) =>
        item.status === 'Paid'
          ? sum + item.amount
          : item.status === 'Refunded'
          ? sum - item.amount
          : sum,
      0
    );

  booking.amount_paid = Math.max(0, netPaid);
  if (!isRefund && ['Inquiry', 'Quoted'].includes(booking.status) && booking.amount_paid > 0) {
    booking.status = booking.amount_paid >= booking.total_amount ? 'Confirmed' : 'Token Paid';
  }
  booking.updated_at = nowIso();

  logActivity(
    'payment',
    id,
    isRefund ? 'Refund Issued' : 'Payment Recorded',
    `${receiptNo}: ₹${amount.toLocaleString('en-IN')} (${payment.method}) for ${booking.booking_ref}`
  );
  saveStore();
  res.status(201).json(payment);
});

// Vendors
app.get('/api/vendors', (_req, res) => {
  const store = getStore();
  res.json(
    [...store.vendors].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
  );
});

app.post('/api/vendors', (req, res) => {
  const store = getStore();
  const v = req.body;
  store.counters.vendor += 1;
  const created = {
    id: store.counters.vendor,
    name: v.name,
    type: v.type,
    location: v.location,
    contact_person: v.contact_person || '',
    phone: v.phone || '',
    rate_note: v.rate_note || '',
    status: v.status || 'Active',
    notes: v.notes || '',
  };
  store.vendors.push(created);
  saveStore();
  res.status(201).json(created);
});

app.put('/api/vendors/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const idx = store.vendors.findIndex((v) => v.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Vendor not found' });
  store.vendors[idx] = { ...store.vendors[idx], ...req.body, id };
  saveStore();
  res.json(store.vendors[idx]);
});

app.delete('/api/vendors/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  store.vendors = store.vendors.filter((v) => v.id !== id);
  saveStore();
  res.json({ ok: true });
});

// Coordinators
app.get('/api/coordinators', (_req, res) => {
  const store = getStore();
  const activeStatuses = new Set(['Confirmed', 'In Progress', 'Token Paid']);
  const rows = store.coordinators.map((c) => ({
    ...c,
    active_tours_count: store.bookings.filter(
      (b) => b.coordinator_id === c.id && activeStatuses.has(b.status)
    ).length,
  }));
  res.json(rows);
});

app.post('/api/coordinators', (req, res) => {
  const store = getStore();
  const c = req.body;
  store.counters.coordinator += 1;
  const created = {
    id: store.counters.coordinator,
    name: c.name,
    phone: c.phone,
    whatsapp: c.whatsapp || c.phone,
    languages: c.languages,
    base_location: c.base_location,
    status: c.status || 'Available',
  };
  store.coordinators.push(created);
  saveStore();
  res.status(201).json(created);
});

app.put('/api/coordinators/:id', (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const idx = store.coordinators.findIndex((c) => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Coordinator not found' });
  store.coordinators[idx] = { ...store.coordinators[idx], ...req.body, id };
  saveStore();
  res.json(store.coordinators[idx]);
});

// Public Customer Portal Endpoints
app.get('/api/public/packages', (_req, res) => {
  const store = getStore();
  res.json(store.packages.filter((p) => p.is_active === 1).sort((a, b) => a.id - b.id));
});

app.post('/api/public/book', (req, res) => {
  const store = getStore();
  const b = req.body;
  if (!b.customer_name || !b.phone || !b.check_in) {
    return res.status(400).json({ error: 'Name, phone number, and check-in date are required' });
  }
  const pkg = b.package_id
    ? store.packages.find((p) => p.id === Number(b.package_id))
    : undefined;

  const nights = pkg ? pkg.duration_nights : 3;
  const checkOutDate = new Date(`${b.check_in}T00:00:00`);
  checkOutDate.setDate(checkOutDate.getDate() + nights);
  const checkOut = b.check_out || checkOutDate.toISOString().slice(0, 10);

  const adults = Number(b.adults || 2);
  const children = Number(b.children || 0);
  const basePrice = pkg ? pkg.price_per_person : 5555;
  const tokenPerPax = pkg ? pkg.token_per_person : 2500;
  const discountAmount = b.discount_code?.trim().toUpperCase() === 'VH1500' ? 1500 : 0;

  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults,
    children,
    base_price_per_pax: basePrice,
    addons: [],
    discount_amount: discountAmount,
    gst_percent: 0,
    token_per_pax: tokenPerPax,
  });

  const now = nowIso();
  store.counters.lead += 1;
  const leadId = store.counters.lead;
  const leadCode = nextLeadCode();
  store.leads.push({
    id: leadId,
    lead_code: leadCode,
    customer_name: b.customer_name,
    phone: b.phone,
    whatsapp: b.whatsapp || b.phone,
    email: b.email || '',
    origin_city: b.origin_city || '',
    preferred_language: b.preferred_language || 'Telugu',
    source: 'Website',
    package_id: pkg ? pkg.id : null,
    destination: pkg ? pkg.destination : b.destination || 'Goa',
    travel_date: b.check_in,
    pax_count: adults + children,
    budget_per_person: basePrice,
    stage: 'Converted',
    notes: b.special_requests || 'Submitted via Online Booking Portal',
    assigned_to: 'Mirza Saghir Ali',
    created_at: now,
    updated_at: now,
  });

  store.counters.booking += 1;
  const bookingId = store.counters.booking;
  const bookingRef = nextBookingRef();

  const created: StoreBooking = {
    id: bookingId,
    booking_ref: bookingRef,
    lead_id: leadId,
    package_id: pkg ? pkg.id : null,
    package_name: pkg ? pkg.name : 'Custom Holiday Inquiry',
    destination: pkg ? pkg.destination : b.destination || 'Goa',
    customer_name: b.customer_name,
    phone: b.phone,
    whatsapp: b.whatsapp || b.phone,
    email: b.email || '',
    origin_city: b.origin_city || '',
    preferred_language: b.preferred_language || 'Telugu',
    adults,
    children,
    check_in: b.check_in,
    check_out: checkOut,
    room_count: Math.max(1, Math.ceil(adults / 2)),
    hotel_id: null,
    hotel_name:
      pkg?.destination === 'Manali'
        ? 'Snow Crest Mountain View Resort'
        : 'Sea Breeze Calangute Resort',
    meal_plan: 'MAP (Breakfast & Dinner)',
    transport_mode: b.transport_mode || 'Airport/Station Pickup & Drop',
    transport_details: '',
    coordinator_id: null,
    coordinator_name: 'To Be Assigned',
    cruise_slot: '',
    boat_party_slot: '',
    base_price_per_pax: basePrice,
    addons: [],
    addons_total: addonsTotal,
    discount_code: discountAmount ? 'VH1500' : '',
    discount_amount: discountAmount,
    gst_percent: 0,
    total_amount: totalAmount,
    token_required: tokenRequired,
    amount_paid: 0,
    status: 'Inquiry',
    id_verified: 0,
    special_requests: b.special_requests || '',
    itinerary: pkg ? pkg.default_itinerary : [],
    created_at: now,
    updated_at: now,
  };

  store.bookings.push(created);
  logActivity(
    'booking',
    bookingId,
    'Online Booking Request',
    `${bookingRef} submitted by ${b.customer_name} via Customer Portal`,
    'Customer Portal'
  );
  saveStore();
  res.status(201).json(created);
});

app.get('/api/public/track', (req, res) => {
  const store = getStore();
  const ref = String(req.query.ref || '').trim().toUpperCase();
  const phone = normalizePhoneDigits(String(req.query.phone || ''));
  if (!ref || !phone) {
    return res.status(400).json({ error: 'Booking Reference and Phone Number are required' });
  }
  const row = store.bookings.find((b) => b.booking_ref.toUpperCase() === ref);

  if (!row || normalizePhoneDigits(row.phone) !== phone) {
    return res.status(404).json({ error: 'No booking matched that Reference ID and Phone Number' });
  }

  const payments = store.payments
    .filter((p) => p.booking_id === row.id)
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at))
    .map(({ receipt_no, amount, payment_type, method, status, paid_at }) => ({
      receipt_no,
      amount,
      payment_type,
      method,
      status,
      paid_at,
    }));

  res.json({ ...row, payments });
});

// Explicit 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve production frontend locally when not running inside Vercel serverless
if (!process.env.VERCEL) {
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3001);
  app.listen(PORT, () => {
    console.log(`Vistara Holidays BMS API running on http://localhost:${PORT}`);
  });
}

export default app;
