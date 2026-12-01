import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createAlert } from '../../services/alert.service';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';

export default function CreateAlert({ onClose, onSuccess }) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit } = useForm({
    defaultValues: {
      phoneNumber: user?.phone || '',
      alertType: 'above',
    },
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await createAlert(data);
      onSuccess();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('alerts.create_price_alert')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1.5">
              {t('alerts.commodity')}
            </label>
            <input
              {...register('commodity', { required: true })}
              placeholder={t('alerts.commodity_placeholder')}
              className="theme-input"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1.5">
              {t('alerts.market_optional')}
            </label>
            <input
              {...register('market')}
              placeholder={t('alerts.market_placeholder')}
              className="theme-input"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1.5">
              {t('alerts.target_price')}
            </label>
            <input
              type="number"
              step="0.01"
              {...register('targetPrice', { required: true, min: 0 })}
              className="theme-input"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1.5">
              {t('alerts.alert_type')}
            </label>
            <select {...register('alertType')} className="theme-input">
              <option value="above">{t('alerts.above')}</option>
              <option value="below">{t('alerts.below')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold theme-heading mb-1.5">
              {t('alerts.whatsapp_number')}
            </label>
            <input
              type="tel"
              {...register('phoneNumber', { required: true })}
              placeholder={t('alerts.whatsapp_placeholder')}
              className="theme-input"
            />
            <p className="text-xs theme-subtle mt-1.5">{t('alerts.whatsapp_hint')}</p>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? t('alerts.creating') : t('common.create')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
