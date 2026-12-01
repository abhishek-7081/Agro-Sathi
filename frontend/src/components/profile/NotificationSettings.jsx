import { useEffect, useState } from 'react';
import { getNotificationPrefs, updateNotificationPrefs } from '../../services/user.service';
import { useTranslation } from '../../hooks/useTranslation';

export default function NotificationSettings() {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useState({ sms: true, whatsapp: false });
  const [message, setMessage] = useState({ text: '', error: false });

  useEffect(() => {
    getNotificationPrefs()
      .then((res) => {
        if (res) setPrefs(res);
      })
      .catch(() => {});
  }, []);

  const handleToggle = (key) => {
    const newPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(newPrefs);
    updateNotificationPrefs(newPrefs)
      .then(() => setMessage({ text: t('profile.preferences_updated'), error: false }))
      .catch(() => setMessage({ text: t('common.error'), error: true }));
  };

  return (
    <div className="space-y-4">
      <label className="theme-panel-muted flex items-center justify-between p-4 rounded-2xl cursor-pointer">
        <span className="font-semibold text-sm theme-heading">
          {t('profile.sms_notifications')}
        </span>
        <input
          type="checkbox"
          checked={!!prefs.sms}
          onChange={() => handleToggle('sms')}
          className="h-5 w-5 accent-primary-600 rounded"
        />
      </label>

      <label className="theme-panel-muted flex items-center justify-between p-4 rounded-2xl cursor-pointer">
        <span className="font-semibold text-sm theme-heading">
          {t('profile.whatsapp_notifications')}
        </span>
        <input
          type="checkbox"
          checked={!!prefs.whatsapp}
          onChange={() => handleToggle('whatsapp')}
          className="h-5 w-5 accent-primary-600 rounded"
        />
      </label>

      {message.text && (
        <p className={`text-sm font-medium p-3 rounded-xl ${message.error ? 'status-danger' : 'status-success'}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
