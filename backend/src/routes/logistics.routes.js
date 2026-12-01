const express = require('express');
const controller = require('../controllers/logistics.controller');
const { verifyToken } = require('../middleware/auth.middleware');

const router = express.Router();

// SSE stream handles its own JWT check (supports ?token=... for browser EventSource)
router.get('/events', controller.streamEvents);

// All remaining logistics marketplace endpoints require authentication
router.use(verifyToken);

// Dashboard stats
router.get('/dashboard', controller.getDashboard);

// Vehicles & Marketplace
router.get('/vehicles/marketplace', controller.getMarketplaceVehicles);
router.get('/vehicles/mine', controller.getMyVehicles);
router.post('/vehicles', controller.createVehicle);
router.put('/vehicles/:vehicleId', controller.updateVehicle);
router.patch('/vehicles/:vehicleId/availability', controller.toggleVehicleAvailability);
router.delete('/vehicles/:vehicleId', controller.deleteVehicle);

// Shipment Requests & Matching
router.get('/requests/mine', controller.getMyShipmentRequests);
router.get('/requests/opportunities', controller.getTransportOpportunities);
router.post('/requests', controller.createShipmentRequest);
router.get('/requests/:requestId', controller.getShipmentRequestById);
router.get('/requests/:requestId/matches', controller.getMatchingVehicles);
router.patch('/requests/:requestId/cancel', controller.cancelShipmentRequest);

// Bookings
router.get('/bookings/mine', controller.getMyBookings);
router.post('/bookings', controller.createBooking);
router.post('/bookings/:bookingId/accept', controller.acceptBooking);
router.post('/bookings/:bookingId/reject', controller.rejectBooking);
router.post('/bookings/:bookingId/cancel', controller.cancelBooking);

// Shipments, Tracking & Messaging
router.get('/shipments', controller.getShipments);
router.get('/shipments/:shipmentId', controller.getShipmentDetails);
router.patch('/shipments/:shipmentId/status', controller.updateShipmentStatus);
router.post('/shipments/:shipmentId/cancel', controller.cancelShipment);
router.patch('/shipments/:shipmentId/location', controller.updateLocation);
router.get('/shipments/:shipmentId/messages', controller.getMessages);
router.post('/shipments/:shipmentId/messages', controller.sendMessage);

// Notifications
router.get('/notifications', controller.getNotifications);
router.patch('/notifications/read', controller.markNotificationsRead);

module.exports = router;
