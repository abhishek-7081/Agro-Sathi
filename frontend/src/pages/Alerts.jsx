import { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import AlertCard from '../components/alerts/AlertCard';
import CreateAlert from '../components/alerts/CreateAlert';
import { getUserAlerts, deleteAlert } from '../services/alert.service';
import Loader from '../components/ui/loader';
import { Bell, Plus, AlertCircle } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';

export default function Alerts() {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const data = await getUserAlerts();
      const alertsData = Array.isArray(data) ? data : data?.alerts || [];
      setAlerts(alertsData);
    } catch (error) {
      console.error('Error loading alerts:', error);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteAlert(id);
      loadAlerts();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 animate-fade-in-up">
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('alerts.title')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-1">{t('alerts.subtitle')}</p>
          </div>

          <Button onClick={() => setShowCreate(true)} className="w-fit rounded-full px-6">
            <Plus size={18} />
            <span>{t('alerts.create_alert')}</span>
          </Button>
        </header>

        {showCreate && (
          <CreateAlert onClose={() => setShowCreate(false)} onSuccess={loadAlerts} />
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader />
          </div>
        ) : alerts.length === 0 ? (
          <div className="theme-panel flex flex-col items-center justify-center py-16 px-4 rounded-3xl border-dashed text-center animate-fade-in">
            <div className="p-4 rounded-2xl theme-brand-chip mb-4">
              <Bell size={40} />
            </div>
            <p className="font-heading text-xl font-bold theme-heading mb-2">
              {t('alerts.no_alerts_yet')}
            </p>
            <p className="theme-subtle text-sm mb-6 max-w-md">
              {t('alerts.create_first_alert_desc')}
            </p>
            <Button onClick={() => setShowCreate(true)} className="rounded-full px-6">
              <Plus size={17} />
              <span>{t('alerts.create_first_alert')}</span>
            </Button>
          </div>
        ) : (
          <>
            <div className="agri-card p-5 flex flex-wrap items-center gap-6 sm:gap-10 animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="p-2.5 theme-brand-chip rounded-xl">
                  <AlertCircle size={22} />
                </div>
                <div>
                  <p className="text-[11px] theme-subtle uppercase font-bold tracking-wider">
                    {t('alerts.active')}
                  </p>
                  <p className="text-2xl font-bold theme-brand-text">{alerts.length}</p>
                </div>
              </div>

              <div className="hidden sm:block w-px h-10 theme-border border-r" />

              <div className="flex items-center gap-3">
                <div className="p-2.5 status-warning rounded-xl">
                  <Bell size={22} />
                </div>
                <div>
                  <p className="text-[11px] theme-subtle uppercase font-bold tracking-wider">
                    {t('alerts.triggered')}
                  </p>
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                    {alerts.filter((a) => a.triggered).length}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {alerts.map((alert, index) => (
                <div
                  key={alert.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.05}s`, animationFillMode: 'both' }}
                >
                  <AlertCard alert={alert} onDelete={handleDelete} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
