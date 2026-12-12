import type { BookingStatus, UserRole } from '../types';

export function formatINR(amount: number | undefined | null): string {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN');
}

export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') || dateStr.includes(' ') ? dateStr.replace(' ', 'T') : `${dateStr}T00:00:00`);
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
    case 'Payment Pending':
      return 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20';
    case 'Pending':
      return 'bg-sky-50 text-sky-700 ring-1 ring-sky-600/20';
    case 'Completed':
      return 'bg-teal-50 text-teal-800 ring-1 ring-teal-700/20';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20';
    default:
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20';
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'service_manager':
      return 'Service Manager';
    case 'salesperson':
      return 'Salesperson';
  }
}
