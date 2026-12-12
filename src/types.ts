export type UserRole = 'admin' | 'service_manager' | 'salesperson';

export interface UserAccount {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Payment Pending'
  | 'Cancelled'
  | 'Completed';

export interface Booking {
  id: number;
  booking_ref: string;
  status: BookingStatus;
  is_locked: boolean;
  salesperson_id: number;
  salesperson_name: string;

  // A. Customer Details
  customer_name: string;
  phone: string;
  alternate_phone: string;
  email: string;
  customer_location: string;

  // B. Travel Details
  destination: string;
  travel_date: string;
  check_in: string;
  check_out: string;
  pickup_location: string;
  pickup_time: string;
  drop_location: string;
  drop_time: string;

  // C. Accommodation Details
  resort_name: string;
  alternate_resort: string;
  meal_plan: string;
  early_checkin_paid?: 'Yes' | 'No'; // Service Manager & Admin only

  // D. Package Details
  activities: string;
  sightseeing: string;
  itinerary: string;
  passengers_count: number;
  package_price_per_person: number;
  total_amount: number;
  advance_paid: number;
  balance_amount: number;

  // E. Internal Information (Service Manager & Admin only)
  travel_charges?: number;
  per_person_travel_charges?: number;
  internal_remarks?: string;
  service_charge?: number;
  points?: number;

  reminder_sent_for_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentRecord {
  id: number;
  receipt_no: string;
  booking_id: number;
  booking_ref: string;
  customer_name: string;
  amount: number;
  payment_date: string;
  method: 'UPI' | 'PayU' | 'Bank Transfer' | 'Cash';
  transaction_ref: string;
  notes: string;
  recorded_by: string;
  created_at: string;
}

export interface BookingAuditEntry {
  id: number;
  booking_id: number;
  booking_ref: string;
  field_label: string;
  previous_value: string;
  new_value: string;
  changed_by: string;
  changed_by_role: UserRole;
  changed_at: string;
}

export interface EmailDispatchLog {
  id: number;
  booking_id: number;
  booking_ref: string;
  email_type: 'customer_confirmation' | 'service_manager_alert' | 'travel_day_reminder';
  recipient_email: string;
  recipient_role: 'customer' | 'service_manager';
  subject: string;
  html_body: string;
  delivery_status: 'sent' | 'simulated' | 'failed';
  delivery_note: string;
  sent_at: string;
}

export interface TravelReminderNotification {
  id: number;
  booking_id: number;
  booking_ref: string;
  travel_date: string;
  customer_name: string;
  phone: string;
  destination: string;
  check_in: string;
  check_out: string;
  resort_name: string;
  pickup_location: string;
  pickup_time: string;
  drop_location: string;
  drop_time: string;
  activities: string;
  sightseeing: string;
  itinerary: string;
  advance_paid: number;
  balance_amount: number;
  internal_remarks: string;
  salesperson_name: string;
  is_read: boolean;
  triggered_at: string;
}

export interface PackageTemplate {
  id: number;
  name: string;
  destination: string;
  duration_nights: number;
  price_per_person: number;
  resort_name: string;
  alternate_resort: string;
  meal_plan: string;
  activities: string;
  sightseeing: string;
  itinerary: string;
}

export interface SalespersonPerformance {
  user_id: number;
  name: string;
  email: string;
  is_active: boolean;
  total_bookings: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  pending_bookings: number;
  total_revenue: number;
  total_collected: number;
  total_balance: number;
  total_points: number;
  monthly: Array<{ month: string; count: number; revenue: number; points: number }>;
}

export interface SystemSettings {
  company_name: string;
  website_url: string;
  support_phone: string;
  service_manager_email: string;
  admin_cc_email: string;
  auto_send_customer_email: boolean;
  auto_send_manager_email: boolean;
  auto_travel_reminders: boolean;
  lock_salesperson_bookings: boolean;
  points_per_1000_inr: number;
  min_points_per_booking: number;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_from: string;
  smtp_pass_configured?: boolean;
}

export interface DashboardResponse {
  role: UserRole;
  summary: {
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    pendingBookings: number;
    completedBookings: number;
    totalRevenue: number;
    totalCollected: number;
    totalBalance: number;
    totalPoints: number;
    totalServiceCharges?: number;
  };
  monthlyPerformance: Array<{ month: string; count: number; revenue: number; points: number }>;
  salespersonLeaderboard?: SalespersonPerformance[];
  unreadRemindersCount: number;
  tomorrowReminders: TravelReminderNotification[];
  recentBookings: Booking[];
  recentAuditLogs: BookingAuditEntry[];
}
