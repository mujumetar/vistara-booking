import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  Booking,
  BookingAuditEntry,
  EmailDispatchLog,
  PackageTemplate,
  PaymentRecord,
  SystemSettings,
  TravelReminderNotification,
  UserRole,
} from '../src/types.js';

export interface StoredUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  password_hash: string;
  is_active: boolean;
  created_at: string;
}

export interface VistaraBmsStore {
  users: StoredUser[];
  bookings: Booking[];
  payments: PaymentRecord[];
  audit_logs: BookingAuditEntry[];
  email_logs: EmailDispatchLog[];
  reminders: TravelReminderNotification[];
  templates: PackageTemplate[];
  settings: SystemSettings & { smtp_pass: string };
  counters: {
    user: number;
    booking: number;
    payment: number;
    audit: number;
    email: number;
    reminder: number;
    template: number;
  };
}

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(`vistara:${password}`).digest('hex');
}

function resolveStorePath(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'vistara-bms-v2.json');
  }
  const dataDir = path.resolve(process.cwd(), 'data');
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    return path.join(dataDir, 'vistara-bms-v2.json');
  } catch {
    return path.join(os.tmpdir(), 'vistara-bms-v2.json');
  }
}

export function istTodayDate(offsetDays = 0): string {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000 + offsetDays * 86400000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export function nowTimestamp(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function createSeedStore(): VistaraBmsStore {
  const created = nowTimestamp();
  const tomorrow = istTodayDate(1);
  const in3Days = istTodayDate(3);
  const in5Days = istTodayDate(5);
  const lastMonthDate = istTodayDate(-25);

  const users: StoredUser[] = [
    {
      id: 1,
      name: 'Mirza Saghir Ali (Admin)',
      email: 'admin@vistaraholiday.in',
      phone: '+91 97056 76863',
      role: 'admin',
      password_hash: hashPassword('Admin@123'),
      is_active: true,
      created_at: created,
    },
    {
      id: 2,
      name: 'Ramesh Nair (Service Manager)',
      email: 'manager@vistaraholiday.in',
      phone: '+91 77290 31603',
      role: 'service_manager',
      password_hash: hashPassword('Manager@123'),
      is_active: true,
      created_at: created,
    },
    {
      id: 3,
      name: 'Sai Kiran Reddy',
      email: 'sai@vistaraholiday.in',
      phone: '+91 97056 76863',
      role: 'salesperson',
      password_hash: hashPassword('Sales@123'),
      is_active: true,
      created_at: created,
    },
    {
      id: 4,
      name: 'Aravind Murugan',
      email: 'aravind@vistaraholiday.in',
      phone: '+91 77290 31603',
      role: 'salesperson',
      password_hash: hashPassword('Sales@123'),
      is_active: true,
      created_at: created,
    },
    {
      id: 5,
      name: 'Ankit Verma',
      email: 'ankit@vistaraholiday.in',
      phone: '+91 98164 29104',
      role: 'salesperson',
      password_hash: hashPassword('Sales@123'),
      is_active: true,
      created_at: created,
    },
  ];

  const templates: PackageTemplate[] = [
    {
      id: 1,
      name: 'Goa Premium Group & Bachelors Package (3N/4D)',
      destination: 'Goa',
      duration_nights: 3,
      price_per_person: 5555,
      resort_name: 'Palm Grove Beach Inn, Candolim',
      alternate_resort: 'Sea Breeze Calangute Resort',
      meal_plan: 'MAP (Breakfast & Dinner) + Cruise/Boat Meals',
      activities: 'Mandovi Luxury Dinner Cruise with Live DJ, Adventure Boat Party + 4 Water Sports (Jet Ski, Banana, Bumper, Speed Boat)',
      sightseeing: 'North Goa AC Tour: Fort Aguada, Sinquerim Fort & Beach, Anjuna, Vagator, Calangute & Baga',
      itinerary:
        'Day 1: Arrival pickup, hotel check-in, evening Mandovi River Luxury Dinner Cruise with DJ & buffet.\nDay 2: Adventure Boat Party with 4 water sports & onboard buffet lunch.\nDay 3: Full-day North Goa AC sightseeing tour (Fort Aguada, Sinquerim, Anjuna, Vagator).\nDay 4: Check-out at 11 AM & Airport/Station drop.',
    },
    {
      id: 2,
      name: 'Goa Couple Special with Two-Wheeler (2N/3D)',
      destination: 'Goa',
      duration_nights: 2,
      price_per_person: 6999,
      resort_name: 'Sea Breeze Calangute Resort',
      alternate_resort: 'Alor Grande Holiday Resort, Candolim',
      meal_plan: 'MAP (Daily Buffet Breakfast & Dinner)',
      activities: '3 Days Self-Ride Two-Wheeler (Activa), Mandovi River Dinner Cruise with DJ',
      sightseeing: 'Calangute, Baga, Anjuna, Chapora Fort Sunset, Old Goa Churches',
      itinerary:
        'Day 1: Arrival pickup, resort check-in, scooty handover, evening Mandovi Dinner Cruise.\nDay 2: Self-ride North Goa beach & sunset hopping.\nDay 3: Breakfast, scooty return & departure transfer.',
    },
    {
      id: 3,
      name: 'Hyderabad to Hyderabad Goa Couple Package (2N/3D)',
      destination: 'Goa',
      duration_nights: 2,
      price_per_person: 9999,
      resort_name: 'Sea Breeze Calangute Resort (Pool View)',
      alternate_resort: 'Bloom Suites Calangute',
      meal_plan: 'MAP (Breakfast & Dinner)',
      activities: 'HYD-GOA-HYD AC Sleeper Bus, Mandovi River Dinner Cruise, Telugu Coordinator',
      sightseeing: 'North & South Goa Highlights: Fort Aguada, Old Goa Basilica, Mangueshi Temple, Miramar Beach',
      itinerary:
        'Day 1: Morning bus arrival pickup, pool resort check-in, evening Mandovi Dinner Cruise.\nDay 2: Full-day North & South Goa sightseeing.\nDay 3: Leisure morning, check-out & return AC Sleeper Bus to Hyderabad.',
    },
    {
      id: 4,
      name: 'Manali Volvo Mountain Escape (2N/3D Stay)',
      destination: 'Manali',
      duration_nights: 2,
      price_per_person: 5499,
      resort_name: 'Snow Crest Mountain View Resort, Aleo',
      alternate_resort: 'Apple Country Resort, Manali',
      meal_plan: 'MAP (Veg Breakfast & Dinner)',
      activities: 'Delhi-Manali-Delhi Overnight AC Volvo, Solang Valley Snow Excursion',
      sightseeing: 'Hadimba Devi Temple, Van Vihar, Tibetan Monastery, Mall Road, Solang Valley, Kullu Valley & Vaishno Devi Temple',
      itinerary:
        'Day 1: Evening Delhi Volvo departure.\nDay 2: Morning Manali arrival, check-in & local sightseeing (Hadimba Temple, Mall Road).\nDay 3: Full-day Solang Valley & Nehru Kund excursion.\nDay 4: Check-out, Kullu Valley sightseeing & evening return Volvo to Delhi.',
    },
  ];

  const bookings: Booking[] = [
    {
      id: 1,
      booking_ref: 'VH-2026-1001',
      status: 'Confirmed',
      is_locked: true,
      salesperson_id: 3,
      salesperson_name: 'Sai Kiran Reddy',
      customer_name: 'Harsha Vardhan & Group',
      phone: '+91 90001 23498',
      alternate_phone: '+91 98480 11223',
      email: 'harsha.v@gmail.com',
      customer_location: 'Vijayawada, AP',
      destination: 'Goa',
      travel_date: tomorrow, // Triggers 1-day-before automatic reminder!
      check_in: tomorrow,
      check_out: istTodayDate(4),
      pickup_location: 'Madgaon Railway Station',
      pickup_time: '06:15 AM',
      drop_location: 'Madgaon Railway Station',
      drop_time: '04:30 PM',
      resort_name: 'Palm Grove Beach Inn, Candolim',
      alternate_resort: 'Sea Breeze Calangute Resort',
      meal_plan: 'MAP (Breakfast & Dinner) + Cruise Meals',
      early_checkin_paid: 'Yes',
      activities: 'Mandovi Luxury Dinner Cruise, Adventure Boat Party + 4 Water Sports',
      sightseeing: 'North Goa AC Tour: Fort Aguada, Sinquerim, Anjuna, Vagator',
      itinerary: templates[0].itinerary,
      passengers_count: 6,
      package_price_per_person: 5555,
      total_amount: 33330,
      advance_paid: 15000,
      balance_amount: 18330,
      travel_charges: 4200,
      per_person_travel_charges: 700,
      internal_remarks: 'Early check-in paid ₹1,500 to Rohan Naik; Ertiga driver Ramesh assigned for 06:15 AM pickup.',
      service_charge: 2400,
      points: 60,
      reminder_sent_for_date: null,
      created_at: created,
      updated_at: created,
    },
    {
      id: 2,
      booking_ref: 'VH-2026-1002',
      status: 'Payment Pending',
      is_locked: true,
      salesperson_id: 3,
      salesperson_name: 'Sai Kiran Reddy',
      customer_name: 'Nikhil & Swathi Reddy',
      phone: '+91 98482 11904',
      alternate_phone: '+91 98482 11905',
      email: 'nikhil.reddy@gmail.com',
      customer_location: 'Hyderabad, TS',
      destination: 'Goa',
      travel_date: in3Days,
      check_in: in3Days,
      check_out: istTodayDate(5),
      pickup_location: 'Panjim Bus Stand (HYD AC Sleeper)',
      pickup_time: '08:30 AM',
      drop_location: 'Mapusa Bus Stand',
      drop_time: '06:00 PM',
      resort_name: 'Sea Breeze Calangute Resort (Pool View)',
      alternate_resort: 'Bloom Suites Calangute',
      meal_plan: 'MAP (Breakfast & Dinner)',
      early_checkin_paid: 'No',
      activities: 'Mandovi River Dinner Cruise with Live DJ',
      sightseeing: 'North & South Goa Guided Sightseeing',
      itinerary: templates[2].itinerary,
      passengers_count: 2,
      package_price_per_person: 9999,
      total_amount: 19998,
      advance_paid: 6000,
      balance_amount: 13998,
      travel_charges: 5800,
      per_person_travel_charges: 2900,
      internal_remarks: 'Collect balance ₹13,998 before Hyderabad bus boarding. Anniversary flower decor requested.',
      service_charge: 1800,
      points: 40,
      reminder_sent_for_date: null,
      created_at: created,
      updated_at: created,
    },
    {
      id: 3,
      booking_ref: 'VH-2026-1003',
      status: 'Pending',
      is_locked: true,
      salesperson_id: 4,
      salesperson_name: 'Aravind Murugan',
      customer_name: 'Vigneshwaran & Friends',
      phone: '+91 94440 88211',
      alternate_phone: '',
      email: 'vignesh.s@yahoo.in',
      customer_location: 'Chennai, TN',
      destination: 'Goa',
      travel_date: in5Days,
      check_in: in5Days,
      check_out: istTodayDate(8),
      pickup_location: 'MOPA Airport (GOX)',
      pickup_time: '11:20 AM',
      drop_location: 'MOPA Airport (GOX)',
      drop_time: '03:00 PM',
      resort_name: 'Sea Breeze Calangute Resort',
      alternate_resort: 'Palm Grove Beach Inn',
      meal_plan: 'MAP (Breakfast & Dinner)',
      early_checkin_paid: 'No',
      activities: 'Two-Wheeler Rental (2 Activas), Mandovi Dinner Cruise',
      sightseeing: 'North Goa Beaches & Chapora Fort',
      itinerary: templates[1].itinerary,
      passengers_count: 4,
      package_price_per_person: 6999,
      total_amount: 27996,
      advance_paid: 10000,
      balance_amount: 17996,
      travel_charges: 3200,
      per_person_travel_charges: 800,
      internal_remarks: 'Tamil coordinator Aravind assigned. Verify original DL copies at check-in.',
      service_charge: 2000,
      points: 45,
      reminder_sent_for_date: null,
      created_at: created,
      updated_at: created,
    },
    {
      id: 4,
      booking_ref: 'VH-2026-1004',
      status: 'Completed',
      is_locked: true,
      salesperson_id: 5,
      salesperson_name: 'Ankit Verma',
      customer_name: 'Rohit Sharma & Family',
      phone: '+91 98180 67213',
      alternate_phone: '+91 98180 67200',
      email: 'rohit.sharma88@gmail.com',
      customer_location: 'New Delhi',
      destination: 'Manali',
      travel_date: lastMonthDate,
      check_in: lastMonthDate,
      check_out: istTodayDate(-22),
      pickup_location: 'Majnu Ka Tilla Volvo Stand, Delhi',
      pickup_time: '06:00 PM',
      drop_location: 'RK Ashram Marg, Delhi',
      drop_time: '07:30 AM',
      resort_name: 'Snow Crest Mountain View Resort, Aleo',
      alternate_resort: 'Apple Country Resort, Manali',
      meal_plan: 'MAP (Pure Veg Breakfast & Dinner)',
      early_checkin_paid: 'Yes',
      activities: 'Delhi-Manali AC Volvo, Solang Valley Snow Point',
      sightseeing: 'Hadimba Temple, Mall Road, Solang Valley, Kullu Shawl Factory',
      itinerary: templates[3].itinerary,
      passengers_count: 4,
      package_price_per_person: 5499,
      total_amount: 21996,
      advance_paid: 21996,
      balance_amount: 0,
      travel_charges: 8800,
      per_person_travel_charges: 2200,
      internal_remarks: 'Pure veg meals confirmed with Snow Crest kitchen. Completed with 5-star review.',
      service_charge: 1600,
      points: 50,
      reminder_sent_for_date: lastMonthDate,
      created_at: `${lastMonthDate} 10:00:00`,
      updated_at: created,
    },
  ];

  const payments: PaymentRecord[] = [
    {
      id: 1,
      receipt_no: 'RCP-2026-501',
      booking_id: 1,
      booking_ref: 'VH-2026-1001',
      customer_name: 'Harsha Vardhan & Group',
      amount: 15000,
      payment_date: istTodayDate(-4),
      method: 'UPI',
      transaction_ref: 'UPI-431982710092',
      notes: 'Initial booking advance via GPay',
      recorded_by: 'Sai Kiran Reddy',
      created_at: created,
    },
    {
      id: 2,
      receipt_no: 'RCP-2026-502',
      booking_id: 2,
      booking_ref: 'VH-2026-1002',
      customer_name: 'Nikhil & Swathi Reddy',
      amount: 6000,
      payment_date: istTodayDate(-3),
      method: 'PayU',
      transaction_ref: 'PAYU-991028371',
      notes: 'Online token advance',
      recorded_by: 'Sai Kiran Reddy',
      created_at: created,
    },
    {
      id: 3,
      receipt_no: 'RCP-2026-503',
      booking_id: 3,
      booking_ref: 'VH-2026-1003',
      customer_name: 'Vigneshwaran & Friends',
      amount: 10000,
      payment_date: istTodayDate(-2),
      method: 'UPI',
      transaction_ref: 'UPI-432019481120',
      notes: 'Advance token received',
      recorded_by: 'Aravind Murugan',
      created_at: created,
    },
    {
      id: 4,
      receipt_no: 'RCP-2026-504',
      booking_id: 4,
      booking_ref: 'VH-2026-1004',
      customer_name: 'Rohit Sharma & Family',
      amount: 21996,
      payment_date: lastMonthDate,
      method: 'Bank Transfer',
      transaction_ref: 'IMPS-8827162519',
      notes: 'Full payment settled',
      recorded_by: 'Ramesh Nair (Service Manager)',
      created_at: created,
    },
  ];

  const audit_logs: BookingAuditEntry[] = [
    {
      id: 1,
      booking_id: 1,
      booking_ref: 'VH-2026-1001',
      field_label: 'Early Check-in Paid',
      previous_value: 'No',
      new_value: 'Yes',
      changed_by: 'Ramesh Nair (Service Manager)',
      changed_by_role: 'service_manager',
      changed_at: created,
    },
    {
      id: 2,
      booking_id: 1,
      booking_ref: 'VH-2026-1001',
      field_label: 'Booking Status',
      previous_value: 'Pending',
      new_value: 'Confirmed',
      changed_by: 'Ramesh Nair (Service Manager)',
      changed_by_role: 'service_manager',
      changed_at: created,
    },
  ];

  return {
    users,
    bookings,
    payments,
    audit_logs,
    email_logs: [],
    reminders: [],
    templates,
    settings: {
      company_name: 'Vistara Holidays',
      website_url: 'https://www.vistaraholiday.in',
      support_phone: '+91 97056 76863 / +91 77290 31603',
      service_manager_email: process.env.SERVICE_MANAGER_EMAIL || 'manager@vistaraholiday.in',
      admin_cc_email: process.env.ADMIN_CC_EMAIL || '',
      auto_send_customer_email: true,
      auto_send_manager_email: true,
      auto_travel_reminders: true,
      lock_salesperson_bookings: true,
      points_per_1000_inr: 2,
      min_points_per_booking: 10,
      smtp_host: process.env.SMTP_HOST || '',
      smtp_port: Number(process.env.SMTP_PORT || 587),
      smtp_user: process.env.SMTP_USER || '',
      smtp_pass: process.env.SMTP_PASS || '',
      smtp_from: process.env.SMTP_FROM || '',
    },
    counters: {
      user: 5,
      booking: 4,
      payment: 4,
      audit: 2,
      email: 0,
      reminder: 0,
      template: 4,
    },
  };
}

let memoryStore: VistaraBmsStore | null = null;
const storePath = resolveStorePath();

export function getStore(): VistaraBmsStore {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(storePath)) {
      const raw = fs.readFileSync(storePath, 'utf8');
      if (raw.trim()) {
        memoryStore = JSON.parse(raw) as VistaraBmsStore;
        return memoryStore;
      }
    }
  } catch {
    // Re-seed if unreadable
  }
  memoryStore = createSeedStore();
  saveStore();
  return memoryStore;
}

export function saveStore(): void {
  if (!memoryStore) return;
  try {
    fs.writeFileSync(storePath, JSON.stringify(memoryStore, null, 2), 'utf8');
  } catch {
    // In-memory store remains active on strictly read-only runtimes
  }
}
