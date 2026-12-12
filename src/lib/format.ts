import { Booking, BookingStatus, LeadStage } from '../types';

export function formatINR(amount: number | undefined | null): string {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN');
}

export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getStatusBadgeClass(status: BookingStatus | string): string {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20';
    case 'In Progress':
      return 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-600/20';
    case 'Token Paid':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20';
    case 'Quoted':
      return 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20';
    case 'Inquiry':
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20';
    case 'Completed':
      return 'bg-teal-50 text-teal-800 ring-1 ring-teal-700/20';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20';
    default:
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20';
  }
}

export function getLeadStageClass(stage: LeadStage | string): string {
  switch (stage) {
    case 'New':
      return 'bg-sky-50 text-sky-700 ring-1 ring-sky-600/20';
    case 'Contacted':
      return 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20';
    case 'Quote Sent':
      return 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20';
    case 'Follow Up':
      return 'bg-orange-50 text-orange-700 ring-1 ring-orange-600/20';
    case 'Converted':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20';
    case 'Lost':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

export function buildWhatsAppConfirmation(b: Booking): string {
  const balance = Math.max(0, b.total_amount - b.amount_paid);
  return [
    `*VISTARA HOLIDAYS — BOOKING UPDATE* 🌴`,
    `Booking Ref: *${b.booking_ref}*`,
    `Guest: *${b.customer_name}* (${b.adults} Adults${b.children ? `, ${b.children} Child` : ''})`,
    `Package: *${b.package_name}*`,
    `Travel Dates: *${formatDate(b.check_in)}* to *${formatDate(b.check_out)}*`,
    b.hotel_name ? `Hotel: ${b.hotel_name} (${b.meal_plan})` : '',
    b.coordinator_name ? `Tour Coordinator: ${b.coordinator_name} (${b.preferred_language})` : '',
    ``,
    `Total Package: *${formatINR(b.total_amount)}*`,
    `Paid So Far: *${formatINR(b.amount_paid)}*`,
    `Balance Due: *${formatINR(balance)}*`,
    `Status: *${b.status}*`,
    ``,
    `Support: +91 97056 76863 / +91 77290 31603`,
    `Website: https://www.vistaraholiday.in/`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function openWhatsApp(phone: string, text: string) {
  const digits = phone.replace(/\D/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  const url = `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}
