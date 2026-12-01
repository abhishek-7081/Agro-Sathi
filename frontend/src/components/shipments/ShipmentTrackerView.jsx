import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Truck,
  Phone,
  MapPin,
  Navigation,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Send,
  Loader2,
  AlertCircle,
  Clock,
  IndianRupee,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../ui/button';
import ShipmentTrackingMap from './ShipmentTrackingMap';
import ShipmentTimeline from './ShipmentTimeline';
import {
  SHIPMENT_STATUS_STEPS,
  NEXT_PROVIDER_STATUS,
  STATUS_BADGE_CLASSES,
  VEHICLE_TYPE_LABELS,
  formatStatusLabel,
  formatCurrencyINR,
  formatWeight,
  getShipmentDetails,
  updateShipmentStatus,
  cancelShipment,
  updateShipmentLocation,
  sendShipmentMessage,
} from '../../services/logistics.service';

export default function ShipmentTrackerView({
  shipmentId,
  currentUserId,
  refreshSignal,
  onUpdated,
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Status update notes / ETA
  const [statusNotes, setStatusNotes] = useState('');
  const [etaInput, setEtaInput] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // GPS update form
  const [showGpsForm, setShowGpsForm] = useState(false);
  const [gpsForm, setGpsForm] = useState({ latitude: '', longitude: '', address: '', notes: '' });
  const [updatingGps, setUpdatingGps] = useState(false);

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const chatEndRef = useRef(null);

  const loadDetails = useCallback(async () => {
    if (!shipmentId) return;
    try {
      setLoading(true);
      setError('');
      const data = await getShipmentDetails(shipmentId);
      setDetails(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shipment tracking details');
    } finally {
      setLoading(false);
    }
  }, [shipmentId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails, refreshSignal]);

  // Fallback polling every 15s for active shipments
  useEffect(() => {
    if (!shipmentId || !details?.shipment) return;
    const st = details.shipment.status;
    if (st === 'delivered' || st === 'cancelled') return;
    const timer = setInterval(loadDetails, 15000);
    return () => clearInterval(timer);
  }, [shipmentId, details?.shipment?.status, loadDetails]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [details?.messages?.length]);

  if (!shipmentId) {
    return (
      <div className="agri-card p-10 text-center space-y-2">
        <Truck className="w-10 h-10 theme-subtle mx-auto opacity-60" />
        <h3 className="font-heading text-lg font-bold theme-heading">Select a shipment to track</h3>
        <p className="text-sm theme-subtle">
          Choose any shipment from Active Shipments or Shipment History to view live tracking,
          route map, and messages.
        </p>
      </div>
    );
  }

  if (loading && !details) {
    return (
      <div className="agri-card p-12 text-center">
        <Loader2 className="w-8 h-8 animate-spin theme-brand-text mx-auto mb-2" />
        <p className="text-sm theme-subtle">Loading live tracking for {shipmentId}...</p>
      </div>
    );
  }

  const shipment = details?.shipment;
  if (!shipment) {
    return (
      <div className="status-danger rounded-2xl p-6 text-sm">
        {error || 'Shipment details could not be loaded.'}
      </div>
    );
  }

  const isProvider = shipment.providerId === currentUserId;
  const isFarmer = shipment.farmerId === currentUserId;
  const isTerminal = shipment.status === 'delivered' || shipment.status === 'cancelled';
  const nextStep = NEXT_PROVIDER_STATUS[shipment.status];
  const canCancel =
    !isTerminal &&
    ['request_created', 'request_accepted', 'vehicle_assigned', 'pickup_in_progress'].includes(
      shipment.status
    );

  const currentStepIdx = SHIPMENT_STATUS_STEPS.findIndex((s) => s.key === shipment.status);

  const handleAdvanceStatus = async () => {
    if (!nextStep) return;
    try {
      setUpdatingStatus(true);
      setError('');
      await updateShipmentStatus(shipment.shipmentId, {
        status: nextStep.next,
        notes: statusNotes.trim(),
        estimatedArrivalAt: etaInput.trim() || undefined,
      });
      setStatusNotes('');
      setEtaInput('');
      setSuccess(`Shipment status updated to ${formatStatusLabel(nextStep.next)}.`);
      await loadDetails();
      onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update shipment status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCancel = async () => {
    const reason = window.prompt('Enter reason for cancelling this shipment:');
    if (reason === null) return;
    try {
      setUpdatingStatus(true);
      setError('');
      await cancelShipment(shipment.shipmentId, reason || 'Cancelled by user');
      setSuccess('Shipment cancelled and vehicle availability restored.');
      await loadDetails();
      onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel shipment');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleShareBrowserGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setUpdatingGps(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await updateShipmentLocation(shipment.shipmentId, {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            address: gpsForm.address.trim() || 'Live Driver GPS Position',
            notes: 'Driver shared live GPS location',
          });
          setSuccess('Live GPS location updated!');
          await loadDetails();
          onUpdated?.();
        } catch (err) {
          setError(err.response?.data?.message || 'Failed to save GPS location');
        } finally {
          setUpdatingGps(false);
        }
      },
      (geoErr) => {
        setUpdatingGps(false);
        setError(`Could not read GPS: ${geoErr.message}. You can enter coordinates manually.`);
        setShowGpsForm(true);
      }
    );
  };

  const handleManualGpsSubmit = async (e) => {
    e.preventDefault();
    try {
      setUpdatingGps(true);
      setError('');
      await updateShipmentLocation(shipment.shipmentId, {
        latitude: Number(gpsForm.latitude),
        longitude: Number(gpsForm.longitude),
        address: gpsForm.address.trim(),
        notes: gpsForm.notes.trim(),
      });
      setShowGpsForm(false);
      setSuccess('Vehicle location updated!');
      await loadDetails();
      onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid location coordinates');
    } finally {
      setUpdatingGps(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    try {
      setSendingMsg(true);
      await sendShipmentMessage(shipment.shipmentId, chatInput.trim());
      setChatInput('');
      await loadDetails();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="status-danger rounded-2xl p-4 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="status-success rounded-2xl p-4 text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
          <button type="button" onClick={() => setSuccess('')} className="text-xs font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Shipment Header & 9-Status Progress Stepper */}
      <div className="agri-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-heading text-2xl font-bold theme-heading">
                {shipment.shipmentId}
              </h2>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  STATUS_BADGE_CLASSES[shipment.status] || 'theme-panel-muted'
                }`}
              >
                {shipment.statusLabel || formatStatusLabel(shipment.status)}
              </span>
            </div>
            <p className="text-sm theme-subtle mt-1">
              {shipment.cropType} • {shipment.quantity} {shipment.quantityUnit} (
              {formatWeight(shipment.weightKg)})
              {shipment.agreedPrice != null && (
                <span className="ml-2 font-semibold theme-brand-text">
                  • Agreed Price: {formatCurrencyINR(shipment.agreedPrice)}
                </span>
              )}
            </p>
          </div>

          <div className="text-right text-xs theme-subtle space-y-1">
            {shipment.estimatedArrivalAt && (
              <p className="font-semibold theme-heading flex items-center justify-end gap-1">
                <Clock className="w-3.5 h-3.5 theme-brand-text" />
                ETA: {shipment.estimatedArrivalAt}
              </p>
            )}
            <p>Created: {shipment.createdAt ? new Date(shipment.createdAt).toLocaleString() : '—'}</p>
          </div>
        </div>

        {/* Visual Stepper */}
        {shipment.status === 'cancelled' ? (
          <div className="status-danger rounded-2xl p-4 flex items-center gap-3 text-sm">
            <XCircle className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-bold">Shipment Cancelled</p>
              {shipment.cancellationReason && (
                <p className="text-xs mt-0.5">Reason: {shipment.cancellationReason}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="flex items-center justify-between min-w-[680px] gap-1">
              {SHIPMENT_STATUS_STEPS.map((step, idx) => {
                const isCompleted = currentStepIdx > idx || shipment.status === 'delivered';
                const isCurrent = currentStepIdx === idx && shipment.status !== 'delivered';
                return (
                  <div key={step.key} className="flex-1 flex flex-col items-center text-center relative">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 z-10 ${
                        isCompleted
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : isCurrent
                          ? 'theme-button border-primary-600 text-white ring-4 ring-primary-500/20'
                          : 'theme-surface-strong theme-subtle border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {isCompleted ? '✓' : idx + 1}
                    </div>
                    <p
                      className={`text-[11px] mt-1.5 font-semibold leading-tight px-1 ${
                        isCompleted || isCurrent ? 'theme-heading' : 'theme-subtle'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Provider Progress Controls & Cancellation */}
        {!isTerminal && (
          <div className="theme-panel-muted p-4 rounded-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {isProvider && nextStep && (
                  <>
                    <input
                      type="text"
                      value={statusNotes}
                      onChange={(e) => setStatusNotes(e.target.value)}
                      placeholder="Progress note (optional)"
                      className="theme-input text-xs w-56"
                    />
                    <input
                      type="text"
                      value={etaInput}
                      onChange={(e) => setEtaInput(e.target.value)}
                      placeholder="ETA (e.g. Today 5:30 PM)"
                      className="theme-input text-xs w-44"
                    />
                    <Button
                      size="sm"
                      disabled={updatingStatus}
                      onClick={handleAdvanceStatus}
                    >
                      {updatingStatus ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ArrowRight className="w-4 h-4" />
                      )}
                      <span>{nextStep.label}</span>
                    </Button>
                  </>
                )}

                {isProvider && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingGps}
                      onClick={handleShareBrowserGps}
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{updatingGps ? 'Updating GPS...' : 'Share Live GPS'}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowGpsForm((v) => !v)}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Enter Location</span>
                    </Button>
                  </>
                )}
              </div>

              {canCancel && (isFarmer || isProvider) && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={updatingStatus}
                  onClick={handleCancel}
                  className="text-red-600"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Shipment</span>
                </Button>
              )}
            </div>

            {showGpsForm && isProvider && (
              <form
                onSubmit={handleManualGpsSubmit}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t theme-border"
              >
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Latitude (e.g. 25.91)"
                  value={gpsForm.latitude}
                  onChange={(e) => setGpsForm((p) => ({ ...p, latitude: e.target.value }))}
                  className="theme-input text-xs"
                />
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Longitude (e.g. 81.99)"
                  value={gpsForm.longitude}
                  onChange={(e) => setGpsForm((p) => ({ ...p, longitude: e.target.value }))}
                  className="theme-input text-xs"
                />
                <input
                  type="text"
                  placeholder="Current landmark / highway"
                  value={gpsForm.address}
                  onChange={(e) => setGpsForm((p) => ({ ...p, address: e.target.value }))}
                  className="theme-input text-xs"
                />
                <Button type="submit" size="sm" disabled={updatingGps}>
                  Save Location
                </Button>
              </form>
            )}
          </div>
        )}

        {/* Parties & Vehicle Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="theme-panel-muted p-3.5 rounded-xl space-y-1">
            <p className="theme-subtle font-bold uppercase text-[10px]">Farmer / Shipper</p>
            <p className="font-semibold theme-heading text-sm">{shipment.farmerName || 'Farmer'}</p>
            {shipment.farmerPhone && (
              <p className="theme-body flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {shipment.farmerPhone}
              </p>
            )}
          </div>

          <div className="theme-panel-muted p-3.5 rounded-xl space-y-1">
            <p className="theme-subtle font-bold uppercase text-[10px]">Transport Provider & Vehicle</p>
            <p className="font-semibold theme-heading text-sm">
              {shipment.providerName || shipment.driverName || 'Assigned Vehicle'}
            </p>
            <p className="theme-body">
              {VEHICLE_TYPE_LABELS[shipment.vehicleType] || shipment.vehicleType} •{' '}
              <strong>{shipment.vehicleNumber}</strong>
            </p>
            {(shipment.driverPhone || shipment.providerPhone) && (
              <p className="theme-body flex items-center gap-1">
                <Phone className="w-3 h-3" />
                Driver: {shipment.driverName} ({shipment.driverPhone || shipment.providerPhone})
              </p>
            )}
          </div>

          <div className="theme-panel-muted p-3.5 rounded-xl space-y-1">
            <p className="theme-subtle font-bold uppercase text-[10px]">Shipment Summary</p>
            <p className="font-semibold theme-heading text-sm flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 theme-brand-text" />
              {formatCurrencyINR(shipment.agreedPrice)}
            </p>
            <p className="theme-body">
              Distance: {shipment.estimatedDistanceKm ? `${shipment.estimatedDistanceKm} km` : 'N/A'}
            </p>
            {shipment.deliveredAt && (
              <p className="text-emerald-600 font-semibold">
                Delivered: {new Date(shipment.deliveredAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Map */}
      <ShipmentTrackingMap shipment={shipment} />

      {/* Timeline + Farmer/Owner Communication */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ShipmentTimeline timeline={details.timeline || []} shipmentId={shipment.shipmentId} />
        </div>

        <div className="lg:col-span-5 agri-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b theme-border pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 theme-brand-text" />
              <h3 className="font-heading text-lg font-bold theme-heading">
                Farmer & Driver Chat
              </h3>
            </div>
            <span className="text-xs theme-subtle">{details.messages?.length || 0} messages</span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {!details.messages || details.messages.length === 0 ? (
              <p className="text-xs theme-subtle text-center py-6">
                No messages yet. Coordinate pickup gate, timing, or delivery instructions here.
              </p>
            ) : (
              details.messages.map((m) => {
                const isMine = m.senderId === currentUserId;
                return (
                  <div
                    key={m.id}
                    className={`p-3 rounded-2xl text-xs max-w-[88%] ${
                      isMine
                        ? 'ml-auto theme-brand-chip'
                        : 'mr-auto theme-panel-muted theme-heading'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1 opacity-80 text-[10px]">
                      <span className="font-bold">
                        {m.senderName} ({m.senderRole === 'provider' ? 'Provider' : 'Farmer'})
                      </span>
                      <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-xs leading-relaxed">{m.message}</p>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t theme-border">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Write a message..."
              className="theme-input text-sm"
            />
            <Button type="submit" disabled={sendingMsg || !chatInput.trim()}>
              {sendingMsg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
