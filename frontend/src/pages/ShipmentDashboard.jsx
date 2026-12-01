import { useState, useEffect } from 'react';
import { Search, Plus, Loader as LoaderIcon, AlertCircle, Truck, Eye } from 'lucide-react';
import ShipmentForm from '../components/shipments/ShipmentForm';
import ShipmentTimeline from '../components/shipments/ShipmentTimeline';
import ShipmentStatusUpdate from '../components/shipments/ShipmentStatusUpdate';
import { Button } from '../components/ui/button';
import { useTranslation } from '../hooks/useTranslation';

const ShipmentDashboard = () => {
  const { t } = useTranslation();
  const [shipments, setShipments] = useState([]);
  const [filteredShipments, setFilteredShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    created: 0,
    pickedUp: 0,
    inTransit: 0,
    delivered: 0,
  });

  const [showForm, setShowForm] = useState(false);
  const [selectedShipmentId, setSelectedShipmentId] = useState(null);
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showStatusUpdate, setShowStatusUpdate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successBanner, setSuccessBanner] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  const authToken = localStorage.getItem('token');

  const statusBadgeClass = (status) => {
    switch (status) {
      case 'created':
        return 'status-warning';
      case 'picked_up':
        return 'status-info';
      case 'in_transit':
        return 'theme-brand-chip';
      case 'delivered':
        return 'status-success';
      default:
        return 'theme-panel-muted theme-subtle';
    }
  };

  const fetchShipments = async () => {
    try {
      setLoading(true);
      setError(null);

      const queryParams = new URLSearchParams();
      if (statusFilter !== 'all') queryParams.append('status', statusFilter);

      const response = await fetch(`${API_URL}/shipments?${queryParams}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError(t('shipments.session_expired'));
          return;
        }
        throw new Error(`API Error: ${response.statusText}`);
      }

      const data = await response.json();
      setShipments(data.shipments || []);

      const statsData = {
        total: data.shipments?.length || 0,
        created: data.shipments?.filter((s) => s.status === 'created').length || 0,
        pickedUp: data.shipments?.filter((s) => s.status === 'picked_up').length || 0,
        inTransit: data.shipments?.filter((s) => s.status === 'in_transit').length || 0,
        delivered: data.shipments?.filter((s) => s.status === 'delivered').length || 0,
      };
      setStats(statsData);
    } catch (err) {
      console.error('Error fetching shipments:', err);
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchShipmentDetails = async (shipmentId) => {
    try {
      const response = await fetch(`${API_URL}/shipments/${shipmentId}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch shipment details');

      const data = await response.json();
      setSelectedShipment(data.shipment);
      setSelectedShipmentId(shipmentId);
    } catch (err) {
      console.error('Error fetching shipment details:', err);
      setError(err.message);
    }
  };

  const handleCreateShipment = async (formData) => {
    try {
      setSubmitting(true);
      setError(null);

      const response = await fetch(`${API_URL}/shipments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create shipment');
      }

      const data = await response.json();
      setShowForm(false);
      setSuccessBanner(t('shipments.create_success', { id: data.shipment.shipmentId }));
      fetchShipments();
    } catch (err) {
      console.error('Error creating shipment:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (formData) => {
    try {
      setSubmitting(true);
      setError(null);

      const response = await fetch(`${API_URL}/shipments/${selectedShipmentId}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: formData.status,
          notes: formData.notes,
          location: formData.location.latitude
            ? {
                latitude: parseFloat(formData.location.latitude),
                longitude: parseFloat(formData.location.longitude),
                address: formData.location.address,
              }
            : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update status');
      }

      setShowStatusUpdate(false);
      setSuccessBanner(t('shipments.status_updated'));
      await fetchShipmentDetails(selectedShipmentId);
      fetchShipments();
    } catch (err) {
      console.error('Error updating status:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewShipment = async (shipmentId) => {
    await fetchShipmentDetails(shipmentId);
  };

  const handleInitiateStatusUpdate = (shipmentId) => {
    handleViewShipment(shipmentId).then(() => {
      setShowStatusUpdate(true);
    });
  };

  useEffect(() => {
    let filtered = shipments;

    if (searchTerm) {
      filtered = filtered.filter(
        (s) =>
          s.shipmentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.cropType.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((s) => s.status === statusFilter);
    }

    setFilteredShipments(filtered);
  }, [shipments, searchTerm, statusFilter]);

  useEffect(() => {
    fetchShipments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl theme-button text-white shadow-agri">
              <Truck size={26} />
            </div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('shipments.title')}
            </h1>
          </div>
          <Button onClick={() => setShowForm(true)} className="w-fit rounded-full px-6">
            <Plus className="w-4 h-4" />
            <span>{t('shipments.new_shipment')}</span>
          </Button>
        </header>

        {error && (
          <div className="status-danger rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-sm">{t('common.error')}</h3>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {successBanner && (
          <div className="status-success rounded-2xl p-4 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{successBanner}</p>
            <button
              type="button"
              onClick={() => setSuccessBanner('')}
              className="text-xs font-bold underline"
            >
              {t('common.close')}
            </button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: t('shipments.total'), value: stats.total, cls: 'theme-heading' },
            { label: t('shipments.created'), value: stats.created, cls: 'text-amber-600 dark:text-amber-400' },
            { label: t('shipments.picked_up'), value: stats.pickedUp, cls: 'text-teal-600 dark:text-teal-400' },
            { label: t('shipments.in_transit'), value: stats.inTransit, cls: 'theme-brand-text' },
            { label: t('shipments.delivered'), value: stats.delivered, cls: 'text-emerald-600 dark:text-emerald-400' },
          ].map((item, idx) => (
            <div key={idx} className="agri-card p-4 sm:p-5">
              <p className="theme-subtle text-xs font-bold uppercase tracking-wider">{item.label}</p>
              <p className={`text-2xl sm:text-3xl font-bold mt-1 ${item.cls}`}>{item.value}</p>
            </div>
          ))}
        </div>

        {/* Search & Filter */}
        <div className="theme-panel rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 theme-subtle" />
              <input
                type="text"
                placeholder={t('shipments.search_placeholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="theme-input pl-10"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="theme-input"
            >
              <option value="all">{t('shipments.all_status')}</option>
              <option value="created">{t('shipments.status_labels.created')}</option>
              <option value="picked_up">{t('shipments.status_labels.picked_up')}</option>
              <option value="in_transit">{t('shipments.status_labels.in_transit')}</option>
              <option value="delivered">{t('shipments.status_labels.delivered')}</option>
            </select>
          </div>

          <p className="text-xs theme-subtle">
            {t('shipments.showing_count', {
              shown: filteredShipments.length,
              total: shipments.length,
            })}
          </p>
        </div>

        {/* Three-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* List */}
          <div className="lg:col-span-4">
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <div className="text-center">
                  <LoaderIcon className="w-8 h-8 theme-brand-text animate-spin mx-auto mb-2" />
                  <p className="theme-subtle text-sm">{t('shipments.loading')}</p>
                </div>
              </div>
            ) : filteredShipments.length > 0 ? (
              <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
                {filteredShipments.map((shipment) => (
                  <div
                    key={shipment.shipmentId}
                    onClick={() => handleViewShipment(shipment.shipmentId)}
                    className={`agri-card cursor-pointer p-4 transition-all ${
                      selectedShipmentId === shipment.shipmentId
                        ? 'ring-2 ring-primary-500'
                        : 'hover:border-primary-500/40'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-bold theme-heading text-sm">{shipment.shipmentId}</p>
                        <p className="text-xs theme-subtle">{shipment.cropType}</p>
                        <p className="text-xs theme-subtle mt-1">{shipment.quantity} kg</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusBadgeClass(
                          shipment.status
                        )}`}
                      >
                        {t(`shipments.status_labels.${shipment.status}`, shipment.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="theme-panel rounded-2xl p-8 text-center">
                <Truck className="w-8 h-8 theme-subtle mx-auto mb-2 opacity-60" />
                <p className="theme-subtle text-sm">{t('shipments.no_shipments')}</p>
              </div>
            )}
          </div>

          {/* Details */}
          {selectedShipment ? (
            <div className="lg:col-span-4">
              <div className="agri-card p-6 space-y-4">
                <h3 className="font-heading text-lg font-bold theme-heading">
                  {t('shipments.details_title')}
                </h3>

                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs theme-subtle">{t('shipments.shipment_id')}</p>
                    <p className="font-semibold theme-heading">{selectedShipment.shipmentId}</p>
                  </div>

                  <div>
                    <p className="text-xs theme-subtle">{t('shipments.crop_type')}</p>
                    <p className="font-semibold theme-heading">{selectedShipment.cropType}</p>
                  </div>

                  <div>
                    <p className="text-xs theme-subtle">{t('shipments.quantity')}</p>
                    <p className="font-semibold theme-heading">{selectedShipment.quantity} kg</p>
                  </div>

                  <div>
                    <p className="text-xs theme-subtle">{t('common.status')}</p>
                    <span
                      className={`font-semibold inline-block px-2.5 py-1 rounded-full text-xs mt-1 ${statusBadgeClass(
                        selectedShipment.status
                      )}`}
                    >
                      {t(
                        `shipments.status_labels.${selectedShipment.status}`,
                        selectedShipment.status
                      )}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs theme-subtle">{t('shipments.driver')}</p>
                    <p className="font-semibold theme-heading">
                      {selectedShipment.driverName || t('shipments.not_assigned')}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs theme-subtle">{t('shipments.vehicle')}</p>
                    <p className="font-semibold theme-heading">
                      {selectedShipment.vehicleNumber} ({selectedShipment.vehicleType || 'N/A'})
                    </p>
                  </div>

                  {selectedShipment.currentLocation && (
                    <div>
                      <p className="text-xs theme-subtle">{t('shipments.current_location')}</p>
                      <p className="font-semibold theme-heading">
                        {selectedShipment.currentLocation.address || t('shipments.gps_update')}
                      </p>
                      <p className="text-xs theme-subtle">
                        Lat: {selectedShipment.currentLocation.latitude?.toFixed(4)}, Lng:{' '}
                        {selectedShipment.currentLocation.longitude?.toFixed(4)}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs theme-subtle">{t('shipments.created_at')}</p>
                    <p className="font-semibold theme-heading">
                      {new Date(selectedShipment.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {selectedShipment.status !== 'delivered' && (
                  <Button
                    onClick={() => handleInitiateStatusUpdate(selectedShipmentId)}
                    className="w-full"
                  >
                    {t('shipments.update_status')}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="lg:col-span-4 theme-panel rounded-2xl p-8 text-center">
              <Eye className="w-8 h-8 theme-subtle mx-auto mb-2 opacity-60" />
              <p className="theme-subtle text-sm">{t('shipments.select_prompt')}</p>
            </div>
          )}

          {/* Timeline */}
          <div className="lg:col-span-4">
            {selectedShipment && (
              <ShipmentTimeline
                timeline={selectedShipment.timeline || []}
                shipmentId={selectedShipmentId}
              />
            )}
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/55 backdrop-blur-sm flex items-start justify-center p-4 sm:p-6"
          onClick={(e) => e.target === e.currentTarget && setShowForm(false)}
        >
          <div className="w-full max-w-2xl my-6">
            <ShipmentForm
              onSubmit={handleCreateShipment}
              onCancel={() => setShowForm(false)}
              loading={submitting}
            />
          </div>
        </div>
      )}

      {showStatusUpdate && selectedShipment && (
        <ShipmentStatusUpdate
          shipment={selectedShipment}
          onSubmit={handleUpdateStatus}
          onCancel={() => setShowStatusUpdate(false)}
          loading={submitting}
        />
      )}
    </div>
  );
};

export default ShipmentDashboard;
