/**
 * Logistics & Shipment Marketplace Models, Constants, and Domain Helpers
 */

const VEHICLE_TYPES = [
  { value: 'mini_truck', label: 'Mini Truck (Tata Ace / Dost)', defaultCapacityKg: 1500 },
  { value: 'pickup', label: 'Pickup Truck (Bolero / Hilux)', defaultCapacityKg: 1800 },
  { value: 'tractor_trolley', label: 'Tractor Trolley', defaultCapacityKg: 5000 },
  { value: 'tempo', label: 'Tempo / Three-Wheeler Cargo', defaultCapacityKg: 1000 },
  { value: 'truck', label: 'Standard Truck (6/10 Wheeler)', defaultCapacityKg: 12000 },
  { value: 'refrigerated_van', label: 'Refrigerated Van', defaultCapacityKg: 3500 },
  { value: 'container_truck', label: 'Container Truck', defaultCapacityKg: 18000 },
];

const VEHICLE_TYPE_VALUES = VEHICLE_TYPES.map((v) => v.value);

const PRICING_MODELS = {
  PER_KM: 'per_km',
  FIXED: 'fixed',
  NEGOTIABLE: 'negotiable',
};

const VEHICLE_AVAILABILITY = {
  AVAILABLE: 'available',
  BOOKED: 'booked',
  IN_TRANSIT: 'in_transit',
  MAINTENANCE: 'maintenance',
};

/**
 * 9 canonical shipment statuses required for end-to-end tracking
 */
const SHIPMENT_STATUS = {
  REQUEST_CREATED: 'request_created',
  REQUEST_ACCEPTED: 'request_accepted',
  VEHICLE_ASSIGNED: 'vehicle_assigned',
  PICKUP_IN_PROGRESS: 'pickup_in_progress',
  GOODS_PICKED_UP: 'goods_picked_up',
  IN_TRANSIT: 'in_transit',
  REACHED_DESTINATION: 'reached_destination',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

const SHIPMENT_STATUS_ORDER = [
  SHIPMENT_STATUS.REQUEST_CREATED,
  SHIPMENT_STATUS.REQUEST_ACCEPTED,
  SHIPMENT_STATUS.VEHICLE_ASSIGNED,
  SHIPMENT_STATUS.PICKUP_IN_PROGRESS,
  SHIPMENT_STATUS.GOODS_PICKED_UP,
  SHIPMENT_STATUS.IN_TRANSIT,
  SHIPMENT_STATUS.REACHED_DESTINATION,
  SHIPMENT_STATUS.DELIVERED,
];

const SHIPMENT_STATUS_LABELS = {
  [SHIPMENT_STATUS.REQUEST_CREATED]: 'Request Created',
  [SHIPMENT_STATUS.REQUEST_ACCEPTED]: 'Request Accepted',
  [SHIPMENT_STATUS.VEHICLE_ASSIGNED]: 'Vehicle Assigned',
  [SHIPMENT_STATUS.PICKUP_IN_PROGRESS]: 'Pickup in Progress',
  [SHIPMENT_STATUS.GOODS_PICKED_UP]: 'Goods Picked Up',
  [SHIPMENT_STATUS.IN_TRANSIT]: 'In Transit',
  [SHIPMENT_STATUS.REACHED_DESTINATION]: 'Reached Destination',
  [SHIPMENT_STATUS.DELIVERED]: 'Delivered',
  [SHIPMENT_STATUS.CANCELLED]: 'Cancelled',
};

/**
 * Allowed transitions for provider progress updates & cancellation
 */
const VALID_STATUS_TRANSITIONS = {
  [SHIPMENT_STATUS.REQUEST_CREATED]: [
    SHIPMENT_STATUS.REQUEST_ACCEPTED,
    SHIPMENT_STATUS.CANCELLED,
  ],
  [SHIPMENT_STATUS.REQUEST_ACCEPTED]: [
    SHIPMENT_STATUS.VEHICLE_ASSIGNED,
    SHIPMENT_STATUS.PICKUP_IN_PROGRESS,
    SHIPMENT_STATUS.CANCELLED,
  ],
  [SHIPMENT_STATUS.VEHICLE_ASSIGNED]: [
    SHIPMENT_STATUS.PICKUP_IN_PROGRESS,
    SHIPMENT_STATUS.CANCELLED,
  ],
  [SHIPMENT_STATUS.PICKUP_IN_PROGRESS]: [
    SHIPMENT_STATUS.GOODS_PICKED_UP,
    SHIPMENT_STATUS.CANCELLED,
  ],
  [SHIPMENT_STATUS.GOODS_PICKED_UP]: [
    SHIPMENT_STATUS.IN_TRANSIT,
  ],
  [SHIPMENT_STATUS.IN_TRANSIT]: [
    SHIPMENT_STATUS.REACHED_DESTINATION,
    SHIPMENT_STATUS.DELIVERED,
  ],
  [SHIPMENT_STATUS.REACHED_DESTINATION]: [
    SHIPMENT_STATUS.DELIVERED,
  ],
  [SHIPMENT_STATUS.DELIVERED]: [],
  [SHIPMENT_STATUS.CANCELLED]: [],
  // Legacy status normalization support
  created: [SHIPMENT_STATUS.PICKUP_IN_PROGRESS, SHIPMENT_STATUS.GOODS_PICKED_UP, SHIPMENT_STATUS.CANCELLED],
  picked_up: [SHIPMENT_STATUS.IN_TRANSIT],
};

const ACTIVE_SHIPMENT_STATUSES = [
  SHIPMENT_STATUS.REQUEST_CREATED,
  SHIPMENT_STATUS.REQUEST_ACCEPTED,
  SHIPMENT_STATUS.VEHICLE_ASSIGNED,
  SHIPMENT_STATUS.PICKUP_IN_PROGRESS,
  SHIPMENT_STATUS.GOODS_PICKED_UP,
  SHIPMENT_STATUS.IN_TRANSIT,
  SHIPMENT_STATUS.REACHED_DESTINATION,
  'created',
  'picked_up',
];

const REQUEST_STATUS = {
  OPEN: 'open',
  BOOKING_REQUESTED: 'booking_requested',
  ACCEPTED: 'accepted',
  IN_PROGRESS: 'in_progress',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

const BOOKING_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
};

function normalizeStatus(status) {
  if (status === 'created') return SHIPMENT_STATUS.REQUEST_CREATED;
  if (status === 'picked_up') return SHIPMENT_STATUS.GOODS_PICKED_UP;
  return status;
}

function normalizeRegistration(reg = '') {
  return String(reg).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function haversineDistanceKm(locA, locB) {
  const lat1 = Number(locA?.latitude);
  const lon1 = Number(locA?.longitude);
  const lat2 = Number(locB?.latitude);
  const lon2 = Number(locB?.longitude);
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2) ||
    (lat1 === 0 && lon1 === 0) ||
    (lat2 === 0 && lon2 === 0)
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Calculate estimated price strictly from database vehicle pricing fields
 */
function calculateVehiclePrice(vehicle, distanceKm = null) {
  const pricingModel = vehicle.pricing_model || PRICING_MODELS.PER_KM;
  const baseRate = Number(vehicle.base_rate || 0);
  const ratePerKm = Number(vehicle.rate_per_km || 0);
  const minCharge = Number(vehicle.min_charge || 0);

  if (pricingModel === PRICING_MODELS.FIXED) {
    const amount = Math.max(baseRate, minCharge);
    return {
      pricingModel,
      estimatedPrice: Math.round(amount),
      isEstimate: false,
      breakdown: `Fixed trip rate ₹${Math.round(amount)}`,
    };
  }

  if (pricingModel === PRICING_MODELS.NEGOTIABLE) {
    const amount = Math.max(baseRate, minCharge);
    return {
      pricingModel,
      estimatedPrice: amount > 0 ? Math.round(amount) : null,
      isEstimate: true,
      breakdown: amount > 0 ? `Negotiable (starting ₹${Math.round(amount)})` : 'Negotiable quote with owner',
    };
  }

  // per_km
  const effectiveDistance = Number(distanceKm);
  if (Number.isFinite(effectiveDistance) && effectiveDistance > 0) {
    const raw = baseRate + effectiveDistance * ratePerKm;
    const total = Math.max(raw, minCharge);
    return {
      pricingModel,
      estimatedPrice: Math.round(total),
      isEstimate: true,
      breakdown: `${baseRate > 0 ? `₹${baseRate} base + ` : ''}₹${ratePerKm}/km × ${effectiveDistance} km`,
    };
  }

  return {
    pricingModel,
    estimatedPrice: minCharge > 0 ? Math.round(minCharge) : baseRate > 0 ? Math.round(baseRate) : null,
    isEstimate: true,
    breakdown: `₹${ratePerKm}/km${minCharge > 0 ? ` (Min ₹${minCharge})` : ''}`,
  };
}

function formatVehicle(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    vehicleCode: doc.vehicle_code,
    ownerId: doc.owner_id,
    ownerName: doc.owner_name,
    ownerPhone: doc.owner_phone,
    vehicleType: doc.vehicle_type,
    vehicleName: doc.vehicle_name || '',
    registrationNumber: doc.registration_number,
    loadCapacityKg: doc.load_capacity_kg,
    dimensions: doc.dimensions || '',
    ownershipType: doc.ownership_type || 'owned',
    ownershipDetails: doc.ownership_details || '',
    driverName: doc.driver_name,
    driverPhone: doc.driver_phone,
    operatingLocation: doc.operating_location || {},
    serviceAreas: Array.isArray(doc.service_areas) ? doc.service_areas : [],
    pricingModel: doc.pricing_model,
    baseRate: Number(doc.base_rate || 0),
    ratePerKm: Number(doc.rate_per_km || 0),
    minCharge: Number(doc.min_charge || 0),
    images: Array.isArray(doc.images) ? doc.images : [],
    isListed: doc.is_listed !== false,
    availabilityStatus: doc.availability_status || VEHICLE_AVAILABILITY.AVAILABLE,
    activeShipmentId: doc.active_shipment_id || null,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
  };
}

function formatShipmentRequest(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    requestCode: doc.request_code,
    farmerId: doc.farmer_id,
    farmerName: doc.farmer_name,
    farmerPhone: doc.farmer_phone,
    cropName: doc.crop_name,
    productCategory: doc.product_category || 'Grains',
    quantity: doc.quantity,
    quantityUnit: doc.quantity_unit || 'kg',
    weightKg: doc.weight_kg,
    requiredVehicleType: doc.required_vehicle_type || 'any',
    pickupLocation: doc.pickup_location || {},
    deliveryLocation: doc.delivery_location || {},
    estimatedDistanceKm: doc.estimated_distance_km ?? null,
    preferredPickupDate: doc.preferred_pickup_date,
    preferredPickupTime: doc.preferred_pickup_time || '',
    instructions: doc.instructions || '',
    status: doc.status,
    selectedBookingId: doc.selected_booking_id || null,
    shipmentId: doc.shipment_id || null,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
  };
}

function formatBooking(doc, extras = {}) {
  if (!doc) return null;
  return {
    id: doc.id,
    bookingCode: doc.booking_code,
    requestId: doc.request_id,
    farmerId: doc.farmer_id,
    farmerName: doc.farmer_name,
    farmerPhone: doc.farmer_phone,
    ownerId: doc.owner_id,
    ownerName: doc.owner_name,
    ownerPhone: doc.owner_phone,
    vehicleId: doc.vehicle_id,
    quotedPrice: doc.quoted_price ?? null,
    pricingModel: doc.pricing_model,
    priceBreakdown: doc.price_breakdown || '',
    estimatedDistanceKm: doc.estimated_distance_km ?? null,
    pickupDate: doc.pickup_date,
    pickupTime: doc.pickup_time || '',
    farmerNotes: doc.farmer_notes || '',
    providerNotes: doc.provider_notes || '',
    rejectionReason: doc.rejection_reason || '',
    status: doc.status,
    shipmentId: doc.shipment_id || null,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
    respondedAt: doc.responded_at || null,
    ...extras,
  };
}

function formatShipment(doc) {
  if (!doc) return null;
  const status = normalizeStatus(doc.status);
  return {
    id: doc.id,
    shipmentId: doc.shipment_id,
    requestId: doc.request_id || null,
    bookingId: doc.booking_id || null,
    farmerId: doc.farmer_id,
    farmerName: doc.farmer_name || '',
    farmerPhone: doc.farmer_phone || doc.phone_number || '',
    providerId: doc.provider_id || null,
    providerName: doc.provider_name || '',
    providerPhone: doc.provider_phone || '',
    vehicleId: doc.vehicle_id || null,
    vehicleType: doc.vehicle_type || '',
    vehicleNumber: doc.vehicle_number || '',
    driverName: doc.driver_name || '',
    driverPhone: doc.driver_phone || '',
    cropType: doc.crop_type,
    productCategory: doc.product_category || '',
    quantity: doc.quantity,
    quantityUnit: doc.quantity_unit || 'kg',
    weightKg: doc.weight_kg || doc.quantity,
    status,
    statusLabel: SHIPMENT_STATUS_LABELS[status] || status,
    pickupLocation: doc.pickup_location || null,
    deliveryLocation: doc.delivery_location || null,
    currentLocation: doc.current_location || null,
    estimatedDistanceKm: doc.estimated_distance_km ?? null,
    agreedPrice: doc.agreed_price ?? null,
    pricingModel: doc.pricing_model || null,
    preferredPickupDate: doc.preferred_pickup_date || null,
    preferredPickupTime: doc.preferred_pickup_time || null,
    estimatedArrivalAt: doc.estimated_arrival_at || doc.estimated_delivery_date || null,
    lastLocationUpdateAt: doc.last_location_update_at || null,
    pickedUpAt: doc.picked_up_at || null,
    deliveredAt: doc.delivered_at || null,
    cancelledAt: doc.cancelled_at || null,
    notes: doc.notes || '',
    cancellationReason: doc.cancellation_reason || '',
    createdAt: doc.created_at || doc.updated_at || null,
    updatedAt: doc.updated_at || doc.created_at || null,
  };
}

function formatTrackingEvent(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    shipmentId: doc.shipment_id,
    status: doc.status,
    statusLabel: SHIPMENT_STATUS_LABELS[doc.status] || doc.status,
    eventType: doc.event_type || 'status_change',
    location: doc.location || null,
    notes: doc.notes || '',
    updatedBy: doc.updated_by || null,
    updatedByRole: doc.updated_by_role || 'system',
    estimatedArrivalAt: doc.estimated_arrival_at || null,
    createdAt: doc.created_at,
  };
}

function formatNotification(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    userId: doc.user_id,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    entityType: doc.entity_type || null,
    entityId: doc.entity_id || null,
    isRead: Boolean(doc.is_read),
    createdAt: doc.created_at,
  };
}

module.exports = {
  VEHICLE_TYPES,
  VEHICLE_TYPE_VALUES,
  PRICING_MODELS,
  VEHICLE_AVAILABILITY,
  SHIPMENT_STATUS,
  SHIPMENT_STATUS_ORDER,
  SHIPMENT_STATUS_LABELS,
  VALID_STATUS_TRANSITIONS,
  ACTIVE_SHIPMENT_STATUSES,
  REQUEST_STATUS,
  BOOKING_STATUS,
  normalizeStatus,
  normalizeRegistration,
  haversineDistanceKm,
  calculateVehiclePrice,
  formatVehicle,
  formatShipmentRequest,
  formatBooking,
  formatShipment,
  formatTrackingEvent,
  formatNotification,
};
