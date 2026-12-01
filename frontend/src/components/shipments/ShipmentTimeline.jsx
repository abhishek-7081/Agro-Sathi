import {
  FileText,
  CheckCircle,
  Truck,
  Navigation,
  PackageCheck,
  MapPin,
  Flag,
  XCircle,
  Clock,
} from 'lucide-react';
import { formatStatusLabel } from '../../services/logistics.service';

const ShipmentTimeline = ({ timeline = [], shipmentId }) => {
  if (!timeline || timeline.length === 0) {
    return (
      <div className="theme-panel p-6 rounded-2xl text-center">
        <p className="theme-subtle text-sm">No tracking events recorded yet.</p>
      </div>
    );
  }

  const getStatusIcon = (status, eventType) => {
    if (eventType === 'location_update') return <MapPin className="w-4 h-4" />;
    switch (status) {
      case 'request_created':
        return <FileText className="w-4 h-4" />;
      case 'request_accepted':
        return <CheckCircle className="w-4 h-4" />;
      case 'vehicle_assigned':
        return <Truck className="w-4 h-4" />;
      case 'pickup_in_progress':
        return <Navigation className="w-4 h-4" />;
      case 'goods_picked_up':
        return <PackageCheck className="w-4 h-4" />;
      case 'in_transit':
        return <Truck className="w-4 h-4" />;
      case 'reached_destination':
        return <Flag className="w-4 h-4" />;
      case 'delivered':
        return <CheckCircle className="w-4 h-4" />;
      case 'cancelled':
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="agri-card p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-lg font-bold theme-heading">Tracking & Audit History</h3>
          <p className="text-xs theme-subtle mt-0.5">Shipment ID: {shipmentId}</p>
        </div>
        <span className="text-xs font-semibold theme-brand-chip px-2.5 py-1 rounded-full">
          {timeline.length} {timeline.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      <div className="relative space-y-4">
        <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-primary-500/25" />

        {[...timeline].reverse().map((event, index) => (
          <div key={event.id || index} className="relative pl-12">
            <div
              className={`absolute left-0 top-0.5 w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                event.status === 'cancelled'
                  ? 'status-danger border-red-500'
                  : 'theme-surface-strong theme-brand-text border-primary-500'
              }`}
            >
              {getStatusIcon(event.status, event.eventType)}
            </div>

            <div className="theme-panel-muted p-3.5 rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-semibold theme-heading text-sm">
                  {event.eventType === 'location_update'
                    ? 'GPS Location Update'
                    : event.statusLabel || formatStatusLabel(event.status)}
                </h4>
                <span className="text-[11px] theme-subtle">
                  {event.createdAt ? new Date(event.createdAt).toLocaleString() : '—'}
                </span>
              </div>

              {event.notes && <p className="theme-body text-xs sm:text-sm mt-1">{event.notes}</p>}

              {event.location && (event.location.address || event.location.latitude) && (
                <div className="mt-2 p-2 status-info rounded-xl text-xs flex flex-wrap items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{event.location.address || 'Coordinate Ping'}</span>
                  {Number.isFinite(Number(event.location.latitude)) &&
                    Number.isFinite(Number(event.location.longitude)) &&
                    event.location.latitude !== '' && (
                      <span className="font-mono opacity-80">
                        ({Number(event.location.latitude).toFixed(4)},{' '}
                        {Number(event.location.longitude).toFixed(4)})
                      </span>
                    )}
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
