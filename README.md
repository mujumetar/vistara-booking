# Vistara Holidays — Booking Management System (BMS)

Centralized, mobile-responsive, Vercel-ready Booking Management System for **Vistara Holidays** (`vistaraholiday.in`).

## Key Features Implemented

1. **Role-Based Access Control (RBAC)**
   - **Admin** (`admin@vistaraholiday.in` / `Admin@123`): Full system access, manages salesperson/manager accounts, views team performance reports, edits bookings, and views all audit & email logs.
   - **Service Manager** (`manager@vistaraholiday.in` / `Manager@123`): Views all bookings and confidential internal fields, edits post-submission bookings, updates statuses & payments, and receives 1-day-before travel alerts.
   - **Salesperson** (`sai@vistaraholiday.in`, `aravind@vistaraholiday.in`, `ankit@vistaraholiday.in` / `Sales@123`): Individual logins, creates new bookings, views only their own submitted bookings (permanently locked read-only after submission), and tracks personal KPIs, points, and monthly performance.

2. **29-Field Booking Form & Auto-Calculations**
   - **Customer Details**: Name, Phone, Alternate Phone, Email ID, Customer Location.
   - **Travel Details**: Destination, Travel Date, Check-in/Check-out Dates, Pickup & Drop Locations and Times.
   - **Accommodation**: Resort Name, Alternate Resort, Meal Plan, Early Check-in Paid (Yes/No — Service Manager/Admin only).
   - **Package & Calculations**: Activities, Sightseeing, Itinerary, Passengers × Package Price = Total Amount, Advance Paid, Balance Amount = Total − Advance.
   - **Internal Info (Manager/Admin only)**: Travel Charges, Per-Person Travel Charges, Internal Remarks, Service Charge, Salesperson Points.

3. **Separated Automated Email Notifications**
   - Immediately triggers two distinct HTML emails on submission via `nodemailer` (live SMTP when configured, or recorded in the in-app **Email Dispatch Log** for preview):
     - **Customer Confirmation Email**: Strictly customer-visible booking details (zero internal pricing/remarks).
     - **Service Manager Alert Email**: Complete customer details + Early Check-in status, Travel Charges, Service Charge, Internal Remarks, Points, and Salesperson Name.

4. **Permanent Locking & Field-Level Audit Log**
   - Submitted bookings are permanently locked (`is_locked = true`) against salesperson edits/deletions (`403 Forbidden` enforced on the API).
   - Every Service Manager/Admin edit records `field_label`, `previous_value`, `new_value`, `changed_by`, `changed_by_role`, and timestamp.

5. **Automated 1-Day-Before Travel Reminders**
   - Runs automatically via Vercel Cron (`/api/cron/travel-reminders`), local background timer, and Service Manager dashboard load.
   - Excludes `Cancelled` bookings and resets automatically if `travel_date` is updated.

## Optional SMTP Environment Variables (for Live Inbox Delivery)
Set these in `.env` or Vercel Project Environment Variables:
- `SMTP_HOST`, `SMTP_PORT` (e.g. `587` or `465`), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `SERVICE_MANAGER_EMAIL` (defaults to `manager@vistaraholiday.in`)
- `AUTH_SECRET` (signing key for auth tokens)

## Running Locally & Deploying to Vercel
```bash
npm run dev     # Vite (5173) + Express API (3001)
npm run build   # Build frontend into dist/
npm start       # Production server on http://localhost:3001
```
