import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { db, initSchema, seedIfEmpty } from './db';

initSchema();
seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatPackageRow(row: Record<string, unknown>) {
  return {
    ...row,
    highlights: parseJson(row.highlights, []),
    inclusions: parseJson(row.inclusions, []),
    exclusions: parseJson(row.exclusions, []),
    default_itinerary: parseJson(row.default_itinerary, []),
  };
}

function formatBookingRow(row: Record<string, unknown>) {
  return {
    ...row,
    addons: parseJson(row.addons_json, []),
    itinerary: parseJson(row.itinerary_json, []),
  };
}

function logActivity(
  entityType: string,
  entityId: number,
  action: string,
  details: string,
  actor = 'Staff'
) {
  db.prepare(
    `INSERT INTO activity_logs (entity_type, entity_id, action, details, actor) VALUES (?, ?, ?, ?, ?)`
  ).run(entityType, entityId, action, details, actor);
}

function nextBookingRef(): string {
  const year = new Date().getFullYear();
  const row = db.prepare(`SELECT COUNT(*) as c FROM bookings`).get() as { c: number };
  let num = 1001 + row.c;
  while (
    db.prepare(`SELECT 1 FROM bookings WHERE booking_ref = ?`).get(`VH-${year}-${num}`)
  ) {
    num += 1;
  }
  return `VH-${year}-${num}`;
}

function nextLeadCode(): string {
  const row = db.prepare(`SELECT COUNT(*) as c FROM leads`).get() as { c: number };
  let num = 1001 + row.c;
  while (db.prepare(`SELECT 1 FROM leads WHERE lead_code = ?`).get(`LD-${num}`)) {
    num += 1;
  }
  return `LD-${num}`;
}

function nextReceiptNo(): string {
  const year = new Date().getFullYear();
  const row = db.prepare(`SELECT COUNT(*) as c FROM payments`).get() as { c: number };
  let num = 501 + row.c;
  while (
    db.prepare(`SELECT 1 FROM payments WHERE receipt_no = ?`).get(`RCP-${year}-${num}`)
  ) {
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
  res.json({ ok: true, service: 'vistara-holidays-bms' });
});

// Dashboard Summary
app.get('/api/dashboard', (_req, res) => {
  const allBookings = (
    db.prepare(`SELECT * FROM bookings ORDER BY check_in ASC`).all() as Record<string, unknown>[]
  ).map(formatBookingRow) as Array<Record<string, any>>;

  const leads = db.prepare(`SELECT * FROM leads`).all() as Array<Record<string, any>>;
  const recentPayments = db
    .prepare(`SELECT * FROM payments ORDER BY paid_at DESC, id DESC LIMIT 6`)
    .all();
  const recentActivity = db
    .prepare(`SELECT * FROM activity_logs ORDER BY id DESC LIMIT 10`)
    .all();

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
  const rows = db.prepare(`SELECT * FROM packages ORDER BY id ASC`).all() as Record<string, unknown>[];
  res.json(rows.map(formatPackageRow));
});

app.post('/api/packages', (req, res) => {
  const p = req.body;
  const code =
    p.code?.trim() ||
    `${String(p.destination || 'TRP').slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const info = db
    .prepare(
      `INSERT INTO packages (
        code, name, destination, category, duration_nights, duration_days,
        price_per_person, min_pax, token_per_person, hotel_tier,
        highlights, inclusions, exclusions, default_itinerary, image_url, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      code,
      p.name,
      p.destination,
      p.category || 'Custom',
      Number(p.duration_nights || 2),
      Number(p.duration_days || 3),
      Number(p.price_per_person || 5555),
      Number(p.min_pax || 2),
      Number(p.token_per_person || 2500),
      p.hotel_tier || '3-Star Resort',
      JSON.stringify(p.highlights || []),
      JSON.stringify(p.inclusions || []),
      JSON.stringify(p.exclusions || []),
      JSON.stringify(p.default_itinerary || []),
      p.image_url ||
        'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
      p.is_active ?? 1
    );
  const created = db
    .prepare(`SELECT * FROM packages WHERE id = ?`)
    .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
  logActivity('package', Number(info.lastInsertRowid), 'Package Created', `Added package ${p.name}`);
  res.status(201).json(formatPackageRow(created));
});

app.put('/api/packages/:id', (req, res) => {
  const id = Number(req.params.id);
  const p = req.body;
  db.prepare(
    `UPDATE packages SET
      name = ?, destination = ?, category = ?, duration_nights = ?, duration_days = ?,
      price_per_person = ?, min_pax = ?, token_per_person = ?, hotel_tier = ?,
      highlights = ?, inclusions = ?, exclusions = ?, default_itinerary = ?,
      image_url = ?, is_active = ?
     WHERE id = ?`
  ).run(
    p.name,
    p.destination,
    p.category,
    Number(p.duration_nights),
    Number(p.duration_days),
    Number(p.price_per_person),
    Number(p.min_pax),
    Number(p.token_per_person),
    p.hotel_tier,
    JSON.stringify(p.highlights || []),
    JSON.stringify(p.inclusions || []),
    JSON.stringify(p.exclusions || []),
    JSON.stringify(p.default_itinerary || []),
    p.image_url || '',
    p.is_active ?? 1,
    id
  );
  const updated = db.prepare(`SELECT * FROM packages WHERE id = ?`).get(id) as Record<string, unknown>;
  res.json(formatPackageRow(updated));
});

app.delete('/api/packages/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM packages WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// Leads
app.get('/api/leads', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT l.*, p.name as package_name
       FROM leads l
       LEFT JOIN packages p ON p.id = l.package_id
       ORDER BY l.id DESC`
    )
    .all();
  res.json(rows);
});

app.post('/api/leads', (req, res) => {
  const l = req.body;
  const leadCode = nextLeadCode();
  const info = db
    .prepare(
      `INSERT INTO leads (
        lead_code, customer_name, phone, whatsapp, email, origin_city,
        preferred_language, source, package_id, destination, travel_date,
        pax_count, budget_per_person, stage, notes, assigned_to
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      leadCode,
      l.customer_name,
      l.phone,
      l.whatsapp || l.phone,
      l.email || '',
      l.origin_city || '',
      l.preferred_language || 'Telugu',
      l.source || 'WhatsApp',
      l.package_id || null,
      l.destination || 'Goa',
      l.travel_date || '',
      Number(l.pax_count || 2),
      Number(l.budget_per_person || 0),
      l.stage || 'New',
      l.notes || '',
      l.assigned_to || 'Sai Kiran Reddy'
    );
  const created = db
    .prepare(
      `SELECT l.*, p.name as package_name FROM leads l LEFT JOIN packages p ON p.id = l.package_id WHERE l.id = ?`
    )
    .get(Number(info.lastInsertRowid));
  logActivity('lead', Number(info.lastInsertRowid), 'Lead Added', `${leadCode} — ${l.customer_name} (${l.destination})`);
  res.status(201).json(created);
});

app.put('/api/leads/:id', (req, res) => {
  const id = Number(req.params.id);
  const l = req.body;
  db.prepare(
    `UPDATE leads SET
      customer_name = ?, phone = ?, whatsapp = ?, email = ?, origin_city = ?,
      preferred_language = ?, source = ?, package_id = ?, destination = ?,
      travel_date = ?, pax_count = ?, budget_per_person = ?, stage = ?,
      notes = ?, assigned_to = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    l.customer_name,
    l.phone,
    l.whatsapp || l.phone,
    l.email || '',
    l.origin_city || '',
    l.preferred_language || 'Telugu',
    l.source || 'WhatsApp',
    l.package_id || null,
    l.destination || 'Goa',
    l.travel_date || '',
    Number(l.pax_count || 2),
    Number(l.budget_per_person || 0),
    l.stage || 'New',
    l.notes || '',
    l.assigned_to || 'Sai Kiran Reddy',
    id
  );
  const updated = db
    .prepare(
      `SELECT l.*, p.name as package_name FROM leads l LEFT JOIN packages p ON p.id = l.package_id WHERE l.id = ?`
    )
    .get(id);
  res.json(updated);
});

app.delete('/api/leads/:id', (req, res) => {
  db.prepare(`DELETE FROM leads WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

app.post('/api/leads/:id/convert', (req, res) => {
  const leadId = Number(req.params.id);
  const lead = db.prepare(`SELECT * FROM leads WHERE id = ?`).get(leadId) as Record<string, any>;
  if (!lead) return res.status(404).json({ error: 'Lead not found' });

  const pkg = lead.package_id
    ? (db.prepare(`SELECT * FROM packages WHERE id = ?`).get(lead.package_id) as Record<string, any>)
    : (db
        .prepare(`SELECT * FROM packages WHERE destination = ? LIMIT 1`)
        .get(lead.destination) as Record<string, any>);

  const checkIn =
    lead.travel_date ||
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const nights = pkg ? Number(pkg.duration_nights) : 3;
  const checkOutDate = new Date(checkIn);
  checkOutDate.setDate(checkOutDate.getDate() + nights);
  const checkOut = checkOutDate.toISOString().slice(0, 10);

  const adults = Number(lead.pax_count || 2);
  const basePrice = pkg ? Number(pkg.price_per_person) : Number(lead.budget_per_person || 5555);
  const tokenPerPax = pkg ? Number(pkg.token_per_person) : 2500;
  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults,
    children: 0,
    base_price_per_pax: basePrice,
    addons: [],
    discount_amount: 0,
    gst_percent: 0,
    token_per_pax: tokenPerPax,
  });

  const bookingRef = nextBookingRef();
  const info = db
    .prepare(
      `INSERT INTO bookings (
        booking_ref, lead_id, package_id, package_name, destination,
        customer_name, phone, whatsapp, email, origin_city, preferred_language,
        adults, children, check_in, check_out, room_count,
        hotel_name, meal_plan, transport_mode, coordinator_name,
        base_price_per_pax, addons_json, addons_total, discount_code, discount_amount,
        gst_percent, total_amount, token_required, amount_paid, status,
        special_requests, itinerary_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, '', 0, 0, ?, ?, 0, 'Quoted', ?, ?)`
    )
    .run(
      bookingRef,
      lead.id,
      pkg ? pkg.id : null,
      pkg ? pkg.name : `${lead.destination} Custom Package`,
      lead.destination,
      lead.customer_name,
      lead.phone,
      lead.whatsapp || lead.phone,
      lead.email || '',
      lead.origin_city || '',
      lead.preferred_language || 'Telugu',
      adults,
      checkIn,
      checkOut,
      Math.max(1, Math.ceil(adults / 3)),
      pkg?.destination === 'Manali' ? 'Snow Crest Mountain View Resort' : 'Sea Breeze Calangute Resort',
      'MAP (Breakfast & Dinner)',
      pkg?.destination === 'Manali' ? 'Delhi–Manali–Delhi AC Volvo' : 'Airport/Station Pickup & Drop',
      lead.assigned_to || 'Sai Kiran Reddy',
      basePrice,
      addonsTotal,
      totalAmount,
      tokenRequired,
      lead.notes || '',
      pkg ? pkg.default_itinerary : '[]'
    );

  db.prepare(`UPDATE leads SET stage = 'Converted', updated_at = datetime('now') WHERE id = ?`).run(
    leadId
  );
  const created = db
    .prepare(`SELECT * FROM bookings WHERE id = ?`)
    .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
  logActivity(
    'booking',
    Number(info.lastInsertRowid),
    'Lead Converted',
    `Converted lead ${lead.lead_code} to booking ${bookingRef}`
  );
  res.status(201).json(formatBookingRow(created));
});

// Bookings
app.get('/api/bookings', (req, res) => {
  const { status, destination, q } = req.query;
  let rows = (
    db.prepare(`SELECT * FROM bookings ORDER BY id DESC`).all() as Record<string, unknown>[]
  ).map(formatBookingRow) as Array<Record<string, any>>;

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
  const id = Number(req.params.id);
  const row = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return res.status(404).json({ error: 'Booking not found' });
  const payments = db
    .prepare(`SELECT * FROM payments WHERE booking_id = ? ORDER BY paid_at DESC`)
    .all(id);
  res.json({ ...formatBookingRow(row), payments });
});

app.post('/api/bookings', (req, res) => {
  const b = req.body;
  const bookingRef = nextBookingRef();
  const pkg = b.package_id
    ? (db.prepare(`SELECT * FROM packages WHERE id = ?`).get(Number(b.package_id)) as
        | Record<string, any>
        | undefined)
    : undefined;

  const addons = Array.isArray(b.addons) ? b.addons : [];
  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults: Number(b.adults || 2),
    children: Number(b.children || 0),
    base_price_per_pax: Number(b.base_price_per_pax ?? pkg?.price_per_person ?? 5555),
    addons,
    discount_amount: Number(b.discount_amount || 0),
    gst_percent: Number(b.gst_percent || 0),
    token_per_pax: pkg ? Number(pkg.token_per_person) : 2500,
  });

  const itinerary =
    Array.isArray(b.itinerary) && b.itinerary.length > 0
      ? b.itinerary
      : pkg
      ? parseJson(pkg.default_itinerary, [])
      : [];

  const hotelRow = b.hotel_id
    ? (db.prepare(`SELECT name FROM vendors WHERE id = ?`).get(Number(b.hotel_id)) as
        | { name: string }
        | undefined)
    : undefined;
  const coordRow = b.coordinator_id
    ? (db.prepare(`SELECT name FROM coordinators WHERE id = ?`).get(Number(b.coordinator_id)) as
        | { name: string }
        | undefined)
    : undefined;

  const info = db
    .prepare(
      `INSERT INTO bookings (
        booking_ref, lead_id, package_id, package_name, destination,
        customer_name, phone, whatsapp, email, origin_city, preferred_language,
        adults, children, check_in, check_out, room_count,
        hotel_id, hotel_name, meal_plan, transport_mode, transport_details,
        coordinator_id, coordinator_name, cruise_slot, boat_party_slot,
        base_price_per_pax, addons_json, addons_total, discount_code, discount_amount,
        gst_percent, total_amount, token_required, amount_paid, status,
        id_verified, special_requests, itinerary_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      bookingRef,
      b.lead_id || null,
      b.package_id || null,
      b.package_name || pkg?.name || 'Custom Holiday Package',
      b.destination || pkg?.destination || 'Goa',
      b.customer_name,
      b.phone,
      b.whatsapp || b.phone,
      b.email || '',
      b.origin_city || '',
      b.preferred_language || 'Telugu',
      Number(b.adults || 2),
      Number(b.children || 0),
      b.check_in,
      b.check_out,
      Number(b.room_count || 1),
      b.hotel_id || null,
      b.hotel_name || hotelRow?.name || '',
      b.meal_plan || 'MAP (Breakfast & Dinner)',
      b.transport_mode || 'Airport/Station Pickup & Drop',
      b.transport_details || '',
      b.coordinator_id || null,
      b.coordinator_name || coordRow?.name || '',
      b.cruise_slot || '',
      b.boat_party_slot || '',
      Number(b.base_price_per_pax ?? pkg?.price_per_person ?? 5555),
      JSON.stringify(addons),
      addonsTotal,
      b.discount_code || '',
      Number(b.discount_amount || 0),
      Number(b.gst_percent || 0),
      totalAmount,
      b.token_required !== undefined ? Number(b.token_required) : tokenRequired,
      Number(b.amount_paid || 0),
      b.status || 'Confirmed',
      b.id_verified ? 1 : 0,
      b.special_requests || '',
      JSON.stringify(itinerary)
    );

  const newId = Number(info.lastInsertRowid);
  if (Number(b.amount_paid || 0) > 0) {
    const rcp = nextReceiptNo();
    db.prepare(
      `INSERT INTO payments (receipt_no, booking_id, booking_ref, customer_name, amount, payment_type, method, transaction_ref, status, notes)
       VALUES (?, ?, ?, ?, ?, 'Token Advance', ?, ?, 'Paid', 'Initial booking payment')`
    ).run(
      rcp,
      newId,
      bookingRef,
      b.customer_name,
      Number(b.amount_paid),
      b.initial_payment_method || 'UPI',
      b.initial_transaction_ref || ''
    );
  }

  logActivity(
    'booking',
    newId,
    'Booking Created',
    `${bookingRef} created for ${b.customer_name} (${b.adults}A/${b.children || 0}C)`
  );

  const created = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(newId) as Record<
    string,
    unknown
  >;
  res.status(201).json(formatBookingRow(created));
});

app.put('/api/bookings/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) as
    | Record<string, any>
    | undefined;
  if (!existing) return res.status(404).json({ error: 'Booking not found' });

  const b = req.body;
  const addons = Array.isArray(b.addons) ? b.addons : parseJson(existing.addons_json, []);
  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults: Number(b.adults ?? existing.adults),
    children: Number(b.children ?? existing.children),
    base_price_per_pax: Number(b.base_price_per_pax ?? existing.base_price_per_pax),
    addons,
    discount_amount: Number(b.discount_amount ?? existing.discount_amount),
    gst_percent: Number(b.gst_percent ?? existing.gst_percent),
  });

  const hotelRow = b.hotel_id
    ? (db.prepare(`SELECT name FROM vendors WHERE id = ?`).get(Number(b.hotel_id)) as
        | { name: string }
        | undefined)
    : undefined;
  const coordRow = b.coordinator_id
    ? (db.prepare(`SELECT name FROM coordinators WHERE id = ?`).get(Number(b.coordinator_id)) as
        | { name: string }
        | undefined)
    : undefined;

  db.prepare(
    `UPDATE bookings SET
      package_id = ?, package_name = ?, destination = ?,
      customer_name = ?, phone = ?, whatsapp = ?, email = ?, origin_city = ?, preferred_language = ?,
      adults = ?, children = ?, check_in = ?, check_out = ?, room_count = ?,
      hotel_id = ?, hotel_name = ?, meal_plan = ?, transport_mode = ?, transport_details = ?,
      coordinator_id = ?, coordinator_name = ?, cruise_slot = ?, boat_party_slot = ?,
      base_price_per_pax = ?, addons_json = ?, addons_total = ?, discount_code = ?, discount_amount = ?,
      gst_percent = ?, total_amount = ?, token_required = ?, status = ?,
      id_verified = ?, special_requests = ?, itinerary_json = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.package_id ?? existing.package_id,
    b.package_name ?? existing.package_name,
    b.destination ?? existing.destination,
    b.customer_name ?? existing.customer_name,
    b.phone ?? existing.phone,
    b.whatsapp ?? existing.whatsapp,
    b.email ?? existing.email,
    b.origin_city ?? existing.origin_city,
    b.preferred_language ?? existing.preferred_language,
    Number(b.adults ?? existing.adults),
    Number(b.children ?? existing.children),
    b.check_in ?? existing.check_in,
    b.check_out ?? existing.check_out,
    Number(b.room_count ?? existing.room_count),
    b.hotel_id !== undefined ? b.hotel_id : existing.hotel_id,
    b.hotel_name ?? hotelRow?.name ?? existing.hotel_name,
    b.meal_plan ?? existing.meal_plan,
    b.transport_mode ?? existing.transport_mode,
    b.transport_details ?? existing.transport_details,
    b.coordinator_id !== undefined ? b.coordinator_id : existing.coordinator_id,
    b.coordinator_name ?? coordRow?.name ?? existing.coordinator_name,
    b.cruise_slot ?? existing.cruise_slot,
    b.boat_party_slot ?? existing.boat_party_slot,
    Number(b.base_price_per_pax ?? existing.base_price_per_pax),
    JSON.stringify(addons),
    addonsTotal,
    b.discount_code ?? existing.discount_code,
    Number(b.discount_amount ?? existing.discount_amount),
    Number(b.gst_percent ?? existing.gst_percent),
    totalAmount,
    b.token_required !== undefined ? Number(b.token_required) : tokenRequired,
    b.status ?? existing.status,
    b.id_verified !== undefined ? (b.id_verified ? 1 : 0) : existing.id_verified,
    b.special_requests ?? existing.special_requests,
    JSON.stringify(b.itinerary ?? parseJson(existing.itinerary_json, [])),
    id
  );

  logActivity('booking', id, 'Booking Updated', `Updated ${existing.booking_ref} (${b.status ?? existing.status})`);
  const updated = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) as Record<
    string,
    unknown
  >;
  res.json(formatBookingRow(updated));
});

app.patch('/api/bookings/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  const existing = db.prepare(`SELECT booking_ref FROM bookings WHERE id = ?`).get(id) as
    | { booking_ref: string }
    | undefined;
  if (!existing) return res.status(404).json({ error: 'Booking not found' });

  db.prepare(`UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    status,
    id
  );
  logActivity('booking', id, 'Status Changed', `${existing.booking_ref} marked as ${status}`);
  const updated = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) as Record<
    string,
    unknown
  >;
  res.json(formatBookingRow(updated));
});

app.delete('/api/bookings/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM bookings WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// Payments
app.get('/api/payments', (_req, res) => {
  const rows = db.prepare(`SELECT * FROM payments ORDER BY paid_at DESC, id DESC`).all();
  res.json(rows);
});

app.post('/api/payments', (req, res) => {
  const p = req.body;
  const booking = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(Number(p.booking_id)) as
    | Record<string, any>
    | undefined;
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const amount = Number(p.amount || 0);
  if (amount <= 0) return res.status(400).json({ error: 'Amount must be greater than zero' });

  const receiptNo = nextReceiptNo();
  const isRefund = p.payment_type === 'Refund';
  const status = isRefund ? 'Refunded' : 'Paid';

  const info = db
    .prepare(
      `INSERT INTO payments (
        receipt_no, booking_id, booking_ref, customer_name, amount,
        payment_type, method, transaction_ref, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      receiptNo,
      booking.id,
      booking.booking_ref,
      booking.customer_name,
      amount,
      p.payment_type || 'Balance Payment',
      p.method || 'UPI',
      p.transaction_ref || '',
      status,
      p.notes || ''
    );

  // Recalculate amount_paid on booking
  const agg = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN status = 'Paid' THEN amount ELSE 0 END), 0) -
        COALESCE(SUM(CASE WHEN status = 'Refunded' THEN amount ELSE 0 END), 0) AS net_paid
       FROM payments WHERE booking_id = ?`
    )
    .get(booking.id) as { net_paid: number };

  const newPaid = Math.max(0, Number(agg.net_paid || 0));
  let newStatus = booking.status;
  if (!isRefund && ['Inquiry', 'Quoted'].includes(booking.status) && newPaid > 0) {
    newStatus = newPaid >= booking.total_amount ? 'Confirmed' : 'Token Paid';
  }

  db.prepare(
    `UPDATE bookings SET amount_paid = ?, status = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(newPaid, newStatus, booking.id);

  logActivity(
    'payment',
    Number(info.lastInsertRowid),
    isRefund ? 'Refund Issued' : 'Payment Recorded',
    `${receiptNo}: ₹${amount.toLocaleString('en-IN')} (${p.method}) for ${booking.booking_ref}`
  );

  const created = db
    .prepare(`SELECT * FROM payments WHERE id = ?`)
    .get(Number(info.lastInsertRowid));
  res.status(201).json(created);
});

// Vendors
app.get('/api/vendors', (_req, res) => {
  res.json(db.prepare(`SELECT * FROM vendors ORDER BY type ASC, name ASC`).all());
});

app.post('/api/vendors', (req, res) => {
  const v = req.body;
  const info = db
    .prepare(
      `INSERT INTO vendors (name, type, location, contact_person, phone, rate_note, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      v.name,
      v.type,
      v.location,
      v.contact_person || '',
      v.phone || '',
      v.rate_note || '',
      v.status || 'Active',
      v.notes || ''
    );
  res
    .status(201)
    .json(db.prepare(`SELECT * FROM vendors WHERE id = ?`).get(Number(info.lastInsertRowid)));
});

app.put('/api/vendors/:id', (req, res) => {
  const id = Number(req.params.id);
  const v = req.body;
  db.prepare(
    `UPDATE vendors SET name = ?, type = ?, location = ?, contact_person = ?, phone = ?, rate_note = ?, status = ?, notes = ? WHERE id = ?`
  ).run(v.name, v.type, v.location, v.contact_person, v.phone, v.rate_note, v.status, v.notes, id);
  res.json(db.prepare(`SELECT * FROM vendors WHERE id = ?`).get(id));
});

app.delete('/api/vendors/:id', (req, res) => {
  db.prepare(`DELETE FROM vendors WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

// Coordinators
app.get('/api/coordinators', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM bookings b WHERE b.coordinator_id = c.id AND b.status IN ('Confirmed', 'In Progress', 'Token Paid')) as active_tours_count
       FROM coordinators c ORDER BY c.id ASC`
    )
    .all();
  res.json(rows);
});

app.post('/api/coordinators', (req, res) => {
  const c = req.body;
  const info = db
    .prepare(
      `INSERT INTO coordinators (name, phone, whatsapp, languages, base_location, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(c.name, c.phone, c.whatsapp || c.phone, c.languages, c.base_location, c.status || 'Available');
  res
    .status(201)
    .json(db.prepare(`SELECT * FROM coordinators WHERE id = ?`).get(Number(info.lastInsertRowid)));
});

app.put('/api/coordinators/:id', (req, res) => {
  const id = Number(req.params.id);
  const c = req.body;
  db.prepare(
    `UPDATE coordinators SET name = ?, phone = ?, whatsapp = ?, languages = ?, base_location = ?, status = ? WHERE id = ?`
  ).run(c.name, c.phone, c.whatsapp || c.phone, c.languages, c.base_location, c.status, id);
  res.json(db.prepare(`SELECT * FROM coordinators WHERE id = ?`).get(id));
});

// Public Customer Portal Endpoints
app.get('/api/public/packages', (_req, res) => {
  const rows = db
    .prepare(`SELECT * FROM packages WHERE is_active = 1 ORDER BY id ASC`)
    .all() as Record<string, unknown>[];
  res.json(rows.map(formatPackageRow));
});

app.post('/api/public/book', (req, res) => {
  const b = req.body;
  if (!b.customer_name || !b.phone || !b.check_in) {
    return res.status(400).json({ error: 'Name, phone number, and check-in date are required' });
  }
  const pkg = b.package_id
    ? (db.prepare(`SELECT * FROM packages WHERE id = ?`).get(Number(b.package_id)) as
        | Record<string, any>
        | undefined)
    : undefined;

  const nights = pkg ? Number(pkg.duration_nights) : 3;
  const checkOutDate = new Date(b.check_in);
  checkOutDate.setDate(checkOutDate.getDate() + nights);
  const checkOut = b.check_out || checkOutDate.toISOString().slice(0, 10);

  const adults = Number(b.adults || 2);
  const children = Number(b.children || 0);
  const basePrice = pkg ? Number(pkg.price_per_person) : 5555;
  const tokenPerPax = pkg ? Number(pkg.token_per_person) : 2500;
  const discountAmount = b.discount_code?.toUpperCase() === 'VH1500' ? 1500 : 0;

  const { addonsTotal, totalAmount, tokenRequired } = computeBookingFinancials({
    adults,
    children,
    base_price_per_pax: basePrice,
    addons: [],
    discount_amount: discountAmount,
    gst_percent: 0,
    token_per_pax: tokenPerPax,
  });

  const leadCode = nextLeadCode();
  const leadInfo = db
    .prepare(
      `INSERT INTO leads (
        lead_code, customer_name, phone, whatsapp, email, origin_city,
        preferred_language, source, package_id, destination, travel_date,
        pax_count, budget_per_person, stage, notes, assigned_to
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Website', ?, ?, ?, ?, ?, 'Converted', ?, 'Mirza Saghir Ali')`
    )
    .run(
      leadCode,
      b.customer_name,
      b.phone,
      b.whatsapp || b.phone,
      b.email || '',
      b.origin_city || '',
      b.preferred_language || 'Telugu',
      pkg ? pkg.id : null,
      pkg ? pkg.destination : b.destination || 'Goa',
      b.check_in,
      adults + children,
      basePrice,
      b.special_requests || 'Submitted via Online Booking Portal'
    );

  const bookingRef = nextBookingRef();
  const info = db
    .prepare(
      `INSERT INTO bookings (
        booking_ref, lead_id, package_id, package_name, destination,
        customer_name, phone, whatsapp, email, origin_city, preferred_language,
        adults, children, check_in, check_out, room_count,
        hotel_name, meal_plan, transport_mode, coordinator_name,
        base_price_per_pax, addons_json, addons_total, discount_code, discount_amount,
        gst_percent, total_amount, token_required, amount_paid, status,
        special_requests, itinerary_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, 0, ?, ?, 0, 'Inquiry', ?, ?)`
    )
    .run(
      bookingRef,
      Number(leadInfo.lastInsertRowid),
      pkg ? pkg.id : null,
      pkg ? pkg.name : 'Custom Holiday Inquiry',
      pkg ? pkg.destination : b.destination || 'Goa',
      b.customer_name,
      b.phone,
      b.whatsapp || b.phone,
      b.email || '',
      b.origin_city || '',
      b.preferred_language || 'Telugu',
      adults,
      children,
      b.check_in,
      checkOut,
      Math.max(1, Math.ceil(adults / 2)),
      pkg?.destination === 'Manali' ? 'Snow Crest Mountain View Resort' : 'Sea Breeze Calangute Resort',
      'MAP (Breakfast & Dinner)',
      b.transport_mode || 'Airport/Station Pickup & Drop',
      'To Be Assigned',
      basePrice,
      addonsTotal,
      discountAmount ? 'VH1500' : '',
      discountAmount,
      totalAmount,
      tokenRequired,
      b.special_requests || '',
      pkg ? pkg.default_itinerary : '[]'
    );

  logActivity(
    'booking',
    Number(info.lastInsertRowid),
    'Online Booking Request',
    `${bookingRef} submitted by ${b.customer_name} via Customer Portal`,
    'Customer Portal'
  );

  const created = db
    .prepare(`SELECT * FROM bookings WHERE id = ?`)
    .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
  res.status(201).json(formatBookingRow(created));
});

app.get('/api/public/track', (req, res) => {
  const ref = String(req.query.ref || '').trim().toUpperCase();
  const phone = normalizePhoneDigits(String(req.query.phone || ''));
  if (!ref || !phone) {
    return res.status(400).json({ error: 'Booking Reference and Phone Number are required' });
  }
  const row = db
    .prepare(`SELECT * FROM bookings WHERE UPPER(booking_ref) = ?`)
    .get(ref) as Record<string, any> | undefined;

  if (!row || normalizePhoneDigits(row.phone) !== phone) {
    return res.status(404).json({ error: 'No booking matched that Reference ID and Phone Number' });
  }

  const payments = db
    .prepare(`SELECT receipt_no, amount, payment_type, method, status, paid_at FROM payments WHERE booking_id = ? ORDER BY paid_at DESC`)
    .all(row.id);

  res.json({ ...formatBookingRow(row), payments });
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
