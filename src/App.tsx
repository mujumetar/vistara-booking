import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck2,
  Users,
  Package,
  Building2,
  IndianRupee,
  Globe,
  RefreshCw,
  Menu,
  X,
  Plus,
  Compass,
  ArrowLeft,
} from 'lucide-react';
import {
  Booking,
  Coordinator,
  DashboardSummary,
  Lead,
  Payment,
  TourPackage,
  Vendor,
} from './types';
import { api } from './lib/api';
import { VistaraLogo } from './components/VistaraLogo';
import { DashboardView } from './components/DashboardView';
import { BookingsView } from './components/BookingsView';
import { LeadsView } from './components/LeadsView';
import { PackagesView } from './components/PackagesView';
import { OperationsView } from './components/OperationsView';
import { PaymentsView } from './components/PaymentsView';
import { BookingModal } from './components/BookingModal';
import { PaymentModal } from './components/PaymentModal';
import { VoucherModal } from './components/VoucherModal';
import { CustomerPortal } from './components/CustomerPortal';

type TabKey = 'dashboard' | 'bookings' | 'leads' | 'packages' | 'operations' | 'payments';

type AppRoute =
  | { kind: 'admin'; tab: TabKey }
  | { kind: 'customer'; mode: 'packages' | 'track' }
  | { kind: 'not_found'; path: string };

function resolveRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
    case '/dashboard':
      return { kind: 'admin', tab: 'dashboard' };
    case '/bookings':
      return { kind: 'admin', tab: 'bookings' };
    case '/leads':
      return { kind: 'admin', tab: 'leads' };
    case '/packages':
      return { kind: 'admin', tab: 'packages' };
    case '/operations':
      return { kind: 'admin', tab: 'operations' };
    case '/payments':
      return { kind: 'admin', tab: 'payments' };
    case '/book':
    case '/portal':
      return { kind: 'customer', mode: 'packages' };
    case '/track':
      return { kind: 'customer', mode: 'track' };
    default:
      return { kind: 'not_found', path: pathname };
  }
}

function pathForAdminTab(tab: TabKey): string {
  return tab === 'dashboard' ? '/' : `/${tab}`;
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => resolveRoute(window.location.pathname));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [coordinators, setCoordinators] = useState<Coordinator[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  const [bookingModalTarget, setBookingModalTarget] = useState<Booking | null | undefined>(
    undefined
  );
  const [paymentModalBooking, setPaymentModalBooking] = useState<Booking | null>(null);
  const [voucherBooking, setVoucherBooking] = useState<(Booking & { payments?: Payment[] }) | null>(
    null
  );

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(resolveRoute(path));
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(resolveRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, bks, lds, pkgs, vnds, coords, pays] = await Promise.all([
        api.getDashboard(),
        api.getBookings(),
        api.getLeads(),
        api.getPackages(),
        api.getVendors(),
        api.getCoordinators(),
        api.getPayments(),
      ]);
      setDashboard(dash);
      setBookings(bks);
      setLeads(lds);
      setPackages(pkgs);
      setVendors(vnds);
      setCoordinators(coords);
      setPayments(pays);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function openVoucher(booking: Booking) {
    try {
      const full = await api.getBooking(booking.id);
      setVoucherBooking(full);
    } catch {
      setVoucherBooking(booking);
    }
  }

  if (route.kind === 'not_found') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 via-teal-600 to-amber-500 text-white">
            <Compass className="h-7 w-7" />
          </div>
          <div className="font-mono text-xs font-bold uppercase tracking-widest text-amber-600">
            404 · Page Not Found
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            We couldn&apos;t find that route
          </h1>
          <p className="text-sm text-slate-600">
            The path <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{route.path}</code>{' '}
            does not exist in Vistara Holidays BMS.
          </p>
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <button
              onClick={() => navigate('/')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Staff Dashboard
            </button>
            <button
              onClick={() => navigate('/book')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="h-4 w-4" />
              Customer Portal
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (route.kind === 'customer') {
    return (
      <CustomerPortal
        initialMode={route.mode}
        onModeChange={(mode) => navigate(mode === 'track' ? '/track' : '/book')}
        onSwitchToAdmin={() => {
          navigate('/');
          loadAll();
        }}
      />
    );
  }

  const activeTab = route.tab;
  const setActiveTab = (tab: TabKey) => navigate(pathForAdminTab(tab));

  const openLeadsCount = leads.filter((l) => !['Converted', 'Lost'].includes(l.stage)).length;

  const navItems: Array<{
    key: TabKey;
    label: string;
    shortLabel: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { key: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
    {
      key: 'bookings',
      label: 'Bookings',
      shortLabel: 'Bookings',
      icon: CalendarCheck2,
      badge: bookings.length,
    },
    {
      key: 'leads',
      label: 'Leads & CRM',
      shortLabel: 'Leads',
      icon: Users,
      badge: openLeadsCount,
    },
    { key: 'packages', label: 'Packages', shortLabel: 'Packages', icon: Package },
    { key: 'operations', label: 'Hotels & Dispatch', shortLabel: 'Dispatch', icon: Building2 },
    { key: 'payments', label: 'Payments Ledger', shortLabel: 'Payments', icon: IndianRupee },
  ];

  const bottomTabs = navItems.slice(0, 4);

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col justify-between bg-slate-900 p-4 text-slate-200 lg:flex">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <VistaraLogo dark />
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-800 pt-4">
          <button
            onClick={() => navigate('/book')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Globe className="h-4 w-4" />
            Open Customer Portal
          </button>
          <div className="px-2 text-[11px] text-slate-400">
            Logged in: <span className="font-semibold text-slate-200">Mirza Saghir (Admin)</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <VistaraLogo compact />
              <span className="font-display text-sm font-extrabold tracking-tight text-slate-900">
                VISTARA <span className="text-amber-500">BMS</span>
              </span>
            </div>
            <div className="hidden text-xs font-medium text-slate-500 lg:block">
              Client System for <strong className="text-teal-800">vistaraholiday.in</strong> · Goa
              &amp; Manali Tours
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => navigate('/book')}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 lg:hidden"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">Portal</span>
            </button>
            <button
              onClick={loadAll}
              title="Refresh Live Data"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 p-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 sm:px-3 sm:py-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              onClick={() => setBookingModalTarget(null)}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Booking</span>
            </button>
          </div>
        </header>

        {/* Mobile Full Drawer */}
        {mobileMenuOpen && (
          <div className="no-print border-b border-slate-200 bg-slate-900 p-3 text-white lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold ${
                      activeTab === item.key
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/book');
              }}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950"
            >
              <Globe className="h-4 w-4" />
              Switch to Customer Booking Portal
            </button>
          </div>
        )}

        {/* Active View */}
        <main className="flex-1 p-3.5 pb-24 sm:p-6 lg:pb-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={dashboard}
              onNewBooking={() => setBookingModalTarget(null)}
              onViewVoucher={openVoucher}
              onRecordPayment={(b) => setPaymentModalBooking(b)}
              onNavigate={(tab) => setActiveTab(tab as TabKey)}
            />
          )}
          {activeTab === 'bookings' && (
            <BookingsView
              bookings={bookings}
              onRefresh={loadAll}
              onNewBooking={() => setBookingModalTarget(null)}
              onEditBooking={(b) => setBookingModalTarget(b)}
              onViewVoucher={openVoucher}
              onRecordPayment={(b) => setPaymentModalBooking(b)}
            />
          )}
          {activeTab === 'leads' && (
            <LeadsView
              leads={leads}
              packages={packages}
              coordinators={coordinators}
              onRefresh={loadAll}
              onConverted={() => {
                loadAll();
                setActiveTab('bookings');
              }}
            />
          )}
          {activeTab === 'packages' && (
            <PackagesView packages={packages} onRefresh={loadAll} />
          )}
          {activeTab === 'operations' && (
            <OperationsView
              vendors={vendors}
              coordinators={coordinators}
              onRefresh={loadAll}
            />
          )}
          {activeTab === 'payments' && (
            <PaymentsView
              payments={payments}
              bookings={bookings}
              onRecordPayment={(b) => setPaymentModalBooking(b)}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav className="no-print fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur lg:hidden">
          {bottomTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  setActiveTab(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold ${
                  active ? 'text-teal-700' : 'text-slate-500'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : ''}`} />
                <span>{item.shortLabel}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute right-2.5 top-0.5 rounded-full bg-amber-500 px-1 text-[9px] font-bold text-slate-950">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={() => {
              setActiveTab(activeTab === 'payments' ? 'operations' : 'payments');
              setMobileMenuOpen(false);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold ${
              activeTab === 'payments' || activeTab === 'operations'
                ? 'text-teal-700'
                : 'text-slate-500'
            }`}
          >
            <IndianRupee className="h-5 w-5" />
            <span>{activeTab === 'operations' ? 'Dispatch' : 'Ledger'}</span>
          </button>
        </nav>
      </div>

      {/* Modals */}
      {bookingModalTarget !== undefined && (
        <BookingModal
          booking={bookingModalTarget}
          packages={packages}
          vendors={vendors}
          coordinators={coordinators}
          onClose={() => setBookingModalTarget(undefined)}
          onSaved={() => {
            setBookingModalTarget(undefined);
            loadAll();
          }}
        />
      )}

      {paymentModalBooking && (
        <PaymentModal
          booking={paymentModalBooking}
          onClose={() => setPaymentModalBooking(null)}
          onSaved={() => {
            setPaymentModalBooking(null);
            loadAll();
          }}
        />
      )}

      {voucherBooking && (
        <VoucherModal booking={voucherBooking} onClose={() => setVoucherBooking(null)} />
      )}
    </div>
  );
}

export default App;
