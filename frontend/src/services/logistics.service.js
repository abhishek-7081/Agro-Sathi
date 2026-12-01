import api from './api';

export const VEHICLE_TYPES = [
  { value: 'mini_truck', label: 'Mini Truck (Tata Ace / Dost)', defaultCapacityKg: 1500 },
  { value: 'pickup', label: 'Pickup Truck (Bolero / Hilux)', defaultCapacityKg: 1800 },
  { value: 'tractor_trolley', label: 'Tractor Trolley', defaultCapacityKg: 5000 },
  { value: 'tempo', label: 'Tempo / 3-Wheeler Cargo', defaultCapacityKg: 1000 },
  { value: 'truck', label: 'Standard Truck (6/10 Wheeler)', defaultCapacityKg: 12000 },
  { value: 'refrigerated_van', label: 'Refrigerated Van', defaultCapacityKg: 3500 },
  { value: 'container_truck', label: 'Container Truck', defaultCapacityKg: 18000 },
];

export const VEHICLE_TYPE_LABELS = Object.fromEntries(
  VEHICLE_TYPES.map((t) => [t.value, t.label])
);

export const PRODUCT_CATEGORIES = [
  'Grains & Cereals',
  'Vegetables',
  'Fruits',
  'Pulses & Oilseeds',
  'Cash Crops (Cotton / Sugarcane)',
  'Spices',
  'Dairy & Perishables',
  'Other Agricultural Produce',
];

export const SHIPMENT_STATUS_STEPS = [
  { key: 'request_created', label: 'Request Created' },
  { key: 'request_accepted', label: 'Request Accepted' },
  { key: 'vehicle_assigned', label: 'Vehicle Assigned' },
  { key: 'pickup_in_progress', label: 'Pickup in Progress' },
  { key: 'goods_picked_up', label: 'Goods Picked Up' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'reached_destination', label: 'Reached Destination' },
  { key: 'delivered', label: 'Delivered' },
];

export const NEXT_PROVIDER_STATUS = {
  request_created: { next: 'pickup_in_progress', label: 'Start Pickup' },
  request_accepted: { next: 'pickup_in_progress', label: 'Start Pickup' },
  vehicle_assigned: { next: 'pickup_in_progress', label: 'Head to Pickup Location' },
  pickup_in_progress: { next: 'goods_picked_up', label: 'Confirm Goods Picked Up' },
  goods_picked_up: { next: 'in_transit', label: 'Mark In Transit' },
  in_transit: { next: 'reached_destination', label: 'Reached Destination' },
  reached_destination: { next: 'delivered', label: 'Mark as Delivered' },
};

export const STATUS_BADGE_CLASSES = {
  request_created: 'status-warning',
  request_accepted: 'status-info',
  vehicle_assigned: 'status-info',
  pickup_in_progress: 'status-warning',
  goods_picked_up: 'theme-brand-chip',
  in_transit: 'theme-brand-chip',
  reached_destination: 'status-info',
  delivered: 'status-success',
  cancelled: 'status-danger',
  open: 'status-info',
  booking_requested: 'status-warning',
  accepted: 'status-success',
  in_progress: 'theme-brand-chip',
  pending: 'status-warning',
  rejected: 'status-danger',
  completed: 'status-success',
  available: 'status-success',
  booked: 'status-warning',
  maintenance: 'status-danger',
};

export function formatStatusLabel(status = '') {
  return String(status)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatCurrencyINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return 'Negotiable';
  }
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function formatWeight(weightKg) {
  const num = Number(weightKg || 0);
  if (num >= 1000) {
    return `${num.toLocaleString('en-IN')} kg (${(num / 1000).toFixed(2)} t)`;
  }
  return `${num.toLocaleString('en-IN')} kg`;
}

// Dashboard & Events
export const getDashboardStats = async () => {
  const res = await api.get('/logistics/dashboard');
  return res.data.stats;
};

export const subscribeLogisticsEvents = (onEvent) => {
  const token = localStorage.getItem('token');
  if (!token) return () => {};
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  const url = `${baseUrl}/logistics/events?token=${encodeURIComponent(token)}`;
  const source = new EventSource(url);

  const eventTypes = [
    'connected',
    'notification',
    'booking_created',
    'booking_accepted',
    'booking_rejected',
    'shipment_updated',
    'location_updated',
    'shipment_message',
  ];

  eventTypes.forEach((evtName) => {
    source.addEventListener(evtName, (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onEvent(evtName, parsed);
      } catch {
        // Ignore malformed event payloads
      }
    });
  });

  return () => {
    source.close();
  };
};

// Vehicles
export const getMarketplaceVehicles = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const res = await api.get('/logistics/vehicles/marketplace', { params: cleanParams });
  return res.data.vehicles || [];
};

export const getMyVehicles = async () => {
  const res = await api.get('/logistics/vehicles/mine');
  return res.data.vehicles || [];
};

export const createVehicle = async (payload) => {
  const res = await api.post('/logistics/vehicles', payload);
  return res.data.vehicle;
};

export const updateVehicle = async (vehicleId, payload) => {
  const res = await api.put(`/logistics/vehicles/${vehicleId}`, payload);
  return res.data.vehicle;
};

export const toggleVehicleAvailability = async (vehicleId, isListed) => {
  const res = await api.patch(`/logistics/vehicles/${vehicleId}/availability`, { isListed });
  return res.data.vehicle;
};

export const deleteVehicle = async (vehicleId) => {
  const res = await api.delete(`/logistics/vehicles/${vehicleId}`);
  return res.data;
};

// Shipment Requests
export const createShipmentRequest = async (payload) => {
  const res = await api.post('/logistics/requests', payload);
  return res.data;
};

export const getMyShipmentRequests = async () => {
  const res = await api.get('/logistics/requests/mine');
  return res.data.requests || [];
};

export const getTransportOpportunities = async () => {
  const res = await api.get('/logistics/requests/opportunities');
  return res.data.opportunities || [];
};

export const getMatchingVehiclesForRequest = async (requestId) => {
  const res = await api.get(`/logistics/requests/${requestId}/matches`);
  return res.data.vehicles || [];
};

export const cancelShipmentRequest = async (requestId) => {
  const res = await api.patch(`/logistics/requests/${requestId}/cancel`);
  return res.data.request;
};

// Bookings
export const createBooking = async (payload) => {
  const res = await api.post('/logistics/bookings', payload);
  return res.data.booking;
};

export const getMyBookings = async (role = 'all') => {
  const res = await api.get('/logistics/bookings/mine', { params: { role } });
  return res.data.bookings || [];
};

export const acceptBooking = async (bookingId, payload = {}) => {
  const res = await api.post(`/logistics/bookings/${bookingId}/accept`, payload);
  return res.data;
};

export const rejectBooking = async (bookingId, rejectionReason = '') => {
  const res = await api.post(`/logistics/bookings/${bookingId}/reject`, { rejectionReason });
  return res.data.booking;
};

export const cancelBooking = async (bookingId) => {
  const res = await api.post(`/logistics/bookings/${bookingId}/cancel`);
  return res.data.booking;
};

// Shipments & Tracking
export const getShipments = async (params = {}) => {
  const res = await api.get('/logistics/shipments', { params });
  return res.data.shipments || [];
};

export const getShipmentDetails = async (shipmentId) => {
  const res = await api.get(`/logistics/shipments/${shipmentId}`);
  return res.data;
};

export const updateShipmentStatus = async (shipmentId, payload) => {
  const res = await api.patch(`/logistics/shipments/${shipmentId}/status`, payload);
  return res.data.shipment;
};

export const cancelShipment = async (shipmentId, reason = '') => {
  const res = await api.post(`/logistics/shipments/${shipmentId}/cancel`, { reason });
  return res.data.shipment;
};

export const updateShipmentLocation = async (shipmentId, payload) => {
  const res = await api.patch(`/logistics/shipments/${shipmentId}/location`, payload);
  return res.data.shipment;
};

export const getShipmentMessages = async (shipmentId) => {
  const res = await api.get(`/logistics/shipments/${shipmentId}/messages`);
  return res.data.messages || [];
};

export const sendShipmentMessage = async (shipmentId, message) => {
  const res = await api.post(`/logistics/shipments/${shipmentId}/messages`, { message });
  return res.data.data;
};

// Notifications
export const getLogisticsNotifications = async () => {
  const res = await api.get('/logistics/notifications');
  return res.data;
};

export const markLogisticsNotificationsRead = async (notificationId = null) => {
  const res = await api.patch('/logistics/notifications/read', { notificationId });
  return res.data;
};
