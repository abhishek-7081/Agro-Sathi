import { useState, useEffect, useCallback } from 'react';
import {
  Inbox,
  CheckCircle2,
  XCircle,
  Truck,
  MapPin,
  Calendar,
  Loader2,
  AlertCircle,
  IndianRupee,
  Package,
} from 'lucide-react';
import { Button } from '../ui/button';
import {
  VEHICLE_TYPE_LABELS,
  STATUS_BADGE_CLASSES,
  formatStatusLabel,
  formatCurrencyINR,
  formatWeight,
  getMyBookings,
  getTransportOpportunities,
  acceptBooking,
  rejectBooking,
} from '../../services/logistics.service';

export default function TransportOpportunities({ onBookingAccepted, onTrackShipment }) {
  const [incomingBookings, setIncomingBookings] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [rejectModalBooking, setRejectModalBooking] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [bookings, opps] = await Promise.all([
        getMyBookings('provider'),
        getTransportOpportunities(),
      ]);
      setIncomingBookings(bookings);
      setOpportunities(opps);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load transport requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAccept = async (booking) => {
    try {
      setProcessingId(booking.id);
      setError('');
      setSuccess('');
      const res = await acceptBooking(booking.id, {});
      setSuccess(
        `Booking ${booking.bookingCode} confirmed! Shipment ${res.shipment.shipmentId} is now active.`
      );
      await loadData();
      onBookingAccepted?.(res.shipment);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not accept booking');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalBooking) return;
    try {
      setProcessingId(rejectModalBooking.id);
      setError('');
      await rejectBooking(rejectModalBooking.id, rejectionReason);
      setRejectModalBooking(null);
      setRejectionReason('');
      setSuccess('Booking request declined.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reject booking');
    } finally {
      setProcessingId(null);
    }
  };

  const pendingBookings = incomingBookings.filter((b) => b.status === 'pending');
  const pastBookings = incomingBookings.filter((b) => b.status !== 'pending');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold theme-heading">
          Transport Requests & Opportunities
        </h2>
        <p className="text-sm theme-subtle">
          Respond to farmer booking requests for your vehicles and browse open agricultural loads.
        </p>
      </div>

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

      {loading ? (
        <div className="agri-card p-10 text-center">
          <Loader2 className="w-7 h-7 animate-spin theme-brand-text mx-auto mb-2" />
          <p className="text-sm theme-subtle">Loading incoming requests...</p>
        </div>
      ) : (
        <>
          {/* Incoming Direct Booking Requests */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold theme-heading flex items-center gap-2">
                <Inbox className="w-5 h-5 theme-brand-text" />
                <span>Incoming Booking Requests ({pendingBookings.length} Pending)</span>
              </h3>
            </div>

            {pendingBookings.length === 0 ? (
              <div className="agri-card p-6 text-center text-sm theme-subtle">
                No pending booking requests right now. Make sure your vehicles are registered and
                marked Available so farmers can book them.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {pendingBookings.map((b) => (
                  <div
                    key={b.id}
                    className="agri-card p-5 space-y-4 border-l-4 border-l-amber-500"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold theme-brand-text">{b.bookingCode}</span>
                        <h4 className="font-heading font-bold text-base theme-heading">
                          {b.request?.cropName || 'Agricultural Goods'} —{' '}
                          {formatWeight(b.request?.weightKg || 0)}
                        </h4>
                        <p className="text-xs theme-subtle">
                          Requested by <strong>{b.farmerName}</strong>
                          {b.farmerPhone ? ` (${b.farmerPhone})` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg theme-brand-text flex items-center justify-end">
                          <IndianRupee className="w-4 h-4" />
                          <span>
                            {b.quotedPrice != null
                              ? Number(b.quotedPrice).toLocaleString('en-IN')
                              : 'Negotiable'}
                          </span>
                        </p>
                        <p className="text-[11px] theme-subtle">{b.priceBreakdown}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="theme-panel-muted p-3 rounded-xl">
                        <p className="theme-subtle font-semibold uppercase text-[10px]">Pickup</p>
                        <p className="theme-heading font-medium mt-0.5">
                          {b.request?.pickupLocation?.address}
                        </p>
                      </div>
                      <div className="theme-panel-muted p-3 rounded-xl">
                        <p className="theme-subtle font-semibold uppercase text-[10px]">
                          Destination
                        </p>
                        <p className="theme-heading font-medium mt-0.5">
                          {b.request?.deliveryLocation?.address}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs theme-body">
                      <span className="flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 theme-brand-text" />
                        Vehicle: <strong>{b.vehicle?.registrationNumber}</strong>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 theme-subtle" />
                        {b.pickupDate} {b.pickupTime || ''}
                      </span>
                    </div>

                    {b.farmerNotes && (
                      <p className="text-xs theme-panel-muted p-2.5 rounded-xl">
                        <strong>Farmer note:</strong> {b.farmerNotes}
                      </p>
                    )}

                    <div className="flex gap-2.5 pt-2 border-t theme-border">
                      <Button
                        type="button"
                        disabled={processingId === b.id}
                        onClick={() => handleAccept(b)}
                        className="flex-1"
                      >
                        {processingId === b.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>Accept & Confirm</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={processingId === b.id}
                        onClick={() => setRejectModalBooking(b)}
                        className="flex-1 text-red-600"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Open Farmer Shipment Requests (Opportunities) */}
          <section className="space-y-3">
            <h3 className="font-heading text-lg font-bold theme-heading flex items-center gap-2">
              <Package className="w-5 h-5 theme-brand-text" />
              <span>Open Farmer Shipment Opportunities ({opportunities.length})</span>
            </h3>

            {opportunities.length === 0 ? (
              <div className="agri-card p-6 text-center text-sm theme-subtle">
                No open shipment requests from other farmers at this moment.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {opportunities.map((opp) => (
                  <div key={opp.id} className="agri-card p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold theme-brand-text">
                          {opp.requestCode}
                        </span>
                        <h4 className="font-heading font-bold theme-heading">
                          {opp.cropName} — {formatWeight(opp.weightKg)}
                        </h4>
                        <p className="text-xs theme-subtle">
                          Farmer: {opp.farmerName} • Required:{' '}
                          {opp.requiredVehicleType === 'any'
                            ? 'Any Vehicle'
                            : VEHICLE_TYPE_LABELS[opp.requiredVehicleType] ||
                              opp.requiredVehicleType}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          opp.matchingOwnedVehicles?.length > 0
                            ? 'status-success'
                            : 'theme-panel-muted theme-subtle'
                        }`}
                      >
                        {opp.matchingOwnedVehicles?.length > 0
                          ? `${opp.matchingOwnedVehicles.length} Your Vehicle(s) Fit`
                          : 'Capacity / Type Mismatch'}
                      </span>
                    </div>

                    <div className="text-xs space-y-1 theme-body">
                      <p>
                        <MapPin className="w-3.5 h-3.5 inline mr-1 theme-brand-text" />
                        <strong>Route:</strong> {opp.pickupLocation?.address} →{' '}
                        {opp.deliveryLocation?.address}
                      </p>
                      <p>
                        <Calendar className="w-3.5 h-3.5 inline mr-1 theme-subtle" />
                        <strong>Pickup:</strong> {opp.preferredPickupDate} {opp.preferredPickupTime}
                      </p>
                    </div>

                    {opp.matchingOwnedVehicles?.length > 0 && (
                      <div className="theme-panel-muted p-3 rounded-xl text-xs space-y-1">
                        <p className="font-semibold theme-heading">Your Eligible Vehicles:</p>
                        {opp.matchingOwnedVehicles.map((mv) => (
                          <div key={mv.id} className="flex justify-between">
                            <span>
                              {mv.registrationNumber} ({formatWeight(mv.loadCapacityKg)})
                            </span>
                            <span className="font-semibold theme-brand-text">
                              Est. {formatCurrencyINR(mv.pricingEstimate?.estimatedPrice)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Responded Bookings */}
          {pastBookings.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-heading text-base font-bold theme-heading">
                Recent Booking History
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pastBookings.slice(0, 6).map((b) => (
                  <div
                    key={b.id}
                    className="agri-card p-4 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold theme-heading">
                        {b.bookingCode} • {b.request?.cropName}
                      </p>
                      <p className="theme-subtle">
                        {b.farmerName} • {b.vehicle?.registrationNumber} •{' '}
                        {formatCurrencyINR(b.quotedPrice)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${
                          STATUS_BADGE_CLASSES[b.status] || 'theme-panel-muted'
                        }`}
                      >
                        {formatStatusLabel(b.status)}
                      </span>
                      {b.shipmentId && (
                        <Button size="sm" variant="outline" onClick={() => onTrackShipment?.(b.shipmentId)}>
                          Track
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Reject Reason Modal */}
      {rejectModalBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setRejectModalBooking(null)}
        >
          <div className="theme-surface-strong rounded-3xl shadow-premium-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-lg font-bold theme-heading">
              Decline Booking {rejectModalBooking.bookingCode}
            </h3>
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold theme-heading mb-1">
                  Reason (optional)
                </label>
                <textarea
                  rows="3"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g., Vehicle scheduled for servicing on that date"
                  className="theme-input resize-none text-sm"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRejectModalBooking(null)}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 text-white">
                  Confirm Reject
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
