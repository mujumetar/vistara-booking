import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface StorePackage {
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
  default_itinerary: Array<{
    day: number;
    title: string;
    description: string;
    meals: string;
    activities: string[];
  }>;
  image_url: string;
  is_active: number;
  created_at: string;
}

export interface StoreVendor {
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

export interface StoreCoordinator {
  id: number;
  name: string;
  phone: string;
  whatsapp: string;
  languages: string;
  base_location: string;
  status: 'Available' | 'On Tour' | 'Off Duty';
}

export interface StoreLead {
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
  destination: string;
  travel_date: string;
  pax_count: number;
  budget_per_person: number;
  stage: 'New' | 'Contacted' | 'Quote Sent' | 'Follow Up' | 'Converted' | 'Lost';
  notes: string;
  assigned_to: string;
  created_at: string;
  updated_at: string;
}

export interface StoreBooking {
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
  addons: Array<{ name: string; price: number }>;
  addons_total: number;
  discount_code: string;
  discount_amount: number;
  gst_percent: number;
  total_amount: number;
  token_required: number;
  amount_paid: number;
  status:
    | 'Inquiry'
    | 'Quoted'
    | 'Token Paid'
    | 'Confirmed'
    | 'In Progress'
    | 'Completed'
    | 'Cancelled';
  id_verified: number;
  special_requests: string;
  itinerary: Array<{
    day: number;
    title: string;
    description: string;
    meals: string;
    activities: string[];
  }>;
  created_at: string;
  updated_at: string;
}

export interface StorePayment {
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

export interface StoreActivityLog {
  id: number;
  entity_type: string;
  entity_id: number;
  action: string;
  details: string;
  actor: string;
  created_at: string;
}

export interface VistaraStoreData {
  packages: StorePackage[];
  vendors: StoreVendor[];
  coordinators: StoreCoordinator[];
  leads: StoreLead[];
  bookings: StoreBooking[];
  payments: StorePayment[];
  activity_logs: StoreActivityLog[];
  counters: {
    package: number;
    vendor: number;
    coordinator: number;
    lead: number;
    booking: number;
    payment: number;
    activity: number;
  };
}

function resolveStorePath(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'vistara-store.json');
  }
  const dataDir = path.resolve(process.cwd(), 'data');
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    return path.join(dataDir, 'vistara-store.json');
  } catch {
    return path.join(os.tmpdir(), 'vistara-store.json');
  }
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function createSeedData(): VistaraStoreData {
  const today = new Date();
  const addDays = (n: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const created = nowIso();

  const packages: StorePackage[] = [
    {
      id: 1,
      code: 'GOA-GRP-3N4D',
      name: 'Goa Premium Group & Bachelors Package',
      destination: 'Goa',
      category: 'Group',
      duration_nights: 3,
      duration_days: 4,
      price_per_person: 5555,
      min_pax: 4,
      token_per_person: 2000,
      hotel_tier: '2-Star / Beach-Adjacent Resort',
      highlights: [
        'Mandovi River Luxury Dinner Cruise with Live DJ',
        'Adventure Boat Party + 4 Water Sports & Buffet Lunch',
        'AC North Goa or South Goa Guided Sightseeing',
        'Dedicated Telugu / Tamil / English Tour Coordinator',
      ],
      inclusions: [
        '3 Nights stay on quad/triple sharing at North Goa resort',
        'Goa Airport / Madgaon / Thivim Railway Station Pickup & Drop',
        'Luxury Dinner Cruise on Mandovi River with DJ & Buffet Dinner',
        'Adventure Boat Party (Banana, Bumper, Speed Boat & Jet Ski)',
        'Full-day North Goa sightseeing by AC vehicle',
        '₹1,500 Vistara Promotional Activity Voucher',
      ],
      exclusions: [
        'Train / Flight tickets to Goa',
        'Personal expenses, scuba diving, or extra drinks',
        'Early check-in before 12:00 PM subject to room availability',
      ],
      default_itinerary: [
        {
          day: 1,
          title: 'Arrival in Goa & Mandovi Luxury Dinner Cruise',
          description:
            'Pickup from Airport/Railway Station and check-in to your North Goa beach resort. Evening transfer to Panjim Jetty for the Mandovi River Luxury Dinner Cruise featuring live DJ, Goan folk dance, and buffet dinner.',
          meals: 'Buffet Dinner (Cruise)',
          activities: ['Airport/Station Transfer', 'Resort Check-in', 'Mandovi Dinner Cruise'],
        },
        {
          day: 2,
          title: 'Adventure Boat Party & Water Sports Carnival',
          description:
            'Transfer to the boat jetty for a half-day Adventure Boat Party on the river/bay. Includes Jet Ski, Banana Ride, Bumper Ride, Speed Boat Ride, sightseeing cruise, soft drinks & buffet lunch.',
          meals: 'Buffet Lunch (Onboard)',
          activities: ['Adventure Boat Party', 'Jet Ski & Water Sports', 'Evening Beach Leisure'],
        },
        {
          day: 3,
          title: 'North Goa Fort & Beach Hopping (AC Tour)',
          description:
            'Guided AC sightseeing covering Fort Aguada, Sinquerim Fort & Beach, Calangute, Baga, Anjuna Beach, and Vagator Chapora viewpoint. Optional South Goa swap for groups.',
          meals: 'As per hotel plan',
          activities: ['Fort Aguada', 'Sinquerim & Anjuna', 'Vagator Sunset'],
        },
        {
          day: 4,
          title: 'Check-out & Departure Drop',
          description:
            'Morning leisure time for Goa shopping/cashew market, check-out at 11:00 AM, and drop back to Goa Airport or Railway Station.',
          meals: 'None',
          activities: ['Hotel Check-out', 'Departure Transfer'],
        },
      ],
      image_url:
        'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
      is_active: 1,
      created_at: created,
    },
    {
      id: 2,
      code: 'GOA-ADV-3N4D',
      name: 'Goa Adventure & Cruise Escape',
      destination: 'Goa',
      category: 'Adventure',
      duration_nights: 3,
      duration_days: 4,
      price_per_person: 6666,
      min_pax: 2,
      token_per_person: 2500,
      hotel_tier: '2-Star / 3-Star Boutique Stay',
      highlights: [
        'Minimum 2 Pax Eligibility — Ideal for Duos & Small Squads',
        'Mandovi River Dinner Cruise + Live Entertainment',
        'Water Sports Boat Party + North Goa AC Tour',
        '24x7 Local Coordinator Support',
      ],
      inclusions: [
        '3 Nights double/twin sharing accommodation in North Goa',
        'Airport or Railway Station pickup and drop',
        'Mandovi River Dinner Cruise with Buffet Dinner & DJ',
        'Adventure Boat Party with 4 Water Sports & Lunch',
        'North Goa AC sightseeing tour',
      ],
      exclusions: [
        'Flight / Train / Bus fares',
        'Monument entry fees & water sport upgrades (Parasailing/Scuba)',
      ],
      default_itinerary: [
        {
          day: 1,
          title: 'Goa Arrival & Evening Dinner Cruise',
          description:
            'Meet our coordinator on arrival, check into hotel, and head out for the evening Mandovi River Dinner Cruise.',
          meals: 'Buffet Dinner',
          activities: ['Arrival Pickup', 'Dinner Cruise'],
        },
        {
          day: 2,
          title: 'Boat Party & Water Sports Thrill',
          description:
            'Full water sports session with Jet Ski, Banana Ride, Bumper Ride, Speed Boat and onboard buffet lunch.',
          meals: 'Buffet Lunch',
          activities: ['Water Sports', 'Boat Party'],
        },
        {
          day: 3,
          title: 'North Goa Heritage & Beaches',
          description:
            'Explore Fort Aguada, Sinquerim, Anjuna, and Vagator Beach in an AC cab/coach.',
          meals: 'Breakfast',
          activities: ['North Goa Sightseeing'],
        },
        {
          day: 4,
          title: 'Departure',
          description: 'Check-out and transfer to Airport/Station.',
          meals: 'Breakfast',
          activities: ['Departure Transfer'],
        },
      ],
      image_url:
        'https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=900&q=80',
      is_active: 1,
      created_at: created,
    },
    {
      id: 3,
      code: 'GOA-CPL-2W',
      name: 'Goa Couple Special with Two-Wheeler',
      destination: 'Goa',
      category: 'Couple',
      duration_nights: 2,
      duration_days: 3,
      price_per_person: 6999,
      min_pax: 2,
      token_per_person: 2500,
      hotel_tier: '3-Star North Goa Resort (Pool View)',
      highlights: [
        '3 Days Self-Ride Two-Wheeler Included (Activa/Scooty)',
        '3-Star North Goa Hotel with Daily Breakfast & Dinner',
        'Romantic Mandovi River Dinner Cruise with DJ',
        'Airport / Railway Station Pickup & Drop',
      ],
      inclusions: [
        '2 Nights in a 3-Star North Goa Hotel (Couple Deluxe Room)',
        'Daily Buffet Breakfast & Dinner (MAP Plan)',
        '3 Days Two-Wheeler rental for independent Goa exploration',
        'Mandovi River Luxury Dinner Cruise with DJ & Buffet Dinner',
        'Airport / Railway Station Pickup & Drop',
      ],
      exclusions: [
        'Fuel for two-wheeler & refundable helmet/security deposit',
        'Personal shopping and adventure add-ons',
      ],
      default_itinerary: [
        {
          day: 1,
          title: 'Arrival, Scooty Handover & Dinner Cruise',
          description:
            'Pickup from Airport/Station, check-in at 3-Star North Goa hotel, receive your two-wheeler, and enjoy the evening Mandovi River Dinner Cruise.',
          meals: 'Buffet Dinner',
          activities: ['Pickup Transfer', 'Two-Wheeler Handover', 'Dinner Cruise'],
        },
        {
          day: 2,
          title: 'Self-Guided North Goa Beaches & Sunset Points',
          description:
            'Ride through Calangute, Baga, Anjuna, Vagator, and Chapora Fort at your own pace. Return to resort for dinner.',
          meals: 'Breakfast & Dinner',
          activities: ['Beach Hopping', 'Chapora Sunset', 'Baga Nightlife'],
        },
        {
          day: 3,
          title: 'Old Goa Churches & Departure',
          description:
            'Morning breakfast, quick ride to Basilica of Bom Jesus or Parra Palm Road, return two-wheeler, and drop to Airport/Station.',
          meals: 'Breakfast',
          activities: ['Scooty Return', 'Departure Drop'],
        },
      ],
      image_url:
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
      is_active: 1,
      created_at: created,
    },
    {
      id: 4,
      code: 'HYD-GOA-CPL',
      name: 'Hyderabad to Hyderabad Goa Couple Package',
      destination: 'Goa',
      category: 'Couple',
      duration_nights: 2,
      duration_days: 3,
      price_per_person: 9999,
      min_pax: 2,
      token_per_person: 3000,
      hotel_tier: '3-Star North Goa Resort with Swimming Pool',
      highlights: [
        'Round-trip AC Sleeper Bus from Hyderabad Included',
        '3-Star Pool Resort Stay + Daily Breakfast & Dinner',
        'Mandovi Dinner Cruise + North & South Goa Sightseeing',
        'Dedicated Telugu-Speaking Tour Coordinator',
      ],
      inclusions: [
        'Hyderabad – Goa – Hyderabad AC Sleeper Bus Tickets',
        '2 Nights stay in 3-Star North Goa Pool Resort',
        'Daily Breakfast & Dinner',
        'Mandovi River Dinner Cruise with Live DJ',
        'North & South Goa guided sightseeing',
        'Dedicated Telugu Tour Coordinator throughout the trip',
      ],
      exclusions: ['Meals during bus transit', 'Water sports / Scuba diving unless added'],
      default_itinerary: [
        {
          day: 1,
          title: 'Arrival in Goa, Pool Resort Check-in & Dinner Cruise',
          description:
            'Morning arrival from Hyderabad AC Sleeper bus, transfer to 3-star pool resort. Relax by the pool and proceed for the evening Mandovi Dinner Cruise.',
          meals: 'Dinner (Cruise)',
          activities: ['Bus Stand Pickup', 'Pool Resort Check-in', 'Dinner Cruise'],
        },
        {
          day: 2,
          title: 'North & South Goa Highlights Tour',
          description:
            'Full-day guided tour covering Fort Aguada, Calangute, Old Goa Churches, Mangueshi Temple, and Dona Paula / Miramar.',
          meals: 'Breakfast & Dinner',
          activities: ['North Goa Forts', 'Old Goa & Temples', 'Miramar Sunset'],
        },
        {
          day: 3,
          title: 'Leisure Morning & Return Bus to Hyderabad',
          description:
            'Breakfast, resort check-out, local market visit, and evening drop for your return AC Sleeper Bus to Hyderabad.',
          meals: 'Breakfast',
          activities: ['Check-out', 'Evening Bus Boarding'],
        },
      ],
      image_url:
        'https://images.unsplash.com/photo-1540202404-a2f29016b523?auto=format&fit=crop&w=900&q=80',
      is_active: 1,
      created_at: created,
    },
    {
      id: 5,
      code: 'MNL-VOLVO-2N3D',
      name: 'Manali Volvo Mountain Escape',
      destination: 'Manali',
      category: 'Volvo',
      duration_nights: 2,
      duration_days: 3,
      price_per_person: 5499,
      min_pax: 2,
      token_per_person: 2500,
      hotel_tier: 'Deluxe Mountain-View Hotel',
      highlights: [
        'Delhi – Manali – Delhi Overnight AC Volvo Bus Tickets',
        '2 Nights Mountain View Deluxe Hotel with Breakfast & Dinner',
        'Solang Valley Snow Excursion + Kullu Valley Tour',
        'Hadimba Devi Temple, Van Vihar & Mall Road Sightseeing',
      ],
      inclusions: [
        '2 Nights Deluxe Mountain-View Hotel in Manali',
        'Delhi – Manali – Delhi AC Semi-Sleeper Volvo Bus Tickets',
        'Daily Veg Breakfast & Dinner at Hotel',
        'Manali Local Sightseeing (Hadimba Temple, Van Vihar, Tibetan Monastery, Mall Road)',
        'Full-day Solang Valley & Nehru Kund excursion',
        'Kullu Valley, Naggar Castle & Vaishno Devi Temple visit on return',
      ],
      exclusions: [
        'Atal Tunnel / Rohtang Pass union cab permit charges',
        'Paragliding, Skiing, Zorbing & River Rafting tickets',
        'Room heater charges if requested directly at hotel',
      ],
      default_itinerary: [
        {
          day: 1,
          title: 'Delhi to Manali (Overnight Volvo)',
          description:
            'Board evening AC Volvo bus from Majnu Ka Tilla / RK Ashram, Delhi for scenic overnight journey to Manali.',
          meals: 'None',
          activities: ['Delhi Volvo Boarding'],
        },
        {
          day: 2,
          title: 'Manali Arrival & Local Sightseeing',
          description:
            'Morning pickup from Manali Volvo stand, check-in, and afternoon local sightseeing: Hadimba Devi Temple, Van Vihar, Club House, Tibetan Monastery & Mall Road.',
          meals: 'Dinner',
          activities: ['Hadimba Temple', 'Van Vihar', 'Mall Road Shopping'],
        },
        {
          day: 3,
          title: 'Solang Valley Snow Point Excursion',
          description:
            'After breakfast, full-day trip to Solang Valley & Nehru Kund for snow views, ropeway, paragliding, and ATV rides.',
          meals: 'Breakfast & Dinner',
          activities: ['Solang Valley', 'Nehru Kund'],
        },
        {
          day: 4,
          title: 'Kullu Valley & Return Volvo to Delhi',
          description:
            'Check-out after breakfast, visit Kullu Shawl Factory, Vaishno Devi Temple & Beas River rafting point. Evening Volvo boarding to Delhi.',
          meals: 'Breakfast',
          activities: ['Kullu Valley', 'Return Volvo Boarding'],
        },
        {
          day: 5,
          title: 'Arrival in Delhi',
          description: 'Morning arrival at Delhi Bus Stand around 6:30 AM – 8:00 AM.',
          meals: 'None',
          activities: ['Delhi Drop'],
        },
      ],
      image_url:
        'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80',
      is_active: 1,
      created_at: created,
    },
  ];

  const vendors: StoreVendor[] = [
    {
      id: 1,
      name: 'Sea Breeze Calangute Resort',
      type: 'Hotel',
      location: 'Calangute-Baga Road, North Goa',
      contact_person: 'Rohan Naik',
      phone: '+91 98230 11421',
      rate_note: '₹1,650 / room / night (MAP)',
      status: 'Active',
      notes: 'Primary 3-Star pool resort for Couple & Group batches',
    },
    {
      id: 2,
      name: 'Palm Grove Beach Inn',
      type: 'Hotel',
      location: 'Candolim, North Goa',
      contact_person: 'Dinesh Sawant',
      phone: '+91 98221 54012',
      rate_note: '₹1,250 / room / night (EP)',
      status: 'Active',
      notes: '2-Star budget beach-adjacent property for bachelors/group batches',
    },
    {
      id: 3,
      name: 'Snow Crest Mountain View Resort',
      type: 'Hotel',
      location: 'Aleo, New Manali',
      contact_person: 'Vikram Thakur',
      phone: '+91 98160 88210',
      rate_note: '₹1,800 / room / night (MAP)',
      status: 'Active',
      notes: 'Mountain-view rooms, Veg buffet breakfast & dinner included',
    },
    {
      id: 4,
      name: 'Mandovi Royale Dinner Cruise',
      type: 'Cruise & Water Sports',
      location: 'Santa Monica Jetty, Panjim, Goa',
      contact_person: 'Anthony D’Souza',
      phone: '+91 97650 33190',
      rate_note: '₹950 / pax B2B rate',
      status: 'Active',
      notes: '8:30 PM – 11:00 PM slot; live DJ, Goan dance & buffet dinner',
    },
    {
      id: 5,
      name: 'Goa Thrill Adventure Boat Party',
      type: 'Cruise & Water Sports',
      location: 'Britona / Coco Beach Jetty, Goa',
      contact_person: 'Suresh Kerkar',
      phone: '+91 98901 77420',
      rate_note: '₹1,100 / pax B2B rate',
      status: 'Active',
      notes: 'Includes 4 water sports + onboard buffet lunch + drinks',
    },
    {
      id: 6,
      name: 'Deccan Express AC Sleeper & Transfers',
      type: 'Transport',
      location: 'Hyderabad ↔ Goa / Local AC Coaches',
      contact_person: 'Karthik Reddy',
      phone: '+91 98480 65219',
      rate_note: '₹1,450 / seat (HYD-GOA)',
      status: 'Active',
      notes: 'Daily 7:30 PM Kukatpally / LB Nagar pickup to Mapusa/Panjim',
    },
    {
      id: 7,
      name: 'Himalayan Volvo Fleet',
      type: 'Transport',
      location: 'Delhi (Majnu Ka Tilla) ↔ Manali',
      contact_person: 'Rajesh Sharma',
      phone: '+91 98112 44890',
      rate_note: '₹1,100 / seat',
      status: 'Active',
      notes: 'Overnight AC Semi-Sleeper Volvo + Manali Alto/Innova local cabs',
    },
  ];

  const coordinators: StoreCoordinator[] = [
    {
      id: 1,
      name: 'Sai Kiran Reddy',
      phone: '+91 97056 76863',
      whatsapp: '+91 97056 76863',
      languages: 'Telugu, Hindi, English',
      base_location: 'North Goa (Calangute-Baga)',
      status: 'On Tour',
    },
    {
      id: 2,
      name: 'Aravind Murugan',
      phone: '+91 77290 31603',
      whatsapp: '+91 77290 31603',
      languages: 'Tamil, English, Hindi',
      base_location: 'North & South Goa',
      status: 'Available',
    },
    {
      id: 3,
      name: 'Mirza Saghir Ali',
      phone: '+91 97056 76863',
      whatsapp: '+91 97056 76863',
      languages: 'Hindi, Urdu, Telugu, English',
      base_location: 'Goa HQ',
      status: 'Available',
    },
    {
      id: 4,
      name: 'Ankit Verma',
      phone: '+91 98164 29104',
      whatsapp: '+91 98164 29104',
      languages: 'Hindi, English',
      base_location: 'Manali (Mall Road / Solang)',
      status: 'On Tour',
    },
  ];

  const leads: StoreLead[] = [
    {
      id: 1,
      lead_code: 'LD-1001',
      customer_name: 'Praveen Kumar Goud',
      phone: '+91 99891 44512',
      whatsapp: '+91 99891 44512',
      email: 'praveen.goud@gmail.com',
      origin_city: 'Hyderabad',
      preferred_language: 'Telugu',
      source: 'WhatsApp',
      package_id: 1,
      destination: 'Goa',
      travel_date: addDays(14),
      pax_count: 8,
      budget_per_person: 5800,
      stage: 'Quote Sent',
      notes: 'College friends batch of 8 boys. Wants North Goa stay near Baga + Dinner Cruise + Boat Party.',
      assigned_to: 'Sai Kiran Reddy',
      created_at: created,
      updated_at: created,
    },
    {
      id: 2,
      lead_code: 'LD-1002',
      customer_name: 'Sneha & Karthik Rao',
      phone: '+91 98490 71234',
      whatsapp: '+91 98490 71234',
      email: 'sneha.rao@outlook.com',
      origin_city: 'Hyderabad',
      preferred_language: 'Telugu',
      source: 'Website',
      package_id: 4,
      destination: 'Goa',
      travel_date: addDays(9),
      pax_count: 2,
      budget_per_person: 10500,
      stage: 'Follow Up',
      notes: 'Requested Hyderabad AC Sleeper bus + pool resort + candlelight setup upgrade.',
      assigned_to: 'Mirza Saghir Ali',
      created_at: created,
      updated_at: created,
    },
    {
      id: 3,
      lead_code: 'LD-1003',
      customer_name: 'Vigneshwaran S',
      phone: '+91 94440 88211',
      whatsapp: '+91 94440 88211',
      email: 'vignesh.s@yahoo.in',
      origin_city: 'Chennai',
      preferred_language: 'Tamil',
      source: 'Instagram',
      package_id: 2,
      destination: 'Goa',
      travel_date: addDays(21),
      pax_count: 4,
      budget_per_person: 6800,
      stage: 'New',
      notes: 'Asked about Tamil coordinator availability and Dudhsagar Jeep Safari add-on.',
      assigned_to: 'Aravind Murugan',
      created_at: created,
      updated_at: created,
    },
    {
      id: 4,
      lead_code: 'LD-1004',
      customer_name: 'Riya & Aman Malhotra',
      phone: '+91 98114 33902',
      whatsapp: '+91 98114 33902',
      email: 'aman.m@gmail.com',
      origin_city: 'Delhi',
      preferred_language: 'Hindi',
      source: 'Phone',
      package_id: 5,
      destination: 'Manali',
      travel_date: addDays(11),
      pax_count: 2,
      budget_per_person: 5500,
      stage: 'Contacted',
      notes: 'Asking if Atal Tunnel / Sissu snow excursion can be added on Day 3.',
      assigned_to: 'Ankit Verma',
      created_at: created,
      updated_at: created,
    },
    {
      id: 5,
      lead_code: 'LD-1005',
      customer_name: 'Harsha Vardhan',
      phone: '+91 90001 23498',
      whatsapp: '+91 90001 23498',
      email: 'harsha.v@gmail.com',
      origin_city: 'Vijayawada',
      preferred_language: 'Telugu',
      source: 'WhatsApp',
      package_id: 1,
      destination: 'Goa',
      travel_date: addDays(5),
      pax_count: 6,
      budget_per_person: 5555,
      stage: 'Converted',
      notes: 'Converted to confirmed group booking VH-2026-1001.',
      assigned_to: 'Sai Kiran Reddy',
      created_at: created,
      updated_at: created,
    },
  ];

  const bookings: StoreBooking[] = [
    {
      id: 1,
      booking_ref: 'VH-2026-1001',
      lead_id: 5,
      package_id: 1,
      package_name: 'Goa Premium Group & Bachelors Package',
      destination: 'Goa',
      customer_name: 'Harsha Vardhan & Group',
      phone: '+91 90001 23498',
      whatsapp: '+91 90001 23498',
      email: 'harsha.v@gmail.com',
      origin_city: 'Vijayawada',
      preferred_language: 'Telugu',
      adults: 6,
      children: 0,
      check_in: addDays(3),
      check_out: addDays(6),
      room_count: 2,
      hotel_id: 2,
      hotel_name: 'Palm Grove Beach Inn',
      meal_plan: 'EP (Room Only) + Cruise/Boat Meals',
      transport_mode: 'Madgaon Railway Station Pickup & Drop',
      transport_details: '12779 Goa Express — Arrives 06:15 AM, 6-Seater Ertiga Assigned',
      coordinator_id: 1,
      coordinator_name: 'Sai Kiran Reddy',
      cruise_slot: 'Day 1 · 8:30 PM Mandovi Royale Jetty',
      boat_party_slot: 'Day 2 · 10:30 AM Britona Adventure Boat',
      base_price_per_pax: 5555,
      addons: [{ name: 'Scuba Diving + Grande Island (2 pax)', price: 3200 }],
      addons_total: 3200,
      discount_code: 'VH1500',
      discount_amount: 1500,
      gst_percent: 0,
      total_amount: 35030,
      token_required: 12000,
      amount_paid: 15000,
      status: 'Confirmed',
      id_verified: 1,
      special_requests: 'Early luggage drop at 7 AM requested; Telugu coordinator confirmed.',
      itinerary: packages[0].default_itinerary,
      created_at: created,
      updated_at: created,
    },
    {
      id: 2,
      booking_ref: 'VH-2026-1002',
      lead_id: null,
      package_id: 4,
      package_name: 'Hyderabad to Hyderabad Goa Couple Package',
      destination: 'Goa',
      customer_name: 'Nikhil & Swathi Reddy',
      phone: '+91 98482 11904',
      whatsapp: '+91 98482 11904',
      email: 'nikhil.reddy@gmail.com',
      origin_city: 'Hyderabad',
      preferred_language: 'Telugu',
      adults: 2,
      children: 0,
      check_in: addDays(1),
      check_out: addDays(3),
      room_count: 1,
      hotel_id: 1,
      hotel_name: 'Sea Breeze Calangute Resort',
      meal_plan: 'MAP (Breakfast & Dinner)',
      transport_mode: 'HYD-GOA-HYD AC Sleeper Bus',
      transport_details: 'Deccan Express Bus #TS09-UB-4412 · Seats L3/L4 · Kukatpally 7:30 PM',
      coordinator_id: 1,
      coordinator_name: 'Sai Kiran Reddy',
      cruise_slot: 'Day 1 · 8:30 PM Mandovi Royale Jetty',
      boat_party_slot: 'Optional / Not Included',
      base_price_per_pax: 9999,
      addons: [{ name: 'Poolside Candlelight Dinner Setup', price: 1500 }],
      addons_total: 1500,
      discount_code: '',
      discount_amount: 0,
      gst_percent: 0,
      total_amount: 21498,
      token_required: 6000,
      amount_paid: 21498,
      status: 'In Progress',
      id_verified: 1,
      special_requests: 'Anniversary trip — requested flower bed decor on arrival.',
      itinerary: packages[3].default_itinerary,
      created_at: created,
      updated_at: created,
    },
    {
      id: 3,
      booking_ref: 'VH-2026-1003',
      lead_id: null,
      package_id: 3,
      package_name: 'Goa Couple Special with Two-Wheeler',
      destination: 'Goa',
      customer_name: 'Deepak & Pooja Nair',
      phone: '+91 96321 55780',
      whatsapp: '+91 96321 55780',
      email: 'deepak.nair@gmail.com',
      origin_city: 'Bengaluru',
      preferred_language: 'English',
      adults: 2,
      children: 0,
      check_in: addDays(6),
      check_out: addDays(8),
      room_count: 1,
      hotel_id: 1,
      hotel_name: 'Sea Breeze Calangute Resort',
      meal_plan: 'MAP (Breakfast & Dinner)',
      transport_mode: 'MOPA Airport Pickup + 3-Day Activa 6G',
      transport_details: 'IndiGo 6E-418 arriving 11:20 AM · Scooty delivered at resort',
      coordinator_id: 2,
      coordinator_name: 'Aravind Murugan',
      cruise_slot: 'Day 1 · 8:30 PM Mandovi Royale Jetty',
      boat_party_slot: 'N/A',
      base_price_per_pax: 6999,
      addons: [],
      addons_total: 0,
      discount_code: '',
      discount_amount: 0,
      gst_percent: 0,
      total_amount: 13998,
      token_required: 5000,
      amount_paid: 5000,
      status: 'Token Paid',
      id_verified: 0,
      special_requests: 'Driving licence copy pending verification before scooty handover.',
      itinerary: packages[2].default_itinerary,
      created_at: created,
      updated_at: created,
    },
    {
      id: 4,
      booking_ref: 'VH-2026-1004',
      lead_id: null,
      package_id: 5,
      package_name: 'Manali Volvo Mountain Escape',
      destination: 'Manali',
      customer_name: 'Rohit Sharma & Family',
      phone: '+91 98180 67213',
      whatsapp: '+91 98180 67213',
      email: 'rohit.sharma88@gmail.com',
      origin_city: 'Delhi',
      preferred_language: 'Hindi',
      adults: 4,
      children: 0,
      check_in: addDays(4),
      check_out: addDays(6),
      room_count: 2,
      hotel_id: 3,
      hotel_name: 'Snow Crest Mountain View Resort',
      meal_plan: 'MAP (Veg Breakfast & Dinner)',
      transport_mode: 'Delhi–Manali–Delhi AC Volvo',
      transport_details: 'Himalayan Volvo #DL1PC-9021 · Majnu Ka Tilla 6:00 PM · Seats 5-8',
      coordinator_id: 4,
      coordinator_name: 'Ankit Verma',
      cruise_slot: 'N/A',
      boat_party_slot: 'N/A',
      base_price_per_pax: 5499,
      addons: [{ name: 'Atal Tunnel & Sissu Cab Upgrade', price: 3500 }],
      addons_total: 3500,
      discount_code: 'WINTER500',
      discount_amount: 500,
      gst_percent: 0,
      total_amount: 24996,
      token_required: 10000,
      amount_paid: 10000,
      status: 'Confirmed',
      id_verified: 1,
      special_requests: 'Pure vegetarian meals strictly requested for parents.',
      itinerary: packages[4].default_itinerary,
      created_at: created,
      updated_at: created,
    },
    {
      id: 5,
      booking_ref: 'VH-2026-1005',
      lead_id: null,
      package_id: 2,
      package_name: 'Goa Adventure & Cruise Escape',
      destination: 'Goa',
      customer_name: 'Surya & Team',
      phone: '+91 95502 88109',
      whatsapp: '+91 95502 88109',
      email: 'surya.t@gmail.com',
      origin_city: 'Hyderabad',
      preferred_language: 'Telugu',
      adults: 4,
      children: 0,
      check_in: addDays(-6),
      check_out: addDays(-3),
      room_count: 2,
      hotel_id: 2,
      hotel_name: 'Palm Grove Beach Inn',
      meal_plan: 'CP (Breakfast Only) + Cruise/Boat Meals',
      transport_mode: 'Thivim Station Pickup & Drop',
      transport_details: 'Completed smoothly',
      coordinator_id: 1,
      coordinator_name: 'Sai Kiran Reddy',
      cruise_slot: 'Completed',
      boat_party_slot: 'Completed',
      base_price_per_pax: 6666,
      addons: [],
      addons_total: 0,
      discount_code: 'VH1500',
      discount_amount: 1500,
      gst_percent: 0,
      total_amount: 25164,
      token_required: 10000,
      amount_paid: 25164,
      status: 'Completed',
      id_verified: 1,
      special_requests: 'Rated 5 stars on WhatsApp feedback.',
      itinerary: packages[1].default_itinerary,
      created_at: created,
      updated_at: created,
    },
  ];

  const payments: StorePayment[] = [
    {
      id: 1,
      receipt_no: 'RCP-2026-501',
      booking_id: 1,
      booking_ref: 'VH-2026-1001',
      customer_name: 'Harsha Vardhan & Group',
      amount: 15000,
      payment_type: 'Token Advance',
      method: 'UPI',
      transaction_ref: 'UPI-431982710092',
      status: 'Paid',
      paid_at: addDays(-4) + ' 14:22:00',
      notes: 'Token advance for 6 pax via GPay',
    },
    {
      id: 2,
      receipt_no: 'RCP-2026-502',
      booking_id: 2,
      booking_ref: 'VH-2026-1002',
      customer_name: 'Nikhil & Swathi Reddy',
      amount: 6000,
      payment_type: 'Token Advance',
      method: 'PayU',
      transaction_ref: 'PAYU-991028371',
      status: 'Paid',
      paid_at: addDays(-10) + ' 11:05:00',
      notes: 'Online booking advance via PayU gateway',
    },
    {
      id: 3,
      receipt_no: 'RCP-2026-503',
      booking_id: 2,
      booking_ref: 'VH-2026-1002',
      customer_name: 'Nikhil & Swathi Reddy',
      amount: 15498,
      payment_type: 'Balance Payment',
      method: 'UPI',
      transaction_ref: 'UPI-432019481120',
      status: 'Paid',
      paid_at: addDays(-1) + ' 18:40:00',
      notes: 'Full balance settled prior to Hyderabad bus boarding',
    },
    {
      id: 4,
      receipt_no: 'RCP-2026-504',
      booking_id: 3,
      booking_ref: 'VH-2026-1003',
      customer_name: 'Deepak & Pooja Nair',
      amount: 5000,
      payment_type: 'Token Advance',
      method: 'PayU',
      transaction_ref: 'PAYU-991450228',
      status: 'Paid',
      paid_at: addDays(-2) + ' 16:15:00',
      notes: 'Token advance paid online; balance ₹8,998 due on check-in',
    },
    {
      id: 5,
      receipt_no: 'RCP-2026-505',
      booking_id: 4,
      booking_ref: 'VH-2026-1004',
      customer_name: 'Rohit Sharma & Family',
      amount: 10000,
      payment_type: 'Token Advance',
      method: 'Bank Transfer',
      transaction_ref: 'IMPS-8827162519',
      status: 'Paid',
      paid_at: addDays(-3) + ' 10:30:00',
      notes: '4x ₹2,500 Manali Volvo token advance',
    },
    {
      id: 6,
      receipt_no: 'RCP-2026-506',
      booking_id: 5,
      booking_ref: 'VH-2026-1005',
      customer_name: 'Surya & Team',
      amount: 25164,
      payment_type: 'Full Payment',
      method: 'UPI',
      transaction_ref: 'UPI-430918273645',
      status: 'Paid',
      paid_at: addDays(-8) + ' 12:00:00',
      notes: 'Full settlement',
    },
  ];

  const activity_logs: StoreActivityLog[] = [
    {
      id: 1,
      entity_type: 'booking',
      entity_id: 1,
      action: 'Booking Confirmed',
      details: 'VH-2026-1001 confirmed with Palm Grove Beach Inn & Coordinator Sai Kiran Reddy',
      actor: 'Mirza Saghir Ali',
      created_at: created,
    },
    {
      id: 2,
      entity_type: 'payment',
      entity_id: 3,
      action: 'Balance Settled',
      details: 'Received ₹15,498 via UPI for VH-2026-1002 (Nikhil & Swathi Reddy)',
      actor: 'Mirza Saghir Ali',
      created_at: created,
    },
    {
      id: 3,
      entity_type: 'booking',
      entity_id: 3,
      action: 'Token Paid',
      details: 'VH-2026-1003 token ₹5,000 received via PayU; awaiting DL verification',
      actor: 'System (PayU)',
      created_at: created,
    },
    {
      id: 4,
      entity_type: 'lead',
      entity_id: 1,
      action: 'Quote Sent',
      details: 'Sent Goa Premium Group quote for 8 pax to Praveen Kumar Goud on WhatsApp',
      actor: 'Sai Kiran Reddy',
      created_at: created,
    },
  ];

  return {
    packages,
    vendors,
    coordinators,
    leads,
    bookings,
    payments,
    activity_logs,
    counters: {
      package: 5,
      vendor: 7,
      coordinator: 4,
      lead: 5,
      booking: 5,
      payment: 6,
      activity: 4,
    },
  };
}

let memoryStore: VistaraStoreData | null = null;
const storePath = resolveStorePath();

export function getStore(): VistaraStoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(storePath)) {
      const raw = fs.readFileSync(storePath, 'utf8');
      if (raw.trim()) {
        memoryStore = JSON.parse(raw) as VistaraStoreData;
        return memoryStore;
      }
    }
  } catch {
    // Ignore parse/read error and re-seed cleanly
  }
  memoryStore = createSeedData();
  saveStore();
  return memoryStore;
}

export function saveStore(): void {
  if (!memoryStore) return;
  try {
    fs.writeFileSync(storePath, JSON.stringify(memoryStore, null, 2), 'utf8');
  } catch {
    // Ignore disk write failure on strictly ephemeral environments; memoryStore still holds state
  }
}
