import { useMemo } from 'react';
import { GoogleMap, Marker, Polyline, useLoadScript } from '@react-google-maps/api';
import { MapPin, Navigation, Clock, AlertCircle } from 'lucide-react';

const libraries = ['places'];

function toLatLng(loc) {
  if (!loc) return null;
  const lat = Number(loc.latitude);
  const lng = Number(loc.longitude);
  if (
    loc.latitude === '' ||
    loc.longitude === '' ||
    loc.latitude === null ||
    loc.longitude === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    (lat === 0 && lng === 0)
  ) {
    return null;
  }
  return { lat, lng };
}

export default function ShipmentTrackingMap({ shipment }) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: apiKey || '',
    libraries,
  });

  const pickupPos = useMemo(() => toLatLng(shipment?.pickupLocation), [shipment]);
  const deliveryPos = useMemo(() => toLatLng(shipment?.deliveryLocation), [shipment]);
  const currentPos = useMemo(() => toLatLng(shipment?.currentLocation), [shipment]);

  const mapCenter = currentPos || pickupPos || deliveryPos;
  const pathPoints = [pickupPos, currentPos, deliveryPos].filter(Boolean);

  return (
    <div className="agri-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 theme-brand-text" />
          <h3 className="font-heading text-lg font-bold theme-heading">Route & Live Location</h3>
        </div>
        {shipment?.lastLocationUpdateAt && (
          <span className="text-xs theme-subtle flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Last ping: {new Date(shipment.lastLocationUpdateAt).toLocaleString()}
          </span>
        )}
      </div>

      {/* Location summary strip (always honest from DB) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="theme-panel-muted p-3 rounded-xl">
          <p className="theme-subtle font-semibold uppercase tracking-wider text-[10px]">Pickup</p>
          <p className="theme-heading font-semibold mt-1">
            {shipment?.pickupLocation?.address || 'Not specified'}
          </p>
          {pickupPos && (
            <p className="font-mono theme-subtle mt-0.5">
              {pickupPos.lat.toFixed(4)}, {pickupPos.lng.toFixed(4)}
            </p>
          )}
        </div>

        <div className="theme-panel-muted p-3 rounded-xl">
          <p className="theme-subtle font-semibold uppercase tracking-wider text-[10px]">
            Current Vehicle Location
          </p>
          <p className="theme-heading font-semibold mt-1">
            {shipment?.currentLocation?.address || 'Awaiting live GPS ping from driver'}
          </p>
          {currentPos ? (
            <p className="font-mono theme-brand-text mt-0.5">
              {currentPos.lat.toFixed(4)}, {currentPos.lng.toFixed(4)}
            </p>
          ) : (
            <p className="theme-subtle mt-0.5">No live GPS coordinates yet</p>
          )}
        </div>

        <div className="theme-panel-muted p-3 rounded-xl">
          <p className="theme-subtle font-semibold uppercase tracking-wider text-[10px]">
            Destination
          </p>
          <p className="theme-heading font-semibold mt-1">
            {shipment?.deliveryLocation?.address || 'Not specified'}
          </p>
          {deliveryPos && (
            <p className="font-mono theme-subtle mt-0.5">
              {deliveryPos.lat.toFixed(4)}, {deliveryPos.lng.toFixed(4)}
            </p>
          )}
        </div>
      </div>

      {/* Map canvas */}
      {!mapCenter ? (
        <div className="theme-panel-muted rounded-2xl p-6 text-center space-y-2">
          <MapPin className="w-7 h-7 theme-subtle mx-auto opacity-70" />
          <p className="text-sm font-semibold theme-heading">
            Map coordinates not available yet
          </p>
          <p className="text-xs theme-subtle max-w-md mx-auto">
            Select addresses via location search or have the transport provider share their live
            GPS location to visualize the route on the map.
          </p>
        </div>
      ) : !apiKey || loadError ? (
        <div className="theme-panel-muted rounded-2xl p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="text-xs theme-body space-y-1">
            <p className="font-semibold theme-heading">Interactive Google Map unavailable</p>
            <p className="theme-subtle">
              Ensure <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> is valid. Real
              coordinates above remain active and updated.
            </p>
          </div>
        </div>
      ) : !isLoaded ? (
        <div className="h-64 rounded-2xl theme-panel-muted flex items-center justify-center text-sm theme-subtle">
          Loading map...
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden border theme-border h-72 w-full">
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            center={mapCenter}
            zoom={currentPos ? 10 : 7}
            options={{
              streetViewControl: false,
              mapTypeControl: false,
            }}
          >
            {pickupPos && <Marker position={pickupPos} label="P" title="Pickup Location" />}
            {currentPos && <Marker position={currentPos} label="V" title="Current Vehicle Location" />}
            {deliveryPos && <Marker position={deliveryPos} label="D" title="Delivery Destination" />}
            {pathPoints.length >= 2 && (
              <Polyline
                path={pathPoints}
                options={{
                  strokeColor: '#15803d',
                  strokeOpacity: 0.85,
                  strokeWeight: 4,
                }}
              />
            )}
          </GoogleMap>
        </div>
      )}
    </div>
  );
}
