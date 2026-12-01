import { useState, useEffect, useCallback } from 'react';
import {
  Truck,
  Plus,
  Edit3,
  Trash2,
  MapPin,
  Phone,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Scale,
  IndianRupee,
  ToggleLeft,
  ToggleRight,
  X,
} from 'lucide-react';
import { Button } from '../ui/button';
import LocationSearchInput from '../common/LocationSearchInput';
import {
  VEHICLE_TYPES,
  VEHICLE_TYPE_LABELS,
  STATUS_BADGE_CLASSES,
  formatStatusLabel,
  formatWeight,
  getMyVehicles,
  createVehicle,
  updateVehicle,
  toggleVehicleAvailability,
  deleteVehicle,
} from '../../services/logistics.service';

const emptyForm = {
  vehicleType: 'mini_truck',
  vehicleName: '',
  registrationNumber: '',
  capacityValue: '1500',
  capacityUnit: 'kg',
  dimensions: '',
  ownershipType: 'owned',
  ownershipDetails: '',
  driverName: '',
  driverPhone: '',
  operatingLocation: { address: '', city: '', district: '', state: '', latitude: '', longitude: '' },
  serviceAreasText: '',
  pricingModel: 'per_km',
  baseRate: '300',
  ratePerKm: '22',
  minCharge: '500',
  imageUrl: '',
  isListed: true,
};

export default function VehicleManager({ onVehiclesChanged }) {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadVehicles = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const list = await getMyVehicles();
      setVehicles(list);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your vehicles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setShowForm(true);
  };

  const openEdit = (vehicle) => {
    const capKg = Number(vehicle.loadCapacityKg || 0);
    const useTonnes = capKg >= 1000 && capKg % 1000 === 0;
    setEditingId(vehicle.id);
    setForm({
      vehicleType: vehicle.vehicleType || 'mini_truck',
      vehicleName: vehicle.vehicleName || '',
      registrationNumber: vehicle.registrationNumber || '',
      capacityValue: useTonnes ? String(capKg / 1000) : String(capKg),
      capacityUnit: useTonnes ? 'tonnes' : 'kg',
      dimensions: vehicle.dimensions || '',
      ownershipType: vehicle.ownershipType || 'owned',
      ownershipDetails: vehicle.ownershipDetails || '',
      driverName: vehicle.driverName || '',
      driverPhone: vehicle.driverPhone || '',
      operatingLocation: {
        address: vehicle.operatingLocation?.address || '',
        city: vehicle.operatingLocation?.city || '',
        district: vehicle.operatingLocation?.district || '',
        state: vehicle.operatingLocation?.state || '',
        latitude: vehicle.operatingLocation?.latitude ?? '',
        longitude: vehicle.operatingLocation?.longitude ?? '',
      },
      serviceAreasText: Array.isArray(vehicle.serviceAreas)
        ? vehicle.serviceAreas.join(', ')
        : '',
      pricingModel: vehicle.pricingModel || 'per_km',
      baseRate: String(vehicle.baseRate ?? 0),
      ratePerKm: String(vehicle.ratePerKm ?? 0),
      minCharge: String(vehicle.minCharge ?? 0),
      imageUrl: vehicle.images?.[0] || '',
      isListed: vehicle.isListed !== false,
    });
    setError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const capNum = Number(form.capacityValue);
    if (!Number.isFinite(capNum) || capNum <= 0) {
      setError('Please enter a valid load capacity greater than 0.');
      return;
    }
    const loadCapacityKg = form.capacityUnit === 'tonnes' ? Math.round(capNum * 1000) : Math.round(capNum);

    if (!form.operatingLocation.address.trim()) {
      setError('Operating location address is required.');
      return;
    }

    const payload = {
      vehicleType: form.vehicleType,
      vehicleName: form.vehicleName.trim(),
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      loadCapacityKg,
      dimensions: form.dimensions.trim(),
      ownershipType: form.ownershipType,
      ownershipDetails: form.ownershipDetails.trim(),
      driverName: form.driverName.trim(),
      driverPhone: form.driverPhone.trim(),
      operatingLocation: {
        address: form.operatingLocation.address.trim(),
        city: form.operatingLocation.city?.trim() || '',
        district: form.operatingLocation.district?.trim() || '',
        state: form.operatingLocation.state?.trim() || '',
        latitude: form.operatingLocation.latitude !== '' ? Number(form.operatingLocation.latitude) : null,
        longitude: form.operatingLocation.longitude !== '' ? Number(form.operatingLocation.longitude) : null,
      },
      serviceAreas: form.serviceAreasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      pricingModel: form.pricingModel,
      baseRate: Number(form.baseRate || 0),
      ratePerKm: Number(form.ratePerKm || 0),
      minCharge: Number(form.minCharge || 0),
      images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
      isListed: form.isListed,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updateVehicle(editingId, payload);
        setSuccess('Vehicle updated successfully without duplicating records.');
      } else {
        await createVehicle(payload);
        setSuccess('Vehicle registered and listed in the marketplace.');
      }
      setShowForm(false);
      setEditingId(null);
      await loadVehicles();
      onVehiclesChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save vehicle');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (vehicle) => {
    try {
      setError('');
      await toggleVehicleAvailability(vehicle.id, !vehicle.isListed);
      setSuccess(
        !vehicle.isListed
          ? `${vehicle.registrationNumber} is now marked Available.`
          : `${vehicle.registrationNumber} is now unlisted.`
      );
      await loadVehicles();
      onVehiclesChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change vehicle availability');
    }
  };

  const handleDelete = async (vehicle) => {
    if (!window.confirm(`Delete vehicle ${vehicle.registrationNumber}?`)) return;
    try {
      setError('');
      await deleteVehicle(vehicle.id);
      setSuccess(`Vehicle ${vehicle.registrationNumber} removed.`);
      await loadVehicles();
      onVehiclesChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete vehicle');
    }
  };

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 350 * 1024) {
      setError('Image must be smaller than 350 KB, or paste an image URL.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, imageUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold theme-heading">My Registered Vehicles</h2>
          <p className="text-sm theme-subtle">
            Manage multiple transport vehicles, load capacities, service locations, and pricing.
          </p>
        </div>
        <Button onClick={openCreate} className="rounded-full">
          <Plus className="w-4 h-4" />
          <span>Add Vehicle</span>
        </Button>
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

      {/* Vehicle Create/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="agri-card p-6 space-y-5 border-2 border-primary-500/30">
          <div className="flex items-center justify-between border-b theme-border pb-3">
            <h3 className="font-heading text-lg font-bold theme-heading">
              {editingId ? 'Update Vehicle Details' : 'Register New Transport Vehicle'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-full theme-nav-link"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Vehicle Type *
              </label>
              <select
                value={form.vehicleType}
                onChange={(e) => {
                  const chosen = VEHICLE_TYPES.find((v) => v.value === e.target.value);
                  setForm((prev) => ({
                    ...prev,
                    vehicleType: e.target.value,
                    capacityValue:
                      !editingId && chosen
                        ? prev.capacityUnit === 'tonnes'
                          ? String(chosen.defaultCapacityKg / 1000)
                          : String(chosen.defaultCapacityKg)
                        : prev.capacityValue,
                  }));
                }}
                className="theme-input"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt.value} value={vt.value}>
                    {vt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Registration Number *
              </label>
              <input
                type="text"
                required
                value={form.registrationNumber}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, registrationNumber: e.target.value.toUpperCase() }))
                }
                placeholder="e.g., UP-72-AB-1234"
                className="theme-input uppercase"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Vehicle Model / Name
              </label>
              <input
                type="text"
                value={form.vehicleName}
                onChange={(e) => setForm((prev) => ({ ...prev, vehicleName: e.target.value }))}
                placeholder="e.g., Tata Ace Gold / Mahindra Bolero"
                className="theme-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Load Capacity *
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={form.capacityValue}
                  onChange={(e) => setForm((prev) => ({ ...prev, capacityValue: e.target.value }))}
                  className="theme-input"
                />
                <select
                  value={form.capacityUnit}
                  onChange={(e) => setForm((prev) => ({ ...prev, capacityUnit: e.target.value }))}
                  className="theme-input w-28"
                >
                  <option value="kg">kg</option>
                  <option value="tonnes">tonnes</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Dimensions (Optional)
              </label>
              <input
                type="text"
                value={form.dimensions}
                onChange={(e) => setForm((prev) => ({ ...prev, dimensions: e.target.value }))}
                placeholder="e.g., 8ft × 5ft × 5ft"
                className="theme-input"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Ownership Type
              </label>
              <select
                value={form.ownershipType}
                onChange={(e) => setForm((prev) => ({ ...prev, ownershipType: e.target.value }))}
                className="theme-input"
              >
                <option value="owned">Self Owned</option>
                <option value="fleet">Fleet Operator</option>
                <option value="leased">Leased / Contracted</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Permit / Ownership Notes
              </label>
              <input
                type="text"
                value={form.ownershipDetails}
                onChange={(e) => setForm((prev) => ({ ...prev, ownershipDetails: e.target.value }))}
                placeholder="e.g., State Permit, Insured"
                className="theme-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Driver Name *
              </label>
              <input
                type="text"
                required
                value={form.driverName}
                onChange={(e) => setForm((prev) => ({ ...prev, driverName: e.target.value }))}
                placeholder="e.g., Ramesh Yadav"
                className="theme-input"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold theme-heading mb-1">
                Driver Contact Phone *
              </label>
              <input
                type="tel"
                required
                value={form.driverPhone}
                onChange={(e) => setForm((prev) => ({ ...prev, driverPhone: e.target.value }))}
                placeholder="+91 9876543210"
                className="theme-input"
              />
            </div>
          </div>

          {/* Operating Location & Service Areas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="theme-panel-muted p-4 rounded-2xl space-y-3">
              <LocationSearchInput
                label="Base Operating Location *"
                value={form.operatingLocation}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    operatingLocation: { ...prev.operatingLocation, address: e.target.value },
                  }))
                }
                onLocationSelect={(loc) =>
                  setForm((prev) => ({
                    ...prev,
                    operatingLocation: {
                      ...prev.operatingLocation,
                      address: loc.address,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                    },
                  }))
                }
                placeholder="Search hub city, mandi, or village"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="District"
                  value={form.operatingLocation.district}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      operatingLocation: { ...prev.operatingLocation, district: e.target.value },
                    }))
                  }
                  className="theme-input text-xs"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={form.operatingLocation.state}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      operatingLocation: { ...prev.operatingLocation, state: e.target.value },
                    }))
                  }
                  className="theme-input text-xs"
                />
              </div>
            </div>

            <div className="theme-panel-muted p-4 rounded-2xl space-y-3">
              <div>
                <label className="block text-sm font-semibold theme-heading mb-1">
                  Service Areas / Routes Covered
                </label>
                <input
                  type="text"
                  value={form.serviceAreasText}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, serviceAreasText: e.target.value }))
                  }
                  placeholder="Comma-separated: Pratapgarh, Prayagraj, Lucknow"
                  className="theme-input"
                />
                <p className="text-xs theme-subtle mt-1">
                  Farmers searching these cities/districts will discover your vehicle.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold theme-heading mb-1">
                  Vehicle Photo (Optional URL or Upload)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                    placeholder="https://... or choose file"
                    className="theme-input text-xs"
                  />
                  <label className="theme-button-secondary px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center">
                    Upload
                    <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Pricing Configuration */}
          <div className="theme-panel-muted p-4 rounded-2xl space-y-3">
            <h4 className="text-sm font-bold theme-heading">Pricing Configuration</h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold theme-subtle mb-1">Pricing Method</label>
                <select
                  value={form.pricingModel}
                  onChange={(e) => setForm((prev) => ({ ...prev, pricingModel: e.target.value }))}
                  className="theme-input"
                >
                  <option value="per_km">Per Kilometre (₹/km)</option>
                  <option value="fixed">Fixed Trip Rate (₹)</option>
                  <option value="negotiable">Negotiable</option>
                </select>
              </div>

              {form.pricingModel === 'per_km' && (
                <div>
                  <label className="block text-xs font-semibold theme-subtle mb-1">Rate per km (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.ratePerKm}
                    onChange={(e) => setForm((prev) => ({ ...prev, ratePerKm: e.target.value }))}
                    className="theme-input"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold theme-subtle mb-1">
                  {form.pricingModel === 'fixed' ? 'Fixed Price (₹) *' : 'Base Loading Charge (₹)'}
                </label>
                <input
                  type="number"
                  min={form.pricingModel === 'fixed' ? '1' : '0'}
                  required={form.pricingModel === 'fixed'}
                  value={form.baseRate}
                  onChange={(e) => setForm((prev) => ({ ...prev, baseRate: e.target.value }))}
                  className="theme-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold theme-subtle mb-1">
                  Minimum Trip Charge (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.minCharge}
                  onChange={(e) => setForm((prev) => ({ ...prev, minCharge: e.target.value }))}
                  className="theme-input"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t theme-border">
            <label className="flex items-center gap-2 text-sm font-semibold theme-heading cursor-pointer">
              <input
                type="checkbox"
                checked={form.isListed}
                onChange={(e) => setForm((prev) => ({ ...prev, isListed: e.target.checked }))}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>List as Available in Marketplace immediately</span>
            </label>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{editingId ? 'Save Changes' : 'Register Vehicle'}</span>
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Vehicle List */}
      {loading ? (
        <div className="agri-card p-10 text-center">
          <Loader2 className="w-7 h-7 animate-spin theme-brand-text mx-auto mb-2" />
          <p className="text-sm theme-subtle">Loading your fleet...</p>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="agri-card p-10 text-center space-y-3">
          <Truck className="w-10 h-10 theme-subtle mx-auto opacity-60" />
          <h3 className="font-heading text-lg font-bold theme-heading">No vehicles registered yet</h3>
          <p className="text-sm theme-subtle max-w-md mx-auto">
            Own a pickup, tractor trolley, tempo, or truck? Add your vehicles here to receive
            transport bookings from farmers.
          </p>
          <Button onClick={openCreate} className="rounded-full">
            <Plus className="w-4 h-4" />
            <span>Add Your First Vehicle</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vehicles.map((v) => {
            const isAssigned =
              v.availabilityStatus === 'booked' || v.availabilityStatus === 'in_transit';
            return (
              <div key={v.id} className="agri-card p-5 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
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
                          {v.registrationNumber}
                        </h3>
                        <p className="text-xs theme-subtle truncate">
                          {VEHICLE_TYPE_LABELS[v.vehicleType] || v.vehicleType}
                          {v.vehicleName ? ` • ${v.vehicleName}` : ''}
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

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="theme-panel-muted p-2.5 rounded-xl flex items-center gap-2">
                      <Scale className="w-4 h-4 theme-brand-text flex-shrink-0" />
                      <div>
                        <p className="theme-subtle text-[10px] uppercase font-bold">Capacity</p>
                        <p className="theme-heading font-semibold">{formatWeight(v.loadCapacityKg)}</p>
                      </div>
                    </div>

                    <div className="theme-panel-muted p-2.5 rounded-xl flex items-center gap-2">
                      <IndianRupee className="w-4 h-4 theme-brand-text flex-shrink-0" />
                      <div>
                        <p className="theme-subtle text-[10px] uppercase font-bold">Pricing</p>
                        <p className="theme-heading font-semibold">
                          {v.pricingModel === 'per_km'
                            ? `₹${v.ratePerKm}/km${v.baseRate > 0 ? ` + ₹${v.baseRate}` : ''}`
                            : v.pricingModel === 'fixed'
                            ? `₹${v.baseRate} fixed`
                            : 'Negotiable'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs theme-body">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 theme-brand-text mt-0.5 flex-shrink-0" />
                      <span>
                        <strong>Base:</strong> {v.operatingLocation?.address}
                        {v.serviceAreas?.length > 0 && ` • Covers: ${v.serviceAreas.join(', ')}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 theme-subtle flex-shrink-0" />
                      <span>
                        Driver: {v.driverName} ({v.driverPhone})
                      </span>
                    </div>
                  </div>

                  {v.activeShipmentId && (
                    <div className="status-warning rounded-xl px-3 py-2 text-xs font-semibold">
                      Currently assigned to active shipment: {v.activeShipmentId}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t theme-border">
                  <button
                    type="button"
                    disabled={isAssigned}
                    onClick={() => handleToggleAvailability(v)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border transition ${
                      isAssigned
                        ? 'opacity-50 cursor-not-allowed theme-panel-muted'
                        : v.isListed
                        ? 'status-success'
                        : 'theme-panel-muted theme-subtle'
                    }`}
                  >
                    {v.isListed ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    <span>{v.isListed ? 'Available' : 'Unlisted'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(v)}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isAssigned}
                      onClick={() => handleDelete(v)}
                      className="text-red-600 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
