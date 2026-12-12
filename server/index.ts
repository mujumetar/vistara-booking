import crypto from 'node:crypto';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Booking,
  BookingAuditEntry,
  BookingStatus,
  SalespersonPerformance,
  UserRole,
} from '../src/types.js';
import { dispatchNewBookingEmails, dispatchTestEmail } from './email.js';
import { runTravelReminderSweep } from './reminders.js';
import { getStore, hashPassword, nowTimestamp, saveStore, StoredUser } from './store.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const AUTH_SECRET = process.env.AUTH_SECRET || 'vistara-holidays-bms-2026-secret';

interface AuthContext {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

interface AuthedRequest extends Request {
  user?: AuthContext;
}

function signToken(user: StoredUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      email: user.email,
      role: user.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): AuthContext | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      id: number;
      email: string;
      role: UserRole;
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    const store = getStore();
    const user = store.users.find((u) => u.id === parsed.id && u.is_active);
    if (!user) return null;
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  } catch {
    return null;
  }
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const user = token ? verifyToken(token) : null;
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.user = user;
  next();
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: 'Access denied. Only Service Manager or Admin can perform this action.' });
    }
    next();
  };
}

function sanitizeBookingForUser(b: Booking, role: UserRole): Booking {
  if (role === 'admin' || role === 'service_manager') {
    return b;
  }
  // Salesperson: keep customer/travel/package details & their own points, strip confidential internal pricing/remarks
  const {
    early_checkin_paid: _e,
    travel_charges: _tc,
    per_person_travel_charges: _ptc,
    internal_remarks: _ir,
    service_charge: _sc,
    ...rest
  } = b;
  return rest;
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

function recordAuditDiff(
  bookingId: number,
  bookingRef: string,
  fieldLabel: string,
  prevVal: unknown,
  nextVal: unknown,
  actor: AuthContext
) {
  const prevStr = String(prevVal ?? '');
  const nextStr = String(nextVal ?? '');
  if (prevStr === nextStr) return;
  const store = getStore();
  store.counters.audit += 1;
  const entry: BookingAuditEntry = {
    id: store.counters.audit,
    booking_id: bookingId,
    booking_ref: bookingRef,
    field_label: fieldLabel,
    previous_value: prevStr || '—',
    new_value: nextStr || '—',
    changed_by: actor.name,
    changed_by_role: actor.role,
    changed_at: nowTimestamp(),
  };
  store.audit_logs.push(entry);
}

// Health
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'vistara-holidays-bms',
    runtime: process.env.VERCEL ? 'vercel' : 'local',
  });
});

// Cron endpoint for 1-day-before-travel notifications (runs even if no salesperson is logged in)
app.get('/api/cron/travel-reminders', async (_req, res) => {
  const result = await runTravelReminderSweep();
  res.json({ ok: true, ...result });
});

// Auth
app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '')
    .trim()
    .toLowerCase();
  const password = String(req.body?.password || '');
  const store = getStore();
  const user = store.users.find((u) => u.email.toLowerCase() === email);
  if (!user || user.password_hash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'Account is disabled. Contact Admin.' });
  }
  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      is_active: user.is_active,
      created_at: user.created_at,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const store = getStore();
  const user = store.users.find((u) => u.id === req.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    is_active: user.is_active,
    created_at: user.created_at,
  });
});

// Package Templates
app.get('/api/templates', requireAuth, (_req, res) => {
  const store = getStore();
  res.json(store.templates);
});

// Dashboard (Role-aware: Salesperson sees own stats; Manager/Admin see all + reminders + team report)
app.get('/api/dashboard', requireAuth, async (req: AuthedRequest, res) => {
  const user = req.user!;
  const store = getStore();

  // Trigger daily 1-day-before-travel reminder sweep automatically
  await runTravelReminderSweep();

  const scopedBookings =
    user.role === 'salesperson'
      ? store.bookings.filter((b) => b.salesperson_id === user.id)
      : store.bookings;

  const nonCancelled = scopedBookings.filter((b) => b.status !== 'Cancelled');
  const confirmedBookings = scopedBookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'Completed'
  ).length;
  const cancelledBookings = scopedBookings.filter((b) => b.status === 'Cancelled').length;
  const pendingBookings = scopedBookings.filter(
    (b) => b.status === 'Pending' || b.status === 'Payment Pending'
  ).length;
  const completedBookings = scopedBookings.filter((b) => b.status === 'Completed').length;

  const totalRevenue = nonCancelled.reduce((s, b) => s + Number(b.total_amount || 0), 0);
  const totalCollected = nonCancelled.reduce((s, b) => s + Number(b.advance_paid || 0), 0);
  const totalBalance = Math.max(0, totalRevenue - totalCollected);
  const totalPoints = nonCancelled.reduce((s, b) => s + Number(b.points || 0), 0);
  const totalServiceCharges =
    user.role === 'salesperson'
      ? undefined
      : nonCancelled.reduce((s, b) => s + Number(b.service_charge || 0), 0);

  // Monthly performance grouping
  const monthMap = new Map<
    string,
    { month: string; count: number; revenue: number; points: number }
  >();
  for (const b of nonCancelled) {
    const m = (b.created_at || b.travel_date || '').slice(0, 7) || '2026-12';
    const cur = monthMap.get(m) || { month: m, count: 0, revenue: 0, points: 0 };
    cur.count += 1;
    cur.revenue += Number(b.total_amount || 0);
    cur.points += Number(b.points || 0);
    monthMap.set(m, cur);
  }
  const monthlyPerformance = Array.from(monthMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  // Admin & Service Manager: per-salesperson performance breakdown
  let salespersonLeaderboard: SalespersonPerformance[] | undefined;
  if (user.role === 'admin' || user.role === 'service_manager') {
    const salespeople = store.users.filter((u) => u.role === 'salesperson');
    salespersonLeaderboard = salespeople.map((sp) => {
      const spBookings = store.bookings.filter((b) => b.salesperson_id === sp.id);
      const spActive = spBookings.filter((b) => b.status !== 'Cancelled');
      const spMonthMap = new Map<
        string,
        { month: string; count: number; revenue: number; points: number }
      >();
      for (const b of spActive) {
        const m = (b.created_at || b.travel_date || '').slice(0, 7) || '2026-12';
        const cur = spMonthMap.get(m) || { month: m, count: 0, revenue: 0, points: 0 };
        cur.count += 1;
        cur.revenue += Number(b.total_amount || 0);
        cur.points += Number(b.points || 0);
        spMonthMap.set(m, cur);
      }
      return {
        user_id: sp.id,
        name: sp.name,
        email: sp.email,
        is_active: sp.is_active,
        total_bookings: spBookings.length,
        confirmed_bookings: spBookings.filter(
          (b) => b.status === 'Confirmed' || b.status === 'Completed'
        ).length,
        cancelled_bookings: spBookings.filter((b) => b.status === 'Cancelled').length,
        pending_bookings: spBookings.filter(
          (b) => b.status === 'Pending' || b.status === 'Payment Pending'
        ).length,
        total_revenue: spActive.reduce((s, b) => s + Number(b.total_amount || 0), 0),
        total_collected: spActive.reduce((s, b) => s + Number(b.advance_paid || 0), 0),
        total_balance: spActive.reduce((s, b) => s + Number(b.balance_amount || 0), 0),
        total_points: spActive.reduce((s, b) => s + Number(b.points || 0), 0),
        monthly: Array.from(spMonthMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
      };
    });
  }

  const tomorrowReminders =
    user.role === 'salesperson'
      ? []
      : [...store.reminders].sort((a, b) => b.id - a.id);

  const recentBookings = [...scopedBookings]
    .sort((a, b) => b.id - a.id)
    .slice(0, 8)
    .map((b) => sanitizeBookingForUser(b, user.role));

  const recentAuditLogs =
    user.role === 'salesperson'
      ? []
      : [...store.audit_logs].sort((a, b) => b.id - a.id).slice(0, 12);

  res.json({
    role: user.role,
    summary: {
      totalBookings: scopedBookings.length,
      confirmedBookings,
      cancelledBookings,
      pendingBookings,
      completedBookings,
      totalRevenue,
      totalCollected,
      totalBalance,
      totalPoints,
      totalServiceCharges,
    },
    monthlyPerformance,
    salespersonLeaderboard,
    unreadRemindersCount: tomorrowReminders.filter((r) => !r.is_read).length,
    tomorrowReminders,
    recentBookings,
    recentAuditLogs,
  });
});

// List Bookings (Role-scoped + confidentiality enforced)
app.get('/api/bookings', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const { status, salesperson_id, q } = req.query;

  let rows =
    user.role === 'salesperson'
      ? store.bookings.filter((b) => b.salesperson_id === user.id)
      : [...store.bookings];

  if (status && status !== 'All') {
    rows = rows.filter((b) => b.status === status);
  }
  if (salesperson_id && salesperson_id !== 'All' && user.role !== 'salesperson') {
    rows = rows.filter((b) => b.salesperson_id === Number(salesperson_id));
  }
  if (q && typeof q === 'string' && q.trim()) {
    const term = q.trim().toLowerCase();
    rows = rows.filter(
      (b) =>
        b.booking_ref.toLowerCase().includes(term) ||
        b.customer_name.toLowerCase().includes(term) ||
        b.phone.toLowerCase().includes(term) ||
        b.destination.toLowerCase().includes(term) ||
        b.resort_name.toLowerCase().includes(term) ||
        b.salesperson_name.toLowerCase().includes(term)
    );
  }

  rows.sort((a, b) => b.id - a.id);
  res.json(rows.map((b) => sanitizeBookingForUser(b, user.role)));
});

// Single Booking with payments & audit log
app.get('/api/bookings/:id', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const id = Number(req.params.id);
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  if (user.role === 'salesperson' && booking.salesperson_id !== user.id) {
    return res.status(403).json({ error: 'You can only view your own bookings.' });
  }

  const payments = store.payments
    .filter((p) => p.booking_id === id)
    .sort((a, b) => b.id - a.id);
  const auditLogs =
    user.role === 'salesperson'
      ? []
      : store.audit_logs.filter((a) => a.booking_id === id).sort((a, b) => b.id - a.id);

  res.json({
    ...sanitizeBookingForUser(booking, user.role),
    payments,
    auditLogs,
  });
});

// Submit New Booking (locks immediately + sends dual separated emails)
app.post('/api/bookings', requireAuth, async (req: AuthedRequest, res) => {
  const user = req.user!;
  const store = getStore();
  const b = req.body;

  if (!b.customer_name || !b.phone || !b.email || !b.destination || !b.travel_date) {
    return res.status(400).json({
      error: 'Customer Name, Phone, Email, Destination, and Travel Date are required.',
    });
  }

  const passengers = Math.max(1, Number(b.passengers_count || 1));
  const pricePerPerson = Math.max(0, Number(b.package_price_per_person || 0));
  const totalAmount = Math.round(pricePerPerson * passengers);
  const advancePaid = Math.max(0, Number(b.advance_paid || 0));
  const balanceAmount = Math.max(0, totalAmount - advancePaid);

  const isPrivileged = user.role === 'admin' || user.role === 'service_manager';
  const travelCharges = isPrivileged ? Math.max(0, Number(b.travel_charges || 0)) : 0;
  const perPersonTravelCharges = isPrivileged
    ? Number(b.per_person_travel_charges || (passengers ? Math.round(travelCharges / passengers) : 0))
    : 0;
  const serviceCharge = isPrivileged ? Math.max(0, Number(b.service_charge || 0)) : 0;
  // Auto-calculate points from Admin settings if not supplied by Service Manager/Admin
  const ratePer1k = Number(store.settings.points_per_1000_inr ?? 2);
  const minPts = Number(store.settings.min_points_per_booking ?? 10);
  const autoPoints = Math.max(minPts, Math.round((totalAmount / 1000) * ratePer1k));
  const points = isPrivileged && b.points !== undefined ? Number(b.points) : autoPoints;

  let salespersonId = user.id;
  let salespersonName = user.name;
  if (isPrivileged && b.salesperson_id) {
    const sp = store.users.find((u) => u.id === Number(b.salesperson_id));
    if (sp) {
      salespersonId = sp.id;
      salespersonName = sp.name;
    }
  }

  const initialStatus: BookingStatus =
    isPrivileged && b.status
      ? b.status
      : balanceAmount === 0 && totalAmount > 0
      ? 'Confirmed'
      : advancePaid > 0
      ? 'Payment Pending'
      : 'Pending';

  store.counters.booking += 1;
  const id = store.counters.booking;
  const bookingRef = nextBookingRef();
  const now = nowTimestamp();

  const created: Booking = {
    id,
    booking_ref: bookingRef,
    status: initialStatus,
    is_locked: store.settings.lock_salesperson_bookings !== false,
    salesperson_id: salespersonId,
    salesperson_name: salespersonName,

    customer_name: String(b.customer_name).trim(),
    phone: String(b.phone).trim(),
    alternate_phone: String(b.alternate_phone || '').trim(),
    email: String(b.email).trim(),
    customer_location: String(b.customer_location || '').trim(),

    destination: String(b.destination).trim(),
    travel_date: String(b.travel_date),
    check_in: String(b.check_in || b.travel_date),
    check_out: String(b.check_out || b.travel_date),
    pickup_location: String(b.pickup_location || '').trim(),
    pickup_time: String(b.pickup_time || '').trim(),
    drop_location: String(b.drop_location || '').trim(),
    drop_time: String(b.drop_time || '').trim(),

    resort_name: String(b.resort_name || '').trim(),
    alternate_resort: String(b.alternate_resort || '').trim(),
    meal_plan: String(b.meal_plan || 'MAP (Breakfast & Dinner)').trim(),
    early_checkin_paid: isPrivileged && b.early_checkin_paid === 'Yes' ? 'Yes' : 'No',

    activities: String(b.activities || '').trim(),
    sightseeing: String(b.sightseeing || '').trim(),
    itinerary: String(b.itinerary || '').trim(),
    passengers_count: passengers,
    package_price_per_person: pricePerPerson,
    total_amount: totalAmount,
    advance_paid: advancePaid,
    balance_amount: balanceAmount,

    travel_charges: travelCharges,
    per_person_travel_charges: perPersonTravelCharges,
    internal_remarks: isPrivileged ? String(b.internal_remarks || '').trim() : '',
    service_charge: serviceCharge,
    points,

    reminder_sent_for_date: null,
    created_at: now,
    updated_at: now,
  };

  store.bookings.push(created);

  if (advancePaid > 0) {
    store.counters.payment += 1;
    store.payments.push({
      id: store.counters.payment,
      receipt_no: nextReceiptNo(),
      booking_id: id,
      booking_ref: bookingRef,
      customer_name: created.customer_name,
      amount: advancePaid,
      payment_date: now.slice(0, 10),
      method: b.payment_method || 'UPI',
      transaction_ref: String(b.transaction_ref || '').trim(),
      notes: 'Advance payment at booking submission',
      recorded_by: user.name,
      created_at: now,
    });
  }

  store.counters.audit += 1;
  store.audit_logs.push({
    id: store.counters.audit,
    booking_id: id,
    booking_ref: bookingRef,
    field_label: 'Booking Submitted & Locked',
    previous_value: 'New Draft',
    new_value: `${bookingRef} (${passengers} Pax, Total ₹${totalAmount.toLocaleString('en-IN')})`,
    changed_by: user.name,
    changed_by_role: user.role,
    changed_at: now,
  });

  saveStore();

  // Trigger both separated automated emails immediately
  const emailLogs = await dispatchNewBookingEmails(created);
  // Also evaluate tomorrow reminder immediately in case travel_date === tomorrow
  await runTravelReminderSweep();

  res.status(201).json({
    booking: sanitizeBookingForUser(created, user.role),
    emails_triggered: emailLogs.map((e) => ({
      id: e.id,
      email_type: e.email_type,
      recipient_email: e.recipient_email,
      delivery_status: e.delivery_status,
    })),
  });
});

// Edit Booking — ONLY Service Manager or Admin (Salesperson gets 403)
app.put(
  '/api/bookings/:id',
  requireAuth,
  requireRoles('service_manager', 'admin'),
  async (req: AuthedRequest, res) => {
    const user = req.user!;
    const store = getStore();
    const id = Number(req.params.id);
    const idx = store.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Booking not found' });

    const existing = store.bookings[idx];
    const b = req.body;

    const passengers = Math.max(1, Number(b.passengers_count ?? existing.passengers_count));
    const pricePerPerson = Math.max(
      0,
      Number(b.package_price_per_person ?? existing.package_price_per_person)
    );
    const totalAmount = Math.round(passengers * pricePerPerson);
    const advancePaid = Math.max(0, Number(b.advance_paid ?? existing.advance_paid));
    const balanceAmount = Math.max(0, totalAmount - advancePaid);

    const updated: Booking = {
      ...existing,
      status: (b.status ?? existing.status) as BookingStatus,
      customer_name: b.customer_name ?? existing.customer_name,
      phone: b.phone ?? existing.phone,
      alternate_phone: b.alternate_phone ?? existing.alternate_phone,
      email: b.email ?? existing.email,
      customer_location: b.customer_location ?? existing.customer_location,

      destination: b.destination ?? existing.destination,
      travel_date: b.travel_date ?? existing.travel_date,
      check_in: b.check_in ?? existing.check_in,
      check_out: b.check_out ?? existing.check_out,
      pickup_location: b.pickup_location ?? existing.pickup_location,
      pickup_time: b.pickup_time ?? existing.pickup_time,
      drop_location: b.drop_location ?? existing.drop_location,
      drop_time: b.drop_time ?? existing.drop_time,

      resort_name: b.resort_name ?? existing.resort_name,
      alternate_resort: b.alternate_resort ?? existing.alternate_resort,
      meal_plan: b.meal_plan ?? existing.meal_plan,
      early_checkin_paid: b.early_checkin_paid ?? existing.early_checkin_paid ?? 'No',

      activities: b.activities ?? existing.activities,
      sightseeing: b.sightseeing ?? existing.sightseeing,
      itinerary: b.itinerary ?? existing.itinerary,
      passengers_count: passengers,
      package_price_per_person: pricePerPerson,
      total_amount: totalAmount,
      advance_paid: advancePaid,
      balance_amount: balanceAmount,

      travel_charges: Number(b.travel_charges ?? existing.travel_charges ?? 0),
      per_person_travel_charges: Number(
        b.per_person_travel_charges ?? existing.per_person_travel_charges ?? 0
      ),
      internal_remarks: b.internal_remarks ?? existing.internal_remarks ?? '',
      service_charge: Number(b.service_charge ?? existing.service_charge ?? 0),
      points: Number(b.points ?? existing.points ?? 0),
      updated_at: nowTimestamp(),
    };

    // Reset reminder schedule automatically if travel_date changed
    if (updated.travel_date !== existing.travel_date) {
      updated.reminder_sent_for_date = null;
      store.reminders = store.reminders.filter((r) => r.booking_id !== id);
    }

    // Cancelled bookings must not trigger/retain active travel reminders
    if (updated.status === 'Cancelled') {
      store.reminders = store.reminders.filter((r) => r.booking_id !== id);
    }

    // Record field-by-field audit trail
    const auditedFields: Array<[string, keyof Booking]> = [
      ['Booking Status', 'status'],
      ['Customer Name', 'customer_name'],
      ['Phone Number', 'phone'],
      ['Alternate Phone', 'alternate_phone'],
      ['Email ID', 'email'],
      ['Customer Location', 'customer_location'],
      ['Destination', 'destination'],
      ['Travel Date', 'travel_date'],
      ['Check-in Date', 'check_in'],
      ['Check-out Date', 'check_out'],
      ['Pickup Location', 'pickup_location'],
      ['Pickup Time', 'pickup_time'],
      ['Drop Location', 'drop_location'],
      ['Drop Time', 'drop_time'],
      ['Resort Name', 'resort_name'],
      ['Alternate Resort', 'alternate_resort'],
      ['Meal Plan', 'meal_plan'],
      ['Early Check-in Paid', 'early_checkin_paid'],
      ['Activities', 'activities'],
      ['Sightseeing', 'sightseeing'],
      ['Itinerary', 'itinerary'],
      ['Passengers', 'passengers_count'],
      ['Package Price / Person', 'package_price_per_person'],
      ['Total Amount', 'total_amount'],
      ['Advance Paid', 'advance_paid'],
      ['Balance Amount', 'balance_amount'],
      ['Travel Charges', 'travel_charges'],
      ['Per Person Travel Charges', 'per_person_travel_charges'],
      ['Internal Remarks', 'internal_remarks'],
      ['Service Charge', 'service_charge'],
      ['Salesperson Points', 'points'],
    ];

    for (const [label, key] of auditedFields) {
      recordAuditDiff(id, existing.booking_ref, label, existing[key], updated[key], user);
    }

    store.bookings[idx] = updated;
    saveStore();

    await runTravelReminderSweep();
    res.json(updated);
  }
);

// Update Status — ONLY Service Manager or Admin
app.patch(
  '/api/bookings/:id/status',
  requireAuth,
  requireRoles('service_manager', 'admin'),
  async (req: AuthedRequest, res) => {
    const user = req.user!;
    const store = getStore();
    const id = Number(req.params.id);
    const booking = store.bookings.find((b) => b.id === id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const nextStatus = req.body.status as BookingStatus;
    recordAuditDiff(id, booking.booking_ref, 'Booking Status', booking.status, nextStatus, user);
    booking.status = nextStatus;
    booking.updated_at = nowTimestamp();

    if (nextStatus === 'Cancelled') {
      store.reminders = store.reminders.filter((r) => r.booking_id !== id);
    }
    saveStore();
    await runTravelReminderSweep();
    res.json(booking);
  }
);

// Delete Booking — Admin only
app.delete(
  '/api/bookings/:id',
  requireAuth,
  requireRoles('admin'),
  (req: AuthedRequest, res) => {
    const store = getStore();
    const id = Number(req.params.id);
    store.bookings = store.bookings.filter((b) => b.id !== id);
    store.payments = store.payments.filter((p) => p.booking_id !== id);
    store.reminders = store.reminders.filter((r) => r.booking_id !== id);
    saveStore();
    res.json({ ok: true });
  }
);

// Record Additional Payment — ONLY Service Manager or Admin
app.post(
  '/api/payments',
  requireAuth,
  requireRoles('service_manager', 'admin'),
  (req: AuthedRequest, res) => {
    const user = req.user!;
    const store = getStore();
    const p = req.body;
    const booking = store.bookings.find((b) => b.id === Number(p.booking_id));
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const amount = Number(p.amount || 0);
    if (amount <= 0) return res.status(400).json({ error: 'Amount must be greater than zero' });

    store.counters.payment += 1;
    const now = nowTimestamp();
    const payment = {
      id: store.counters.payment,
      receipt_no: nextReceiptNo(),
      booking_id: booking.id,
      booking_ref: booking.booking_ref,
      customer_name: booking.customer_name,
      amount,
      payment_date: String(p.payment_date || now.slice(0, 10)),
      method: p.method || 'UPI',
      transaction_ref: String(p.transaction_ref || '').trim(),
      notes: String(p.notes || '').trim(),
      recorded_by: user.name,
      created_at: now,
    };

    store.payments.push(payment);

    const prevAdvance = booking.advance_paid;
    const prevBalance = booking.balance_amount;
    const prevStatus = booking.status;

    booking.advance_paid = prevAdvance + amount;
    booking.balance_amount = Math.max(0, booking.total_amount - booking.advance_paid);
    if (booking.balance_amount === 0 && booking.status !== 'Cancelled' && booking.status !== 'Completed') {
      booking.status = 'Confirmed';
    }
    booking.updated_at = now;

    recordAuditDiff(booking.id, booking.booking_ref, 'Advance Paid', prevAdvance, booking.advance_paid, user);
    recordAuditDiff(booking.id, booking.booking_ref, 'Balance Amount', prevBalance, booking.balance_amount, user);
    recordAuditDiff(booking.id, booking.booking_ref, 'Booking Status', prevStatus, booking.status, user);
    saveStore();

    res.status(201).json(payment);
  }
);

app.get('/api/payments', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const store = getStore();
  if (user.role === 'salesperson') {
    const ownIds = new Set(
      store.bookings.filter((b) => b.salesperson_id === user.id).map((b) => b.id)
    );
    return res.json(
      store.payments.filter((p) => ownIds.has(p.booking_id)).sort((a, b) => b.id - a.id)
    );
  }
  res.json([...store.payments].sort((a, b) => b.id - a.id));
});

// Travel Reminders (Service Manager & Admin)
app.get(
  '/api/reminders',
  requireAuth,
  requireRoles('service_manager', 'admin'),
  async (_req, res) => {
    await runTravelReminderSweep();
    const store = getStore();
    res.json([...store.reminders].sort((a, b) => b.id - a.id));
  }
);

app.patch(
  '/api/reminders/:id/read',
  requireAuth,
  requireRoles('service_manager', 'admin'),
  (req, res) => {
    const store = getStore();
    const item = store.reminders.find((r) => r.id === Number(req.params.id));
    if (!item) return res.status(404).json({ error: 'Reminder not found' });
    item.is_read = true;
    saveStore();
    res.json(item);
  }
);

// Email Outbox & Settings (Service Manager & Admin)
function safeSettings() {
  const store = getStore();
  const { smtp_pass, ...rest } = store.settings;
  return {
    ...rest,
    smtp_pass_configured: Boolean(smtp_pass || process.env.SMTP_PASS),
  };
}

app.get(
  '/api/emails',
  requireAuth,
  requireRoles('service_manager', 'admin'),
  (_req, res) => {
    const store = getStore();
    const s = store.settings;
    res.json({
      settings: safeSettings(),
      smtp_configured: Boolean(
        (s.smtp_host || process.env.SMTP_HOST) &&
          (s.smtp_user || process.env.SMTP_USER) &&
          (s.smtp_pass || process.env.SMTP_PASS)
      ),
      logs: [...store.email_logs].sort((a, b) => b.id - a.id),
    });
  }
);

app.get(
  '/api/settings',
  requireAuth,
  requireRoles('admin', 'service_manager'),
  (_req, res) => {
    res.json(safeSettings());
  }
);

app.patch(
  '/api/settings',
  requireAuth,
  requireRoles('admin', 'service_manager'),
  (req: AuthedRequest, res) => {
    const store = getStore();
    const isAdmin = req.user!.role === 'admin';
    const b = req.body;

    if (b.service_manager_email !== undefined) {
      store.settings.service_manager_email = String(b.service_manager_email).trim();
    }

    if (isAdmin) {
      if (b.company_name !== undefined) store.settings.company_name = String(b.company_name).trim();
      if (b.website_url !== undefined) store.settings.website_url = String(b.website_url).trim();
      if (b.support_phone !== undefined) store.settings.support_phone = String(b.support_phone).trim();
      if (b.admin_cc_email !== undefined) store.settings.admin_cc_email = String(b.admin_cc_email).trim();
      if (b.auto_send_customer_email !== undefined)
        store.settings.auto_send_customer_email = Boolean(b.auto_send_customer_email);
      if (b.auto_send_manager_email !== undefined)
        store.settings.auto_send_manager_email = Boolean(b.auto_send_manager_email);
      if (b.auto_travel_reminders !== undefined)
        store.settings.auto_travel_reminders = Boolean(b.auto_travel_reminders);
      if (b.lock_salesperson_bookings !== undefined)
        store.settings.lock_salesperson_bookings = Boolean(b.lock_salesperson_bookings);
      if (b.points_per_1000_inr !== undefined)
        store.settings.points_per_1000_inr = Math.max(0, Number(b.points_per_1000_inr));
      if (b.min_points_per_booking !== undefined)
        store.settings.min_points_per_booking = Math.max(0, Number(b.min_points_per_booking));
      if (b.smtp_host !== undefined) store.settings.smtp_host = String(b.smtp_host).trim();
      if (b.smtp_port !== undefined) store.settings.smtp_port = Number(b.smtp_port || 587);
      if (b.smtp_user !== undefined) store.settings.smtp_user = String(b.smtp_user).trim();
      if (b.smtp_from !== undefined) store.settings.smtp_from = String(b.smtp_from).trim();
      if (b.smtp_pass !== undefined && String(b.smtp_pass).trim() !== '') {
        store.settings.smtp_pass = String(b.smtp_pass).trim();
      }
      if (b.clear_smtp_pass) {
        store.settings.smtp_pass = '';
      }
    }

    saveStore();
    res.json(safeSettings());
  }
);

app.post(
  '/api/settings/test-email',
  requireAuth,
  requireRoles('admin', 'service_manager'),
  async (req, res) => {
    const store = getStore();
    const to = String(req.body?.to_email || store.settings.service_manager_email).trim();
    const log = await dispatchTestEmail(to);
    res.json(log);
  }
);

// Package Templates CRUD (Admin only)
app.post('/api/templates', requireAuth, requireRoles('admin'), (req, res) => {
  const store = getStore();
  const t = req.body;
  if (!t.name || !t.destination) {
    return res.status(400).json({ error: 'Template name and destination are required' });
  }
  store.counters.template += 1;
  const created = {
    id: store.counters.template,
    name: String(t.name).trim(),
    destination: String(t.destination).trim(),
    duration_nights: Math.max(1, Number(t.duration_nights || 2)),
    price_per_person: Math.max(0, Number(t.price_per_person || 5555)),
    resort_name: String(t.resort_name || '').trim(),
    alternate_resort: String(t.alternate_resort || '').trim(),
    meal_plan: String(t.meal_plan || 'MAP (Breakfast & Dinner)').trim(),
    activities: String(t.activities || '').trim(),
    sightseeing: String(t.sightseeing || '').trim(),
    itinerary: String(t.itinerary || '').trim(),
  };
  store.templates.push(created);
  saveStore();
  res.status(201).json(created);
});

app.put('/api/templates/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  const idx = store.templates.findIndex((t) => t.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Template not found' });
  store.templates[idx] = {
    ...store.templates[idx],
    ...req.body,
    id,
    duration_nights: Number(req.body.duration_nights ?? store.templates[idx].duration_nights),
    price_per_person: Number(req.body.price_per_person ?? store.templates[idx].price_per_person),
  };
  saveStore();
  res.json(store.templates[idx]);
});

app.delete('/api/templates/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const store = getStore();
  const id = Number(req.params.id);
  store.templates = store.templates.filter((t) => t.id !== id);
  saveStore();
  res.json({ ok: true });
});

// Admin CSV Export of All Bookings
app.get('/api/admin/export-bookings', requireAuth, requireRoles('admin'), (_req, res) => {
  const store = getStore();
  const headers = [
    'Booking ID',
    'Status',
    'Salesperson',
    'Customer Name',
    'Phone',
    'Alternate Phone',
    'Email',
    'Customer Location',
    'Destination',
    'Travel Date',
    'Check-in',
    'Check-out',
    'Pickup Location',
    'Pickup Time',
    'Drop Location',
    'Drop Time',
    'Resort Name',
    'Alternate Resort',
    'Meal Plan',
    'Early Check-in Paid',
    'Passengers',
    'Price Per Person',
    'Total Amount',
    'Advance Paid',
    'Balance Amount',
    'Travel Charges',
    'Per Person Travel Charges',
    'Service Charge',
    'Points',
    'Internal Remarks',
    'Created At',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = store.bookings.map((b) =>
    [
      b.booking_ref,
      b.status,
      b.salesperson_name,
      b.customer_name,
      b.phone,
      b.alternate_phone,
      b.email,
      b.customer_location,
      b.destination,
      b.travel_date,
      b.check_in,
      b.check_out,
      b.pickup_location,
      b.pickup_time,
      b.drop_location,
      b.drop_time,
      b.resort_name,
      b.alternate_resort,
      b.meal_plan,
      b.early_checkin_paid || 'No',
      b.passengers_count,
      b.package_price_per_person,
      b.total_amount,
      b.advance_paid,
      b.balance_amount,
      b.travel_charges ?? 0,
      b.per_person_travel_charges ?? 0,
      b.service_charge ?? 0,
      b.points ?? 0,
      b.internal_remarks || '',
      b.created_at,
    ]
      .map(esc)
      .join(',')
  );
  const csv = [headers.map(esc).join(','), ...rows].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="vistara-bookings-export.csv"');
  res.send(csv);
});

// Audit Logs (Service Manager & Admin)
app.get(
  '/api/audit-logs',
  requireAuth,
  requireRoles('service_manager', 'admin'),
  (_req, res) => {
    const store = getStore();
    res.json([...store.audit_logs].sort((a, b) => b.id - a.id));
  }
);

// User / Salesperson Account Management (Admin only)
app.get('/api/users', requireAuth, requireRoles('admin'), (_req, res) => {
  const store = getStore();
  res.json(
    store.users.map(({ password_hash: _ph, ...safe }) => safe)
  );
});

app.post('/api/users', requireAuth, requireRoles('admin'), (req, res) => {
  const store = getStore();
  const { name, email, phone, role, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: 'A user with this email already exists' });
  }
  store.counters.user += 1;
  const created: StoredUser = {
    id: store.counters.user,
    name: String(name).trim(),
    email: cleanEmail,
    phone: String(phone || '').trim(),
    role: (role as UserRole) || 'salesperson',
    password_hash: hashPassword(String(password)),
    is_active: true,
    created_at: nowTimestamp(),
  };
  store.users.push(created);
  saveStore();
  const { password_hash: _ph, ...safe } = created;
  res.status(201).json(safe);
});

app.patch('/api/users/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res) => {
  const store = getStore();
  const targetId = Number(req.params.id);
  const user = store.users.find((u) => u.id === targetId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (targetId === req.user!.id && req.body.is_active === false) {
    return res.status(400).json({ error: 'You cannot disable your own active Admin account' });
  }
  if (targetId === req.user!.id && req.body.role && req.body.role !== 'admin') {
    return res.status(400).json({ error: 'You cannot demote your own Admin role' });
  }
  if (req.body.name !== undefined) user.name = String(req.body.name).trim();
  if (req.body.email !== undefined) user.email = String(req.body.email).trim().toLowerCase();
  if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
  if (req.body.role !== undefined) user.role = req.body.role as UserRole;
  if (req.body.is_active !== undefined) user.is_active = Boolean(req.body.is_active);
  if (req.body.password && String(req.body.password).trim()) {
    user.password_hash = hashPassword(String(req.body.password).trim());
  }
  saveStore();
  const { password_hash: _ph, ...safe } = user;
  res.json(safe);
});

app.delete('/api/users/:id', requireAuth, requireRoles('admin'), (req: AuthedRequest, res) => {
  const store = getStore();
  const targetId = Number(req.params.id);
  if (targetId === req.user!.id) {
    return res.status(400).json({ error: 'You cannot delete your own active Admin account' });
  }
  store.users = store.users.filter((u) => u.id !== targetId);
  saveStore();
  res.json({ ok: true });
});

// Explicit 404 for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Local server startup + daily background reminder scheduler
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
    console.log(`Vistara Holidays BMS running on http://localhost:${PORT}`);
    // Run automatic 1-day-before-travel sweep on startup and every hour
    runTravelReminderSweep().catch(() => {});
    setInterval(() => {
      runTravelReminderSweep().catch(() => {});
    }, 60 * 60 * 1000);
  });
}

export default app;
