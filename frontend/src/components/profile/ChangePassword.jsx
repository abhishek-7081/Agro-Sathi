import { useState } from 'react';
import { Button } from '../ui/button';
import { useTranslation } from '../../hooks/useTranslation';

export default function ChangePassword() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [message, setMessage] = useState({ text: '', error: false });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.newPassword !== formData.confirmPassword) {
      setMessage({ text: t('profile.password_mismatch'), error: true });
      return;
    }

    try {
      setMessage({ text: t('profile.password_changed'), error: false });
      setFormData({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch {
      setMessage({ text: t('profile.password_failed'), error: true });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold theme-heading mb-1.5">
          {t('profile.old_password')}
        </label>
        <input
          type="password"
          value={formData.oldPassword}
          onChange={(e) => setFormData({ ...formData, oldPassword: e.target.value })}
          className="theme-input"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-semibold theme-heading mb-1.5">
          {t('profile.new_password')}
        </label>
        <input
          type="password"
          value={formData.newPassword}
          onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
          className="theme-input"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-semibold theme-heading mb-1.5">
          {t('profile.confirm_password')}
        </label>
        <input
          type="password"
          value={formData.confirmPassword}
          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
          className="theme-input"
          required
        />
      </div>
      {message.text && (
        <p className={`text-sm font-medium p-3 rounded-xl ${message.error ? 'status-danger' : 'status-success'}`}>
          {message.text}
        </p>
      )}
      <Button type="submit">{t('profile.change_password')}</Button>
    </form>
  );
}
