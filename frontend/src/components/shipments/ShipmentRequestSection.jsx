import { useState, useEffect, useCallback } from 'react';
import {
  PlusCircle,
  Package,
  MapPin,
  Calendar,
  Truck,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Send,
  Search,
} from 'lucide-react';
import { Button } from '../ui/button';
import LocationSearchInput from '../common/LocationSearchInput';
import {
  VEHICLE_TYPES,
  VEHICLE_TYPE_LABELS,
  PRODUCT_CATEGORIES,
  STATUS_BADGE_CLASSES,
  formatStatusLabel,
  formatCurrencyINR,
  formatWeight,
  createShipmentRequest,
  getMyShipmentRequests,
  getMatchingVehiclesForRequest,
  cancelShipmentRequest,
  createBooking,
  cancelBooking,
} from '../../services/logistics.service';

export function CreateShipmentRequestPanel({ onCreated, onBookingSent }) {
  const [form, setForm] = useState({
    cropName: '',
    productCategory: PRODUCT_CATEGORIES[0],
    quantity: '',
    quantityUnit: 'kg',
    weightKg: '',
    requiredVehicleType: 'any',
    pickupLocation: { address: '', city: '', district: '', state: '', latitude: '', longitude: '' },
    deliveryLocation: { address: '', city: '', district: '', state: '', latitude: '', longitude: '' },
    estimatedDistanceKm: '',
    preferredPickupDate: new Date().toISOString().split('T')[0],
    preferredPickupTime: '09:00',
    instructions: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);
  const [bookingSendingId, setBookingSendingId] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState('');

  const handleQuantityChange = (val, unit = form.quantityUnit) => {
    const num = Number(val);
    let computedKg = form.weightKg;
    if (Number.isFinite(num) && num > 0) {
      if (unit === 'kg') computedKg = String(Math.round(num));
      else if (unit === 'quintal') computedKg = String(Math.round(num * 100));
      else if (unit === 'tonnes') computedKg = String(Math.round(num * 1000));
    }
    setForm((p) => ({ ...p, quantity: val, quantityUnit: unit, weightKg: computedKg }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookingSuccess('');

    if (!form.pickupLocation.address.trim() || !form.deliveryLocation.address.trim()) {
      setError('Both pickup location and delivery destination are required.');
      return;
    }

    const weightKg = Number(form.weightKg);
    if (!Number.isFinite(weightKg) || weightKg <= 0) {
      setError('Approximate shipment weight in kg must be greater than 0.');
      return;
    }

    try {
      setSubmitting(true);
      const result = await createShipmentRequest({
        cropName: form.cropName.trim(),
        productCategory: form.productCategory,
        quantity: Number(form.quantity || weightKg),
        quantityUnit: form.quantityUnit,
        weightKg,
        requiredVehicleType: form.requiredVehicleType,
        pickupLocation: {
          ...form.pickupLocation,
          address: form.pickupLocation.address.trim(),
        },
        deliveryLocation: {
          ...form.deliveryLocation,
          address: form.deliveryLocation.address.trim(),
        },
        estimatedDistanceKm: form.estimatedDistanceKm ? Number(form.estimatedDistanceKm) : null,
        preferredPickupDate: form.preferredPickupDate,
        preferredPickupTime: form.preferredPickupTime,
        instructions: form.instructions.trim(),
      });
      setCreatedResult(result);
      onCreated?.(result);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create shipment request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookMatchedVehicle = async (vehicle) => {
    if (!createdResult?.request) return;
    try {
      setBookingSendingId(vehicle.id);
      setError('');
      const booking = await createBooking({
        requestId: createdResult.request.id,
        vehicleId: vehicle.id,
        farmerNotes: form.instructions,
      });
      setBookingSuccess(
        `Booking request ${booking.bookingCode} sent to ${vehicle.ownerName} (${vehicle.registrationNumber})!`
      );
      const refreshed = await getMatchingVehiclesForRequest(createdResult.request.id);
      setCreatedResult((prev) => ({ ...prev, matchingVehicles: refreshed }));
      onBookingSent?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send booking request');
    } finally {
      setBookingSendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="agri-card p-6 space-y-5">
        <div className="flex items-center gap-3 border-b theme-border pb-4">
          <div className="p-2.5 rounded-2xl theme-brand-chip">
            <PlusCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold theme-heading">
              Create Agricultural Shipment Request
            </h2>
            <p className="text-xs theme-subtle">
              Enter your crop, weight, and route to discover matching transport providers with real prices.
            </p>
          </div>
        </div>

        {error && (
          <div className="status-danger rounded-2xl p-4 flex items-start gap-2.5 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Product / Crop Name *
            </label>
            <input
              type="text"
              required
              value={form.cropName}
              onChange={(e) => setForm((p) => ({ ...p, cropName: e.target.value }))}
              placeholder="e.g., Wheat, Basmati Rice, Onion"
              className="theme-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Product Category
            </label>
            <select
              value={form.productCategory}
              onChange={(e) => setForm((p) => ({ ...p, productCategory: e.target.value }))}
              className="theme-input"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Required Vehicle Type
            </label>
            <select
              value={form.requiredVehicleType}
              onChange={(e) => setForm((p) => ({ ...p, requiredVehicleType: e.target.value }))}
              className="theme-input"
            >
              <option value="any">Any Suitable Vehicle</option>
              {VEHICLE_TYPES.map((vt) => (
                <option key={vt.value} value={vt.value}>
                  {vt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">Quantity *</label>
            <div className="flex gap-2">
              <input
                type="number"
                required
                min="1"
                step="any"
                value={form.quantity}
                onChange={(e) => handleQuantityChange(e.target.value, form.quantityUnit)}
                placeholder="e.g., 20"
                className="theme-input"
              />
              <select
                value={form.quantityUnit}
                onChange={(e) => handleQuantityChange(form.quantity, e.target.value)}
                className="theme-input w-32"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
                <option value="tonnes">tonnes</option>
                <option value="bags">bags</option>
                <option value="crates">crates</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Approximate Weight (kg) *
            </label>
            <input
              type="number"
              required
              min="1"
              value={form.weightKg}
              onChange={(e) => setForm((p) => ({ ...p, weightKg: e.target.value }))}
              placeholder="e.g., 2000"
              className="theme-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Approx. Route Distance (km)
            </label>
            <input
              type="number"
              min="1"
              value={form.estimatedDistanceKm}
              onChange={(e) => setForm((p) => ({ ...p, estimatedDistanceKm: e.target.value }))}
              placeholder="Auto-calculated if coordinates set"
              className="theme-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="theme-panel-muted p-4 rounded-2xl space-y-2.5">
            <LocationSearchInput
              label="Pickup Location *"
              value={form.pickupLocation}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  pickupLocation: { ...p.pickupLocation, address: e.target.value },
                }))
              }
              onLocationSelect={(loc) =>
                setForm((p) => ({
                  ...p,
                  pickupLocation: {
                    ...p.pickupLocation,
                    address: loc.address,
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                  },
                }))
              }
              placeholder="Farm, village, or collection point"
            />
          </div>

          <div className="theme-panel-muted p-4 rounded-2xl space-y-2.5">
            <LocationSearchInput
              label="Delivery Destination *"
              value={form.deliveryLocation}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  deliveryLocation: { ...p.deliveryLocation, address: e.target.value },
                }))
              }
              onLocationSelect={(loc) =>
                setForm((p) => ({
                  ...p,
                  deliveryLocation: {
                    ...p.deliveryLocation,
                    address: loc.address,
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                  },
                }))
              }
              placeholder="Mandi, cold storage, or buyer address"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Preferred Pickup Date *
            </label>
            <input
              type="date"
              required
              value={form.preferredPickupDate}
              onChange={(e) => setForm((p) => ({ ...p, preferredPickupDate: e.target.value }))}
              className="theme-input"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Preferred Pickup Time
            </label>
            <input
              type="time"
              value={form.preferredPickupTime}
              onChange={(e) => setForm((p) => ({ ...p, preferredPickupTime: e.target.value }))}
              className="theme-input"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1">
              Special Instructions
            </label>
            <input
              type="text"
              value={form.instructions}
              onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))}
              placeholder="e.g., Cover with waterproof sheet"
              className="theme-input"
            />
          </div>
        </div>

        <Button type="submit" disabled={submitting} className="rounded-full px-7">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>{submitting ? 'Creating & Finding Vehicles...' : 'Create Request & Find Matching Vehicles'}</span>
        </Button>
      </form>

      {/* Discovered Matching Vehicles Step 2 */}
      {createdResult && (
        <div className="agri-card p-6 space-y-4 border-2 border-emerald-500/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-lg font-bold theme-heading">
                Matching Transport Providers for {createdResult.request.requestCode}
              </h3>
              <p className="text-xs theme-subtle">
                {createdResult.request.cropName} ({formatWeight(createdResult.request.weightKg)}) •{' '}
                {createdResult.request.pickupLocation?.address} →{' '}
                {createdResult.request.deliveryLocation?.address}
              </p>
            </div>
            <span className="status-success px-3 py-1 rounded-full text-xs font-semibold">
              {createdResult.matchingVehicles?.length || 0} Vehicles Matched
            </span>
          </div>

          {bookingSuccess && (
            <div className="status-success rounded-2xl p-3.5 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{bookingSuccess}</span>
            </div>
          )}

          {!createdResult.matchingVehicles || createdResult.matchingVehicles.length === 0 ? (
            <div className="theme-panel-muted p-6 rounded-2xl text-center space-y-2">
              <Truck className="w-8 h-8 theme-subtle mx-auto opacity-60" />
              <p className="text-sm font-semibold theme-heading">
                No vehicles immediately matched all filters
              </p>
              <p className="text-xs theme-subtle">
                Your shipment request is now live in Transport Opportunities so nearby vehicle
                owners can discover it, or browse the Vehicle Marketplace directly.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {createdResult.matchingVehicles.map((v) => (
                <div key={v.id} className="theme-panel-muted p-4 rounded-2xl space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-heading font-bold theme-heading">
                        {VEHICLE_TYPE_LABELS[v.vehicleType] || v.vehicleType} • {v.registrationNumber}
                      </h4>
                      <p className="text-xs theme-subtle">
                        Owner: {v.ownerName} • Capacity: {formatWeight(v.loadCapacityKg)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-base theme-brand-text">
                        {formatCurrencyINR(v.pricingEstimate?.estimatedPrice)}
                      </p>
                      <p className="text-[10px] theme-subtle">{v.pricingEstimate?.breakdown}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="theme-subtle">
                      <MapPin className="w-3.5 h-3.5 inline mr-1" />
                      {v.operatingLocation?.address}
                    </span>
                    {v.existingBookingStatus ? (
                      <span className="status-warning px-2.5 py-1 rounded-full font-semibold capitalize">
                        Booking {v.existingBookingStatus}
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        disabled={bookingSendingId === v.id}
                        onClick={() => handleBookMatchedVehicle(v)}
                      >
                        {bookingSendingId === v.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Send Booking Request</span>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function MyShipmentRequestsPanel({ onOpenCreate, onTrackShipment }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeMatchesFor, setActiveMatchesFor] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const list = await getMyShipmentRequests();
      setRequests(list);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shipment requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleFindMatches = async (reqItem) => {
    try {
      setActiveMatchesFor(reqItem);
      setLoadingMatches(true);
      const found = await getMatchingVehiclesForRequest(reqItem.id);
      setMatches(found);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to find matching vehicles');
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleSendBooking = async (reqId, vehicleId) => {
    try {
      setError('');
      await createBooking({ requestId: reqId, vehicleId });
      setSuccess('Booking request sent! Waiting for vehicle owner confirmation.');
      await loadRequests();
      if (activeMatchesFor?.id === reqId) {
        const found = await getMatchingVehiclesForRequest(reqId);
        setMatches(found);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send booking');
    }
  };

  const handleCancelRequest = async (reqId) => {
    if (!window.confirm('Cancel this shipment request?')) return;
    try {
      await cancelShipmentRequest(reqId);
      setSuccess('Shipment request cancelled.');
      await loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel request');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await cancelBooking(bookingId);
      setSuccess('Pending booking withdrawn.');
      await loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold theme-heading">My Shipment Requests</h2>
          <p className="text-sm theme-subtle">
            Track your transport requests, compare matched providers, and manage sent bookings.
          </p>
        </div>
        <Button onClick={onOpenCreate} className="rounded-full">
          <PlusCircle className="w-4 h-4" />
          <span>New Request</span>
        </Button>
      </div>

      {error && (
        <div className="status-danger rounded-2xl p-4 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="status-success rounded-2xl p-4 text-sm flex items-center justify-between">
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess('')} className="text-xs font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="agri-card p-10 text-center">
          <Loader2 className="w-7 h-7 animate-spin theme-brand-text mx-auto mb-2" />
          <p className="text-sm theme-subtle">Loading your shipment requests...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="agri-card p-10 text-center space-y-3">
          <Package className="w-10 h-10 theme-subtle mx-auto opacity-60" />
          <h3 className="font-heading text-lg font-bold theme-heading">No shipment requests yet</h3>
          <p className="text-sm theme-subtle">
            Create a shipment request to find available trucks, tempos, or tractor trolleys.
          </p>
          <Button onClick={onOpenCreate} className="rounded-full">
            Create First Request
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="agri-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="font-heading font-bold text-base theme-heading">
                      {r.requestCode} — {r.cropName}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        STATUS_BADGE_CLASSES[r.status] || 'theme-panel-muted'
                      }`}
                    >
                      {formatStatusLabel(r.status)}
                    </span>
                  </div>
                  <p className="text-xs theme-subtle mt-1">
                    {r.quantity} {r.quantityUnit} ({formatWeight(r.weightKg)}) • Vehicle:{' '}
                    {r.requiredVehicleType === 'any'
                      ? 'Any suitable'
                      : VEHICLE_TYPE_LABELS[r.requiredVehicleType] || r.requiredVehicleType}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {['open', 'booking_requested'].includes(r.status) && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => handleFindMatches(r)}>
                        <Truck className="w-3.5 h-3.5" />
                        <span>Find Vehicles</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600"
                        onClick={() => handleCancelRequest(r.id)}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </Button>
                    </>
                  )}
                  {r.shipmentId && (
                    <Button size="sm" onClick={() => onTrackShipment?.(r.shipmentId)}>
                      Track {r.shipmentId}
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="theme-panel-muted p-3 rounded-xl">
                  <p className="theme-subtle font-semibold uppercase text-[10px]">Pickup</p>
                  <p className="theme-heading font-medium mt-0.5">{r.pickupLocation?.address}</p>
                </div>
                <div className="theme-panel-muted p-3 rounded-xl">
                  <p className="theme-subtle font-semibold uppercase text-[10px]">Destination</p>
                  <p className="theme-heading font-medium mt-0.5">{r.deliveryLocation?.address}</p>
                </div>
                <div className="theme-panel-muted p-3 rounded-xl">
                  <p className="theme-subtle font-semibold uppercase text-[10px]">Preferred Pickup</p>
                  <p className="theme-heading font-medium mt-0.5 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {r.preferredPickupDate} {r.preferredPickupTime || ''}
                  </p>
                </div>
              </div>

              {/* Sent Bookings */}
              {r.bookings?.length > 0 && (
                <div className="border-t theme-border pt-3 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider theme-subtle">
                    Booking Requests ({r.bookings.length})
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {r.bookings.map((b) => (
                      <div
                        key={b.id}
                        className="theme-panel-muted p-3 rounded-xl flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold theme-heading">
                            {b.bookingCode} • {b.ownerName}
                          </p>
                          <p className="theme-subtle">
                            Quote: {formatCurrencyINR(b.quotedPrice)} ({b.priceBreakdown})
                          </p>
                          {b.rejectionReason && (
                            <p className="text-red-500 mt-0.5">Reason: {b.rejectionReason}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold ${
                              STATUS_BADGE_CLASSES[b.status] || 'theme-panel-muted'
                            }`}
                          >
                            {formatStatusLabel(b.status)}
                          </span>
                          {b.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleCancelBooking(b.id)}
                              className="text-red-500 font-semibold underline"
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Inline matched vehicles drawer */}
              {activeMatchesFor?.id === r.id && (
                <div className="border-t theme-border pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-bold text-sm theme-heading">
                      Available Matching Vehicles
                    </h4>
                    <button
                      type="button"
                      onClick={() => setActiveMatchesFor(null)}
                      className="text-xs theme-subtle underline"
                    >
                      Hide
                    </button>
                  </div>
                  {loadingMatches ? (
                    <p className="text-xs theme-subtle">Finding matching vehicles...</p>
                  ) : matches.length === 0 ? (
                    <p className="text-xs theme-subtle">
                      No available vehicles currently match weight ({r.weightKg} kg) and type.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {matches.map((v) => (
                        <div
                          key={v.id}
                          className="theme-panel-muted p-3.5 rounded-xl flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-bold theme-heading">
                              {VEHICLE_TYPE_LABELS[v.vehicleType] || v.vehicleType} ({v.registrationNumber})
                            </p>
                            <p className="theme-subtle">
                              {v.ownerName} • Cap: {formatWeight(v.loadCapacityKg)} •{' '}
                              <strong className="theme-brand-text">
                                {formatCurrencyINR(v.pricingEstimate?.estimatedPrice)}
                              </strong>
                            </p>
                          </div>
                          {v.existingBookingStatus ? (
                            <span className="status-warning px-2.5 py-1 rounded-full font-semibold">
                              {formatStatusLabel(v.existingBookingStatus)}
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleSendBooking(r.id, v.id)}
                            >
                              <Send className="w-3 h-3" />
                              <span>Book</span>
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
