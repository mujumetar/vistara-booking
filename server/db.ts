import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function resolveDbPath(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), 'vistara.db');
  }
  const dataDir = path.resolve(process.cwd(), 'data');
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    return path.join(dataDir, 'vistara.db');
  } catch {
    return path.join(os.tmpdir(), 'vistara.db');
  }
}

function createDatabase(): DatabaseSync {
  const dbPath = resolveDbPath();
  try {
    const instance = new DatabaseSync(dbPath);
    instance.exec('PRAGMA journal_mode = WAL;');
    instance.exec('PRAGMA foreign_keys = ON;');
    return instance;
  } catch {
    const fallback = new DatabaseSync(':memory:');
    fallback.exec('PRAGMA foreign_keys = ON;');
    return fallback;
  }
}

export const db = createDatabase();

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      destination TEXT NOT NULL,
      category TEXT NOT NULL,
      duration_nights INTEGER NOT NULL,
      duration_days INTEGER NOT NULL,
      price_per_person INTEGER NOT NULL,
      min_pax INTEGER NOT NULL DEFAULT 2,
      token_per_person INTEGER NOT NULL DEFAULT 2500,
      hotel_tier TEXT NOT NULL,
      highlights TEXT NOT NULL DEFAULT '[]',
      inclusions TEXT NOT NULL DEFAULT '[]',
      exclusions TEXT NOT NULL DEFAULT '[]',
      default_itinerary TEXT NOT NULL DEFAULT '[]',
      image_url TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vendors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      location TEXT NOT NULL,
      contact_person TEXT NOT NULL,
      phone TEXT NOT NULL,
      rate_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS coordinators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      languages TEXT NOT NULL,
      base_location TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Available'
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_code TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      origin_city TEXT NOT NULL DEFAULT '',
      preferred_language TEXT NOT NULL DEFAULT 'Telugu',
      source TEXT NOT NULL DEFAULT 'WhatsApp',
      package_id INTEGER,
      destination TEXT NOT NULL,
      travel_date TEXT NOT NULL DEFAULT '',
      pax_count INTEGER NOT NULL DEFAULT 2,
      budget_per_person INTEGER NOT NULL DEFAULT 0,
      stage TEXT NOT NULL DEFAULT 'New',
      notes TEXT NOT NULL DEFAULT '',
      assigned_to TEXT NOT NULL DEFAULT 'Mirza Saghir',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_ref TEXT UNIQUE NOT NULL,
      lead_id INTEGER,
      package_id INTEGER,
      package_name TEXT NOT NULL,
      destination TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      origin_city TEXT NOT NULL DEFAULT '',
      preferred_language TEXT NOT NULL DEFAULT 'Telugu',
      adults INTEGER NOT NULL DEFAULT 2,
      children INTEGER NOT NULL DEFAULT 0,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      room_count INTEGER NOT NULL DEFAULT 1,
      hotel_id INTEGER,
      hotel_name TEXT NOT NULL DEFAULT '',
      meal_plan TEXT NOT NULL DEFAULT 'MAP (Breakfast & Dinner)',
      transport_mode TEXT NOT NULL DEFAULT 'Airport/Station Pickup & Drop',
      transport_details TEXT NOT NULL DEFAULT '',
      coordinator_id INTEGER,
      coordinator_name TEXT NOT NULL DEFAULT '',
      cruise_slot TEXT NOT NULL DEFAULT '',
      boat_party_slot TEXT NOT NULL DEFAULT '',
      base_price_per_pax INTEGER NOT NULL DEFAULT 0,
      addons_json TEXT NOT NULL DEFAULT '[]',
      addons_total INTEGER NOT NULL DEFAULT 0,
      discount_code TEXT NOT NULL DEFAULT '',
      discount_amount INTEGER NOT NULL DEFAULT 0,
      gst_percent REAL NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL DEFAULT 0,
      token_required INTEGER NOT NULL DEFAULT 0,
      amount_paid INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Inquiry',
      id_verified INTEGER NOT NULL DEFAULT 0,
      special_requests TEXT NOT NULL DEFAULT '',
      itinerary_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE SET NULL,
      FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL,
      FOREIGN KEY (hotel_id) REFERENCES vendors(id) ON DELETE SET NULL,
      FOREIGN KEY (coordinator_id) REFERENCES coordinators(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT UNIQUE NOT NULL,
      booking_id INTEGER NOT NULL,
      booking_ref TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      payment_type TEXT NOT NULL,
      method TEXT NOT NULL,
      transaction_ref TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Paid',
      paid_at TEXT NOT NULL DEFAULT (datetime('now')),
      notes TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT 'System',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export function seedIfEmpty() {
  const pkgCount = db.prepare('SELECT COUNT(*) as c FROM packages').get() as { c: number };
  if (pkgCount.c > 0) return;

  const insertPkg = db.prepare(`
    INSERT INTO packages (
      code, name, destination, category, duration_nights, duration_days,
      price_per_person, min_pax, token_per_person, hotel_tier,
      highlights, inclusions, exclusions, default_itinerary, image_url, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const packagesData = [
    {
      code: 'GOA-GRP-3N4D',
      name: 'Goa Premium Group & Bachelors Package',
      destination: 'Goa',
      category: 'Group',
      nights: 3,
      days: 4,
      price: 5555,
      minPax: 4,
      token: 2000,
      tier: '2-Star / Beach-Adjacent Resort',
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
      itinerary: [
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
      image:
        'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
    },
    {
      code: 'GOA-ADV-3N4D',
      name: 'Goa Adventure & Cruise Escape',
      destination: 'Goa',
      category: 'Adventure',
      nights: 3,
      days: 4,
      price: 6666,
      minPax: 2,
      token: 2500,
      tier: '2-Star / 3-Star Boutique Stay',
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
      itinerary: [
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
      image:
        'https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=900&q=80',
    },
    {
      code: 'GOA-CPL-2W',
      name: 'Goa Couple Special with Two-Wheeler',
      destination: 'Goa',
      category: 'Couple',
      nights: 2,
      days: 3,
      price: 6999,
      minPax: 2,
      token: 2500,
      tier: '3-Star North Goa Resort (Pool View)',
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
      itinerary: [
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
      image:
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    },
    {
      code: 'HYD-GOA-CPL',
      name: 'Hyderabad to Hyderabad Goa Couple Package',
      destination: 'Goa',
      category: 'Couple',
      nights: 2,
      days: 3,
      price: 9999,
      minPax: 2,
      token: 3000,
      tier: '3-Star North Goa Resort with Swimming Pool',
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
      exclusions: [
        'Meals during bus transit',
        'Water sports / Scuba diving unless added',
      ],
      itinerary: [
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
      image:
        'https://images.unsplash.com/photo-1540202404-a2f29016b523?auto=format&fit=crop&w=900&q=80',
    },
    {
      code: 'MNL-VOLVO-2N3D',
      name: 'Manali Volvo Mountain Escape',
      destination: 'Manali',
      category: 'Volvo',
      nights: 2,
      days: 3,
      price: 5499,
      minPax: 2,
      token: 2500,
      tier: 'Deluxe Mountain-View Hotel',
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
      itinerary: [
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
      image:
        'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80',
    },
  ];

  for (const p of packagesData) {
    insertPkg.run(
      p.code,
      p.name,
      p.destination,
      p.category,
      p.nights,
      p.days,
      p.price,
      p.minPax,
      p.token,
      p.tier,
      JSON.stringify(p.highlights),
      JSON.stringify(p.inclusions),
      JSON.stringify(p.exclusions),
      JSON.stringify(p.itinerary),
      p.image
    );
  }

  // Vendors
  const insertVendor = db.prepare(`
    INSERT INTO vendors (name, type, location, contact_person, phone, rate_note, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertVendor.run(
    'Sea Breeze Calangute Resort',
    'Hotel',
    'Calangute-Baga Road, North Goa',
    'Rohan Naik',
    '+91 98230 11421',
    '₹1,650 / room / night (MAP)',
    'Active',
    'Primary 3-Star pool resort for Couple & Group batches'
  );
  insertVendor.run(
    'Palm Grove Beach Inn',
    'Hotel',
    'Candolim, North Goa',
    'Dinesh Sawant',
    '+91 98221 54012',
    '₹1,250 / room / night (EP)',
    'Active',
    '2-Star budget beach-adjacent property for bachelors/group batches'
  );
  insertVendor.run(
    'Snow Crest Mountain View Resort',
    'Hotel',
    'Aleo, New Manali',
    'Vikram Thakur',
    '+91 98160 88210',
    '₹1,800 / room / night (MAP)',
    'Active',
    'Mountain-view rooms, Veg buffet breakfast & dinner included'
  );
  insertVendor.run(
    'Mandovi Royale Dinner Cruise',
    'Cruise & Water Sports',
    'Santa Monica Jetty, Panjim, Goa',
    'Anthony D’Souza',
    '+91 97650 33190',
    '₹950 / pax B2B rate',
    'Active',
    '8:30 PM – 11:00 PM slot; live DJ, Goan dance & buffet dinner'
  );
  insertVendor.run(
    'Goa Thrill Adventure Boat Party',
    'Cruise & Water Sports',
    'Britona / Coco Beach Jetty, Goa',
    'Suresh Kerkar',
    '+91 98901 77420',
    '₹1,100 / pax B2B rate',
    'Active',
    'Includes 4 water sports + onboard buffet lunch + drinks'
  );
  insertVendor.run(
    'Deccan Express AC Sleeper & Transfers',
    'Transport',
    'Hyderabad ↔ Goa / Local AC Coaches',
    'Karthik Reddy',
    '+91 98480 65219',
    '₹1,450 / seat (HYD-GOA)',
    'Active',
    'Daily 7:30 PM Kukatpally / LB Nagar pickup to Mapusa/Panjim'
  );
  insertVendor.run(
    'Himalayan Volvo Fleet',
    'Transport',
    'Delhi (Majnu Ka Tilla) ↔ Manali',
    'Rajesh Sharma',
    '+91 98112 44890',
    '₹1,100 / seat',
    'Active',
    'Overnight AC Semi-Sleeper Volvo + Manali Alto/Innova local cabs'
  );

  // Coordinators
  const insertCoord = db.prepare(`
    INSERT INTO coordinators (name, phone, whatsapp, languages, base_location, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertCoord.run(
    'Sai Kiran Reddy',
    '+91 97056 76863',
    '+91 97056 76863',
    'Telugu, Hindi, English',
    'North Goa (Calangute-Baga)',
    'On Tour'
  );
  insertCoord.run(
    'Aravind Murugan',
    '+91 77290 31603',
    '+91 77290 31603',
    'Tamil, English, Hindi',
    'North & South Goa',
    'Available'
  );
  insertCoord.run(
    'Mirza Saghir Ali',
    '+91 97056 76863',
    '+91 97056 76863',
    'Hindi, Urdu, Telugu, English',
    'Goa HQ',
    'Available'
  );
  insertCoord.run(
    'Ankit Verma',
    '+91 98164 29104',
    '+91 98164 29104',
    'Hindi, English',
    'Manali (Mall Road / Solang)',
    'On Tour'
  );

  // Leads
  const insertLead = db.prepare(`
    INSERT INTO leads (
      lead_code, customer_name, phone, whatsapp, email, origin_city,
      preferred_language, source, package_id, destination, travel_date,
      pax_count, budget_per_person, stage, notes, assigned_to
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const today = new Date();
  const addDays = (n: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };

  insertLead.run(
    'LD-1001',
    'Praveen Kumar Goud',
    '+91 99891 44512',
    '+91 99891 44512',
    'praveen.goud@gmail.com',
    'Hyderabad',
    'Telugu',
    'WhatsApp',
    1,
    'Goa',
    addDays(14),
    8,
    5800,
    'Quote Sent',
    'College friends batch of 8 boys. Wants North Goa stay near Baga + Dinner Cruise + Boat Party.',
    'Sai Kiran Reddy'
  );
  insertLead.run(
    'LD-1002',
    'Sneha & Karthik Rao',
    '+91 98490 71234',
    '+91 98490 71234',
    'sneha.rao@outlook.com',
    'Hyderabad',
    'Telugu',
    'Website',
    4,
    'Goa',
    addDays(9),
    2,
    10500,
    'Follow Up',
    'Requested Hyderabad AC Sleeper bus + pool resort + candlelight setup upgrade.',
    'Mirza Saghir Ali'
  );
  insertLead.run(
    'LD-1003',
    'Vigneshwaran S',
    '+91 94440 88211',
    '+91 94440 88211',
    'vignesh.s@yahoo.in',
    'Chennai',
    'Tamil',
    'Instagram',
    2,
    'Goa',
    addDays(21),
    4,
    6800,
    'New',
    'Asked about Tamil coordinator availability and Dudhsagar Jeep Safari add-on.',
    'Aravind Murugan'
  );
  insertLead.run(
    'LD-1004',
    'Riya & Aman Malhotra',
    '+91 98114 33902',
    '+91 98114 33902',
    'aman.m@gmail.com',
    'Delhi',
    'Hindi',
    'Phone',
    5,
    'Manali',
    addDays(11),
    2,
    5500,
    'Contacted',
    'Asking if Atal Tunnel / Sissu snow excursion can be added on Day 3.',
    'Ankit Verma'
  );
  insertLead.run(
    'LD-1005',
    'Harsha Vardhan',
    '+91 90001 23498',
    '+91 90001 23498',
    'harsha.v@gmail.com',
    'Vijayawada',
    'Telugu',
    'WhatsApp',
    1,
    'Goa',
    addDays(5),
    6,
    5555,
    'Converted',
    'Converted to confirmed group booking VH-2026-1001.',
    'Sai Kiran Reddy'
  );

  // Bookings
  const insertBooking = db.prepare(`
    INSERT INTO bookings (
      booking_ref, lead_id, package_id, package_name, destination,
      customer_name, phone, whatsapp, email, origin_city, preferred_language,
      adults, children, check_in, check_out, room_count,
      hotel_id, hotel_name, meal_plan, transport_mode, transport_details,
      coordinator_id, coordinator_name, cruise_slot, boat_party_slot,
      base_price_per_pax, addons_json, addons_total, discount_code, discount_amount,
      gst_percent, total_amount, token_required, amount_paid, status,
      id_verified, special_requests, itinerary_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertBooking.run(
    'VH-2026-1001',
    5,
    1,
    'Goa Premium Group & Bachelors Package',
    'Goa',
    'Harsha Vardhan & Group',
    '+91 90001 23498',
    '+91 90001 23498',
    'harsha.v@gmail.com',
    'Vijayawada',
    'Telugu',
    6,
    0,
    addDays(3),
    addDays(6),
    2,
    2,
    'Palm Grove Beach Inn',
    'EP (Room Only) + Cruise/Boat Meals',
    'Madgaon Railway Station Pickup & Drop',
    '12779 Goa Express — Arrives 06:15 AM, 6-Seater Ertiga Assigned',
    1,
    'Sai Kiran Reddy',
    'Day 1 · 8:30 PM Mandovi Royale Jetty',
    'Day 2 · 10:30 AM Britona Adventure Boat',
    5555,
    JSON.stringify([{ name: 'Scuba Diving + Grande Island (2 pax)', price: 3200 }]),
    3200,
    'VH1500',
    1500,
    0,
    35030,
    12000,
    15000,
    'Confirmed',
    1,
    'Early luggage drop at 7 AM requested; Telugu coordinator confirmed.',
    JSON.stringify(packagesData[0].itinerary)
  );

  insertBooking.run(
    'VH-2026-1002',
    null,
    4,
    'Hyderabad to Hyderabad Goa Couple Package',
    'Goa',
    'Nikhil & Swathi Reddy',
    '+91 98482 11904',
    '+91 98482 11904',
    'nikhil.reddy@gmail.com',
    'Hyderabad',
    'Telugu',
    2,
    0,
    addDays(1),
    addDays(3),
    1,
    1,
    'Sea Breeze Calangute Resort',
    'MAP (Breakfast & Dinner)',
    'HYD-GOA-HYD AC Sleeper Bus',
    'Deccan Express Bus #TS09-UB-4412 · Seats L3/L4 · Kukatpally 7:30 PM',
    1,
    'Sai Kiran Reddy',
    'Day 1 · 8:30 PM Mandovi Royale Jetty',
    'Optional / Not Included',
    9999,
    JSON.stringify([{ name: 'Poolside Candlelight Dinner Setup', price: 1500 }]),
    1500,
    '',
    0,
    0,
    21498,
    6000,
    21498,
    'In Progress',
    1,
    'Anniversary trip — requested flower bed decor on arrival.',
    JSON.stringify(packagesData[3].itinerary)
  );

  insertBooking.run(
    'VH-2026-1003',
    null,
    3,
    'Goa Couple Special with Two-Wheeler',
    'Goa',
    'Deepak & Pooja Nair',
    '+91 96321 55780',
    '+91 96321 55780',
    'deepak.nair@gmail.com',
    'Bengaluru',
    'English',
    2,
    0,
    addDays(6),
    addDays(8),
    1,
    1,
    'Sea Breeze Calangute Resort',
    'MAP (Breakfast & Dinner)',
    'MOPA Airport Pickup + 3-Day Activa 6G',
    'IndiGo 6E-418 arriving 11:20 AM · Scooty delivered at resort',
    2,
    'Aravind Murugan',
    'Day 1 · 8:30 PM Mandovi Royale Jetty',
    'N/A',
    6999,
    JSON.stringify([]),
    0,
    '',
    0,
    0,
    13998,
    5000,
    5000,
    'Token Paid',
    0,
    'Driving licence copy pending verification before scooty handover.',
    JSON.stringify(packagesData[2].itinerary)
  );

  insertBooking.run(
    'VH-2026-1004',
    null,
    5,
    'Manali Volvo Mountain Escape',
    'Manali',
    'Rohit Sharma & Family',
    '+91 98180 67213',
    '+91 98180 67213',
    'rohit.sharma88@gmail.com',
    'Delhi',
    'Hindi',
    4,
    0,
    addDays(4),
    addDays(6),
    2,
    3,
    'Snow Crest Mountain View Resort',
    'MAP (Veg Breakfast & Dinner)',
    'Delhi–Manali–Delhi AC Volvo',
    'Himalayan Volvo #DL1PC-9021 · Majnu Ka Tilla 6:00 PM · Seats 5-8',
    4,
    'Ankit Verma',
    'N/A',
    'N/A',
    5499,
    JSON.stringify([{ name: 'Atal Tunnel & Sissu Cab Upgrade', price: 3500 }]),
    3500,
    'WINTER500',
    500,
    0,
    24996,
    10000,
    10000,
    'Confirmed',
    1,
    'Pure vegetarian meals strictly requested for parents.',
    JSON.stringify(packagesData[4].itinerary)
  );

  insertBooking.run(
    'VH-2026-1005',
    null,
    2,
    'Goa Adventure & Cruise Escape',
    'Goa',
    'Surya & Team',
    '+91 95502 88109',
    '+91 95502 88109',
    'surya.t@gmail.com',
    'Hyderabad',
    'Telugu',
    4,
    0,
    addDays(-6),
    addDays(-3),
    2,
    2,
    'Palm Grove Beach Inn',
    'CP (Breakfast Only) + Cruise/Boat Meals',
    'Thivim Station Pickup & Drop',
    'Completed smoothly',
    1,
    'Sai Kiran Reddy',
    'Completed',
    'Completed',
    6666,
    JSON.stringify([]),
    0,
    'VH1500',
    1500,
    0,
    25164,
    10000,
    25164,
    'Completed',
    1,
    'Rated 5 stars on WhatsApp feedback.',
    JSON.stringify(packagesData[1].itinerary)
  );

  // Payments
  const insertPayment = db.prepare(`
    INSERT INTO payments (
      receipt_no, booking_id, booking_ref, customer_name, amount,
      payment_type, method, transaction_ref, status, paid_at, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPayment.run(
    'RCP-2026-501',
    1,
    'VH-2026-1001',
    'Harsha Vardhan & Group',
    15000,
    'Token Advance',
    'UPI',
    'UPI-431982710092',
    'Paid',
    addDays(-4) + ' 14:22:00',
    'Token advance for 6 pax via GPay'
  );
  insertPayment.run(
    'RCP-2026-502',
    2,
    'VH-2026-1002',
    'Nikhil & Swathi Reddy',
    6000,
    'Token Advance',
    'PayU',
    'PAYU-991028371',
    'Paid',
    addDays(-10) + ' 11:05:00',
    'Online booking advance via PayU gateway'
  );
  insertPayment.run(
    'RCP-2026-503',
    2,
    'VH-2026-1002',
    'Nikhil & Swathi Reddy',
    15498,
    'Balance Payment',
    'UPI',
    'UPI-432019481120',
    'Paid',
    addDays(-1) + ' 18:40:00',
    'Full balance settled prior to Hyderabad bus boarding'
  );
  insertPayment.run(
    'RCP-2026-504',
    3,
    'VH-2026-1003',
    'Deepak & Pooja Nair',
    5000,
    'Token Advance',
    'PayU',
    'PAYU-991450228',
    'Paid',
    addDays(-2) + ' 16:15:00',
    'Token advance paid online; balance ₹8,998 due on check-in'
  );
  insertPayment.run(
    'RCP-2026-505',
    4,
    'VH-2026-1004',
    'Rohit Sharma & Family',
    10000,
    'Token Advance',
    'Bank Transfer',
    'IMPS-8827162519',
    'Paid',
    addDays(-3) + ' 10:30:00',
    '4x ₹2,500 Manali Volvo token advance'
  );
  insertPayment.run(
    'RCP-2026-506',
    5,
    'VH-2026-1005',
    'Surya & Team',
    25164,
    'Full Payment',
    'UPI',
    'UPI-430918273645',
    'Paid',
    addDays(-8) + ' 12:00:00',
    'Full settlement'
  );

  // Activity Logs
  const insertLog = db.prepare(`
    INSERT INTO activity_logs (entity_type, entity_id, action, details, actor)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertLog.run('booking', 1, 'Booking Confirmed', 'VH-2026-1001 confirmed with Palm Grove Beach Inn & Coordinator Sai Kiran Reddy', 'Mirza Saghir Ali');
  insertLog.run('payment', 3, 'Balance Settled', 'Received ₹15,498 via UPI for VH-2026-1002 (Nikhil & Swathi Reddy)', 'Mirza Saghir Ali');
  insertLog.run('booking', 3, 'Token Paid', 'VH-2026-1003 token ₹5,000 received via PayU; awaiting DL verification', 'System (PayU)');
  insertLog.run('lead', 1, 'Quote Sent', 'Sent Goa Premium Group quote for 8 pax to Praveen Kumar Goud on WhatsApp', 'Sai Kiran Reddy');
}
