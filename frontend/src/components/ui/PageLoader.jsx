import { Wheat } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function PageLoader() {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center theme-panel backdrop-blur-xl animate-fade-in">
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="absolute inset-0 bg-primary-500/20 rounded-full blur-2xl animate-pulse" />
          <div className="relative w-20 h-20 rounded-3xl theme-surface-strong flex items-center justify-center">
            <Wheat
              size={40}
              className="theme-brand-text animate-wheat-spin"
              strokeWidth={1.75}
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          <span className="text-xs font-bold uppercase tracking-[0.26em] theme-brand-text">
            {t('common.app_name')}
          </span>
          <span className="text-xs font-medium theme-subtle">
            {t('common.cultivating_insights')}
          </span>
        </div>
      </div>
    </div>
  );
}
