import { useState, useEffect } from 'react';
import { getUserAlerts, deleteAlert } from '../../services/alert.service';
import AlertCard from './AlertCard';
import CreateAlert from './CreateAlert';
import { Button } from '../ui/button';
import { useTranslation } from '../../hooks/useTranslation';

export default function PriceAlerts() {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState([]);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const data = await getUserAlerts();
      setAlerts(Array.isArray(data) ? data : data?.alerts || []);
    } catch {
      setAlerts([]);
    }
  };

  const handleDelete = async (id) => {
    await deleteAlert(id);
    loadAlerts();
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="font-heading text-2xl font-bold theme-heading">{t('alerts.title')}</h1>
        <Button onClick={() => setShowCreate(true)}>{t('alerts.create_alert')}</Button>
      </div>

      {showCreate && (
        <CreateAlert onClose={() => setShowCreate(false)} onSuccess={loadAlerts} />
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {alerts.map((alert) => (
          <AlertCard key={alert.id} alert={alert} onDelete={handleDelete} />
        ))}
      </div>
    </div>
  );
}
