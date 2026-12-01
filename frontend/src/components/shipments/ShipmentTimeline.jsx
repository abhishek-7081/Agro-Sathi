import { FileText, MapPin, Truck, CheckCircle, Clock } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

const ShipmentTimeline = ({ timeline, shipmentId }) => {
  const { t } = useTranslation();

  if (!timeline || timeline.length === 0) {
    return (
      <div className="theme-panel p-6 rounded-2xl text-center">
        <p className="theme-subtle text-sm">{t('shipments.no_timeline')}</p>
      </div>
    );
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'created':
        return <FileText className="w-5 h-5" />;
      case 'picked_up':
        return <Truck className="w-5 h-5" />;
      case 'in_transit':
        return <MapPin className="w-5 h-5" />;
      case 'delivered':
        return <CheckCircle className="w-5 h-5" />;
      default:
        return <Clock className="w-5 h-5" />;
    }
  };

  return (
    <div className="agri-card p-6 space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold theme-heading">
          {t('shipments.timeline_title')}
        </h3>
        <p className="text-xs theme-subtle mt-0.5">ID: {shipmentId}</p>
      </div>

      <div className="relative space-y-6">
        <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-primary-500/30" />

        {timeline.map((event, index) => (
          <div key={index} className="relative pl-14">
            <div className="absolute left-0 top-0 w-10 h-10 theme-surface-strong rounded-full flex items-center justify-center theme-brand-text border-2 border-primary-500">
              {getStatusIcon(event.status)}
            </div>

            <div className="theme-panel-muted p-4 rounded-2xl">
              <h4 className="font-semibold theme-heading text-sm">
                {t(`shipments.status_labels.${event.status}`, event.status.replace('_', ' '))}
              </h4>
              <p className="theme-body text-xs sm:text-sm mt-1">{event.description}</p>
              {event.details && <p className="theme-subtle text-xs mt-1.5">{event.details}</p>}

              <div className="text-[11px] theme-subtle mt-2.5">
                {new Date(event.timestamp).toLocaleString()}
              </div>

              {event.location && (
                <div className="mt-2.5 p-2 status-info rounded-xl text-xs">
                  <MapPin className="w-3 h-3 inline mr-1" />
                  Lat: {event.location.latitude?.toFixed(4)}, Lng:{' '}
                  {event.location.longitude?.toFixed(4)}
                  {event.location.address && ` - ${event.location.address}`}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ShipmentTimeline;
