import {
  Booking,
  Coordinator,
  DashboardSummary,
  Lead,
  Payment,
  TourPackage,
  Vendor,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: () => request<DashboardSummary>('/api/dashboard'),

  // Packages
  getPackages: () => request<TourPackage[]>('/api/packages'),
  createPackage: (data: Partial<TourPackage>) =>
    request<TourPackage>('/api/packages', { method: 'POST', body: JSON.stringify(data) }),
  updatePackage: (id: number, data: Partial<TourPackage>) =>
    request<TourPackage>(`/api/packages/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePackage: (id: number) => request<{ ok: boolean }>(`/api/packages/${id}`, { method: 'DELETE' }),

  // Leads
  getLeads: () => request<Lead[]>('/api/leads'),
  createLead: (data: Partial<Lead>) =>
    request<Lead>('/api/leads', { method: 'POST', body: JSON.stringify(data) }),
  updateLead: (id: number, data: Partial<Lead>) =>
    request<Lead>(`/api/leads/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteLead: (id: number) => request<{ ok: boolean }>(`/api/leads/${id}`, { method: 'DELETE' }),
  convertLead: (id: number) =>
    request<Booking>(`/api/leads/${id}/convert`, { method: 'POST' }),

  // Bookings
  getBookings: (params?: { status?: string; destination?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.destination) qs.set('destination', params.destination);
    if (params?.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Booking[]>(`/api/bookings${suffix}`);
  },
  getBooking: (id: number) =>
    request<Booking & { payments: Payment[] }>(`/api/bookings/${id}`),
  createBooking: (data: Record<string, unknown>) =>
    request<Booking>('/api/bookings', { method: 'POST', body: JSON.stringify(data) }),
  updateBooking: (id: number, data: Record<string, unknown>) =>
    request<Booking>(`/api/bookings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateBookingStatus: (id: number, status: string) =>
    request<Booking>(`/api/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteBooking: (id: number) =>
    request<{ ok: boolean }>(`/api/bookings/${id}`, { method: 'DELETE' }),

  // Payments
  getPayments: () => request<Payment[]>('/api/payments'),
  createPayment: (data: Partial<Payment>) =>
    request<Payment>('/api/payments', { method: 'POST', body: JSON.stringify(data) }),

  // Vendors
  getVendors: () => request<Vendor[]>('/api/vendors'),
  createVendor: (data: Partial<Vendor>) =>
    request<Vendor>('/api/vendors', { method: 'POST', body: JSON.stringify(data) }),
  updateVendor: (id: number, data: Partial<Vendor>) =>
    request<Vendor>(`/api/vendors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteVendor: (id: number) => request<{ ok: boolean }>(`/api/vendors/${id}`, { method: 'DELETE' }),

  // Coordinators
  getCoordinators: () => request<Coordinator[]>('/api/coordinators'),
  createCoordinator: (data: Partial<Coordinator>) =>
    request<Coordinator>('/api/coordinators', { method: 'POST', body: JSON.stringify(data) }),
  updateCoordinator: (id: number, data: Partial<Coordinator>) =>
    request<Coordinator>(`/api/coordinators/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Public Customer Portal
  getPublicPackages: () => request<TourPackage[]>('/api/public/packages'),
  submitPublicBooking: (data: Record<string, unknown>) =>
    request<Booking>('/api/public/book', { method: 'POST', body: JSON.stringify(data) }),
  trackPublicBooking: (ref: string, phone: string) =>
    request<Booking & { payments: Payment[] }>(
      `/api/public/track?ref=${encodeURIComponent(ref)}&phone=${encodeURIComponent(phone)}`
    ),
};
