import { Wheat } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function Loader({ label }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="relative w-14 h-14 flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border-4 border-primary-200/50 dark:border-primary-900 border-t-primary-600 animate-spin"
          aria-hidden="true"
        />
        <Wheat
          size={24}
          className="theme-brand-text animate-wheat-spin relative z-10"
          strokeWidth={2.2}
        />
      </div>
      <div className="mt-5 flex items-center gap-1">
        <span className="theme-heading font-semibold text-sm">{label || t('common.loading')}</span>
      </div>
      <p className="mt-1.5 text-xs theme-subtle">{t('common.please_wait')}</p>
    </div>
  );
}
