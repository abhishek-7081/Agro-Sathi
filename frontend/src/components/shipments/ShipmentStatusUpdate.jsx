import { useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { Button } from '../ui/button';

const ShipmentStatusUpdate = ({ shipment, onSubmit, onCancel, loading = false }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    status:
      shipment.status === 'created'
        ? 'picked_up'
        : shipment.status === 'picked_up'
        ? 'in_transit'
        : 'delivered',
    notes: '',
    location: {
      latitude: shipment.currentLocation?.latitude || '',
      longitude: shipment.currentLocation?.longitude || '',
      address: shipment.currentLocation?.address || '',
    },
  });

  const statusTransitions = {
    created: ['picked_up'],
    picked_up: ['in_transit'],
    in_transit: ['delivered'],
    delivered: [],
  };

  const availableStatuses = statusTransitions[shipment.status] || [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLocationChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      location: { ...prev.location, [name]: value },
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="theme-surface-strong rounded-3xl shadow-premium-xl max-w-md w-full overflow-hidden">
        <div className="flex justify-between items-center p-5 border-b theme-border">
          <h2 className="font-heading text-lg font-bold theme-heading">
            {t('shipments.status_modal.title')}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('common.close')}
            className="p-1.5 rounded-full theme-nav-link"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="theme-panel-muted p-3.5 rounded-2xl">
            <p className="text-xs theme-subtle">{t('shipments.shipment_id')}</p>
            <p className="font-bold theme-heading">{shipment.shipmentId}</p>
            <div className="mt-2">
              <p className="text-xs theme-subtle">{t('shipments.status_modal.current_status')}</p>
              <span className="theme-brand-chip inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mt-1">
                {t(`shipments.status_labels.${shipment.status}`, shipment.status)}
              </span>
            </div>
          </div>

          {availableStatuses.length > 0 ? (
            <>
              <div>
                <label className="block text-sm font-semibold theme-heading mb-1.5">
                  {t('shipments.status_modal.update_to')} *
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="theme-input"
                >
                  {availableStatuses.map((status) => (
                    <option key={status} value={status}>
                      {t(`shipments.status_labels.${status}`, status)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold theme-heading mb-1.5">
                  {t('shipments.status_modal.location_optional')}
                </label>
                <div className="space-y-2">
                  <input
                    type="number"
                    name="latitude"
                    placeholder={t('shipments.status_modal.latitude')}
                    step="0.0001"
                    value={formData.location.latitude}
                    onChange={handleLocationChange}
                    className="theme-input"
                  />
                  <input
                    type="number"
                    name="longitude"
                    placeholder={t('shipments.status_modal.longitude')}
                    step="0.0001"
                    value={formData.location.longitude}
                    onChange={handleLocationChange}
                    className="theme-input"
                  />
                  <input
                    type="text"
                    name="address"
                    placeholder={t('shipments.status_modal.address')}
                    value={formData.location.address}
                    onChange={handleLocationChange}
                    className="theme-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold theme-heading mb-1.5">
                  {t('shipments.status_modal.tracking_notes')}
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder={t('shipments.status_modal.notes_placeholder')}
                  rows="3"
                  className="theme-input resize-none"
                />
              </div>

              <div className="flex gap-2.5 pt-3 border-t theme-border">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading
                    ? t('shipments.status_modal.updating')
                    : t('shipments.update_status')}
                </Button>
                <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
                  {t('common.cancel')}
                </Button>
              </div>
            </>
          ) : (
            <div className="status-success p-4 rounded-xl text-sm">
              {t('shipments.status_modal.already_delivered')}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default ShipmentStatusUpdate;
