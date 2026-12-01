const crypto = require('crypto');
const store = require('./logistics.store');
const events = require('./logistics.events');
const logger = require('../utils/logger');
const {
  PRICING_MODELS,
  VEHICLE_AVAILABILITY,
  SHIPMENT_STATUS,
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
} = require('../models/logistics.model');

function createAppError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function generateCode(prefix) {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

async function getUserSummary(userId) {
  const user = await store.findOne('users', { id: userId });
  if (!user) {
    return {
      id: userId,
      fullName: 'Agro-Sathi User',
      phone: '',
      village: '',
      district: '',
      state: '',
    };
  }
  return {
    id: user.id,
    fullName: user.full_name || 'Agro-Sathi User',
    phone: user.phone || '',
    village: user.village || '',
    district: user.district || '',
    state: user.state || '',
  };
}

async function createNotification(userId, { type, title, message, entityType, entityId }) {
  if (!userId) return null;
  const doc = {
    id: crypto.randomUUID(),
    user_id: userId,
    type,
    title,
    message,
    entity_type: entityType || null,
    entity_id: entityId || null,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  await store.insertOne('logistics_notifications', doc);
  const formatted = formatNotification(doc);
  events.publishToUser(userId, 'notification', formatted);
  return formatted;
}

function matchesLocationText(vehicle, queryText) {
  if (!queryText) return true;
  const q = queryText.trim().toLowerCase();
  if (!q) return true;

  const opLoc = vehicle.operating_location || {};
  const haystack = [
    opLoc.address,
    opLoc.city,
    opLoc.district,
    opLoc.state,
    ...(Array.isArray(vehicle.service_areas) ? vehicle.service_areas : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (haystack.includes(q)) return true;

  // Token match for multi-word queries like "Pratapgarh, Uttar Pradesh"
  const tokens = q.split(/[\s,]+/).filter((t) => t.length >= 3);
  return tokens.some((token) => haystack.includes(token));
}

/**
 * Recalculates a vehicle's availability status based on active shipments
 * and the owner's is_listed preference.
 */
async function recalculateVehicleAvailability(vehicleId) {
  if (!vehicleId) return null;
  const vehicle = await store.findOne('vehicles', { id: vehicleId });
  if (!vehicle) return null;

  const shipments = await store.find('shipments', { vehicle_id: vehicleId });
  const activeShipment = shipments.find((s) =>
    ACTIVE_SHIPMENT_STATUSES.includes(s.status)
  );

  let newStatus = vehicle.availability_status;
  let activeShipmentId = null;

  if (activeShipment) {
    const norm = normalizeStatus(activeShipment.status);
    newStatus =
      norm === SHIPMENT_STATUS.IN_TRANSIT ||
      norm === SHIPMENT_STATUS.GOODS_PICKED_UP ||
      norm === SHIPMENT_STATUS.REACHED_DESTINATION
        ? VEHICLE_AVAILABILITY.IN_TRANSIT
        : VEHICLE_AVAILABILITY.BOOKED;
    activeShipmentId = activeShipment.shipment_id;
  } else if (vehicle.is_listed === false) {
    newStatus = VEHICLE_AVAILABILITY.MAINTENANCE;
  } else {
    newStatus = VEHICLE_AVAILABILITY.AVAILABLE;
  }

  const updated = await store.findOneAndUpdate(
    'vehicles',
    { id: vehicleId },
    {
      availability_status: newStatus,
      active_shipment_id: activeShipmentId,
      updated_at: new Date().toISOString(),
    }
  );
  return formatVehicle(updated || vehicle);
}

/**
 * Check if a vehicle has an overlapping confirmed booking or active shipment
 */
async function hasVehicleConflict(vehicleId, pickupDate) {
  const vehicle = await store.findOne('vehicles', { id: vehicleId });
  if (!vehicle) return { conflict: true, reason: 'Vehicle not found' };

  if (!vehicle.is_listed || vehicle.availability_status === VEHICLE_AVAILABILITY.MAINTENANCE) {
    return { conflict: true, reason: 'Vehicle is currently unlisted or under maintenance' };
  }

  if (vehicle.availability_status !== VEHICLE_AVAILABILITY.AVAILABLE) {
    return { conflict: true, reason: 'Vehicle is currently assigned to an active shipment' };
  }

  const existingShipments = await store.find('shipments', { vehicle_id: vehicleId });
  const active = existingShipments.find((s) => ACTIVE_SHIPMENT_STATUSES.includes(s.status));
  if (active) {
    return {
      conflict: true,
      reason: `Vehicle is already booked for active shipment ${active.shipment_id}`,
    };
  }

  if (pickupDate) {
    const acceptedBookings = await store.find('bookings', {
      vehicle_id: vehicleId,
      status: BOOKING_STATUS.ACCEPTED,
    });
    const dateClash = acceptedBookings.find((b) => b.pickup_date === pickupDate);
    if (dateClash) {
      return {
        conflict: true,
        reason: `Vehicle already has a confirmed booking on ${pickupDate}`,
      };
    }
  }

  return { conflict: false };
}

// =========================================================================
// VEHICLE MANAGEMENT
// =========================================================================

exports.createVehicle = async (userId, payload) => {
  const user = await getUserSummary(userId);
  const regNormalized = normalizeRegistration(payload.registrationNumber);
  if (!regNormalized) {
    throw createAppError(400, 'Valid vehicle registration number is required');
  }

  const duplicate = await store.findOne('vehicles', {
    registration_number_normalized: regNormalized,
  });
  if (duplicate) {
    throw createAppError(
      409,
      `A vehicle with registration number ${payload.registrationNumber.toUpperCase()} is already registered`
    );
  }

  const now = new Date().toISOString();
  const isListed = payload.isListed !== false;
  const doc = {
    id: crypto.randomUUID(),
    vehicle_code: generateCode('VEH'),
    owner_id: userId,
    owner_name: user.fullName,
    owner_phone: user.phone,
    vehicle_type: payload.vehicleType,
    vehicle_name: payload.vehicleName || '',
    registration_number: payload.registrationNumber.trim().toUpperCase(),
    registration_number_normalized: regNormalized,
    load_capacity_kg: Number(payload.loadCapacityKg),
    dimensions: payload.dimensions || '',
    ownership_type: payload.ownershipType || 'owned',
    ownership_details: payload.ownershipDetails || '',
    driver_name: payload.driverName.trim(),
    driver_phone: payload.driverPhone.trim(),
    operating_location: {
      address: payload.operatingLocation.address.trim(),
      city: payload.operatingLocation.city || '',
      district: payload.operatingLocation.district || '',
      state: payload.operatingLocation.state || '',
      latitude:
        payload.operatingLocation.latitude !== '' && payload.operatingLocation.latitude !== null && payload.operatingLocation.latitude !== undefined
          ? Number(payload.operatingLocation.latitude)
          : null,
      longitude:
        payload.operatingLocation.longitude !== '' && payload.operatingLocation.longitude !== null && payload.operatingLocation.longitude !== undefined
          ? Number(payload.operatingLocation.longitude)
          : null,
    },
    service_areas: Array.isArray(payload.serviceAreas)
      ? payload.serviceAreas.map((s) => s.trim()).filter(Boolean)
      : [],
    pricing_model: payload.pricingModel,
    base_rate: Number(payload.baseRate || 0),
    rate_per_km: Number(payload.ratePerKm || 0),
    min_charge: Number(payload.minCharge || 0),
    images: Array.isArray(payload.images) ? payload.images.slice(0, 4) : [],
    is_listed: isListed,
    availability_status: isListed
      ? VEHICLE_AVAILABILITY.AVAILABLE
      : VEHICLE_AVAILABILITY.MAINTENANCE,
    active_shipment_id: null,
    created_at: now,
    updated_at: now,
  };

  await store.insertOne('vehicles', doc);
  return formatVehicle(doc);
};

exports.getMyVehicles = async (userId) => {
  const vehicles = await store.find('vehicles', { owner_id: userId }, { sort: { created_at: -1 } });
  const bookings = await store.find('bookings', { owner_id: userId });

  return vehicles.map((v) => {
    const formatted = formatVehicle(v);
    const pendingRequests = bookings.filter(
      (b) => b.vehicle_id === v.id && b.status === BOOKING_STATUS.PENDING
    ).length;
    return {
      ...formatted,
      pendingBookingsCount: pendingRequests,
    };
  });
};

exports.updateVehicle = async (userId, vehicleId, payload) => {
  const existing = await store.findOne('vehicles', { id: vehicleId });
  if (!existing) throw createAppError(404, 'Vehicle not found');
  if (existing.owner_id !== userId) {
    throw createAppError(403, 'You do not have permission to modify this vehicle');
  }

  const updates = {
    updated_at: new Date().toISOString(),
  };

  if (payload.registrationNumber !== undefined) {
    const regNormalized = normalizeRegistration(payload.registrationNumber);
    if (!regNormalized) throw createAppError(400, 'Invalid registration number');
    if (regNormalized !== existing.registration_number_normalized) {
      const duplicate = await store.findOne('vehicles', {
        registration_number_normalized: regNormalized,
      });
      if (duplicate && duplicate.id !== vehicleId) {
        throw createAppError(409, 'Another vehicle already uses this registration number');
      }
    }
    updates.registration_number = payload.registrationNumber.trim().toUpperCase();
    updates.registration_number_normalized = regNormalized;
  }

  if (payload.vehicleType !== undefined) updates.vehicle_type = payload.vehicleType;
  if (payload.vehicleName !== undefined) updates.vehicle_name = payload.vehicleName || '';
  if (payload.loadCapacityKg !== undefined) updates.load_capacity_kg = Number(payload.loadCapacityKg);
  if (payload.dimensions !== undefined) updates.dimensions = payload.dimensions || '';
  if (payload.ownershipType !== undefined) updates.ownership_type = payload.ownershipType;
  if (payload.ownershipDetails !== undefined) updates.ownership_details = payload.ownershipDetails || '';
  if (payload.driverName !== undefined) updates.driver_name = payload.driverName.trim();
  if (payload.driverPhone !== undefined) updates.driver_phone = payload.driverPhone.trim();
  if (payload.operatingLocation !== undefined) {
    updates.operating_location = {
      address: payload.operatingLocation.address.trim(),
      city: payload.operatingLocation.city || '',
      district: payload.operatingLocation.district || '',
      state: payload.operatingLocation.state || '',
      latitude:
        payload.operatingLocation.latitude !== '' && payload.operatingLocation.latitude !== null && payload.operatingLocation.latitude !== undefined
          ? Number(payload.operatingLocation.latitude)
          : null,
      longitude:
        payload.operatingLocation.longitude !== '' && payload.operatingLocation.longitude !== null && payload.operatingLocation.longitude !== undefined
          ? Number(payload.operatingLocation.longitude)
          : null,
    };
  }
  if (payload.serviceAreas !== undefined) {
    updates.service_areas = payload.serviceAreas.map((s) => s.trim()).filter(Boolean);
  }
  if (payload.pricingModel !== undefined) updates.pricing_model = payload.pricingModel;
  if (payload.baseRate !== undefined) updates.base_rate = Number(payload.baseRate || 0);
  if (payload.ratePerKm !== undefined) updates.rate_per_km = Number(payload.ratePerKm || 0);
  if (payload.minCharge !== undefined) updates.min_charge = Number(payload.minCharge || 0);
  if (payload.images !== undefined) updates.images = payload.images.slice(0, 4);

  if (payload.isListed !== undefined) {
    if (
      payload.isListed === false &&
      (existing.availability_status === VEHICLE_AVAILABILITY.BOOKED ||
        existing.availability_status === VEHICLE_AVAILABILITY.IN_TRANSIT)
    ) {
      throw createAppError(
        409,
        'Cannot mark vehicle unavailable while assigned to an active shipment'
      );
    }
    updates.is_listed = Boolean(payload.isListed);
  }

  // Validate combined pricing consistency
  const finalModel = updates.pricing_model ?? existing.pricing_model;
  const finalBase = updates.base_rate ?? existing.base_rate;
  const finalPerKm = updates.rate_per_km ?? existing.rate_per_km;
  if (finalModel === PRICING_MODELS.PER_KM && (!finalPerKm || finalPerKm <= 0)) {
    throw createAppError(400, 'ratePerKm must be greater than 0 for per_km pricing');
  }
  if (finalModel === PRICING_MODELS.FIXED && (!finalBase || finalBase <= 0)) {
    throw createAppError(400, 'baseRate must be greater than 0 for fixed pricing');
  }

  const updated = await store.findOneAndUpdate('vehicles', { id: vehicleId }, updates);
  const recalculated = await recalculateVehicleAvailability(vehicleId);
  return recalculated || formatVehicle(updated);
};

exports.toggleVehicleAvailability = async (userId, vehicleId, isListed) => {
  return exports.updateVehicle(userId, vehicleId, { isListed: Boolean(isListed) });
};

exports.deleteVehicle = async (userId, vehicleId) => {
  const existing = await store.findOne('vehicles', { id: vehicleId });
  if (!existing) throw createAppError(404, 'Vehicle not found');
  if (existing.owner_id !== userId) {
    throw createAppError(403, 'You do not have permission to delete this vehicle');
  }

  const shipments = await store.find('shipments', { vehicle_id: vehicleId });
  const hasActiveShipment = shipments.some((s) => ACTIVE_SHIPMENT_STATUSES.includes(s.status));
  if (hasActiveShipment) {
    throw createAppError(409, 'Cannot delete a vehicle with active shipments');
  }

  const pendingBookings = await store.find('bookings', {
    vehicle_id: vehicleId,
    status: BOOKING_STATUS.PENDING,
  });
  if (pendingBookings.length > 0) {
    throw createAppError(
      409,
      'Reject or clear pending booking requests before deleting this vehicle'
    );
  }

  await store.deleteOne('vehicles', { id: vehicleId });
  return { deleted: true, vehicleId };
};

/**
 * Marketplace search & discovery of vehicles from actual DB records.
 */
exports.searchMarketplaceVehicles = async (currentUserId, filters = {}) => {
  const {
    vehicleType,
    minCapacityKg,
    pickupLocation,
    serviceArea,
    availability = 'available',
    minPrice,
    maxPrice,
    pricingModel,
    distanceKm,
    pickupDate,
    includeOwn = 'false',
    sortBy = 'price_asc',
  } = filters;

  const allVehicles = await store.find('vehicles', {}, { sort: { created_at: -1 } });

  // Fetch accepted bookings for date conflict filtering if pickupDate provided
  let bookedVehicleIdsForDate = new Set();
  if (pickupDate) {
    const acceptedOnDate = await store.find('bookings', {
      status: BOOKING_STATUS.ACCEPTED,
      pickup_date: pickupDate,
    });
    bookedVehicleIdsForDate = new Set(acceptedOnDate.map((b) => b.vehicle_id));
  }

  const parsedDistance = distanceKm ? Number(distanceKm) : 25; // Default comparison estimate 25 km when distance not entered
  const effectiveDist = Number.isFinite(parsedDistance) && parsedDistance > 0 ? parsedDistance : 25;

  let results = allVehicles.filter((v) => {
    if (includeOwn !== 'true' && currentUserId && v.owner_id === currentUserId) {
      // Keep own vehicles excluded from bookable marketplace unless explicitly requested,
      // OR allow viewing with isOwn flag. Wait: let's check Scenario C:
      // "1. Register multiple vehicles under one user. 2. Verify that all eligible vehicles appear in the marketplace."
      // If user views marketplace while logged in as same user or another user, showing vehicles with `isOwn: v.owner_id === currentUserId`
      // is super transparent, while disabling the Book button on own vehicles!
      return true;
    }
    return true;
  });

  if (availability === 'available') {
    results = results.filter(
      (v) =>
        v.is_listed !== false &&
        v.availability_status === VEHICLE_AVAILABILITY.AVAILABLE &&
        !bookedVehicleIdsForDate.has(v.id)
    );
  } else if (availability && availability !== 'all') {
    results = results.filter((v) => v.availability_status === availability);
  }

  if (vehicleType && vehicleType !== 'all' && vehicleType !== 'any') {
    results = results.filter((v) => v.vehicle_type === vehicleType);
  }

  if (minCapacityKg !== undefined && minCapacityKg !== '') {
    const cap = Number(minCapacityKg);
    if (Number.isFinite(cap) && cap > 0) {
      results = results.filter((v) => Number(v.load_capacity_kg) >= cap);
    }
  }

  if (pricingModel && pricingModel !== 'all') {
    results = results.filter((v) => v.pricing_model === pricingModel);
  }

  if (pickupLocation) {
    results = results.filter((v) => matchesLocationText(v, pickupLocation));
  }

  if (serviceArea) {
    results = results.filter((v) => matchesLocationText(v, serviceArea));
  }

  let formatted = results.map((v) => {
    const priceInfo = calculateVehiclePrice(v, effectiveDist);
    return {
      ...formatVehicle(v),
      isOwnVehicle: Boolean(currentUserId && v.owner_id === currentUserId),
      pricingEstimate: {
        ...priceInfo,
        assumedDistanceKm: distanceKm ? effectiveDist : null,
      },
    };
  });

  if (minPrice !== undefined && minPrice !== '') {
    const minP = Number(minPrice);
    if (Number.isFinite(minP)) {
      formatted = formatted.filter(
        (v) => v.pricingEstimate.estimatedPrice === null || v.pricingEstimate.estimatedPrice >= minP
      );
    }
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    const maxP = Number(maxPrice);
    if (Number.isFinite(maxP)) {
      formatted = formatted.filter(
        (v) => v.pricingEstimate.estimatedPrice !== null && v.pricingEstimate.estimatedPrice <= maxP
      );
    }
  }

  if (sortBy === 'price_asc') {
    formatted.sort((a, b) => {
      const pa = a.pricingEstimate.estimatedPrice ?? Number.MAX_SAFE_INTEGER;
      const pb = b.pricingEstimate.estimatedPrice ?? Number.MAX_SAFE_INTEGER;
      return pa - pb;
    });
  } else if (sortBy === 'price_desc') {
    formatted.sort((a, b) => {
      const pa = a.pricingEstimate.estimatedPrice ?? 0;
      const pb = b.pricingEstimate.estimatedPrice ?? 0;
      return pb - pa;
    });
  } else if (sortBy === 'capacity_desc') {
    formatted.sort((a, b) => b.loadCapacityKg - a.loadCapacityKg);
  }

  return formatted;
};

// =========================================================================
// SHIPMENT REQUESTS & VEHICLE MATCHING
// =========================================================================

exports.createShipmentRequest = async (farmerId, payload) => {
  const farmer = await getUserSummary(farmerId);
  const now = new Date().toISOString();

  const pickup = {
    address: payload.pickupLocation.address.trim(),
    city: payload.pickupLocation.city || '',
    district: payload.pickupLocation.district || '',
    state: payload.pickupLocation.state || '',
    latitude:
      payload.pickupLocation.latitude !== '' && payload.pickupLocation.latitude !== null && payload.pickupLocation.latitude !== undefined
        ? Number(payload.pickupLocation.latitude)
        : null,
    longitude:
      payload.pickupLocation.longitude !== '' && payload.pickupLocation.longitude !== null && payload.pickupLocation.longitude !== undefined
        ? Number(payload.pickupLocation.longitude)
        : null,
  };

  const delivery = {
    address: payload.deliveryLocation.address.trim(),
    city: payload.deliveryLocation.city || '',
    district: payload.deliveryLocation.district || '',
    state: payload.deliveryLocation.state || '',
    latitude:
      payload.deliveryLocation.latitude !== '' && payload.deliveryLocation.latitude !== null && payload.deliveryLocation.latitude !== undefined
        ? Number(payload.deliveryLocation.latitude)
        : null,
    longitude:
      payload.deliveryLocation.longitude !== '' && payload.deliveryLocation.longitude !== null && payload.deliveryLocation.longitude !== undefined
        ? Number(payload.deliveryLocation.longitude)
        : null,
  };

  const computedDistance = haversineDistanceKm(pickup, delivery);
  const finalDistance =
    payload.estimatedDistanceKm && Number(payload.estimatedDistanceKm) > 0
      ? Number(payload.estimatedDistanceKm)
      : computedDistance;

  const doc = {
    id: crypto.randomUUID(),
    request_code: generateCode('REQ'),
    farmer_id: farmerId,
    farmer_name: farmer.fullName,
    farmer_phone: farmer.phone,
    crop_name: payload.cropName.trim(),
    product_category: payload.productCategory || 'Grains',
    quantity: Number(payload.quantity),
    quantity_unit: payload.quantityUnit || 'kg',
    weight_kg: Number(payload.weightKg),
    required_vehicle_type: payload.requiredVehicleType || 'any',
    pickup_location: pickup,
    delivery_location: delivery,
    estimated_distance_km: finalDistance,
    preferred_pickup_date: payload.preferredPickupDate,
    preferred_pickup_time: payload.preferredPickupTime || '',
    instructions: payload.instructions || '',
    status: REQUEST_STATUS.OPEN,
    selected_booking_id: null,
    shipment_id: null,
    created_at: now,
    updated_at: now,
  };

  await store.insertOne('shipment_requests', doc);
  const request = formatShipmentRequest(doc);
  const matchingVehicles = await exports.findMatchingVehiclesForRequest(request.id, farmerId);
  return { request, matchingVehicles };
};

exports.findMatchingVehiclesForRequest = async (requestId, viewerUserId = null) => {
  const reqDoc = await store.findOne('shipment_requests', { id: requestId });
  if (!reqDoc) throw createAppError(404, 'Shipment request not found');

  const allVehicles = await store.find('vehicles', {
    is_listed: true,
    availability_status: VEHICLE_AVAILABILITY.AVAILABLE,
  });

  const acceptedOnDate = reqDoc.preferred_pickup_date
    ? await store.find('bookings', {
        status: BOOKING_STATUS.ACCEPTED,
        pickup_date: reqDoc.preferred_pickup_date,
      })
    : [];
  const bookedIds = new Set(acceptedOnDate.map((b) => b.vehicle_id));

  const existingBookings = await store.find('bookings', { request_id: requestId });
  const bookingByVehicle = new Map(existingBookings.map((b) => [b.vehicle_id, b]));

  const distKm = reqDoc.estimated_distance_km || 25;
  const pickupText = [
    reqDoc.pickup_location?.city,
    reqDoc.pickup_location?.district,
    reqDoc.pickup_location?.state,
    reqDoc.pickup_location?.address,
  ]
    .filter(Boolean)
    .join(' ');
  const deliveryText = [
    reqDoc.delivery_location?.city,
    reqDoc.delivery_location?.district,
    reqDoc.delivery_location?.state,
    reqDoc.delivery_location?.address,
  ]
    .filter(Boolean)
    .join(' ');

  const matched = [];
  for (const v of allVehicles) {
    if (v.owner_id === reqDoc.farmer_id) continue; // Cannot book own vehicle
    if (bookedIds.has(v.id)) continue;
    if (Number(v.load_capacity_kg) < Number(reqDoc.weight_kg)) continue;
    if (
      reqDoc.required_vehicle_type &&
      reqDoc.required_vehicle_type !== 'any' &&
      v.vehicle_type !== reqDoc.required_vehicle_type
    ) {
      continue;
    }

    const pickupMatch = matchesLocationText(v, pickupText);
    const deliveryMatch = matchesLocationText(v, deliveryText);
    const priceInfo = calculateVehiclePrice(v, distKm);
    const existingBooking = bookingByVehicle.get(v.id);

    let matchScore = 50;
    if (pickupMatch) matchScore += 25;
    if (deliveryMatch) matchScore += 15;
    if (v.load_capacity_kg >= reqDoc.weight_kg && v.load_capacity_kg <= reqDoc.weight_kg * 3) {
      matchScore += 10;
    }

    matched.push({
      ...formatVehicle(v),
      matchScore,
      locationMatch: {
        pickupCovered: pickupMatch,
        deliveryCovered: deliveryMatch,
      },
      pricingEstimate: {
        ...priceInfo,
        distanceKmUsed: distKm,
        isDefaultDistance: !reqDoc.estimated_distance_km,
      },
      existingBookingStatus: existingBooking ? existingBooking.status : null,
      existingBookingId: existingBooking ? existingBooking.id : null,
    });
  }

  matched.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    const pa = a.pricingEstimate.estimatedPrice ?? Number.MAX_SAFE_INTEGER;
    const pb = b.pricingEstimate.estimatedPrice ?? Number.MAX_SAFE_INTEGER;
    return pa - pb;
  });

  return matched;
};

exports.getMyShipmentRequests = async (farmerId) => {
  const requests = await store.find(
    'shipment_requests',
    { farmer_id: farmerId },
    { sort: { created_at: -1 } }
  );
  const bookings = await store.find('bookings', { farmer_id: farmerId });

  return requests.map((r) => {
    const reqBookings = bookings
      .filter((b) => b.request_id === r.id)
      .map((b) => formatBooking(b));
    return {
      ...formatShipmentRequest(r),
      bookings: reqBookings,
    };
  });
};

exports.getShipmentRequestById = async (userId, requestId) => {
  const doc = await store.findOne('shipment_requests', { id: requestId });
  if (!doc) throw createAppError(404, 'Shipment request not found');

  const isFarmer = doc.farmer_id === userId;
  const userVehicles = await store.find('vehicles', { owner_id: userId });
  const isProvider = userVehicles.length > 0;
  if (!isFarmer && !isProvider) {
    throw createAppError(403, 'Not authorized to view this shipment request');
  }

  const request = formatShipmentRequest(doc);
  const matchingVehicles = isFarmer
    ? await exports.findMatchingVehiclesForRequest(requestId, userId)
    : [];
  const bookings = await store.find('bookings', { request_id: requestId });

  return {
    request,
    matchingVehicles,
    bookings: bookings
      .filter((b) => isFarmer || b.owner_id === userId)
      .map((b) => formatBooking(b)),
  };
};

exports.cancelShipmentRequest = async (farmerId, requestId) => {
  const doc = await store.findOne('shipment_requests', { id: requestId });
  if (!doc) throw createAppError(404, 'Shipment request not found');
  if (doc.farmer_id !== farmerId) {
    throw createAppError(403, 'Only the farmer who created this request can cancel it');
  }
  if (
    [REQUEST_STATUS.ACCEPTED, REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.DELIVERED].includes(
      doc.status
    )
  ) {
    throw createAppError(400, 'Cannot cancel a request that already has an active or completed shipment');
  }
  if (doc.status === REQUEST_STATUS.CANCELLED) {
    return formatShipmentRequest(doc);
  }

  const now = new Date().toISOString();
  const updated = await store.findOneAndUpdate(
    'shipment_requests',
    { id: requestId },
    { status: REQUEST_STATUS.CANCELLED, updated_at: now }
  );

  // Cancel any pending bookings on this request and notify providers
  const pendingBookings = await store.find('bookings', {
    request_id: requestId,
    status: BOOKING_STATUS.PENDING,
  });

  if (pendingBookings.length > 0) {
    await store.updateMany(
      'bookings',
      { request_id: requestId, status: BOOKING_STATUS.PENDING },
      { status: BOOKING_STATUS.CANCELLED, updated_at: now }
    );
    for (const b of pendingBookings) {
      await createNotification(b.owner_id, {
        type: 'booking_cancelled',
        title: 'Booking Request Cancelled',
        message: `Farmer cancelled shipment request ${doc.request_code} (${doc.crop_name}).`,
        entityType: 'booking',
        entityId: b.id,
      });
    }
  }

  return formatShipmentRequest(updated);
};

/**
 * Available transport opportunities for vehicle owners:
 * Lists open shipment requests from farmers that match or can be served by the owner's vehicles.
 */
exports.getTransportOpportunities = async (ownerId) => {
  const myVehicles = await store.find('vehicles', { owner_id: ownerId });
  const openRequests = await store.find('shipment_requests', {}, { sort: { created_at: -1 } });

  const eligibleRequests = openRequests.filter(
    (r) =>
      r.farmer_id !== ownerId &&
      [REQUEST_STATUS.OPEN, REQUEST_STATUS.BOOKING_REQUESTED].includes(r.status)
  );

  return eligibleRequests.map((r) => {
    const suitableVehicles = myVehicles.filter((v) => {
      const capOk = Number(v.load_capacity_kg) >= Number(r.weight_kg);
      const typeOk =
        !r.required_vehicle_type ||
        r.required_vehicle_type === 'any' ||
        v.vehicle_type === r.required_vehicle_type;
      return (
        capOk &&
        typeOk &&
        v.is_listed !== false &&
        v.availability_status === VEHICLE_AVAILABILITY.AVAILABLE
      );
    });

    return {
      ...formatShipmentRequest(r),
      matchingOwnedVehicles: suitableVehicles.map((v) => ({
        ...formatVehicle(v),
        pricingEstimate: calculateVehiclePrice(v, r.estimated_distance_km || 25),
      })),
    };
  });
};

// =========================================================================
// BOOKINGS WORKFLOW (FARMER REQUESTS VEHICLE -> OWNER ACCEPTS / REJECTS)
// =========================================================================

exports.createBooking = async (farmerId, { requestId, vehicleId, farmerNotes = '' }) => {
  const reqDoc = await store.findOne('shipment_requests', { id: requestId });
  if (!reqDoc) throw createAppError(404, 'Shipment request not found');
  if (reqDoc.farmer_id !== farmerId) {
    throw createAppError(403, 'You can only book vehicles for your own shipment requests');
  }
  if (![REQUEST_STATUS.OPEN, REQUEST_STATUS.BOOKING_REQUESTED].includes(reqDoc.status)) {
    throw createAppError(400, `Cannot send booking for request in "${reqDoc.status}" status`);
  }

  const vehicle = await store.findOne('vehicles', { id: vehicleId });
  if (!vehicle) throw createAppError(404, 'Vehicle not found');
  if (vehicle.owner_id === farmerId) {
    throw createAppError(400, 'You cannot book your own vehicle');
  }

  // Capacity check
  if (Number(reqDoc.weight_kg) > Number(vehicle.load_capacity_kg)) {
    throw createAppError(
      400,
      `Shipment weight (${reqDoc.weight_kg} kg) exceeds vehicle capacity (${vehicle.load_capacity_kg} kg)`
    );
  }

  // Availability & conflict check
  const conflictCheck = await hasVehicleConflict(vehicle.id, reqDoc.preferred_pickup_date);
  if (conflictCheck.conflict) {
    throw createAppError(409, conflictCheck.reason);
  }

  // Prevent duplicate pending booking for same request + vehicle
  const existing = await store.findOne('bookings', {
    request_id: requestId,
    vehicle_id: vehicleId,
    status: BOOKING_STATUS.PENDING,
  });
  if (existing) {
    throw createAppError(409, 'A pending booking request already exists for this vehicle');
  }

  const distKm = reqDoc.estimated_distance_km || 25;
  const priceInfo = calculateVehiclePrice(vehicle, distKm);
  const farmer = await getUserSummary(farmerId);
  const now = new Date().toISOString();

  const bookingDoc = {
    id: crypto.randomUUID(),
    booking_code: generateCode('BKG'),
    request_id: requestId,
    farmer_id: farmerId,
    farmer_name: farmer.fullName,
    farmer_phone: farmer.phone,
    owner_id: vehicle.owner_id,
    owner_name: vehicle.owner_name,
    owner_phone: vehicle.owner_phone,
    vehicle_id: vehicle.id,
    quoted_price: priceInfo.estimatedPrice,
    pricing_model: priceInfo.pricingModel,
    price_breakdown: priceInfo.breakdown,
    estimated_distance_km: reqDoc.estimated_distance_km ?? null,
    pickup_date: reqDoc.preferred_pickup_date,
    pickup_time: reqDoc.preferred_pickup_time || '',
    farmer_notes: farmerNotes || reqDoc.instructions || '',
    provider_notes: '',
    rejection_reason: '',
    status: BOOKING_STATUS.PENDING,
    shipment_id: null,
    created_at: now,
    updated_at: now,
    responded_at: null,
  };

  await store.insertOne('bookings', bookingDoc);

  await store.findOneAndUpdate(
    'shipment_requests',
    { id: requestId },
    { status: REQUEST_STATUS.BOOKING_REQUESTED, updated_at: now }
  );

  await createNotification(vehicle.owner_id, {
    type: 'booking_request',
    title: 'New Transport Booking Request',
    message: `${farmer.fullName} requested ${vehicle.registration_number} for ${reqDoc.crop_name} (${reqDoc.weight_kg} kg) from ${reqDoc.pickup_location?.address} to ${reqDoc.delivery_location?.address}.`,
    entityType: 'booking',
    entityId: bookingDoc.id,
  });

  const formatted = formatBooking(bookingDoc, {
    vehicle: formatVehicle(vehicle),
    request: formatShipmentRequest(reqDoc),
  });
  events.publishToUsers([farmerId, vehicle.owner_id], 'booking_created', formatted);
  return formatted;
};

exports.getMyBookings = async (userId, role = 'all') => {
  let bookings;
  if (role === 'farmer') {
    bookings = await store.find('bookings', { farmer_id: userId }, { sort: { created_at: -1 } });
  } else if (role === 'provider') {
    bookings = await store.find('bookings', { owner_id: userId }, { sort: { created_at: -1 } });
  } else {
    bookings = await store.find(
      'bookings',
      { $or: [{ farmer_id: userId }, { owner_id: userId }] },
      { sort: { created_at: -1 } }
    );
  }

  const vehicles = await store.find('vehicles', {});
  const requests = await store.find('shipment_requests', {});
  const vehicleMap = new Map(vehicles.map((v) => [v.id, formatVehicle(v)]));
  const requestMap = new Map(requests.map((r) => [r.id, formatShipmentRequest(r)]));

  return bookings.map((b) =>
    formatBooking(b, {
      vehicle: vehicleMap.get(b.vehicle_id) || null,
      request: requestMap.get(b.request_id) || null,
    })
  );
};

/**
 * Vehicle owner accepts a booking request.
 * Uses atomic conditional updates to guarantee NO double-booking under concurrency.
 */
exports.acceptBooking = async (ownerId, bookingId, { providerNotes = '', estimatedArrivalAt = null } = {}) => {
  const booking = await store.findOne('bookings', { id: bookingId });
  if (!booking) throw createAppError(404, 'Booking request not found');
  if (booking.owner_id !== ownerId) {
    throw createAppError(403, 'Only the vehicle owner can accept this booking');
  }
  if (booking.status !== BOOKING_STATUS.PENDING) {
    throw createAppError(409, `Booking has already been ${booking.status}`);
  }

  const reqDoc = await store.findOne('shipment_requests', { id: booking.request_id });
  if (!reqDoc) throw createAppError(404, 'Associated shipment request not found');
  if (![REQUEST_STATUS.OPEN, REQUEST_STATUS.BOOKING_REQUESTED].includes(reqDoc.status)) {
    throw createAppError(409, 'Shipment request is no longer open for booking');
  }

  const vehicle = await store.findOne('vehicles', { id: booking.vehicle_id });
  if (!vehicle) throw createAppError(404, 'Associated vehicle not found');

  if (Number(reqDoc.weight_kg) > Number(vehicle.load_capacity_kg)) {
    throw createAppError(
      400,
      `Shipment weight (${reqDoc.weight_kg} kg) exceeds vehicle capacity (${vehicle.load_capacity_kg} kg)`
    );
  }

  const now = new Date().toISOString();
  const formattedShipmentId = generateCode('AGRI');

  // 1. Atomically lock the vehicle (only succeeds if currently available and listed)
  const lockedVehicle = await store.findOneAndUpdate(
    'vehicles',
    {
      id: vehicle.id,
      availability_status: VEHICLE_AVAILABILITY.AVAILABLE,
      is_listed: true,
    },
    {
      availability_status: VEHICLE_AVAILABILITY.BOOKED,
      active_shipment_id: formattedShipmentId,
      updated_at: now,
    }
  );

  if (!lockedVehicle) {
    throw createAppError(
      409,
      'Vehicle is no longer available or was just booked for another shipment'
    );
  }

  // 2. Atomically transition booking from pending -> accepted
  const acceptedBooking = await store.findOneAndUpdate(
    'bookings',
    { id: bookingId, status: BOOKING_STATUS.PENDING },
    {
      status: BOOKING_STATUS.ACCEPTED,
      provider_notes: providerNotes,
      shipment_id: formattedShipmentId,
      responded_at: now,
      updated_at: now,
    }
  );

  if (!acceptedBooking) {
    // Compensating rollback of vehicle lock
    await recalculateVehicleAvailability(vehicle.id);
    throw createAppError(409, 'Booking could not be accepted because its status changed');
  }

  // 3. Atomically transition shipment request -> accepted
  const updatedReq = await store.findOneAndUpdate(
    'shipment_requests',
    { id: reqDoc.id, status: reqDoc.status },
    {
      status: REQUEST_STATUS.ACCEPTED,
      selected_booking_id: bookingId,
      shipment_id: formattedShipmentId,
      updated_at: now,
    }
  );

  if (!updatedReq) {
    await store.findOneAndUpdate(
      'bookings',
      { id: bookingId },
      { status: BOOKING_STATUS.CANCELLED, updated_at: now }
    );
    await recalculateVehicleAvailability(vehicle.id);
    throw createAppError(409, 'Shipment request was already fulfilled or cancelled');
  }

  // 4. Create the confirmed Shipment record
  const shipmentDoc = {
    id: crypto.randomUUID(),
    shipment_id: formattedShipmentId,
    request_id: reqDoc.id,
    booking_id: booking.id,
    farmer_id: reqDoc.farmer_id,
    farmer_name: reqDoc.farmer_name,
    farmer_phone: reqDoc.farmer_phone,
    provider_id: vehicle.owner_id,
    provider_name: vehicle.owner_name,
    provider_phone: vehicle.owner_phone,
    vehicle_id: vehicle.id,
    vehicle_type: vehicle.vehicle_type,
    vehicle_number: vehicle.registration_number,
    driver_name: vehicle.driver_name,
    driver_phone: vehicle.driver_phone,
    crop_type: reqDoc.crop_name,
    product_category: reqDoc.product_category,
    quantity: reqDoc.quantity,
    quantity_unit: reqDoc.quantity_unit,
    weight_kg: reqDoc.weight_kg,
    status: SHIPMENT_STATUS.VEHICLE_ASSIGNED,
    pickup_location: reqDoc.pickup_location,
    delivery_location: reqDoc.delivery_location,
    current_location: vehicle.operating_location?.latitude
      ? { ...vehicle.operating_location, timestamp: now }
      : null,
    estimated_distance_km: reqDoc.estimated_distance_km ?? null,
    agreed_price: booking.quoted_price,
    pricing_model: booking.pricing_model,
    preferred_pickup_date: reqDoc.preferred_pickup_date,
    preferred_pickup_time: reqDoc.preferred_pickup_time || '',
    estimated_arrival_at: estimatedArrivalAt || null,
    last_location_update_at: vehicle.operating_location?.latitude ? now : null,
    picked_up_at: null,
    delivered_at: null,
    cancelled_at: null,
    notes: reqDoc.instructions || booking.farmer_notes || '',
    cancellation_reason: '',
    created_at: now,
    updated_at: now,
  };

  await store.insertOne('shipments', shipmentDoc);

  // 5. Record initial ShipmentTracking history entries
  const reqTime = reqDoc.created_at || now;
  const trackingEntries = [
    {
      id: crypto.randomUUID(),
      shipment_id: formattedShipmentId,
      status: SHIPMENT_STATUS.REQUEST_CREATED,
      event_type: 'status_change',
      location: reqDoc.pickup_location || null,
      notes: `Shipment request ${reqDoc.request_code} created for ${reqDoc.crop_name} (${reqDoc.weight_kg} kg)`,
      updated_by: reqDoc.farmer_id,
      updated_by_role: 'farmer',
      estimated_arrival_at: null,
      created_at: reqTime,
    },
    {
      id: crypto.randomUUID(),
      shipment_id: formattedShipmentId,
      status: SHIPMENT_STATUS.REQUEST_ACCEPTED,
      event_type: 'status_change',
      location: null,
      notes: providerNotes
        ? `Booking ${booking.booking_code} accepted: ${providerNotes}`
        : `Booking ${booking.booking_code} accepted by ${vehicle.owner_name}`,
      updated_by: ownerId,
      updated_by_role: 'provider',
      estimated_arrival_at: estimatedArrivalAt || null,
      created_at: now,
    },
    {
      id: crypto.randomUUID(),
      shipment_id: formattedShipmentId,
      status: SHIPMENT_STATUS.VEHICLE_ASSIGNED,
      event_type: 'status_change',
      location: vehicle.operating_location || null,
      notes: `Assigned vehicle ${vehicle.registration_number} (${vehicle.vehicle_type}) • Driver: ${vehicle.driver_name}`,
      updated_by: ownerId,
      updated_by_role: 'provider',
      estimated_arrival_at: estimatedArrivalAt || null,
      created_at: now,
    },
  ];
  await store.insertMany('shipment_tracking', trackingEntries);

  // 6. Auto-reject any other pending bookings for the same request OR same vehicle
  const allPendingForRequest = await store.find('bookings', {
    request_id: reqDoc.id,
    status: BOOKING_STATUS.PENDING,
  });
  const allPendingForVehicle = await store.find('bookings', {
    vehicle_id: vehicle.id,
    status: BOOKING_STATUS.PENDING,
  });

  const conflictingMap = new Map();
  for (const b of [...allPendingForRequest, ...allPendingForVehicle]) {
    if (b.id !== bookingId) conflictingMap.set(b.id, b);
  }

  for (const conflictBooking of conflictingMap.values()) {
    await store.findOneAndUpdate(
      'bookings',
      { id: conflictBooking.id, status: BOOKING_STATUS.PENDING },
      {
        status: BOOKING_STATUS.REJECTED,
        rejection_reason:
          conflictBooking.request_id === reqDoc.id
            ? 'Another transport provider accepted this shipment request'
            : 'Vehicle was assigned to another confirmed shipment',
        responded_at: now,
        updated_at: now,
      }
    );
    const notifyTarget =
      conflictBooking.request_id === reqDoc.id
        ? conflictBooking.owner_id
        : conflictBooking.farmer_id;
    await createNotification(notifyTarget, {
      type: 'booking_auto_closed',
      title: 'Booking Request Closed',
      message: `Booking ${conflictBooking.booking_code} was closed because the resource was confirmed elsewhere.`,
      entityType: 'booking',
      entityId: conflictBooking.id,
    });
  }

  // 7. Notify farmer
  await createNotification(reqDoc.farmer_id, {
    type: 'booking_accepted',
    title: 'Booking Confirmed!',
    message: `${vehicle.owner_name} accepted your request for ${reqDoc.crop_name}. Vehicle ${vehicle.registration_number} is assigned (Shipment ${formattedShipmentId}).`,
    entityType: 'shipment',
    entityId: formattedShipmentId,
  });

  const formattedShipment = formatShipment(shipmentDoc);
  events.publishToUsers([reqDoc.farmer_id, ownerId], 'booking_accepted', {
    booking: formatBooking(acceptedBooking),
    shipment: formattedShipment,
  });

  return {
    booking: formatBooking(acceptedBooking),
    shipment: formattedShipment,
    vehicle: formatVehicle(lockedVehicle),
  };
};

exports.rejectBooking = async (ownerId, bookingId, { rejectionReason = '' } = {}) => {
  const booking = await store.findOne('bookings', { id: bookingId });
  if (!booking) throw createAppError(404, 'Booking request not found');
  if (booking.owner_id !== ownerId) {
    throw createAppError(403, 'Only the vehicle owner can reject this booking');
  }
  if (booking.status !== BOOKING_STATUS.PENDING) {
    throw createAppError(409, `Booking has already been ${booking.status}`);
  }

  const now = new Date().toISOString();
  const updated = await store.findOneAndUpdate(
    'bookings',
    { id: bookingId, status: BOOKING_STATUS.PENDING },
    {
      status: BOOKING_STATUS.REJECTED,
      rejection_reason: rejectionReason || 'Vehicle unavailable for this trip',
      responded_at: now,
      updated_at: now,
    }
  );

  // If request has no more pending bookings and isn't accepted, set back to open
  const remainingPending = await store.find('bookings', {
    request_id: booking.request_id,
    status: BOOKING_STATUS.PENDING,
  });
  const reqDoc = await store.findOne('shipment_requests', { id: booking.request_id });
  if (reqDoc && reqDoc.status === REQUEST_STATUS.BOOKING_REQUESTED && remainingPending.length === 0) {
    await store.findOneAndUpdate(
      'shipment_requests',
      { id: reqDoc.id },
      { status: REQUEST_STATUS.OPEN, updated_at: now }
    );
  }

  await createNotification(booking.farmer_id, {
    type: 'booking_rejected',
    title: 'Booking Request Declined',
    message: `Your booking ${booking.booking_code} was declined.${rejectionReason ? ` Reason: ${rejectionReason}` : ''} You can select another available vehicle.`,
    entityType: 'request',
    entityId: booking.request_id,
  });

  events.publishToUsers([booking.farmer_id, ownerId], 'booking_rejected', formatBooking(updated));
  return formatBooking(updated);
};

exports.cancelBooking = async (farmerId, bookingId) => {
  const booking = await store.findOne('bookings', { id: bookingId });
  if (!booking) throw createAppError(404, 'Booking not found');
  if (booking.farmer_id !== farmerId) {
    throw createAppError(403, 'Only the farmer who sent this booking can cancel it');
  }
  if (booking.status !== BOOKING_STATUS.PENDING) {
    throw createAppError(400, 'Only pending bookings can be cancelled directly');
  }

  const now = new Date().toISOString();
  const updated = await store.findOneAndUpdate(
    'bookings',
    { id: bookingId, status: BOOKING_STATUS.PENDING },
    { status: BOOKING_STATUS.CANCELLED, updated_at: now }
  );

  const remainingPending = await store.find('bookings', {
    request_id: booking.request_id,
    status: BOOKING_STATUS.PENDING,
  });
  const reqDoc = await store.findOne('shipment_requests', { id: booking.request_id });
  if (reqDoc && reqDoc.status === REQUEST_STATUS.BOOKING_REQUESTED && remainingPending.length === 0) {
    await store.findOneAndUpdate(
      'shipment_requests',
      { id: reqDoc.id },
      { status: REQUEST_STATUS.OPEN, updated_at: now }
    );
  }

  await createNotification(booking.owner_id, {
    type: 'booking_cancelled',
    title: 'Booking Cancelled',
    message: `Farmer cancelled pending booking ${booking.booking_code}.`,
    entityType: 'booking',
    entityId: booking.id,
  });

  return formatBooking(updated);
};

// =========================================================================
// SHIPMENTS, REAL-TIME TRACKING & COMMUNICATION
// =========================================================================

function ensureShipmentAccess(shipment, userId, isAdmin = false) {
  if (isAdmin) return true;
  if (shipment.farmer_id === userId || shipment.provider_id === userId) return true;
  throw createAppError(403, 'You do not have permission to access this shipment');
}

exports.getUserShipments = async (userId, filters = {}, isAdmin = false) => {
  const { role = 'all', status, category, search } = filters;

  let query = {};
  if (!isAdmin) {
    if (role === 'farmer') {
      query = { farmer_id: userId };
    } else if (role === 'provider') {
      query = { provider_id: userId };
    } else {
      query = { $or: [{ farmer_id: userId }, { provider_id: userId }] };
    }
  }

  let docs = await store.find('shipments', query, { sort: { created_at: -1 } });
  let shipments = docs.map(formatShipment);

  if (category === 'active') {
    shipments = shipments.filter(
      (s) => s.status !== SHIPMENT_STATUS.DELIVERED && s.status !== SHIPMENT_STATUS.CANCELLED
    );
  } else if (category === 'history') {
    shipments = shipments.filter(
      (s) => s.status === SHIPMENT_STATUS.DELIVERED || s.status === SHIPMENT_STATUS.CANCELLED
    );
  }

  if (status && status !== 'all') {
    shipments = shipments.filter((s) => s.status === status);
  }

  if (search) {
    const q = search.trim().toLowerCase();
    shipments = shipments.filter(
      (s) =>
        (s.shipmentId || '').toLowerCase().includes(q) ||
        (s.cropType || '').toLowerCase().includes(q) ||
        (s.vehicleNumber || '').toLowerCase().includes(q) ||
        (s.driverName || '').toLowerCase().includes(q) ||
        (s.pickupLocation?.address || '').toLowerCase().includes(q) ||
        (s.deliveryLocation?.address || '').toLowerCase().includes(q)
    );
  }

  return shipments;
};

exports.getShipmentDetails = async (userId, shipmentId, isAdmin = false) => {
  const doc = await store.findOne('shipments', { shipment_id: shipmentId });
  if (!doc) throw createAppError(404, 'Shipment not found');
  ensureShipmentAccess(doc, userId, isAdmin);

  const trackingDocs = await store.find(
    'shipment_tracking',
    { shipment_id: shipmentId },
    { sort: { created_at: 1 } }
  );
  const messageDocs = await store.find(
    'shipment_messages',
    { shipment_id: shipmentId },
    { sort: { created_at: 1 } }
  );
  const vehicle = doc.vehicle_id ? await store.findOne('vehicles', { id: doc.vehicle_id }) : null;

  return {
    shipment: formatShipment(doc),
    vehicle: formatVehicle(vehicle),
    timeline: trackingDocs.map(formatTrackingEvent),
    messages: messageDocs.map((m) => ({
      id: m.id,
      shipmentId: m.shipment_id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      message: m.message,
      createdAt: m.created_at,
    })),
  };
};

exports.updateShipmentStatus = async (userId, shipmentId, payload, isAdmin = false) => {
  const doc = await store.findOne('shipments', { shipment_id: shipmentId });
  if (!doc) throw createAppError(404, 'Shipment not found');
  ensureShipmentAccess(doc, userId, isAdmin);

  const currentStatus = normalizeStatus(doc.status);
  const newStatus = payload.status;
  const isProvider = doc.provider_id === userId;
  const isFarmer = doc.farmer_id === userId;

  // Authorization rules for status updates:
  // - Only provider (or admin) can advance transit/delivery statuses
  // - Farmer or provider can cancel before goods_picked_up
  if (newStatus === SHIPMENT_STATUS.CANCELLED) {
    if (!isProvider && !isFarmer && !isAdmin) {
      throw createAppError(403, 'Not authorized to cancel this shipment');
    }
  } else if (doc.provider_id && !isProvider && !isAdmin) {
    throw createAppError(403, 'Only the assigned vehicle owner/provider can update delivery progress');
  }

  const allowed = VALID_STATUS_TRANSITIONS[currentStatus] || VALID_STATUS_TRANSITIONS[doc.status] || [];
  if (!allowed.includes(newStatus)) {
    throw createAppError(
      400,
      `Invalid status transition from "${currentStatus}" to "${newStatus}". Allowed: ${allowed.join(', ') || 'none'}`
    );
  }

  const now = new Date().toISOString();
  const updateFields = {
    status: newStatus,
    updated_at: now,
  };

  let locationObj = doc.current_location;
  if (payload.location && (payload.location.latitude || payload.location.address)) {
    locationObj = {
      latitude:
        payload.location.latitude !== '' && payload.location.latitude !== null && payload.location.latitude !== undefined
          ? Number(payload.location.latitude)
          : doc.current_location?.latitude ?? null,
      longitude:
        payload.location.longitude !== '' && payload.location.longitude !== null && payload.location.longitude !== undefined
          ? Number(payload.location.longitude)
          : doc.current_location?.longitude ?? null,
      address: payload.location.address || doc.current_location?.address || '',
      timestamp: now,
    };
    updateFields.current_location = locationObj;
    updateFields.last_location_update_at = now;
  }

  if (payload.estimatedArrivalAt) {
    updateFields.estimated_arrival_at = payload.estimatedArrivalAt;
  }

  if (newStatus === SHIPMENT_STATUS.GOODS_PICKED_UP) {
    updateFields.picked_up_at = now;
  } else if (newStatus === SHIPMENT_STATUS.DELIVERED) {
    updateFields.delivered_at = now;
  } else if (newStatus === SHIPMENT_STATUS.CANCELLED) {
    updateFields.cancelled_at = now;
    updateFields.cancellation_reason = payload.notes || 'Cancelled';
  }

  const updated = await store.findOneAndUpdate(
    'shipments',
    { shipment_id: shipmentId },
    updateFields
  );

  // Record tracking event
  const trackingDoc = {
    id: crypto.randomUUID(),
    shipment_id: shipmentId,
    status: newStatus,
    event_type: 'status_change',
    location: payload.location ? locationObj : null,
    notes: payload.notes || '',
    updated_by: userId,
    updated_by_role: isProvider ? 'provider' : isFarmer ? 'farmer' : 'system',
    estimated_arrival_at: payload.estimatedArrivalAt || doc.estimated_arrival_at || null,
    created_at: now,
  };
  await store.insertOne('shipment_tracking', trackingDoc);

  // Sync request, booking, and vehicle availability
  if (doc.request_id) {
    const reqStatusMap = {
      [SHIPMENT_STATUS.PICKUP_IN_PROGRESS]: REQUEST_STATUS.IN_PROGRESS,
      [SHIPMENT_STATUS.GOODS_PICKED_UP]: REQUEST_STATUS.IN_PROGRESS,
      [SHIPMENT_STATUS.IN_TRANSIT]: REQUEST_STATUS.IN_PROGRESS,
      [SHIPMENT_STATUS.REACHED_DESTINATION]: REQUEST_STATUS.IN_PROGRESS,
      [SHIPMENT_STATUS.DELIVERED]: REQUEST_STATUS.DELIVERED,
      [SHIPMENT_STATUS.CANCELLED]: REQUEST_STATUS.CANCELLED,
    };
    if (reqStatusMap[newStatus]) {
      await store.findOneAndUpdate(
        'shipment_requests',
        { id: doc.request_id },
        { status: reqStatusMap[newStatus], updated_at: now }
      );
    }
  }

  if (doc.booking_id) {
    if (newStatus === SHIPMENT_STATUS.DELIVERED) {
      await store.findOneAndUpdate(
        'bookings',
        { id: doc.booking_id },
        { status: BOOKING_STATUS.COMPLETED, updated_at: now }
      );
    } else if (newStatus === SHIPMENT_STATUS.CANCELLED) {
      await store.findOneAndUpdate(
        'bookings',
        { id: doc.booking_id },
        { status: BOOKING_STATUS.CANCELLED, updated_at: now }
      );
    }
  }

  if (doc.vehicle_id) {
    await recalculateVehicleAvailability(doc.vehicle_id);
  }

  const recipientId = isProvider ? doc.farmer_id : doc.provider_id;
  if (recipientId) {
    await createNotification(recipientId, {
      type: 'shipment_status',
      title: `Shipment ${shipmentId} Update`,
      message: `Shipment status changed to "${newStatus.replace(/_/g, ' ')}"${payload.notes ? `: ${payload.notes}` : ''}.`,
      entityType: 'shipment',
      entityId: shipmentId,
    });
  }

  const formattedShipment = formatShipment(updated);
  events.publishToUsers([doc.farmer_id, doc.provider_id], 'shipment_updated', {
    shipment: formattedShipment,
    trackingEvent: formatTrackingEvent(trackingDoc),
  });

  return formattedShipment;
};

exports.updateShipmentLocation = async (userId, shipmentId, payload, isAdmin = false) => {
  const doc = await store.findOne('shipments', { shipment_id: shipmentId });
  if (!doc) throw createAppError(404, 'Shipment not found');
  ensureShipmentAccess(doc, userId, isAdmin);

  if (doc.provider_id && doc.provider_id !== userId && !isAdmin) {
    throw createAppError(403, 'Only the assigned transport provider can update live GPS location');
  }

  const status = normalizeStatus(doc.status);
  if (status === SHIPMENT_STATUS.DELIVERED || status === SHIPMENT_STATUS.CANCELLED) {
    throw createAppError(400, `Cannot update location for a ${status} shipment`);
  }

  const now = new Date().toISOString();
  const locationObj = {
    latitude: Number(payload.latitude),
    longitude: Number(payload.longitude),
    address: payload.address || 'Live GPS Coordinate',
    timestamp: now,
  };

  const updateFields = {
    current_location: locationObj,
    last_location_update_at: now,
    updated_at: now,
  };
  if (payload.estimatedArrivalAt) {
    updateFields.estimated_arrival_at = payload.estimatedArrivalAt;
  }

  const updated = await store.findOneAndUpdate(
    'shipments',
    { shipment_id: shipmentId },
    updateFields
  );

  const trackingDoc = {
    id: crypto.randomUUID(),
    shipment_id: shipmentId,
    status,
    event_type: 'location_update',
    location: locationObj,
    notes: payload.notes || `Location updated: ${locationObj.address}`,
    updated_by: userId,
    updated_by_role: doc.provider_id === userId ? 'provider' : 'farmer',
    estimated_arrival_at: payload.estimatedArrivalAt || doc.estimated_arrival_at || null,
    created_at: now,
  };
  await store.insertOne('shipment_tracking', trackingDoc);

  const formattedShipment = formatShipment(updated);
  events.publishToUsers([doc.farmer_id, doc.provider_id], 'location_updated', {
    shipment: formattedShipment,
    trackingEvent: formatTrackingEvent(trackingDoc),
  });

  return formattedShipment;
};

exports.getShipmentMessages = async (userId, shipmentId, isAdmin = false) => {
  const doc = await store.findOne('shipments', { shipment_id: shipmentId });
  if (!doc) throw createAppError(404, 'Shipment not found');
  ensureShipmentAccess(doc, userId, isAdmin);

  const messages = await store.find(
    'shipment_messages',
    { shipment_id: shipmentId },
    { sort: { created_at: 1 } }
  );

  return messages.map((m) => ({
    id: m.id,
    shipmentId: m.shipment_id,
    senderId: m.sender_id,
    senderName: m.sender_name,
    senderRole: m.sender_role,
    message: m.message,
    createdAt: m.created_at,
  }));
};

exports.sendShipmentMessage = async (userId, shipmentId, messageText, isAdmin = false) => {
  const doc = await store.findOne('shipments', { shipment_id: shipmentId });
  if (!doc) throw createAppError(404, 'Shipment not found');
  ensureShipmentAccess(doc, userId, isAdmin);

  const sender = await getUserSummary(userId);
  const senderRole = doc.provider_id === userId ? 'provider' : 'farmer';
  const recipientId = senderRole === 'provider' ? doc.farmer_id : doc.provider_id;
  const now = new Date().toISOString();

  const msgDoc = {
    id: crypto.randomUUID(),
    shipment_id: shipmentId,
    sender_id: userId,
    sender_name: sender.fullName,
    sender_role: senderRole,
    recipient_id: recipientId || null,
    message: messageText.trim(),
    read: false,
    created_at: now,
  };

  await store.insertOne('shipment_messages', msgDoc);

  if (recipientId) {
    await createNotification(recipientId, {
      type: 'shipment_message',
      title: `Message on ${shipmentId}`,
      message: `${sender.fullName}: ${messageText.trim().slice(0, 120)}`,
      entityType: 'shipment',
      entityId: shipmentId,
    });
  }

  const formatted = {
    id: msgDoc.id,
    shipmentId: msgDoc.shipment_id,
    senderId: msgDoc.sender_id,
    senderName: msgDoc.sender_name,
    senderRole: msgDoc.sender_role,
    message: msgDoc.message,
    createdAt: msgDoc.created_at,
  };

  events.publishToUsers([doc.farmer_id, doc.provider_id], 'shipment_message', formatted);
  return formatted;
};

// =========================================================================
// NOTIFICATIONS & DASHBOARD STATS
// =========================================================================

exports.getNotifications = async (userId) => {
  const list = await store.find(
    'logistics_notifications',
    { user_id: userId },
    { sort: { created_at: -1 }, limit: 40 }
  );
  const formatted = list.map(formatNotification);
  return {
    notifications: formatted,
    unreadCount: formatted.filter((n) => !n.isRead).length,
  };
};

exports.markNotificationsRead = async (userId, notificationId = null) => {
  if (notificationId) {
    await store.findOneAndUpdate(
      'logistics_notifications',
      { id: notificationId, user_id: userId },
      { is_read: true }
    );
  } else {
    await store.updateMany(
      'logistics_notifications',
      { user_id: userId, is_read: false },
      { is_read: true }
    );
  }
  return exports.getNotifications(userId);
};

exports.getDashboardStats = async (userId) => {
  const [
    myRequests,
    myBookingsAsFarmer,
    myBookingsAsOwner,
    myVehicles,
    myShipments,
    availableVehicles,
    openRequests,
  ] = await Promise.all([
    store.find('shipment_requests', { farmer_id: userId }),
    store.find('bookings', { farmer_id: userId }),
    store.find('bookings', { owner_id: userId }),
    store.find('vehicles', { owner_id: userId }),
    store.find('shipments', { $or: [{ farmer_id: userId }, { provider_id: userId }] }),
    store.find('vehicles', {
      is_listed: true,
      availability_status: VEHICLE_AVAILABILITY.AVAILABLE,
    }),
    store.find('shipment_requests', {}),
  ]);

  const farmerShipments = myShipments.filter((s) => s.farmer_id === userId);
  const providerShipments = myShipments.filter((s) => s.provider_id === userId);

  const farmerStats = {
    totalRequests: myRequests.length,
    pendingRequests: myRequests.filter((r) =>
      [REQUEST_STATUS.OPEN, REQUEST_STATUS.BOOKING_REQUESTED].includes(r.status)
    ).length,
    pendingBookings: myBookingsAsFarmer.filter((b) => b.status === BOOKING_STATUS.PENDING).length,
    confirmedBookings: myBookingsAsFarmer.filter((b) => b.status === BOOKING_STATUS.ACCEPTED).length,
    activeShipments: farmerShipments.filter((s) => ACTIVE_SHIPMENT_STATUSES.includes(s.status)).length,
    completedDeliveries: farmerShipments.filter(
      (s) => normalizeStatus(s.status) === SHIPMENT_STATUS.DELIVERED
    ).length,
    matchingVehiclesAvailable: availableVehicles.filter((v) => v.owner_id !== userId).length,
  };

  const providerStats = {
    totalVehicles: myVehicles.length,
    availableVehicles: myVehicles.filter(
      (v) => v.is_listed !== false && v.availability_status === VEHICLE_AVAILABILITY.AVAILABLE
    ).length,
    unavailableVehicles: myVehicles.filter(
      (v) => v.is_listed === false || v.availability_status !== VEHICLE_AVAILABILITY.AVAILABLE
    ).length,
    incomingRequests: myBookingsAsOwner.filter((b) => b.status === BOOKING_STATUS.PENDING).length,
    openOpportunities: openRequests.filter(
      (r) =>
        r.farmer_id !== userId &&
        [REQUEST_STATUS.OPEN, REQUEST_STATUS.BOOKING_REQUESTED].includes(r.status)
    ).length,
    activeDeliveries: providerShipments.filter((s) => ACTIVE_SHIPMENT_STATUSES.includes(s.status))
      .length,
    completedDeliveries: providerShipments.filter(
      (s) => normalizeStatus(s.status) === SHIPMENT_STATUS.DELIVERED
    ).length,
  };

  return {
    farmer: farmerStats,
    provider: providerStats,
    hasVehicles: myVehicles.length > 0,
  };
};

// =========================================================================
// LEGACY COMPATIBILITY HELPER (for /api/v1/shipments existing endpoints)
// =========================================================================

exports.createLegacyShipment = async (farmerId, payload) => {
  const farmer = await getUserSummary(farmerId);
  const now = new Date().toISOString();
  const shipmentId = generateCode('AGRI');

  const doc = {
    id: crypto.randomUUID(),
    shipment_id: shipmentId,
    request_id: null,
    booking_id: null,
    farmer_id: farmerId,
    farmer_name: farmer.fullName,
    farmer_phone: payload.phoneNumber || farmer.phone,
    provider_id: null,
    provider_name: '',
    provider_phone: '',
    vehicle_id: null,
    vehicle_type: payload.vehicleType || 'truck',
    vehicle_number: payload.vehicleNumber,
    driver_name: payload.driverName,
    driver_phone: '',
    crop_type: payload.cropType,
    product_category: 'Grains',
    quantity: Number(payload.quantity),
    quantity_unit: 'kg',
    weight_kg: Number(payload.quantity),
    status: SHIPMENT_STATUS.REQUEST_CREATED,
    pickup_location: payload.pickupLocation || null,
    delivery_location: payload.deliveryLocation || null,
    current_location: payload.pickupLocation || null,
    estimated_distance_km: null,
    agreed_price: null,
    pricing_model: null,
    preferred_pickup_date: null,
    preferred_pickup_time: null,
    estimated_arrival_at: payload.estimatedDeliveryDate || null,
    last_location_update_at: null,
    picked_up_at: null,
    delivered_at: null,
    cancelled_at: null,
    notes: payload.notes || '',
    cancellation_reason: '',
    created_at: now,
    updated_at: now,
  };

  await store.insertOne('shipments', doc);
  await store.insertOne('shipment_tracking', {
    id: crypto.randomUUID(),
    shipment_id: shipmentId,
    status: SHIPMENT_STATUS.REQUEST_CREATED,
    event_type: 'status_change',
    location: payload.pickupLocation || null,
    notes: `Shipment created by ${farmer.fullName}`,
    updated_by: farmerId,
    updated_by_role: 'farmer',
    estimated_arrival_at: null,
    created_at: now,
  });

  logger.info(`Legacy shipment created: ${shipmentId}`);
  return formatShipment(doc);
};
