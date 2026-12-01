import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import LocationSearchInput from '../common/LocationSearchInput';
import { useTranslation } from '../../hooks/useTranslation';
import { Button } from '../ui/button';

const ShipmentForm = ({ onSubmit, onCancel, loading = false, initialData = null }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState(
    initialData || {
      cropType: '',
      quantity: '',
      driverName: '',
      vehicleNumber: '',
      vehicleType: 'truck',
      pickupLocation: { latitude: '', longitude: '', address: '' },
      deliveryLocation: { latitude: '', longitude: '', address: '' },
      routeDetails: '',
      estimatedDeliveryDate: '',
      notes: '',
      phoneNumber: '',
      email: '',
    }
  );

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleLocationChange = (e, location, field) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [location]: {
        ...prev[location],
        [field]: value,
      },
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.cropType.trim()) newErrors.cropType = t('shipments.form.err_crop');
    if (!formData.quantity || isNaN(formData.quantity)) newErrors.quantity = t('shipments.form.err_quantity');
    if (!formData.driverName.trim()) newErrors.driverName = t('shipments.form.err_driver');
    if (!formData.vehicleNumber.trim()) newErrors.vehicleNumber = t('shipments.form.err_vehicle');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSubmit(formData);
  };

  return (
    <div className="theme-surface-strong rounded-3xl shadow-premium-xl w-full overflow-hidden">
      <div className="hero-glossy px-6 py-5 flex justify-between items-center text-white">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 rounded-xl p-2">
            <Plus className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-white">
              {t('shipments.form.title')}
            </h2>
            <p className="text-emerald-100 text-xs mt-0.5">{t('shipments.form.subtitle')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-2 hover:bg-white/20 rounded-full transition text-white"
          title={t('common.close')}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div>
          <h3 className="text-xs font-bold theme-brand-text uppercase tracking-wider mb-3">
            {t('shipments.form.basic_info')}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.crop_type')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="cropType"
                value={formData.cropType}
                onChange={handleChange}
                placeholder={t('shipments.form.crop_placeholder')}
                className="theme-input"
              />
              {errors.cropType && <p className="text-red-500 text-xs mt-1">{errors.cropType}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.quantity_kg')} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                placeholder={t('shipments.form.quantity_placeholder')}
                className="theme-input"
              />
              {errors.quantity && <p className="text-red-500 text-xs mt-1">{errors.quantity}</p>}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold theme-brand-text uppercase tracking-wider mb-3">
            {t('shipments.form.transport_info')}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.driver_name')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="driverName"
                value={formData.driverName}
                onChange={handleChange}
                placeholder={t('shipments.form.driver_placeholder')}
                className="theme-input"
              />
              {errors.driverName && <p className="text-red-500 text-xs mt-1">{errors.driverName}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.vehicle_number')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="vehicleNumber"
                value={formData.vehicleNumber}
                onChange={handleChange}
                placeholder={t('shipments.form.vehicle_placeholder')}
                className="theme-input"
              />
              {errors.vehicleNumber && (
                <p className="text-red-500 text-xs mt-1">{errors.vehicleNumber}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.vehicle_type')}
              </label>
              <select
                name="vehicleType"
                value={formData.vehicleType}
                onChange={handleChange}
                className="theme-input"
              >
                <option value="truck">{t('shipments.form.truck')}</option>
                <option value="van">{t('shipments.form.van')}</option>
                <option value="bicycle">{t('shipments.form.bicycle')}</option>
                <option value="motorcycle">{t('shipments.form.motorcycle')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.route_details')}
              </label>
              <input
                type="text"
                name="routeDetails"
                value={formData.routeDetails}
                onChange={handleChange}
                placeholder={t('shipments.form.route_placeholder')}
                className="theme-input"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold theme-brand-text uppercase tracking-wider mb-3">
            {t('shipments.form.location_info')}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 theme-panel-muted rounded-2xl">
              <h4 className="font-semibold theme-heading text-sm mb-2.5">
                {t('shipments.form.pickup_location')}
              </h4>
              <LocationSearchInput
                label={t('shipments.form.search_pickup')}
                value={formData.pickupLocation}
                onChange={(e) =>
                  handleLocationChange({ target: { value: e.target.value } }, 'pickupLocation', 'address')
                }
                onLocationSelect={(loc) => setFormData((prev) => ({ ...prev, pickupLocation: loc }))}
                placeholder={t('shipments.form.enter_pickup')}
              />
              <div className="mt-2 text-xs theme-subtle font-mono">
                {formData.pickupLocation.latitude
                  ? `${formData.pickupLocation.latitude}, ${formData.pickupLocation.longitude}`
                  : t('shipments.form.no_coords')}
              </div>
            </div>

            <div className="p-4 theme-panel-muted rounded-2xl">
              <h4 className="font-semibold theme-heading text-sm mb-2.5">
                {t('shipments.form.delivery_location')}
              </h4>
              <LocationSearchInput
                label={t('shipments.form.search_delivery')}
                value={formData.deliveryLocation}
                onChange={(e) =>
                  handleLocationChange(
                    { target: { value: e.target.value } },
                    'deliveryLocation',
                    'address'
                  )
                }
                onLocationSelect={(loc) =>
                  setFormData((prev) => ({ ...prev, deliveryLocation: loc }))
                }
                placeholder={t('shipments.form.enter_delivery')}
              />
              <div className="mt-2 text-xs theme-subtle font-mono">
                {formData.deliveryLocation.latitude
                  ? `${formData.deliveryLocation.latitude}, ${formData.deliveryLocation.longitude}`
                  : t('shipments.form.no_coords')}
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold theme-brand-text uppercase tracking-wider mb-3">
            {t('shipments.form.additional_info')}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.estimated_delivery')}
              </label>
              <input
                type="date"
                name="estimatedDeliveryDate"
                value={formData.estimatedDeliveryDate}
                onChange={handleChange}
                className="theme-input"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.contact_phone')}{' '}
                <span className="theme-subtle font-normal text-xs">({t('common.optional')})</span>
              </label>
              <input
                type="tel"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="+91 9876543210"
                className="theme-input"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.email')}{' '}
                <span className="theme-subtle font-normal text-xs">({t('common.optional')})</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="farmer@example.com"
                className="theme-input"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold theme-heading mb-1.5">
                {t('shipments.form.special_instructions')}{' '}
                <span className="theme-subtle font-normal text-xs">({t('common.optional')})</span>
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder={t('shipments.form.instructions_placeholder')}
                rows="3"
                className="theme-input resize-none"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-3 border-t theme-border">
          <Button type="submit" disabled={loading} className="flex-1 py-3">
            <Plus className="w-4 h-4" />
            <span>{loading ? t('shipments.form.creating') : t('shipments.form.create_btn')}</span>
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1 py-3">
            {t('common.cancel')}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ShipmentForm;
