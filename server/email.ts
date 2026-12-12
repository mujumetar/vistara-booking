import nodemailer from 'nodemailer';
import type { Booking, EmailDispatchLog } from '../src/types.js';
import { getStore, nowTimestamp, saveStore } from './store.js';

function inr(n: number | undefined): string {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function row(label: string, value: unknown): string {
  return `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;width:40%;font-weight:600;">${escapeHtml(label)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;">${escapeHtml(value || '—')}</td>
    </tr>
  `;
}

export function buildCustomerConfirmationHtml(b: Booking): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;background:#ffffff;">
      <div style="background:linear-gradient(135deg,#0f172a,#0e7490);padding:24px;color:#ffffff;">
        <div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#fcd34d;font-weight:700;">Vistara Holidays · Booking Confirmation</div>
        <h1 style="margin:6px 0 0;font-size:22px;">Booking Confirmed · ${escapeHtml(b.booking_ref)}</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#cffafe;">Thank you for booking with Vistara Holidays (vistaraholiday.in).</p>
      </div>
      <div style="padding:20px;">
        <p style="font-size:14px;color:#1e293b;">Dear <strong>${escapeHtml(b.customer_name)}</strong>, here are your confirmed holiday booking details:</p>
        <table style="width:100%;border-collapse:collapse;margin-top:12px;">
          ${row('Booking ID', b.booking_ref)}
          ${row('Customer Name', b.customer_name)}
          ${row('Phone Number', b.phone)}
          ${row('Destination', b.destination)}
          ${row('Travel Date', b.travel_date)}
          ${row('Check-in Date', b.check_in)}
          ${row('Check-out Date', b.check_out)}
          ${row('Pickup Location & Time', `${b.pickup_location} (${b.pickup_time})`)}
          ${row('Drop Location & Time', `${b.drop_location} (${b.drop_time})`)}
          ${row('Resort Name', b.resort_name)}
          ${row('Meal Plan', b.meal_plan)}
          ${row('Activities', b.activities)}
          ${row('Sightseeing', b.sightseeing)}
          ${row('Package Price Per Person', inr(b.package_price_per_person))}
          ${row('Passengers', `${b.passengers_count} Person(s)`)}
          ${row('Total Amount', inr(b.total_amount))}
          ${row('Advance Paid', inr(b.advance_paid))}
          ${row('Balance Amount', inr(b.balance_amount))}
        </table>
        <div style="margin-top:16px;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <div style="font-size:12px;font-weight:700;color:#0f766e;text-transform:uppercase;margin-bottom:6px;">Trip Itinerary</div>
          <pre style="margin:0;white-space:pre-wrap;font-family:Arial,sans-serif;font-size:13px;color:#334155;line-height:1.5;">${escapeHtml(b.itinerary)}</pre>
        </div>
        <p style="margin-top:18px;font-size:12px;color:#64748b;">Support: +91 97056 76863 / +91 77290 31603 · vistaraholidays0@gmail.com</p>
      </div>
    </div>
  `;
}

export function buildServiceManagerHtml(b: Booking): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:720px;margin:0 auto;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;background:#ffffff;">
      <div style="background:#0f172a;padding:22px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#f59e0b;font-weight:700;">CONFIDENTIAL · INTERNAL SERVICE MANAGER DISPATCH</div>
        <h1 style="margin:6px 0 0;font-size:20px;">New Booking Submitted · ${escapeHtml(b.booking_ref)}</h1>
        <p style="margin:4px 0 0;font-size:13px;color:#94a3b8;">Submitted by Salesperson: <strong style="color:#ffffff;">${escapeHtml(b.salesperson_name)}</strong></p>
      </div>
      <div style="padding:20px;">
        <h3 style="margin:0 0 8px;font-size:13px;text-transform:uppercase;color:#0f766e;">Customer &amp; Travel Details</h3>
        <table style="width:100%;border-collapse:collapse;">
          ${row('Booking ID', b.booking_ref)}
          ${row('Customer Name', b.customer_name)}
          ${row('Phone / Alternate', `${b.phone}${b.alternate_phone ? ` / ${b.alternate_phone}` : ''}`)}
          ${row('Customer Email & Location', `${b.email} · ${b.customer_location}`)}
          ${row('Destination', b.destination)}
          ${row('Travel Date', b.travel_date)}
          ${row('Check-in / Check-out', `${b.check_in} to ${b.check_out}`)}
          ${row('Pickup', `${b.pickup_location} @ ${b.pickup_time}`)}
          ${row('Drop', `${b.drop_location} @ ${b.drop_time}`)}
          ${row('Resort / Alternate Resort', `${b.resort_name} (Alt: ${b.alternate_resort || 'None'})`)}
          ${row('Meal Plan', b.meal_plan)}
          ${row('Activities', b.activities)}
          ${row('Sightseeing', b.sightseeing)}
          ${row('Itinerary', b.itinerary)}
          ${row('Package Price / Pax', `${inr(b.package_price_per_person)} × ${b.passengers_count} Pax`)}
          ${row('Total / Advance / Balance', `${inr(b.total_amount)} | Paid: ${inr(b.advance_paid)} | Due: ${inr(b.balance_amount)}`)}
        </table>

        <div style="margin-top:18px;padding:14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;">
          <h3 style="margin:0 0 8px;font-size:13px;text-transform:uppercase;color:#92400e;">Confidential Internal Information (Never Sent to Customer)</h3>
          <table style="width:100%;border-collapse:collapse;">
            ${row('Early Check-in Paid Status', b.early_checkin_paid || 'No')}
            ${row('Travel Charges (Bus/Train/Flight)', inr(b.travel_charges))}
            ${row('Per Person Travel Charges', inr(b.per_person_travel_charges))}
            ${row('Service Charge', inr(b.service_charge))}
            ${row('Salesperson Points', b.points ?? 0)}
            ${row('Salesperson Name', b.salesperson_name)}
            ${row('Internal Remarks', b.internal_remarks || 'None')}
          </table>
        </div>
      </div>
    </div>
  `;
}

export function buildTravelReminderHtml(b: Booking): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:700px;margin:0 auto;border:2px solid #f59e0b;border-radius:12px;overflow:hidden;background:#ffffff;">
      <div style="background:#92400e;padding:20px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#fde68a;font-weight:700;">1-DAY TRAVEL REMINDER · TOMORROW DEPARTURE</div>
        <h1 style="margin:6px 0 0;font-size:20px;">${escapeHtml(b.booking_ref)} · ${escapeHtml(b.customer_name)}</h1>
        <p style="margin:4px 0 0;font-size:13px;color:#fef3c7;">Travel Date: <strong>${escapeHtml(b.travel_date)}</strong> · Destination: <strong>${escapeHtml(b.destination)}</strong></p>
      </div>
      <div style="padding:20px;">
        <table style="width:100%;border-collapse:collapse;">
          ${row('Booking ID', b.booking_ref)}
          ${row('Customer Name & Phone', `${b.customer_name} (${b.phone})`)}
          ${row('Destination', b.destination)}
          ${row('Travel Date', b.travel_date)}
          ${row('Check-in / Check-out', `${b.check_in} to ${b.check_out}`)}
          ${row('Resort Name', b.resort_name)}
          ${row('Pickup Location & Time', `${b.pickup_location} @ ${b.pickup_time}`)}
          ${row('Drop Location & Time', `${b.drop_location} @ ${b.drop_time}`)}
          ${row('Activities & Sightseeing', `${b.activities} | ${b.sightseeing}`)}
          ${row('Itinerary', b.itinerary)}
          ${row('Advance Paid', inr(b.advance_paid))}
          ${row('Balance Amount Due', inr(b.balance_amount))}
          ${row('Internal Remarks', b.internal_remarks || 'None')}
          ${row('Salesperson Name', b.salesperson_name)}
        </table>
      </div>
    </div>
  `;
}

async function deliverEmail(params: {
  booking_id: number;
  booking_ref: string;
  email_type: EmailDispatchLog['email_type'];
  recipient_email: string;
  cc_email?: string;
  recipient_role: 'customer' | 'service_manager';
  subject: string;
  html_body: string;
}): Promise<EmailDispatchLog> {
  const store = getStore();
  let delivery_status: EmailDispatchLog['delivery_status'] = 'simulated';
  let delivery_note =
    'Logged in Email Outbox (configure SMTP in Admin Settings or Vercel Env Vars for live inbox delivery)';

  const host = store.settings.smtp_host || process.env.SMTP_HOST || '';
  const port = Number(store.settings.smtp_port || process.env.SMTP_PORT || 587);
  const user = store.settings.smtp_user || process.env.SMTP_USER || '';
  const pass = store.settings.smtp_pass || process.env.SMTP_PASS || '';
  const from =
    store.settings.smtp_from ||
    process.env.SMTP_FROM ||
    (user ? `"${store.settings.company_name}" <${user}>` : '');

  if (host && user && pass && params.recipient_email) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      await transporter.sendMail({
        from,
        to: params.recipient_email,
        ...(params.cc_email ? { cc: params.cc_email } : {}),
        subject: params.subject,
        html: params.html_body,
      });
      delivery_status = 'sent';
      delivery_note = `Dispatched via SMTP (${host})`;
    } catch (err) {
      delivery_status = 'failed';
      delivery_note = err instanceof Error ? err.message : 'SMTP error';
    }
  }

  store.counters.email += 1;
  const entry: EmailDispatchLog = {
    id: store.counters.email,
    booking_id: params.booking_id,
    booking_ref: params.booking_ref,
    email_type: params.email_type,
    recipient_email: params.recipient_email,
    recipient_role: params.recipient_role,
    subject: params.subject,
    html_body: params.html_body,
    delivery_status,
    delivery_note,
    sent_at: nowTimestamp(),
  };
  store.email_logs.push(entry);
  saveStore();
  return entry;
}

export async function dispatchNewBookingEmails(b: Booking): Promise<EmailDispatchLog[]> {
  const store = getStore();
  const managerEmail = store.settings.service_manager_email || 'manager@vistaraholiday.in';
  const ccEmail = store.settings.admin_cc_email || undefined;
  const results: EmailDispatchLog[] = [];

  if (store.settings.auto_send_customer_email !== false) {
    results.push(
      await deliverEmail({
        booking_id: b.id,
        booking_ref: b.booking_ref,
        email_type: 'customer_confirmation',
        recipient_email: b.email || 'no-email-provided@vistaraholiday.in',
        recipient_role: 'customer',
        subject: `${store.settings.company_name} Booking Confirmation — ${b.booking_ref} (${b.destination})`,
        html_body: buildCustomerConfirmationHtml(b),
      })
    );
  }

  if (store.settings.auto_send_manager_email !== false) {
    results.push(
      await deliverEmail({
        booking_id: b.id,
        booking_ref: b.booking_ref,
        email_type: 'service_manager_alert',
        recipient_email: managerEmail,
        cc_email: ccEmail,
        recipient_role: 'service_manager',
        subject: `[INTERNAL] New Booking ${b.booking_ref} — ${b.customer_name} (${b.destination}) by ${b.salesperson_name}`,
        html_body: buildServiceManagerHtml(b),
      })
    );
  }

  return results;
}

export async function dispatchTravelReminderEmail(b: Booking): Promise<EmailDispatchLog> {
  const store = getStore();
  const managerEmail = store.settings.service_manager_email || 'manager@vistaraholiday.in';
  const ccEmail = store.settings.admin_cc_email || undefined;

  return deliverEmail({
    booking_id: b.id,
    booking_ref: b.booking_ref,
    email_type: 'travel_day_reminder',
    recipient_email: managerEmail,
    cc_email: ccEmail,
    recipient_role: 'service_manager',
    subject: `[TRAVEL TOMORROW] Reminder for ${b.booking_ref} — ${b.customer_name} (${b.destination})`,
    html_body: buildTravelReminderHtml(b),
  });
}

export async function dispatchTestEmail(toEmail: string): Promise<EmailDispatchLog> {
  const store = getStore();
  return deliverEmail({
    booking_id: 0,
    booking_ref: 'SYSTEM-TEST',
    email_type: 'service_manager_alert',
    recipient_email: toEmail,
    recipient_role: 'service_manager',
    subject: `[TEST] ${store.settings.company_name} BMS Email Delivery Check`,
    html_body: `<div style="font-family:Arial,sans-serif;padding:20px;border:1px solid #cbd5e1;border-radius:10px;">
      <h2 style="margin:0 0 8px;color:#0f766e;">${escapeHtml(store.settings.company_name)} — Email Test Successful</h2>
      <p style="font-size:14px;color:#334155;">This test verifies your BMS email configuration for booking confirmations and 1-day-before travel alerts.</p>
      <p style="font-size:12px;color:#64748b;">Service Manager Email: ${escapeHtml(store.settings.service_manager_email)}</p>
    </div>`,
  });
}
