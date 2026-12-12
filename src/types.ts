export interface ItineraryDay {
  day: number;
  title: string;
  description: string;
  meals: string;
  activities: string[];
}

export interface TourPackage {
  id: number;
  code: string;
  name: string;
  destination: string;
  category: string;
  duration_nights: number;
  duration_days: number;
  price_per_person: number;
  min_pax: number;
  token_per_person: number;
  hotel_tier: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  default_itinerary: ItineraryDay[];
  image_url: string;
  is_active: number;
  created_at: string;
}

export interface Vendor {
  id: number;
  name: string;
  type: 'Hotel' | 'Cruise & Water Sports' | 'Transport' | 'Sightseeing';
  location: string;
  contact_person: string;
  phone: string;
  rate_note: string;
  status: 'Active' | 'Seasonal' | 'Inactive';
  notes: string;
}

export interface Coordinator {
  id: number;
  name: string;
  phone: string;
  whatsapp: string;
  languages: string;
  base_location: string;
  status: 'Available' | 'On Tour' | 'Off Duty';
  active_tours_count?: number;
}

export type LeadStage = 'New' | 'Contacted' | 'Quote Sent' | 'Follow Up' | 'Converted' | 'Lost';

export interface Lead {
  id: number;
  lead_code: string;
  customer_name: string;
  phone: string;
  whatsapp: string;
  email: string;
  origin_city: string;
  preferred_language: string;
  source: 'Website' | 'WhatsApp' | 'Instagram' | 'Phone' | 'Referral';
  package_id: number | null;
  package_name?: string;
  destination: string;
  travel_date: string;
  pax_count: number;
  budget_per_person: number;
  stage: LeadStage;
  notes: string;
  assigned_to: string;
  created_at: string;
  updated_at: string;
}

export type BookingStatus =
  | 'Inquiry'
  | 'Quoted'
  | 'Token Paid'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface BookingAddon {
  name: string;
  price: number;
}

export interface Booking {
  id: number;
  booking_ref: string;
  lead_id: number | null;
  package_id: number | null;
  package_name: string;
  destination: string;
  customer_name: string;
  phone: string;
  whatsapp: string;
  email: string;
  origin_city: string;
  preferred_language: string;
  adults: number;
  children: number;
  check_in: string;
  check_out: string;
  room_count: number;
  hotel_id: number | null;
  hotel_name: string;
  meal_plan: string;
  transport_mode: string;
  transport_details: string;
  coordinator_id: number | null;
  coordinator_name: string;
  cruise_slot: string;
  boat_party_slot: string;
  base_price_per_pax: number;
  addons: BookingAddon[];
  addons_total: number;
  discount_code: string;
  discount_amount: number;
  gst_percent: number;
  total_amount: number;
  token_required: number;
  amount_paid: number;
  status: BookingStatus;
  id_verified: number;
  special_requests: string;
  itinerary: ItineraryDay[];
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: number;
  receipt_no: string;
  booking_id: number;
  booking_ref: string;
  customer_name: string;
  amount: number;
  payment_type: 'Token Advance' | 'Balance Payment' | 'Full Payment' | 'Addon' | 'Refund';
  method: 'PayU' | 'UPI' | 'Bank Transfer' | 'Cash';
  transaction_ref: string;
  status: 'Paid' | 'Pending' | 'Refunded';
  paid_at: string;
  notes: string;
}

export interface ActivityLog {
  id: number;
  entity_type: string;
  entity_id: number;
  action: string;
  details: string;
  actor: string;
  created_at: string;
}

export interface DashboardSummary {
  stats: {
    totalBookings: number;
    activeBookings: number;
    upcomingArrivals7d: number;
    openLeads: number;
    totalRevenueBooked: number;
    totalCollected: number;
    pendingBalance: number;
    conversionRate: number;
  };
  statusCounts: Record<string, number>;
  revenueByDestination: Array<{ destination: string; total: number; count: number }>;
  upcomingBookings: Booking[];
  pendingBalanceBookings: Booking[];
  recentPayments: Payment[];
  recentActivity: ActivityLog[];
}
