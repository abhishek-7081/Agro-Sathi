import { useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';

export default function ApplicationHistory() {
  const { t } = useTranslation();
  const [applications] = useState([]);

  return (
    <div className="space-y-4">
      {applications.length === 0 ? (
        <p className="theme-subtle text-sm py-4">{t('profile.no_applications')}</p>
      ) : (
        <ul className="space-y-3">
          {applications.map((app) => (
            <li key={app.id} className="theme-panel-muted rounded-2xl p-4">
              <strong className="theme-heading">{app.scheme?.name}</strong>
              <p className="text-sm theme-body mt-1">
                {t('common.status')}: {t(`schemes.${app.status}`, app.status)}
              </p>
              <p className="text-xs theme-subtle mt-1">
                {new Date(app.application_date).toLocaleDateString()}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
