import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Truck,
  MapPin,
  Scale,
  IndianRupee,
  Phone,
  CheckCircle2,
  GitCompare,
  Send,
  Loader2,
  AlertCircle,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '../ui/button';
import LocationSearchInput from '../common/LocationSearchInput';
import {
  VEHICLE_TYPES,
  VEHICLE_TYPE_LABELS,
  STATUS_BADGE_CLASSES,
  formatStatusLabel,
  formatCurrencyINR,
  formatWeight,
  getMarketplaceVehicles,
  getMyShipmentRequests,
  createShipmentRequest,
  createBooking,
} from '../../services/logistics.service';

export default function VehicleMarketplace({ onBookingSent }) {
  const [vehicles, setVehicles] = useState([]);
  const [openRequests, setOpenRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [filters, setFilters] = useState({
    vehicleType: 'all',
    minCapacityKg: '',
    pickupLocation: '',
    serviceArea: '',
    availability: 'available',
    pricingModel: 'all',
    minPrice: '',
    maxPrice: '',
    distanceKm: '25',
    sortBy: 'price_asc',
  });

  const [compareIds, setCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Booking Modal state
  const [bookingVehicle, setBookingVehicle] = useState(null);
  const [selectedRequestId, setSelectedRequestId] = useState('new');
  const [farmerNotes, setFarmerNotes] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [inlineRequest, setInlineRequest] = useState({
    cropName: '',
    quantity: '',
    quantityUnit: 'kg',
    weightKg: '',
    preferredPickupDate: new Date().toISOString().split('T')[0],
    preferredPickupTime: '09:00',
    pickupLocation: { address: '', latitude: '', longitude: '' },
    deliveryLocation: { address: '', latitude: '', longitude: '' },
    instructions: '',
  });

  const loadMarketplace = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [list, myReqs] = await Promise.all([
        getMarketplaceVehicles(filters),
        getMyShipmentRequests(),
      ]);
      setVehicles(list);
      const eligible = myReqs.filter((r) => ['open', 'booking_requested'].includes(r.status));
      setOpenRequests(eligible);
      if (eligible.length > 0 && selectedRequestId === 'new') {
        setSelectedRequestId(eligible[0].id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load marketplace vehicles');
    } finally {
      setLoading(false);
    }
  }, [filters]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  const toggleCompare = (vehicleId) => {
    setCompareIds((prev) => {
      if (prev.includes(vehicleId)) return prev.filter((id) => id !== vehicleId);
      if (prev.length >= 3) return [...prev.slice(1), vehicleId];
      return [...prev, vehicleId];
    });
  };

  const comparedVehicles = vehicles.filter((v) => compareIds.includes(v.id));

  const openBookModal = (vehicle) => {
    setBookingVehicle(vehicle);
    setError('');
    setFarmerNotes('');
    if (openRequests.length > 0) {
      const compatible = openRequests.find((r) => r.weightKg <= vehicle.loadCapacityKg);
      setSelectedRequestId(compatible ? compatible.id : 'new');
    } else {
      setSelectedRequestId('new');
    }
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!bookingVehicle) return;
    setError('');
    setSuccess('');

    try {
      setSubmittingBooking(true);
      let reqId = selectedRequestId;

      if (reqId === 'new') {
        const wKg = Number(inlineRequest.weightKg || inlineRequest.quantity);
        if (!inlineRequest.cropName.trim() || !wKg || !inlineRequest.pickupLocation.address.trim() || !inlineRequest.deliveryLocation.address.trim()) {
          setError('Please complete crop name, weight, pickup address, and delivery address.');
          setSubmittingBooking(false);
          return;
        }
        const created = await createShipmentRequest({
          cropName: inlineRequest.cropName.trim(),
          productCategory: 'Grains & Cereals',
          quantity: Number(inlineRequest.quantity || wKg),
          quantityUnit: inlineRequest.quantityUnit,
          weightKg: wKg,
          requiredVehicleType: bookingVehicle.vehicleType,
          pickupLocation: inlineRequest.pickupLocation,
          deliveryLocation: inlineRequest.deliveryLocation,
          estimatedDistanceKm: filters.distanceKm ? Number(filters.distanceKm) : null,
          preferredPickupDate: inlineRequest.preferredPickupDate,
          preferredPickupTime: inlineRequest.preferredPickupTime,
          instructions: inlineRequest.instructions || farmerNotes,
        });
        reqId = created.request.id;
      }

      const booking = await createBooking({
        requestId: reqId,
        vehicleId: bookingVehicle.id,
        farmerNotes,
      });

      setBookingVehicle(null);
      setSuccess(
        `Booking request ${booking.bookingCode} sent to ${bookingVehicle.ownerName} (${bookingVehicle.registrationNumber}).`
      );
      await loadMarketplace();
      onBookingSent?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send booking request');
    } finally {
      setSubmittingBooking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="agri-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 theme-brand-text" />
            <h2 className="font-heading text-lg font-bold theme-heading">
              Filter Available Transport Vehicles
            </h2>
          </div>
          {compareIds.length > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={() => setShowCompareModal(true)}
              className="rounded-full"
            >
              <GitCompare className="w-4 h-4" />
              <span>Compare ({compareIds.length})</span>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">Vehicle Type</label>
            <select
              value={filters.vehicleType}
              onChange={(e) => setFilters((p) => ({ ...p, vehicleType: e.target.value }))}
              className="theme-input text-sm"
            >
              <option value="all">All Vehicle Types</option>
              {VEHICLE_TYPES.map((vt) => (
                <option key={vt.value} value={vt.value}>
                  {vt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">
              Min Capacity (kg)
            </label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 1000"
              value={filters.minCapacityKg}
              onChange={(e) => setFilters((p) => ({ ...p, minCapacityKg: e.target.value }))}
              className="theme-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">Pickup City / Area</label>
            <div className="relative">
              <Search className="w-4 h-4 theme-subtle absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="e.g. Pratapgarh"
                value={filters.pickupLocation}
                onChange={(e) => setFilters((p) => ({ ...p, pickupLocation: e.target.value }))}
                className="theme-input pl-9 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">
              Destination / Coverage
            </label>
            <input
              type="text"
              placeholder="e.g. Lucknow"
              value={filters.serviceArea}
              onChange={(e) => setFilters((p) => ({ ...p, serviceArea: e.target.value }))}
              className="theme-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">Availability</label>
            <select
              value={filters.availability}
              onChange={(e) => setFilters((p) => ({ ...p, availability: e.target.value }))}
              className="theme-input text-sm"
            >
              <option value="available">Available Now</option>
              <option value="all">All Registered Vehicles</option>
              <option value="booked">Currently Booked</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">
              Est. Trip Distance (km)
            </label>
            <input
              type="number"
              min="1"
              placeholder="25"
              value={filters.distanceKm}
              onChange={(e) => setFilters((p) => ({ ...p, distanceKm: e.target.value }))}
              className="theme-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">Max Price (₹)</label>
            <input
              type="number"
              min="0"
              placeholder="Any budget"
              value={filters.maxPrice}
              onChange={(e) => setFilters((p) => ({ ...p, maxPrice: e.target.value }))}
              className="theme-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold theme-subtle mb-1">Sort By</label>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters((p) => ({ ...p, sortBy: e.target.value }))}
              className="theme-input text-sm"
            >
              <option value="price_asc">Lowest Estimated Price</option>
              <option value="price_desc">Highest Price</option>
              <option value="capacity_desc">Largest Capacity</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="status-danger rounded-2xl p-4 flex items-start gap-3 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="status-success rounded-2xl p-4 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
          <button type="button" onClick={() => setSuccess('')} className="text-xs font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="agri-card p-10 text-center">
          <Loader2 className="w-8 h-8 animate-spin theme-brand-text mx-auto mb-2" />
          <p className="text-sm theme-subtle">Searching available vehicles from database...</p>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="agri-card p-10 text-center space-y-2">
          <Truck className="w-10 h-10 theme-subtle mx-auto opacity-60" />
          <h3 className="font-heading text-lg font-bold theme-heading">
            No matching vehicles found
          </h3>
          <p className="text-sm theme-subtle max-w-md mx-auto">
            Try clearing location or capacity filters, or switch availability to view all vehicles.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {vehicles.map((v) => {
            const isSelectedForCompare = compareIds.includes(v.id);
            const canBook =
              !v.isOwnVehicle &&
              v.isListed &&
              v.availabilityStatus === 'available';

            return (
              <div
                key={v.id}
                className="agri-card agri-card-interactive p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {v.images?.[0] ? (
                        <img
                          src={v.images[0]}
                          alt={v.registrationNumber}
                          className="w-14 h-14 rounded-2xl object-cover border theme-border flex-shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-2xl theme-brand-chip flex items-center justify-center flex-shrink-0">
                          <Truck className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-base theme-heading truncate">
                          {VEHICLE_TYPE_LABELS[v.vehicleType] || v.vehicleType}
                        </h3>
                        <p className="text-xs theme-subtle truncate">
                          {v.vehicleName ? `${v.vehicleName} • ` : ''}
                          {v.registrationNumber}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                        STATUS_BADGE_CLASSES[v.availabilityStatus] || 'theme-panel-muted'
                      }`}
                    >
                      {formatStatusLabel(v.availabilityStatus)}
                    </span>
                  </div>

                  {/* Listed DB Price Banner */}
                  <div className="theme-panel-muted p-3.5 rounded-2xl flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider theme-subtle">
                        Estimated Transport Cost
                      </p>
                      <p className="text-xl font-bold theme-brand-text flex items-center gap-1 mt-0.5">
                        <IndianRupee className="w-4 h-4" />
                        <span>
                          {v.pricingEstimate?.estimatedPrice != null
                            ? Number(v.pricingEstimate.estimatedPrice).toLocaleString('en-IN')
                            : 'Negotiable'}
                        </span>
                      </p>
                      <p className="text-[11px] theme-subtle mt-0.5">
                        {v.pricingEstimate?.breakdown}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold theme-brand-chip px-2.5 py-1 rounded-full capitalize">
                      {v.pricingModel.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Specs */}
                  <div className="space-y-1.5 text-xs theme-body">
                    <div className="flex items-center gap-2">
                      <Scale className="w-3.5 h-3.5 theme-brand-text flex-shrink-0" />
                      <span>
                        <strong>Capacity:</strong> {formatWeight(v.loadCapacityKg)}
                        {v.dimensions ? ` • ${v.dimensions}` : ''}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 theme-brand-text mt-0.5 flex-shrink-0" />
                      <span>
                        <strong>Base:</strong> {v.operatingLocation?.address}
                      </span>
                    </div>
                    {v.serviceAreas?.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {v.serviceAreas.map((area, i) => (
                          <span
                            key={i}
                            className="theme-panel-muted px-2 py-0.5 rounded-full text-[11px] theme-subtle"
                          >
                            {area}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <Phone className="w-3.5 h-3.5 theme-subtle flex-shrink-0" />
                      <span>
                        Owner: <strong>{v.ownerName}</strong>
                        {v.ownerPhone ? ` (${v.ownerPhone})` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t theme-border">
                  <button
                    type="button"
                    onClick={() => toggleCompare(v.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                      isSelectedForCompare
                        ? 'theme-brand-chip border-primary-500'
                        : 'theme-panel-muted theme-heading'
                    }`}
                  >
                    <GitCompare className="w-3.5 h-3.5" />
                    <span>{isSelectedForCompare ? 'Comparing' : 'Compare'}</span>
                  </button>

                  {v.isOwnVehicle ? (
                    <span className="flex-1 text-center text-xs font-semibold theme-subtle py-2">
                      Your Own Vehicle
                    </span>
                  ) : (
                    <Button
                      type="button"
                      disabled={!canBook}
                      onClick={() => openBookModal(v)}
                      className="flex-1 rounded-xl"
                      size="sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{canBook ? 'Request Booking' : 'Unavailable'}</span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Side-by-side Comparison Modal */}
      {showCompareModal && comparedVehicles.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setShowCompareModal(false)}
        >
          <div className="theme-surface-strong rounded-3xl shadow-premium-xl max-w-4xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b theme-border pb-3">
              <h3 className="font-heading text-xl font-bold theme-heading">
                Compare Transportation Providers
              </h3>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-1.5 rounded-full theme-nav-link"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b theme-border">
                    <th className="py-2.5 pr-4 theme-subtle font-semibold">Feature</th>
                    {comparedVehicles.map((cv) => (
                      <th key={cv.id} className="py-2.5 px-3 theme-heading font-bold">
                        {VEHICLE_TYPE_LABELS[cv.vehicleType] || cv.vehicleType}
                        <div className="text-xs font-normal theme-subtle">{cv.registrationNumber}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y theme-border">
                  <tr>
                    <td className="py-2.5 pr-4 theme-subtle">Provider / Owner</td>
                    {comparedVehicles.map((cv) => (
                      <td key={cv.id} className="py-2.5 px-3 theme-heading font-medium">
                        {cv.ownerName}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 theme-subtle">Load Capacity</td>
                    {comparedVehicles.map((cv) => (
                      <td key={cv.id} className="py-2.5 px-3 theme-heading font-semibold">
                        {formatWeight(cv.loadCapacityKg)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 theme-subtle">Estimated Cost</td>
                    {comparedVehicles.map((cv) => (
                      <td key={cv.id} className="py-2.5 px-3 font-bold theme-brand-text">
                        {formatCurrencyINR(cv.pricingEstimate?.estimatedPrice)}
                        <div className="text-[11px] font-normal theme-subtle">
                          {cv.pricingEstimate?.breakdown}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 theme-subtle">Operating Base</td>
                    {comparedVehicles.map((cv) => (
                      <td key={cv.id} className="py-2.5 px-3 text-xs theme-body">
                        {cv.operatingLocation?.address}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 theme-subtle">Service Areas</td>
                    {comparedVehicles.map((cv) => (
                      <td key={cv.id} className="py-2.5 px-3 text-xs theme-body">
                        {cv.serviceAreas?.join(', ') || 'Local & Surrounding'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4"></td>
                    {comparedVehicles.map((cv) => (
                      <td key={cv.id} className="py-3 px-3">
                        <Button
                          size="sm"
                          disabled={cv.isOwnVehicle || cv.availabilityStatus !== 'available'}
                          onClick={() => {
                            setShowCompareModal(false);
                            openBookModal(cv);
                          }}
                        >
                          Select & Book
                        </Button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Request Booking Modal */}
      {bookingVehicle && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => e.target === e.currentTarget && setBookingVehicle(null)}
        >
          <div className="theme-surface-strong rounded-3xl shadow-premium-xl max-w-xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b theme-border pb-3">
              <div>
                <h3 className="font-heading text-lg font-bold theme-heading">
                  Send Booking Request
                </h3>
                <p className="text-xs theme-subtle">
                  {bookingVehicle.registrationNumber} • {bookingVehicle.ownerName} •{' '}
                  {formatCurrencyINR(bookingVehicle.pricingEstimate?.estimatedPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingVehicle(null)}
                className="p-1.5 rounded-full theme-nav-link"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-4">
              {openRequests.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    Attach Shipment Request
                  </label>
                  <select
                    value={selectedRequestId}
                    onChange={(e) => setSelectedRequestId(e.target.value)}
                    className="theme-input text-sm"
                  >
                    {openRequests.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.requestCode}: {r.cropName} ({r.weightKg} kg) — {r.pickupLocation?.address} →{' '}
                        {r.deliveryLocation?.address}
                      </option>
                    ))}
                    <option value="new">+ Create a new shipment request</option>
                  </select>
                </div>
              )}

              {selectedRequestId === 'new' && (
                <div className="space-y-3 theme-panel-muted p-4 rounded-2xl">
                  <h4 className="text-xs font-bold uppercase tracking-wider theme-brand-text">
                    New Shipment Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold theme-heading mb-1">
                        Crop / Product *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Wheat"
                        value={inlineRequest.cropName}
                        onChange={(e) =>
                          setInlineRequest((p) => ({ ...p, cropName: e.target.value }))
                        }
                        className="theme-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold theme-heading mb-1">
                        Weight (kg) * (Max {bookingVehicle.loadCapacityKg} kg)
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        max={bookingVehicle.loadCapacityKg}
                        placeholder="e.g., 800"
                        value={inlineRequest.weightKg}
                        onChange={(e) =>
                          setInlineRequest((p) => ({
                            ...p,
                            weightKg: e.target.value,
                            quantity: p.quantity || e.target.value,
                          }))
                        }
                        className="theme-input text-sm"
                      />
                    </div>
                  </div>

                  <LocationSearchInput
                    label="Pickup Address *"
                    value={inlineRequest.pickupLocation}
                    onChange={(e) =>
                      setInlineRequest((p) => ({
                        ...p,
                        pickupLocation: { ...p.pickupLocation, address: e.target.value },
                      }))
                    }
                    onLocationSelect={(loc) =>
                      setInlineRequest((p) => ({ ...p, pickupLocation: loc }))
                    }
                    placeholder="Farm or mandi pickup location"
                  />

                  <LocationSearchInput
                    label="Delivery Destination *"
                    value={inlineRequest.deliveryLocation}
                    onChange={(e) =>
                      setInlineRequest((p) => ({
                        ...p,
                        deliveryLocation: { ...p.deliveryLocation, address: e.target.value },
                      }))
                    }
                    onLocationSelect={(loc) =>
                      setInlineRequest((p) => ({ ...p, deliveryLocation: loc }))
                    }
                    placeholder="Market or warehouse destination"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold theme-heading mb-1">
                        Pickup Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={inlineRequest.preferredPickupDate}
                        onChange={(e) =>
                          setInlineRequest((p) => ({ ...p, preferredPickupDate: e.target.value }))
                        }
                        className="theme-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold theme-heading mb-1">
                        Preferred Time
                      </label>
                      <input
                        type="time"
                        value={inlineRequest.preferredPickupTime}
                        onChange={(e) =>
                          setInlineRequest((p) => ({ ...p, preferredPickupTime: e.target.value }))
                        }
                        className="theme-input text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold theme-heading mb-1">
                  Message / Instructions for Vehicle Owner
                </label>
                <textarea
                  rows="2"
                  value={farmerNotes}
                  onChange={(e) => setFarmerNotes(e.target.value)}
                  placeholder="e.g., Need tarpaulin cover, loading help available at farm gate"
                  className="theme-input resize-none text-sm"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setBookingVehicle(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submittingBooking} className="flex-1">
                  {submittingBooking && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Send Booking Request</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
