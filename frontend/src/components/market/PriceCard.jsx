import { TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function PriceCard({ price, onClick }) {
  const { t } = useTranslation();
  const trend = price.trend || 'up';
  const isUp = trend === 'up';

  return (
    <div
      className="agri-card agri-card-interactive p-6 cursor-pointer"
      onClick={onClick}
    >
      <div className="flex justify-between items-start gap-3 mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-heading font-bold text-lg theme-heading mb-0.5 truncate">
            {t(`crops_list.${price.commodity}`, price.commodity)}
          </h3>
          <p className="text-sm font-medium theme-body truncate">{price.market}</p>
          <p className="text-xs theme-subtle">{price.state}</p>
        </div>
        <div
          className={`flex items-center justify-center w-11 h-11 rounded-2xl flex-shrink-0 ${
            isUp ? 'status-success' : 'status-danger'
          }`}
        >
          {isUp ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
        </div>
      </div>

      <div className="theme-panel-muted grid grid-cols-3 gap-2 mb-4 p-3.5 rounded-2xl">
        <div className="text-center">
          <p className="text-[11px] font-medium theme-subtle mb-0.5">{t('markets.min')}</p>
          <p className="font-bold text-sm sm:text-base theme-heading">₹{price.min_price}</p>
        </div>
        <div className="text-center border-x theme-border px-1">
          <p className="text-[11px] font-medium theme-subtle mb-0.5">{t('markets.current')}</p>
          <p
            className={`font-bold text-sm sm:text-base ${
              isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            ₹{price.modal_price}
          </p>
        </div>
        <div className="text-center">
          <p className="text-[11px] font-medium theme-subtle mb-0.5">{t('markets.max')}</p>
          <p className="font-bold text-sm sm:text-base theme-heading">₹{price.max_price}</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs theme-subtle">
        <p className="inline-flex items-center gap-1.5">
          <Calendar size={13} />
          <span>{new Date(price.price_date).toLocaleDateString()}</span>
        </p>
        <span
          className={`px-2.5 py-1 rounded-full font-semibold text-xs ${
            isUp ? 'status-success' : 'status-danger'
          }`}
        >
          {isUp ? `↑ ${t('markets.up')}` : `↓ ${t('markets.down')}`}
        </span>
      </div>
    </div>
  );
}
