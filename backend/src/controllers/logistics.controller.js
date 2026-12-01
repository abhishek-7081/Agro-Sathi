const jwt = require('jsonwebtoken');
const logisticsService = require('../services/logistics.service');
const events = require('../services/logistics.events');
const {
  vehicleSchema,
  vehicleUpdateSchema,
  shipmentRequestSchema,
  bookingCreateSchema,
  bookingAcceptSchema,
  bookingRejectSchema,
  shipmentStatusSchema,
  locationUpdateSchema,
  messageSchema,
} = require('../validations/logistics.validation');
const { SHIPMENT_STATUS } = require('../models/logistics.model');

function validate(schema, payload) {
  const { error, value } = schema.validate(payload, { abortEarly: false, stripUnknown: true });
  if (error) {
    const err = new Error(error.details.map((d) => d.message).join('; '));
    err.statusCode = 400;
    throw err;
  }
  return value;
}

exports.getDashboard = async (req, res, next) => {
  try {
    const stats = await logisticsService.getDashboardStats(req.user.userId);
    res.json({ stats });
  } catch (error) {
    next(error);
  }
};

exports.streamEvents = async (req, res) => {
  const token =
    req.query.token ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null);

  if (!token) {
    return res.status(401).json({ message: 'No token provided for event stream' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\n`);
  res.write(`data: ${JSON.stringify({ userId: decoded.userId, timestamp: new Date().toISOString() })}\n\n`);

  const unsubscribe = events.addSubscriber(decoded.userId, res);
  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
      unsubscribe();
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
};

// ---------------- VEHICLES ----------------

exports.getMarketplaceVehicles = async (req, res, next) => {
  try {
    const vehicles = await logisticsService.searchMarketplaceVehicles(req.user.userId, req.query);
    res.json({ vehicles, count: vehicles.length });
  } catch (error) {
    next(error);
  }
};

exports.getMyVehicles = async (req, res, next) => {
  try {
    const vehicles = await logisticsService.getMyVehicles(req.user.userId);
    res.json({ vehicles, count: vehicles.length });
  } catch (error) {
    next(error);
  }
};

exports.createVehicle = async (req, res, next) => {
  try {
    const payload = validate(vehicleSchema, req.body);
    const vehicle = await logisticsService.createVehicle(req.user.userId, payload);
    res.status(201).json({ message: 'Vehicle registered successfully', vehicle });
  } catch (error) {
    next(error);
  }
};

exports.updateVehicle = async (req, res, next) => {
  try {
    const payload = validate(vehicleUpdateSchema, req.body);
    const vehicle = await logisticsService.updateVehicle(
      req.user.userId,
      req.params.vehicleId,
      payload
    );
    res.json({ message: 'Vehicle updated successfully', vehicle });
  } catch (error) {
    next(error);
  }
};

exports.toggleVehicleAvailability = async (req, res, next) => {
  try {
    if (typeof req.body.isListed !== 'boolean') {
      return res.status(400).json({ message: 'isListed boolean is required' });
    }
    const vehicle = await logisticsService.toggleVehicleAvailability(
      req.user.userId,
      req.params.vehicleId,
      req.body.isListed
    );
    res.json({ message: 'Vehicle availability updated', vehicle });
  } catch (error) {
    next(error);
  }
};

exports.deleteVehicle = async (req, res, next) => {
  try {
    const result = await logisticsService.deleteVehicle(req.user.userId, req.params.vehicleId);
    res.json({ message: 'Vehicle deleted successfully', ...result });
  } catch (error) {
    next(error);
  }
};

// ---------------- SHIPMENT REQUESTS ----------------

exports.createShipmentRequest = async (req, res, next) => {
  try {
    const payload = validate(shipmentRequestSchema, req.body);
    const result = await logisticsService.createShipmentRequest(req.user.userId, payload);
    res.status(201).json({
      message: 'Shipment request created successfully',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyShipmentRequests = async (req, res, next) => {
  try {
    const requests = await logisticsService.getMyShipmentRequests(req.user.userId);
    res.json({ requests, count: requests.length });
  } catch (error) {
    next(error);
  }
};

exports.getTransportOpportunities = async (req, res, next) => {
  try {
    const opportunities = await logisticsService.getTransportOpportunities(req.user.userId);
    res.json({ opportunities, count: opportunities.length });
  } catch (error) {
    next(error);
  }
};

exports.getShipmentRequestById = async (req, res, next) => {
  try {
    const result = await logisticsService.getShipmentRequestById(
      req.user.userId,
      req.params.requestId
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.getMatchingVehicles = async (req, res, next) => {
  try {
    const vehicles = await logisticsService.findMatchingVehiclesForRequest(
      req.params.requestId,
      req.user.userId
    );
    res.json({ vehicles, count: vehicles.length });
  } catch (error) {
    next(error);
  }
};

exports.cancelShipmentRequest = async (req, res, next) => {
  try {
    const request = await logisticsService.cancelShipmentRequest(
      req.user.userId,
      req.params.requestId
    );
    res.json({ message: 'Shipment request cancelled', request });
  } catch (error) {
    next(error);
  }
};

// ---------------- BOOKINGS ----------------

exports.createBooking = async (req, res, next) => {
  try {
    const payload = validate(bookingCreateSchema, req.body);
    const booking = await logisticsService.createBooking(req.user.userId, payload);
    res.status(201).json({ message: 'Booking request sent to vehicle owner', booking });
  } catch (error) {
    next(error);
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const bookings = await logisticsService.getMyBookings(req.user.userId, req.query.role || 'all');
    res.json({ bookings, count: bookings.length });
  } catch (error) {
    next(error);
  }
};

exports.acceptBooking = async (req, res, next) => {
  try {
    const payload = validate(bookingAcceptSchema, req.body || {});
    const result = await logisticsService.acceptBooking(
      req.user.userId,
      req.params.bookingId,
      payload
    );
    res.json({ message: 'Booking accepted and shipment confirmed', ...result });
  } catch (error) {
    next(error);
  }
};

exports.rejectBooking = async (req, res, next) => {
  try {
    const payload = validate(bookingRejectSchema, req.body || {});
    const booking = await logisticsService.rejectBooking(
      req.user.userId,
      req.params.bookingId,
      payload
    );
    res.json({ message: 'Booking rejected', booking });
  } catch (error) {
    next(error);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await logisticsService.cancelBooking(req.user.userId, req.params.bookingId);
    res.json({ message: 'Booking cancelled', booking });
  } catch (error) {
    next(error);
  }
};

// ---------------- SHIPMENTS & TRACKING ----------------

exports.getShipments = async (req, res, next) => {
  try {
    const shipments = await logisticsService.getUserShipments(
      req.user.userId,
      req.query,
      Boolean(req.user.isAdmin)
    );
    res.json({ shipments, count: shipments.length });
  } catch (error) {
    next(error);
  }
};

exports.getShipmentDetails = async (req, res, next) => {
  try {
    const details = await logisticsService.getShipmentDetails(
      req.user.userId,
      req.params.shipmentId,
      Boolean(req.user.isAdmin)
    );
    res.json(details);
  } catch (error) {
    next(error);
  }
};

exports.updateShipmentStatus = async (req, res, next) => {
  try {
    const payload = validate(shipmentStatusSchema, req.body);
    const shipment = await logisticsService.updateShipmentStatus(
      req.user.userId,
      req.params.shipmentId,
      payload,
      Boolean(req.user.isAdmin)
    );
    res.json({ message: 'Shipment status updated successfully', shipment });
  } catch (error) {
    next(error);
  }
};

exports.cancelShipment = async (req, res, next) => {
  try {
    const shipment = await logisticsService.updateShipmentStatus(
      req.user.userId,
      req.params.shipmentId,
      { status: SHIPMENT_STATUS.CANCELLED, notes: req.body?.reason || 'Cancelled by user' },
      Boolean(req.user.isAdmin)
    );
    res.json({ message: 'Shipment cancelled successfully', shipment });
  } catch (error) {
    next(error);
  }
};

exports.updateLocation = async (req, res, next) => {
  try {
    const payload = validate(locationUpdateSchema, req.body);
    const shipment = await logisticsService.updateShipmentLocation(
      req.user.userId,
      req.params.shipmentId,
      payload,
      Boolean(req.user.isAdmin)
    );
    res.json({ message: 'Location updated successfully', shipment });
  } catch (error) {
    next(error);
  }
};

exports.getMessages = async (req, res, next) => {
  try {
    const messages = await logisticsService.getShipmentMessages(
      req.user.userId,
      req.params.shipmentId,
      Boolean(req.user.isAdmin)
    );
    res.json({ messages });
  } catch (error) {
    next(error);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const payload = validate(messageSchema, req.body);
    const msg = await logisticsService.sendShipmentMessage(
      req.user.userId,
      req.params.shipmentId,
      payload.message,
      Boolean(req.user.isAdmin)
    );
    res.status(201).json({ message: 'Message sent', data: msg });
  } catch (error) {
    next(error);
  }
};

// ---------------- NOTIFICATIONS ----------------

exports.getNotifications = async (req, res, next) => {
  try {
    const result = await logisticsService.getNotifications(req.user.userId);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.markNotificationsRead = async (req, res, next) => {
  try {
    const result = await logisticsService.markNotificationsRead(
      req.user.userId,
      req.body?.notificationId || null
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};
