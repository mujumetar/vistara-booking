# Vistara Holidays — Travel Booking Management System (`vistaraholiday.in`)

Full-stack Travel Booking Management System (BMS) and Customer Booking & Tracking Portal tailored for **Vistara Holidays** (`vistaraholiday.in`).

## Key Modules

### Staff Operations & Admin BMS
- **Dashboard (`src/components/DashboardView.tsx`)**: Live KPIs (Active Tours, Revenue Booked, Collected Payments, Pending Balances, Lead Conversion), Upcoming Arrivals, Pending Balance Alerts, Destination Revenue Breakdown, and Activity Feed.
- **Bookings Management (`src/components/BookingsView.tsx`, `src/components/BookingModal.tsx`)**: Full reservation lifecycle (`Inquiry` → `Quoted` → `Token Paid` → `Confirmed` → `In Progress` → `Completed` / `Cancelled`), live pricing calculator with add-ons, promo voucher `VH1500`, GST, hotel/transport/coordinator dispatch, and editable day-wise itineraries.
- **Leads & WhatsApp CRM (`src/components/LeadsView.tsx`)**: Inquiry pipeline across WhatsApp, Website, Instagram, and Phone with 1-click **Convert to Booking** and pre-filled WhatsApp replies.
- **Packages Catalog (`src/components/PackagesView.tsx`)**: Pre-seeded with Vistara Holidays' Goa & Manali packages (Goa Premium Group ₹5,555, Goa Adventure ₹6,666, Goa Couple with Two-Wheeler ₹6,999, Hyderabad–Goa Couple ₹9,999, Manali Volvo ₹5,499) with full edit/toggle support.
- **Hotels, Cruises, Transport & Coordinators (`src/components/OperationsView.tsx`)**: Directory of partner resorts, Mandovi cruise & boat party operators, AC sleeper/Volvo fleets, and regional language coordinators (Telugu, Tamil, Hindi, English).
- **Payments Ledger & Printable Vouchers (`src/components/PaymentsView.tsx`, `src/components/PaymentModal.tsx`, `src/components/VoucherModal.tsx`)**: PayU, UPI, Bank Transfer, and Cash receipt tracking plus printable/PDF-ready confirmation vouchers and 1-click WhatsApp confirmation sharing.

### Customer Online Portal
- **Public Booking & Trip Tracker (`src/components/CustomerPortal.tsx`)**: Accessible via the **Open Customer Portal** button in the app — customers can browse active packages, submit booking requests (creating live leads/bookings in SQLite), and track bookings by Reference ID & Phone Number (`VH-2026-1001` / `9000123498` for demo).

## Tech Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite
- **Backend**: Express 4, zero-dependency JSON persistence store (`data/vistara-store.json` locally, `/tmp/vistara-store.json` on Vercel Serverless)

## Running Locally

```bash
# Development (API + Vite HMR)
npm run dev

# Production build & single-server start
npm run build
npm start
```

The production server runs on `http://localhost:3001`.
