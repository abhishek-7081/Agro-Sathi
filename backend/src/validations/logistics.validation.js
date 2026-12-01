const Joi = require('joi');
const {
  VEHICLE_TYPE_VALUES,
  PRICING_MODELS,
  SHIPMENT_STATUS,
} = require('../models/logistics.model');

const locationSchema = Joi.object({
  address: Joi.string().trim().min(2).max(300).required(),
  city: Joi.string().trim().max(120).allow('', null),
  district: Joi.string().trim().max(120).allow('', null),
  state: Joi.string().trim().max(120).allow('', null),
  latitude: Joi.number().min(-90).max(90).allow('', null),
  longitude: Joi.number().min(-180).max(180).allow('', null),
});

exports.vehicleSchema = Joi.object({
  vehicleType: Joi.string()
    .valid(...VEHICLE_TYPE_VALUES)
    .required(),
  vehicleName: Joi.string().trim().max(100).allow('', null),
  registrationNumber: Joi.string().trim().min(4).max(30).required(),
  loadCapacityKg: Joi.number().positive().max(200000).required(),
  dimensions: Joi.string().trim().max(120).allow('', null),
  ownershipType: Joi.string().valid('owned', 'leased', 'fleet').default('owned'),
  ownershipDetails: Joi.string().trim().max(250).allow('', null),
  driverName: Joi.string().trim().min(2).max(100).required(),
  driverPhone: Joi.string().trim().min(7).max(20).required(),
  operatingLocation: locationSchema.required(),
  serviceAreas: Joi.array().items(Joi.string().trim().max(120)).default([]),
  pricingModel: Joi.string()
    .valid(PRICING_MODELS.PER_KM, PRICING_MODELS.FIXED, PRICING_MODELS.NEGOTIABLE)
    .required(),
  baseRate: Joi.number().min(0).max(1000000).default(0),
  ratePerKm: Joi.number().min(0).max(50000).default(0),
  minCharge: Joi.number().min(0).max(1000000).default(0),
  images: Joi.array().items(Joi.string().max(500000)).max(4).default([]),
  isListed: Joi.boolean().default(true),
}).custom((value, helpers) => {
  if (value.pricingModel === PRICING_MODELS.PER_KM && (!value.ratePerKm || value.ratePerKm <= 0)) {
    return helpers.message('ratePerKm must be greater than 0 for per_km pricing');
  }
  if (value.pricingModel === PRICING_MODELS.FIXED && (!value.baseRate || value.baseRate <= 0)) {
    return helpers.message('baseRate must be greater than 0 for fixed pricing');
  }
  return value;
});

exports.vehicleUpdateSchema = Joi.object({
  vehicleType: Joi.string().valid(...VEHICLE_TYPE_VALUES),
  vehicleName: Joi.string().trim().max(100).allow('', null),
  registrationNumber: Joi.string().trim().min(4).max(30),
  loadCapacityKg: Joi.number().positive().max(200000),
  dimensions: Joi.string().trim().max(120).allow('', null),
  ownershipType: Joi.string().valid('owned', 'leased', 'fleet'),
  ownershipDetails: Joi.string().trim().max(250).allow('', null),
  driverName: Joi.string().trim().min(2).max(100),
  driverPhone: Joi.string().trim().min(7).max(20),
  operatingLocation: locationSchema,
  serviceAreas: Joi.array().items(Joi.string().trim().max(120)),
  pricingModel: Joi.string().valid(
    PRICING_MODELS.PER_KM,
    PRICING_MODELS.FIXED,
    PRICING_MODELS.NEGOTIABLE
  ),
  baseRate: Joi.number().min(0).max(1000000),
  ratePerKm: Joi.number().min(0).max(50000),
  minCharge: Joi.number().min(0).max(1000000),
  images: Joi.array().items(Joi.string().max(500000)).max(4),
  isListed: Joi.boolean(),
}).min(1);

exports.shipmentRequestSchema = Joi.object({
  cropName: Joi.string().trim().min(2).max(100).required(),
  productCategory: Joi.string().trim().max(60).default('Grains'),
  quantity: Joi.number().positive().max(1000000).required(),
  quantityUnit: Joi.string().valid('kg', 'quintal', 'tonnes', 'bags', 'crates').default('kg'),
  weightKg: Joi.number().positive().max(500000).required(),
  requiredVehicleType: Joi.string()
    .valid('any', ...VEHICLE_TYPE_VALUES)
    .default('any'),
  pickupLocation: locationSchema.required(),
  deliveryLocation: locationSchema.required(),
  estimatedDistanceKm: Joi.number().positive().max(10000).allow(null, ''),
  preferredPickupDate: Joi.string().trim().min(8).max(30).required(),
  preferredPickupTime: Joi.string().trim().max(30).allow('', null),
  instructions: Joi.string().trim().max(1000).allow('', null),
});

exports.bookingCreateSchema = Joi.object({
  requestId: Joi.string().trim().required(),
  vehicleId: Joi.string().trim().required(),
  farmerNotes: Joi.string().trim().max(500).allow('', null),
});

exports.bookingAcceptSchema = Joi.object({
  providerNotes: Joi.string().trim().max(500).allow('', null),
  estimatedArrivalAt: Joi.string().trim().max(60).allow('', null),
});

exports.bookingRejectSchema = Joi.object({
  rejectionReason: Joi.string().trim().max(500).allow('', null),
});

exports.shipmentStatusSchema = Joi.object({
  status: Joi.string()
    .valid(
      SHIPMENT_STATUS.REQUEST_ACCEPTED,
      SHIPMENT_STATUS.VEHICLE_ASSIGNED,
      SHIPMENT_STATUS.PICKUP_IN_PROGRESS,
      SHIPMENT_STATUS.GOODS_PICKED_UP,
      SHIPMENT_STATUS.IN_TRANSIT,
      SHIPMENT_STATUS.REACHED_DESTINATION,
      SHIPMENT_STATUS.DELIVERED,
      SHIPMENT_STATUS.CANCELLED
    )
    .required(),
  notes: Joi.string().trim().max(500).allow('', null),
  estimatedArrivalAt: Joi.string().trim().max(60).allow('', null),
  location: Joi.object({
    latitude: Joi.number().min(-90).max(90).allow('', null),
    longitude: Joi.number().min(-180).max(180).allow('', null),
    address: Joi.string().trim().max(300).allow('', null),
  }).allow(null),
});

exports.locationUpdateSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  address: Joi.string().trim().max(300).allow('', null),
  estimatedArrivalAt: Joi.string().trim().max(60).allow('', null),
  notes: Joi.string().trim().max(300).allow('', null),
});

exports.messageSchema = Joi.object({
  message: Joi.string().trim().min(1).max(1000).required(),
});
