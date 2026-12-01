import { useEffect, useState } from 'react';
import { getUserAlerts } from '../../services/alert.service';
import { useTranslation } from '../../hooks/useTranslation';

export default function AlertHistory() {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const data = await getUserAlerts();
      setAlerts(Array.isArray(data) ? data : data?.alerts || []);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="space-y-4">
      {alerts.length === 0 ? (
        <p className="theme-subtle text-sm py-4">{t('profile.no_alerts')}</p>
      ) : (
        <ul className="space-y-2.5">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="theme-panel-muted flex flex-wrap justify-between items-center gap-2 rounded-2xl p-4"
            >
              <span className="text-sm font-semibold theme-heading">
                {t(`crops_list.${alert.commodity}`, alert.commodity)} @{' '}
                {alert.market || t('common.any')} - ₹{alert.target_price}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  alert.triggered ? 'status-warning' : 'status-success'
                }`}
              >
                {alert.triggered ? t('profile.status_triggered') : t('profile.status_pending')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
