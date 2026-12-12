import type {
  Booking,
  BookingAuditEntry,
  BookingStatus,
  DashboardResponse,
  EmailDispatchLog,
  PackageTemplate,
  PaymentRecord,
  SystemSettings,
  TravelReminderNotification,
  UserAccount,
} from '../types';

const TOKEN_KEY = 'vistara_bms_token';

export function getStoredToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token: string) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: UserAccount }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<UserAccount>('/api/auth/me'),
  getTemplates: () => request<PackageTemplate[]>('/api/templates'),
  getDashboard: () => request<DashboardResponse>('/api/dashboard'),

  getBookings: (params?: { status?: string; salesperson_id?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.salesperson_id) qs.set('salesperson_id', params.salesperson_id);
    if (params?.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Booking[]>(`/api/bookings${suffix}`);
  },
  getBooking: (id: number) =>
    request<Booking & { payments: PaymentRecord[]; auditLogs: BookingAuditEntry[] }>(
      `/api/bookings/${id}`
    ),
  createBooking: (data: Record<string, unknown>) =>
    request<{
      booking: Booking;
      emails_triggered: Array<{
        id: number;
        email_type: string;
        recipient_email: string;
        delivery_status: string;
      }>;
    }>('/api/bookings', { method: 'POST', body: JSON.stringify(data) }),
  updateBooking: (id: number, data: Record<string, unknown>) =>
    request<Booking>(`/api/bookings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateBookingStatus: (id: number, status: BookingStatus) =>
    request<Booking>(`/api/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteBooking: (id: number) =>
    request<{ ok: boolean }>(`/api/bookings/${id}`, { method: 'DELETE' }),

  getPayments: () => request<PaymentRecord[]>('/api/payments'),
  createPayment: (data: {
    booking_id: number;
    amount: number;
    payment_date?: string;
    method: string;
    transaction_ref?: string;
    notes?: string;
  }) => request<PaymentRecord>('/api/payments', { method: 'POST', body: JSON.stringify(data) }),

  getReminders: () => request<TravelReminderNotification[]>('/api/reminders'),
  markReminderRead: (id: number) =>
    request<TravelReminderNotification>(`/api/reminders/${id}/read`, { method: 'PATCH' }),
  runReminderSweep: () =>
    request<{ ok: boolean; checked_for_date: string; triggered: TravelReminderNotification[] }>(
      '/api/cron/travel-reminders'
    ),

  getEmails: () =>
    request<{
      settings: SystemSettings;
      smtp_configured: boolean;
      logs: EmailDispatchLog[];
    }>('/api/emails'),
  getSettings: () => request<SystemSettings>('/api/settings'),
  updateSettings: (data: Partial<SystemSettings> & { smtp_pass?: string; clear_smtp_pass?: boolean }) =>
    request<SystemSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  sendTestEmail: (to_email?: string) =>
    request<EmailDispatchLog>('/api/settings/test-email', {
      method: 'POST',
      body: JSON.stringify({ to_email }),
    }),

  createTemplate: (data: Partial<PackageTemplate>) =>
    request<PackageTemplate>('/api/templates', { method: 'POST', body: JSON.stringify(data) }),
  updateTemplate: (id: number, data: Partial<PackageTemplate>) =>
    request<PackageTemplate>(`/api/templates/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTemplate: (id: number) =>
    request<{ ok: boolean }>(`/api/templates/${id}`, { method: 'DELETE' }),

  downloadBookingsCsv: async () => {
    const token = getStoredToken();
    const res = await fetch('/api/admin/export-bookings', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vistara-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  getAuditLogs: () => request<BookingAuditEntry[]>('/api/audit-logs'),

  getUsers: () => request<UserAccount[]>('/api/users'),
  createUser: (data: {
    name: string;
    email: string;
    phone: string;
    role: string;
    password: string;
  }) => request<UserAccount>('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: number, data: Record<string, unknown>) =>
    request<UserAccount>(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteUser: (id: number) =>
    request<{ ok: boolean }>(`/api/users/${id}`, { method: 'DELETE' }),
};
