// Shipment Model - aligned with Logistics & Shipment Marketplace schema
const logisticsModel = require('./logistics.model');

module.exports = {
  SHIPMENT_STATUS: logisticsModel.SHIPMENT_STATUS,
  SHIPMENT_STATUS_LABELS: logisticsModel.SHIPMENT_STATUS_LABELS,
  SHIPMENT_ID_PREFIX: 'AGRI',
};
