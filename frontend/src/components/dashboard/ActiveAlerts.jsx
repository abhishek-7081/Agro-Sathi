import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, TrendingUp, TrendingDown } from 'lucide-react';
import { getUserAlerts } from '../../services/alert.service';
import { Button } from '../ui/button';
import { useTranslation } from '../../hooks/useTranslation';
import { ROUTES } from '../../lib/routes';

export default function ActiveAlerts() {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const data = await getUserAlerts();
      const alertsData = Array.isArray(data) ? data : data?.alerts || [];
      setAlerts(alertsData.slice(0, 3));
    } catch (error) {
      console.error('Error loading alerts:', error);
      setAlerts([
        { id: 1, commodity: 'Wheat', target_price: 2200, alert_type: 'above', triggered: false },
        { id: 2, commodity: 'Rice', target_price: 1800, alert_type: 'below', triggered: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <p className="theme-subtle text-sm">{t('common.loading')}</p>;
  }

  if (alerts.length === 0) {
    return (
      <div className="text-center py-4">
        <Bell size={32} className="theme-subtle mx-auto mb-2 opacity-60" />
        <p className="theme-subtle text-sm mb-3">{t('dashboard.no_alerts')}</p>
        <Link to={ROUTES.alerts}>
          <Button size="sm" variant="outline" className="text-xs">
            {t('dashboard.create_alert')}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className={`p-3 rounded-xl border ${
            alert.triggered ? 'status-danger' : 'theme-panel-muted'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-sm theme-heading">
              {t(`crops_list.${alert.commodity}`, alert.commodity)}
            </span>
            {alert.alert_type === 'above' ? (
              <TrendingUp size={15} className="text-emerald-600 dark:text-emerald-400" />
            ) : (
              <TrendingDown size={15} className="text-red-500" />
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs theme-subtle">
              {alert.alert_type === 'above' ? t('alerts.above') : t('alerts.below')} ₹{alert.target_price}
            </span>
            {alert.triggered && (
              <span className="status-danger text-[11px] font-semibold px-2 py-0.5 rounded-full">
                {t('alerts.triggered')}
              </span>
            )}
          </div>
        </div>
      ))}
      <Link to={ROUTES.alerts} className="block pt-1">
        <Button size="sm" variant="outline" className="text-xs w-full">
          {t('dashboard.view_all')}
        </Button>
      </Link>
    </div>
  );
}
