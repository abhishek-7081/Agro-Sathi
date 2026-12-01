const logisticsService = require('../services/logistics.service');
const { shipmentStatusSchema, locationUpdateSchema } = require('../validations/logistics.validation');
const { SHIPMENT_STATUS } = require('../models/logistics.model');

/**
 * Backward-compatible Shipment Controller (/api/v1/shipments)
 * Delegates to the rebuilt logisticsService so legacy routes never crash.
 */

exports.createShipment = async (req, res, next) => {
  try {
    const { cropType, quantity, driverName, vehicleNumber } = req.body;
    if (!cropType || !quantity || !driverName || !vehicleNumber) {
      return res.status(400).json({
        message: 'Missing required fields: cropType, quantity, driverName, vehicleNumber',
      });
    }
    const shipment = await logisticsService.createLegacyShipment(req.user.userId, req.body);
    return res.status(201).json({
      message: 'Shipment created successfully',
      shipment,
    });
  } catch (error) {
    next(error);
  }
};

exports.getShipmentById = async (req, res, next) => {
  try {
    const details = await logisticsService.getShipmentDetails(
      req.user.userId,
      req.params.shipmentId,
      Boolean(req.user.isAdmin)
    );
    return res.json({
      message: 'Shipment retrieved successfully',
      shipment: {
        ...details.shipment,
        timeline: details.timeline,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllShipments = async (req, res, next) => {
  try {
    const shipments = await logisticsService.getUserShipments(
      req.user.userId,
      req.query,
      Boolean(req.user.isAdmin)
    );
    return res.json({
      message: 'Shipments retrieved successfully',
      shipments,
      pagination: {
        total: shipments.length,
        limit: parseInt(req.query.limit || 50, 10),
        offset: parseInt(req.query.offset || 0, 10),
        hasMore: false,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateShipmentStatus = async (req, res, next) => {
  try {
    // Map legacy status strings if received
    const legacyMap = {
      picked_up: SHIPMENT_STATUS.GOODS_PICKED_UP,
      in_transit: SHIPMENT_STATUS.IN_TRANSIT,
      delivered: SHIPMENT_STATUS.DELIVERED,
    };
    const mappedStatus = legacyMap[req.body.status] || req.body.status;
    const { error, value } = shipmentStatusSchema.validate(
      { ...req.body, status: mappedStatus },
      { stripUnknown: true }
    );
    if (error) return res.status(400).json({ message: error.details[0].message });

    const shipment = await logisticsService.updateShipmentStatus(
      req.user.userId,
      req.params.shipmentId,
      value,
      Boolean(req.user.isAdmin)
    );
    return res.json({
      message: 'Shipment status updated successfully',
      shipment,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateTransportDetails = async (req, res, next) => {
  return res.status(400).json({
    message: 'Transport details are managed through vehicle assignment and booking confirmation',
  });
};

exports.updateLocation = async (req, res, next) => {
  try {
    const { error, value } = locationUpdateSchema.validate(req.body, { stripUnknown: true });
    if (error) return res.status(400).json({ message: error.details[0].message });

    const shipment = await logisticsService.updateShipmentLocation(
      req.user.userId,
      req.params.shipmentId,
      value,
      Boolean(req.user.isAdmin)
    );
    return res.json({
      message: 'Location updated successfully',
      shipment,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteShipment = async (req, res, next) => {
  try {
    const shipment = await logisticsService.updateShipmentStatus(
      req.user.userId,
      req.params.shipmentId,
      { status: SHIPMENT_STATUS.CANCELLED, notes: 'Cancelled by user' },
      Boolean(req.user.isAdmin)
    );
    return res.json({
      message: 'Shipment cancelled successfully',
      shipmentId: shipment.shipmentId,
    });
  } catch (error) {
    next(error);
  }
};

exports.getShipmentHistory = async (req, res, next) => {
  try {
    const details = await logisticsService.getShipmentDetails(
      req.user.userId,
      req.params.shipmentId,
      Boolean(req.user.isAdmin)
    );
    return res.json({
      message: 'Shipment history retrieved successfully',
      shipmentId: req.params.shipmentId,
      timeline: details.timeline,
    });
  } catch (error) {
    next(error);
  }
};
