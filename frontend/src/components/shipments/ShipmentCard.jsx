import { Truck, Calendar, Boxes, Phone, Mail, MapPin } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

const ShipmentCard = ({ shipment, onViewDetails, onUpdateStatus }) => {
  const { t } = useTranslation();

  const getStatusClass = (status) => {
    switch (status) {
      case 'created':
        return 'status-warning';
      case 'picked_up':
        return 'status-info';
      case 'in_transit':
        return 'theme-brand-chip';
      case 'delivered':
        return 'status-success';
      default:
        return 'theme-panel-muted theme-subtle';
    }
  };

  return (
    <div className="agri-card p-6 border-l-4 border-l-primary-600">
      <div className="flex justify-between items-start mb-4 gap-2">
        <div>
          <h3 className="font-heading text-lg font-bold theme-heading">{shipment.shipmentId}</h3>
          <p className="text-sm theme-subtle">{shipment.cropType}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusClass(shipment.status)}`}>
          {t(`shipments.status_labels.${shipment.status}`, shipment.status)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Boxes className="w-4 h-4 theme-subtle" />
          <div>
            <p className="text-xs theme-subtle">{t('shipments.quantity')}</p>
            <p className="text-sm font-semibold theme-heading">{shipment.quantity} kg</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 theme-subtle" />
          <div>
            <p className="text-xs theme-subtle">{t('shipments.created_at')}</p>
            <p className="text-sm font-semibold theme-heading">
              {new Date(shipment.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <div className="theme-panel-muted p-3 rounded-xl mb-4 space-y-2">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 theme-brand-text" />
          <div className="flex-1 min-w-0">
            <p className="text-xs theme-subtle">{t('shipments.driver_vehicle')}</p>
            <p className="text-sm font-medium theme-heading truncate">
              {shipment.driverName || t('shipments.not_assigned')} • {shipment.vehicleNumber || 'N/A'}
            </p>
          </div>
        </div>

        {shipment.currentLocation && (
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-red-500" />
            <div className="flex-1 min-w-0">
              <p className="text-xs theme-subtle">{t('shipments.current_location')}</p>
              <p className="text-xs theme-body truncate">
                {shipment.currentLocation.address ||
                  `GPS: ${shipment.currentLocation.latitude?.toFixed(4)}, ${shipment.currentLocation.longitude?.toFixed(4)}`}
              </p>
            </div>
          </div>
        )}
      </div>

      {(shipment.phoneNumber || shipment.email) && (
        <div className="space-y-1 mb-4 text-xs theme-subtle">
          {shipment.phoneNumber && (
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" />
              <span>{shipment.phoneNumber}</span>
            </div>
          )}
          {shipment.email && (
            <div className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>{shipment.email}</span>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onViewDetails(shipment.shipmentId)}
          className="theme-button-secondary flex-1 px-4 py-2 rounded-xl font-semibold text-sm"
        >
          {t('shipments.track')}
        </button>

        {shipment.status !== 'delivered' && (
          <button
            type="button"
            onClick={() => onUpdateStatus(shipment.shipmentId)}
            className="theme-button flex-1 px-4 py-2 rounded-xl font-semibold text-sm"
          >
            {t('shipments.update')}
          </button>
        )}
      </div>

      {shipment.notes && (
        <div className="mt-3 p-2.5 status-warning rounded-xl text-xs">
          <strong>{t('shipments.note')}:</strong> {shipment.notes}
        </div>
      )}
    </div>
  );
};

export default ShipmentCard;
