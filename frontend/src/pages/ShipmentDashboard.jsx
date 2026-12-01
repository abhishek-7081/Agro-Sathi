import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  LayoutDashboard,
  Search,
  PlusCircle,
  ClipboardList,
  Inbox,
  Navigation,
  History,
  Bell,
  Package,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowRight,
  LogIn,
  IndianRupee,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../lib/routes';
import { Button } from '../components/ui/button';
import VehicleManager from '../components/shipments/VehicleManager';
import VehicleMarketplace from '../components/shipments/VehicleMarketplace';
import {
  CreateShipmentRequestPanel,
  MyShipmentRequestsPanel,
} from '../components/shipments/ShipmentRequestSection';
import TransportOpportunities from '../components/shipments/TransportOpportunities';
import ShipmentTrackerView from '../components/shipments/ShipmentTrackerView';
import {
  STATUS_BADGE_CLASSES,
  VEHICLE_TYPE_LABELS,
  formatStatusLabel,
  formatCurrencyINR,
  formatWeight,
  getDashboardStats,
  getShipments,
  getLogisticsNotifications,
  markLogisticsNotificationsRead,
  subscribeLogisticsEvents,
} from '../services/logistics.service';

const SECTIONS = [
  { id: 'dashboard', label: 'Logistics Dashboard', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Find Available Vehicles', icon: Search },
  { id: 'create-request', label: 'Create Request', icon: PlusCircle },
  { id: 'my-requests', label: 'My Requests', icon: ClipboardList },
  { id: 'opportunities', label: 'Transport Opportunities', icon: Inbox },
  { id: 'my-vehicles', label: 'My Vehicles', icon: Truck },
  { id: 'active', label: 'Active Shipments', icon: Package },
  { id: 'tracking', label: 'Shipment Tracking', icon: Navigation },
  { id: 'history', label: 'Shipment History', icon: History },
];

export default function ShipmentDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [roleView, setRoleView] = useState('farmer'); // 'farmer' | 'provider'
  const [stats, setStats] = useState(null);
  const [activeShipments, setActiveShipments] = useState([]);
  const [historyShipments, setHistoryShipments] = useState([]);
  const [selectedShipmentId, setSelectedShipmentId] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [historySearch, setHistorySearch] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  const loadCoreData = useCallback(async () => {
    if (!user) return;
    try {
      setLoadingData(true);
      setError('');
      const [statsData, activeList, historyList, notifData] = await Promise.all([
        getDashboardStats(),
        getShipments({ category: 'active' }),
        getShipments({ category: 'history' }),
        getLogisticsNotifications(),
      ]);
      setStats(statsData);
      setActiveShipments(activeList);
      setHistoryShipments(historyList);
      setNotifications(notifData.notifications || []);
      setUnreadCount(notifData.unreadCount || 0);
      if (!selectedShipmentId && activeList.length > 0) {
        setSelectedShipmentId(activeList[0].shipmentId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load logistics data');
    } finally {
      setLoadingData(false);
    }
  }, [user, selectedShipmentId]);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData]);

  // Real-time SSE listener
  useEffect(() => {
    if (!user) return undefined;
    const unsubscribe = subscribeLogisticsEvents((evtName) => {
      if (evtName === 'connected') return;
      setRefreshSignal((s) => s + 1);
      loadCoreData();
    });
    return unsubscribe;
  }, [user, loadCoreData]);

  const handleTrackShipment = (shipmentId) => {
    setSelectedShipmentId(shipmentId);
    setActiveSection('tracking');
  };

  const handleMarkAllRead = async () => {
    try {
      const updated = await markLogisticsNotificationsRead(null);
      setNotifications(updated.notifications || []);
      setUnreadCount(updated.unreadCount || 0);
    } catch {
      // Ignore non-critical read error
    }
  };

  if (authLoading) {
    return (
      <div className="py-16 text-center">
        <Loader2 className="w-8 h-8 animate-spin theme-brand-text mx-auto mb-2" />
        <p className="text-sm theme-subtle">Loading Logistics Marketplace...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-14 px-4">
        <div className="max-w-xl mx-auto agri-card p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl theme-button flex items-center justify-center text-white mx-auto shadow-agri">
            <Truck className="w-8 h-8" />
          </div>
          <h1 className="font-heading text-2xl font-bold theme-heading">
            Agro-Sathi Logistics & Transport Marketplace
          </h1>
          <p className="text-sm theme-subtle leading-relaxed">
            Sign in to request agricultural shipments, compare verified transport vehicles with real
            pricing, or register your own trucks and tractors to accept deliveries.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to={ROUTES.login}>
              <Button className="rounded-full px-6">
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </Button>
            </Link>
            <Link to={ROUTES.register}>
              <Button variant="outline" className="rounded-full px-6">
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredActive = activeShipments.filter((s) => {
    if (!activeSearch.trim()) return true;
    const q = activeSearch.toLowerCase();
    return (
      s.shipmentId?.toLowerCase().includes(q) ||
      s.cropType?.toLowerCase().includes(q) ||
      s.vehicleNumber?.toLowerCase().includes(q) ||
      s.pickupLocation?.address?.toLowerCase().includes(q) ||
      s.deliveryLocation?.address?.toLowerCase().includes(q)
    );
  });

  const filteredHistory = historyShipments.filter((s) => {
    if (!historySearch.trim()) return true;
    const q = historySearch.toLowerCase();
    return (
      s.shipmentId?.toLowerCase().includes(q) ||
      s.cropType?.toLowerCase().includes(q) ||
      s.vehicleNumber?.toLowerCase().includes(q) ||
      s.status?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-6">
        {/* Top Hero Header */}
        <header className="agri-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl theme-button text-white shadow-agri">
              <Truck size={28} />
            </div>
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold theme-heading">
                Logistics & Transport Marketplace
              </h1>
              <p className="text-sm theme-subtle mt-0.5">
                Connect farmers with verified vehicle owners, book transport, and track deliveries live.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Role Perspective Switcher */}
            <div className="theme-panel-muted p-1 rounded-full flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRoleView('farmer')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  roleView === 'farmer' ? 'theme-toggle-active' : 'theme-toggle-inactive'
                }`}
              >
                Farmer View
              </button>
              <button
                type="button"
                onClick={() => setRoleView('provider')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  roleView === 'provider' ? 'theme-toggle-active' : 'theme-toggle-inactive'
                }`}
              >
                Vehicle Owner View
              </button>
            </div>

            {/* Notifications Toggle */}
            <div className="relative">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowNotifs((v) => !v)}
                className="rounded-full relative"
              >
                <Bell className="w-4 h-4" />
                <span>Alerts</span>
                {unreadCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </Button>

              {showNotifs && (
                <div className="theme-surface-strong absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-premium-xl p-4 z-40 space-y-3 border theme-border">
                  <div className="flex items-center justify-between border-b theme-border pb-2">
                    <span className="font-heading font-bold text-sm theme-heading">
                      Logistics Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs font-semibold theme-brand-text underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs theme-subtle text-center py-4">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl text-xs ${
                            n.isRead ? 'theme-panel-muted opacity-80' : 'status-info'
                          }`}
                        >
                          <p className="font-bold">{n.title}</p>
                          <p className="mt-0.5">{n.message}</p>
                          <p className="text-[10px] opacity-75 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Section Navigation Tabs */}
        <nav className="theme-panel rounded-2xl p-2 flex flex-wrap gap-1.5">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.id;
            const badge =
              sec.id === 'opportunities' && stats?.provider?.incomingRequests > 0
                ? stats.provider.incomingRequests
                : sec.id === 'active' && activeShipments.length > 0
                ? activeShipments.length
                : null;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  isActive ? 'theme-toggle-active' : 'theme-toggle-inactive'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{sec.label}</span>
                {badge !== null && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/25 text-white' : 'theme-brand-chip'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {error && (
          <div className="status-danger rounded-2xl p-4 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. LOGISTICS DASHBOARD */}
        {activeSection === 'dashboard' && (
          <div className="space-y-6">
            {loadingData && !stats ? (
              <div className="agri-card p-10 text-center">
                <Loader2 className="w-7 h-7 animate-spin theme-brand-text mx-auto mb-2" />
                <p className="text-sm theme-subtle">Loading live statistics...</p>
              </div>
            ) : (
              <>
                {roleView === 'farmer' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-heading text-xl font-bold theme-heading">
                        Farmer Logistics Overview
                      </h2>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveSection('marketplace')}
                        >
                          <Search className="w-4 h-4" />
                          <span>Browse Vehicles</span>
                        </Button>
                        <Button size="sm" onClick={() => setActiveSection('create-request')}>
                          <PlusCircle className="w-4 h-4" />
                          <span>Create Shipment Request</span>
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                      {[
                        { label: 'Total Requests', value: stats?.farmer?.totalRequests ?? 0 },
                        { label: 'Pending Requests', value: stats?.farmer?.pendingRequests ?? 0 },
                        { label: 'Confirmed Bookings', value: stats?.farmer?.confirmedBookings ?? 0 },
                        { label: 'Active Shipments', value: stats?.farmer?.activeShipments ?? 0 },
                        { label: 'Completed Deliveries', value: stats?.farmer?.completedDeliveries ?? 0 },
                        {
                          label: 'Available Vehicles',
                          value: stats?.farmer?.matchingVehiclesAvailable ?? 0,
                        },
                      ].map((card, i) => (
                        <div key={i} className="agri-card p-4">
                          <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle">
                            {card.label}
                          </p>
                          <p className="text-2xl sm:text-3xl font-bold theme-heading mt-1">
                            {card.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-heading text-xl font-bold theme-heading">
                        Vehicle Owner & Provider Overview
                      </h2>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveSection('opportunities')}
                        >
                          <Inbox className="w-4 h-4" />
                          <span>Incoming Requests</span>
                        </Button>
                        <Button size="sm" onClick={() => setActiveSection('my-vehicles')}>
                          <Truck className="w-4 h-4" />
                          <span>Manage My Vehicles</span>
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                      {[
                        { label: 'Registered Vehicles', value: stats?.provider?.totalVehicles ?? 0 },
                        { label: 'Available Vehicles', value: stats?.provider?.availableVehicles ?? 0 },
                        { label: 'Unavailable / Booked', value: stats?.provider?.unavailableVehicles ?? 0 },
                        { label: 'Incoming Bookings', value: stats?.provider?.incomingRequests ?? 0 },
                        { label: 'Active Deliveries', value: stats?.provider?.activeDeliveries ?? 0 },
                        { label: 'Completed Deliveries', value: stats?.provider?.completedDeliveries ?? 0 },
                      ].map((card, i) => (
                        <div key={i} className="agri-card p-4">
                          <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle">
                            {card.label}
                          </p>
                          <p className="text-2xl sm:text-3xl font-bold theme-heading mt-1">
                            {card.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Active Shipments Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="agri-card p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-heading text-lg font-bold theme-heading">
                        Active Shipments ({activeShipments.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveSection('active')}
                        className="text-xs font-semibold theme-brand-text flex items-center gap-1"
                      >
                        <span>View all</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {activeShipments.length === 0 ? (
                      <p className="text-sm theme-subtle py-4">No active shipments right now.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {activeShipments.slice(0, 4).map((s) => (
                          <div
                            key={s.shipmentId}
                            onClick={() => handleTrackShipment(s.shipmentId)}
                            className="theme-panel-muted p-3.5 rounded-xl flex items-center justify-between gap-3 cursor-pointer hover:border-primary-500/40 border border-transparent transition"
                          >
                            <div>
                              <p className="font-bold text-sm theme-heading">
                                {s.shipmentId} • {s.cropType}
                              </p>
                              <p className="text-xs theme-subtle">
                                {s.vehicleNumber || 'Pending vehicle'} •{' '}
                                {s.pickupLocation?.address} → {s.deliveryLocation?.address}
                              </p>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                                STATUS_BADGE_CLASSES[s.status] || 'theme-panel-muted'
                              }`}
                            >
                              {s.statusLabel || formatStatusLabel(s.status)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quick Workflow Guide */}
                  <div className="agri-card p-5 space-y-4">
                    <h3 className="font-heading text-lg font-bold theme-heading">
                      How the Marketplace Works
                    </h3>
                    <div className="space-y-3 text-xs theme-body">
                      <div className="theme-panel-muted p-3 rounded-xl">
                        <p className="font-bold theme-heading">1. For Farmers (Need Transport)</p>
                        <p className="theme-subtle mt-0.5">
                          Create a shipment request with crop, weight, and route — or explore the
                          Vehicle Marketplace directly to compare prices and send booking requests.
                        </p>
                      </div>
                      <div className="theme-panel-muted p-3 rounded-xl">
                        <p className="font-bold theme-heading">
                          2. For Vehicle Owners (Offer Transport)
                        </p>
                        <p className="theme-subtle mt-0.5">
                          Add your trucks, tractors, or tempos under My Vehicles (or in your Profile),
                          set capacity and rates, and accept incoming farmer booking requests.
                        </p>
                      </div>
                      <div className="theme-panel-muted p-3 rounded-xl">
                        <p className="font-bold theme-heading">3. Live Tracking & Chat</p>
                        <p className="theme-subtle mt-0.5">
                          Once confirmed, both farmer and vehicle owner share a unified tracking
                          timeline, live GPS map updates, and direct messaging until delivery.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* 2. FIND AVAILABLE VEHICLES */}
        {activeSection === 'marketplace' && (
          <VehicleMarketplace
            onBookingSent={() => {
              loadCoreData();
              setActiveSection('my-requests');
            }}
          />
        )}

        {/* 3. CREATE SHIPMENT REQUEST */}
        {activeSection === 'create-request' && (
          <CreateShipmentRequestPanel
            onCreated={() => loadCoreData()}
            onBookingSent={() => loadCoreData()}
          />
        )}

        {/* 4. MY SHIPMENT REQUESTS */}
        {activeSection === 'my-requests' && (
          <MyShipmentRequestsPanel
            onOpenCreate={() => setActiveSection('create-request')}
            onTrackShipment={handleTrackShipment}
          />
        )}

        {/* 5. AVAILABLE TRANSPORT OPPORTUNITIES */}
        {activeSection === 'opportunities' && (
          <TransportOpportunities
            onBookingAccepted={(shipment) => {
              loadCoreData();
              if (shipment?.shipmentId) {
                handleTrackShipment(shipment.shipmentId);
              }
            }}
            onTrackShipment={handleTrackShipment}
          />
        )}

        {/* 6. MY VEHICLES */}
        {activeSection === 'my-vehicles' && (
          <VehicleManager onVehiclesChanged={() => loadCoreData()} />
        )}

        {/* 7. ACTIVE SHIPMENTS */}
        {activeSection === 'active' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold theme-heading">Active Shipments</h2>
                <p className="text-sm theme-subtle">
                  Ongoing deliveries where you are the farmer or transport provider.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 theme-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={activeSearch}
                  onChange={(e) => setActiveSearch(e.target.value)}
                  placeholder="Search ID, crop, vehicle..."
                  className="theme-input pl-9 text-sm"
                />
              </div>
            </div>

            {filteredActive.length === 0 ? (
              <div className="agri-card p-10 text-center space-y-2">
                <Package className="w-10 h-10 theme-subtle mx-auto opacity-60" />
                <h3 className="font-heading text-lg font-bold theme-heading">No active shipments</h3>
                <p className="text-sm theme-subtle">
                  Confirmed bookings will appear here for live tracking and delivery updates.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredActive.map((s) => (
                  <div key={s.shipmentId} className="agri-card p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold theme-brand-text">{s.shipmentId}</span>
                        <h3 className="font-heading font-bold text-base theme-heading">
                          {s.cropType} • {formatWeight(s.weightKg)}
                        </h3>
                        <p className="text-xs theme-subtle">
                          {s.farmerId === user.id ? 'Role: Farmer' : 'Role: Transport Provider'} •{' '}
                          {VEHICLE_TYPE_LABELS[s.vehicleType] || s.vehicleType} ({s.vehicleNumber})
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          STATUS_BADGE_CLASSES[s.status] || 'theme-panel-muted'
                        }`}
                      >
                        {s.statusLabel || formatStatusLabel(s.status)}
                      </span>
                    </div>

                    <div className="text-xs space-y-1 theme-body">
                      <p>
                        <strong>Pickup:</strong> {s.pickupLocation?.address || '—'}
                      </p>
                      <p>
                        <strong>Delivery:</strong> {s.deliveryLocation?.address || '—'}
                      </p>
                      {s.agreedPrice != null && (
                        <p className="font-semibold theme-brand-text flex items-center gap-1">
                          <IndianRupee className="w-3.5 h-3.5" />
                          <span>{Number(s.agreedPrice).toLocaleString('en-IN')}</span>
                        </p>
                      )}
                    </div>

                    <Button
                      className="w-full"
                      size="sm"
                      onClick={() => handleTrackShipment(s.shipmentId)}
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Open Live Tracking & Chat</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 8. SHIPMENT TRACKING */}
        {activeSection === 'tracking' && (
          <div className="space-y-4">
            {[...activeShipments, ...historyShipments].length > 0 && (
              <div className="agri-card p-4 flex flex-wrap items-center justify-between gap-3">
                <label className="text-sm font-semibold theme-heading">Select Shipment:</label>
                <select
                  value={selectedShipmentId || ''}
                  onChange={(e) => setSelectedShipmentId(e.target.value)}
                  className="theme-input max-w-md text-sm"
                >
                  {[...activeShipments, ...historyShipments].map((s) => (
                    <option key={s.shipmentId} value={s.shipmentId}>
                      {s.shipmentId} — {s.cropType} ({s.statusLabel || formatStatusLabel(s.status)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <ShipmentTrackerView
              shipmentId={selectedShipmentId}
              currentUserId={user.id}
              refreshSignal={refreshSignal}
              onUpdated={loadCoreData}
            />
          </div>
        )}

        {/* 9. SHIPMENT HISTORY */}
        {activeSection === 'history' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-bold theme-heading">Shipment History</h2>
                <p className="text-sm theme-subtle">
                  Completed deliveries and cancelled shipments.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 theme-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search completed shipments..."
                  className="theme-input pl-9 text-sm"
                />
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="agri-card p-10 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 theme-subtle mx-auto opacity-60" />
                <h3 className="font-heading text-lg font-bold theme-heading">
                  No completed or cancelled shipments yet
                </h3>
                <p className="text-sm theme-subtle">
                  Delivered shipments will appear here with full delivery confirmation details.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredHistory.map((s) => (
                  <div key={s.shipmentId} className="agri-card p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold theme-brand-text">{s.shipmentId}</span>
                        <h3 className="font-heading font-bold theme-heading">
                          {s.cropType} • {formatWeight(s.weightKg)}
                        </h3>
                        <p className="text-xs theme-subtle">
                          Vehicle: {s.vehicleNumber || 'N/A'} •{' '}
                          {s.deliveredAt
                            ? `Delivered ${new Date(s.deliveredAt).toLocaleDateString()}`
                            : s.cancelledAt
                            ? `Cancelled ${new Date(s.cancelledAt).toLocaleDateString()}`
                            : ''}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          STATUS_BADGE_CLASSES[s.status] || 'theme-panel-muted'
                        }`}
                      >
                        {s.statusLabel || formatStatusLabel(s.status)}
                      </span>
                    </div>

                    <div className="text-xs theme-body space-y-1">
                      <p>
                        {s.pickupLocation?.address} → {s.deliveryLocation?.address}
                      </p>
                      {s.agreedPrice != null && (
                        <p className="font-semibold theme-brand-text">
                          Total Price: {formatCurrencyINR(s.agreedPrice)}
                        </p>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleTrackShipment(s.shipmentId)}
                    >
                      View Delivery Audit & Timeline
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
