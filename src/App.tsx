import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck2,
  IndianRupee,
  Mail,
  Settings,
  LogOut,
  Plus,
  Menu,
  X,
  RefreshCw,
  CheckCircle2,
  BellRing,
  Compass,
  ArrowLeft,
} from 'lucide-react';
import type {
  Booking,
  DashboardResponse,
  PackageTemplate,
  PaymentRecord,
  UserAccount,
} from './types';
import { api, getStoredToken, setStoredToken } from './lib/api';
import { getRoleLabel } from './lib/format';
import { VistaraLogo } from './components/VistaraLogo';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { BookingsView } from './components/BookingsView';
import { PaymentsView } from './components/PaymentsView';
import { EmailsAndRemindersView } from './components/EmailsAndRemindersView';
import { AdminSettingsView } from './components/AdminSettingsView';
import { BookingFormModal } from './components/BookingFormModal';
import { PaymentModal } from './components/PaymentModal';

type TabKey = 'dashboard' | 'bookings' | 'payments' | 'emails' | 'settings';

type AppRoute = { kind: 'tab'; tab: TabKey } | { kind: 'not_found'; path: string };

function resolveRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
    case '/dashboard':
      return { kind: 'tab', tab: 'dashboard' };
    case '/bookings':
      return { kind: 'tab', tab: 'bookings' };
    case '/payments':
      return { kind: 'tab', tab: 'payments' };
    case '/emails':
    case '/reminders':
      return { kind: 'tab', tab: 'emails' };
    case '/settings':
    case '/team':
      return { kind: 'tab', tab: 'settings' };
    default:
      return { kind: 'not_found', path: pathname };
  }
}

export function App() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [route, setRoute] = useState<AppRoute>(() => resolveRoute(window.location.pathname));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [templates, setTemplates] = useState<PackageTemplate[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals & Email Toast
  const [bookingModalTarget, setBookingModalTarget] = useState<Booking | null | undefined>(
    undefined
  );
  const [paymentModalBooking, setPaymentModalBooking] = useState<Booking | null>(null);
  const [emailToast, setEmailToast] = useState<{
    bookingRef: string;
    emails: Array<{ email_type: string; recipient_email: string; delivery_status: string }>;
  } | null>(null);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(resolveRoute(path));
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(resolveRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me()
      .then((u) => setUser(u))
      .catch(() => setStoredToken(''))
      .finally(() => setAuthChecking(false));
  }, []);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [dash, bks, pays, tpls] = await Promise.all([
        api.getDashboard(),
        api.getBookings(),
        api.getPayments(),
        api.getTemplates(),
      ]);
      setDashboard(dash);
      setBookings(bks);
      setPayments(pays);
      setTemplates(tpls);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  function handleLogout() {
    setStoredToken('');
    setUser(null);
    setDashboard(null);
    setBookings([]);
    setPayments([]);
    navigate('/');
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
        Loading Vistara Holidays BMS...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onLoggedIn={(u) => {
          setUser(u);
          navigate('/');
        }}
      />
    );
  }

  if (route.kind === 'not_found') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-center">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white">
            <Compass className="h-6 w-6" />
          </div>
          <div className="font-mono text-xs font-bold uppercase text-amber-600">404 · Page Not Found</div>
          <h1 className="font-display text-xl font-bold text-slate-900">Route does not exist</h1>
          <p className="text-xs text-slate-500">Path: {route.path}</p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isPrivileged = user.role === 'admin' || user.role === 'service_manager';
  const unreadReminders = dashboard?.unreadRemindersCount ?? 0;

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
      label: user.role === 'salesperson' ? 'My Bookings' : 'All Bookings',
      shortLabel: 'Bookings',
      icon: CalendarCheck2,
      badge: bookings.length,
    },
    { key: 'payments', label: 'Payment Tracking', shortLabel: 'Payments', icon: IndianRupee },
  ];

  if (isPrivileged) {
    navItems.push({
      key: 'emails',
      label: 'Emails & Reminders',
      shortLabel: 'Alerts',
      icon: Mail,
      badge: unreadReminders,
    });
  }
  if (user.role === 'admin') {
    navItems.push({
      key: 'settings',
      label: 'Admin Settings',
      shortLabel: 'Admin',
      icon: Settings,
    });
  }

  const activeTab =
    !isPrivileged && (route.tab === 'emails' || route.tab === 'settings')
      ? 'dashboard'
      : user.role !== 'admin' && route.tab === 'settings'
      ? 'dashboard'
      : route.tab;

  const setActiveTab = (tab: TabKey) => navigate(tab === 'dashboard' ? '/' : `/${tab}`);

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
                        active ? 'bg-white/20 text-white' : 'bg-amber-500 text-slate-950'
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

        <div className="space-y-3 border-t border-slate-800 pt-4">
          <div className="rounded-xl bg-slate-800/80 p-3 text-xs">
            <div className="font-bold text-white truncate">{user.name}</div>
            <div className="text-cyan-300">{getRoleLabel(user.role)}</div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <VistaraLogo compact />
              <div className="leading-tight">
                <div className="font-display text-xs font-extrabold text-slate-900">
                  VISTARA BMS
                </div>
                <div className="text-[10px] font-semibold text-teal-700">
                  {getRoleLabel(user.role)}
                </div>
              </div>
            </div>
            <div className="hidden text-xs font-medium text-slate-500 lg:block">
              Vistara Holidays Centralized Booking Management ·{' '}
              <strong className="text-teal-800">{getRoleLabel(user.role)} Mode</strong>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isPrivileged && unreadReminders > 0 && (
              <button
                onClick={() => setActiveTab('emails')}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200"
              >
                <BellRing className="h-3.5 w-3.5" />
                <span>{unreadReminders}</span>
              </button>
            )}
            {user.role === 'admin' && (
              <button
                onClick={() => setActiveTab('settings')}
                title="Admin Full Controls & Settings"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 p-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:px-3 sm:py-1.5"
              >
                <Settings className="h-3.5 w-3.5 text-teal-700" />
                <span className="hidden sm:inline">Settings</span>
              </button>
            )}
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 p-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 sm:px-3 sm:py-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              onClick={() => setBookingModalTarget(null)}
              className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Booking</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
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
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleLogout}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2 text-xs font-semibold text-slate-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out ({user.name})
            </button>
          </div>
        )}

        {/* Automated Email Dispatch Toast */}
        {emailToast && (
          <div className="mx-3.5 mt-3.5 flex flex-col justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950 shadow-xs sm:mx-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <div className="font-bold text-sm">
                  Booking {emailToast.bookingRef} Submitted &amp; Permanently Locked!
                </div>
                <div className="mt-0.5 text-emerald-800">
                  {emailToast.emails.map((e, i) => (
                    <span key={i} className="mr-3 inline-block">
                      ✓ <strong>{e.email_type.replace(/_/g, ' ')}</strong> → {e.recipient_email} ({e.delivery_status})
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              {isPrivileged && (
                <button
                  onClick={() => {
                    setEmailToast(null);
                    setActiveTab('emails');
                  }}
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white"
                >
                  Inspect Emails
                </button>
              )}
              <button
                onClick={() => setEmailToast(null)}
                className="rounded-lg border border-emerald-300 px-3 py-1.5 font-semibold"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Active View */}
        <main className="flex-1 p-3.5 pb-24 sm:p-6 lg:pb-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              user={user}
              data={dashboard}
              onNewBooking={() => setBookingModalTarget(null)}
              onOpenBooking={(b) => setBookingModalTarget(b)}
              onRecordPayment={(b) => setPaymentModalBooking(b)}
              onRefresh={loadAll}
              onNavigate={(tab) => setActiveTab(tab as TabKey)}
            />
          )}
          {activeTab === 'bookings' && (
            <BookingsView
              bookings={bookings}
              userRole={user.role}
              onRefresh={loadAll}
              onNewBooking={() => setBookingModalTarget(null)}
              onOpenBooking={(b) => setBookingModalTarget(b)}
              onRecordPayment={(b) => setPaymentModalBooking(b)}
            />
          )}
          {activeTab === 'payments' && (
            <PaymentsView
              payments={payments}
              bookings={bookings}
              userRole={user.role}
              onRecordPayment={(b) => setPaymentModalBooking(b)}
            />
          )}
          {activeTab === 'emails' && isPrivileged && <EmailsAndRemindersView />}
          {activeTab === 'settings' && user.role === 'admin' && (
            <AdminSettingsView
              currentUser={user}
              leaderboard={dashboard?.salespersonLeaderboard}
              onGlobalRefresh={loadAll}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav
          className="no-print fixed bottom-0 left-0 right-0 z-30 grid border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur lg:hidden"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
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
                  <span className="absolute right-2 top-0.5 rounded-full bg-amber-500 px-1 text-[9px] font-bold text-slate-950">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Booking Form / Locked View Modal */}
      {bookingModalTarget !== undefined && (
        <BookingFormModal
          booking={bookingModalTarget}
          userRole={user.role}
          templates={templates}
          onClose={() => setBookingModalTarget(undefined)}
          onCreatedWithEmails={(res) => {
            setBookingModalTarget(undefined);
            setEmailToast(res);
            loadAll();
          }}
          onSaved={() => {
            setBookingModalTarget(undefined);
            loadAll();
          }}
        />
      )}

      {/* Payment Modal (Service Manager / Admin) */}
      {paymentModalBooking && isPrivileged && (
        <PaymentModal
          booking={paymentModalBooking}
          onClose={() => setPaymentModalBooking(null)}
          onSaved={() => {
            setPaymentModalBooking(null);
            loadAll();
          }}
        />
      )}
    </div>
  );
}

export default App;
