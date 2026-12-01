import { useForm } from 'react-hook-form';
import { updateProfile } from '../../services/user.service';
import { Button } from '../ui/button';
import { useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';

export default function EditProfile({ user }) {
  const { t } = useTranslation();
  const { register, handleSubmit } = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      village: user?.village || '',
      district: user?.district || '',
      state: user?.state || '',
      cropsGrown: user?.cropsGrown?.join(', ') || '',
    },
  });
  const [message, setMessage] = useState({ text: '', error: false });

  const onSubmit = async (data) => {
    try {
      const cropsArray = data.cropsGrown
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await updateProfile({ ...data, cropsGrown: cropsArray });
      setMessage({ text: t('profile.profile_updated'), error: false });
    } catch {
      setMessage({ text: t('profile.update_failed'), error: true });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="block text-sm font-semibold theme-heading mb-1.5">
          {t('profile.full_name')}
        </label>
        <input {...register('fullName', { required: true })} className="theme-input" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-semibold theme-heading mb-1.5">
            {t('profile.village')}
          </label>
          <input {...register('village')} className="theme-input" />
        </div>
        <div>
          <label className="block text-sm font-semibold theme-heading mb-1.5">
            {t('profile.district')}
          </label>
          <input {...register('district')} className="theme-input" />
        </div>
        <div>
          <label className="block text-sm font-semibold theme-heading mb-1.5">
            {t('profile.state')}
          </label>
          <input {...register('state')} className="theme-input" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold theme-heading mb-1.5">
          {t('profile.crops_grown')}
        </label>
        <input
          {...register('cropsGrown')}
          placeholder={t('profile.crops_placeholder')}
          className="theme-input"
        />
      </div>
      {message.text && (
        <p className={`text-sm font-medium p-3 rounded-xl ${message.error ? 'status-danger' : 'status-success'}`}>
          {message.text}
        </p>
      )}
      <Button type="submit">{t('profile.save_changes')}</Button>
    </form>
  );
}
