import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function TrendTable({ trends, selectedIdx, onSelect }) {
  const { t } = useTranslation();

  return (
    <div className="agri-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="theme-surface-soft border-b theme-border">
              <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider theme-subtle">
                {t('market_trends.table_commodity')}
              </th>
              <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider theme-subtle">
                {t('market_trends.table_current')}
              </th>
              <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider theme-subtle">
                {t('market_trends.table_average')}
              </th>
              <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider theme-subtle">
                {t('market_trends.stats_price_range')}
              </th>
              <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider theme-subtle">
                {t('market_trends.table_trend')}
              </th>
              <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-wider theme-subtle text-center">
                {t('market_trends.table_markets')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y theme-border">
            {trends.map((trend, idx) => {
              const isSelected = selectedIdx === idx;
              const isUp = trend.trend === 'up';
              const isDown = trend.trend === 'down';
              const trendLabel = isUp
                ? t('market_trends.trend_up')
                : isDown
                ? t('market_trends.trend_down')
                : t('market_trends.trend_stable');

              return (
                <tr
                  key={idx}
                  onClick={() => onSelect(idx)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-primary-500/10' : 'hover:bg-primary-500/5'
                  }`}
                >
                  <td className="px-6 py-4">
                    <span
                      className={`text-sm font-bold ${
                        isSelected ? 'theme-brand-text' : 'theme-heading'
                      }`}
                    >
                      {t(`crops_list.${trend.commodity}`, trend.commodity)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{trend.latest_price}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium theme-body">₹{trend.average_price}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-semibold theme-subtle">
                      ₹{trend.min_price} - ₹{trend.max_price}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        isUp
                          ? 'status-success'
                          : isDown
                          ? 'status-danger'
                          : 'theme-panel-muted theme-subtle'
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp size={13} />
                      ) : isDown ? (
                        <TrendingDown size={13} />
                      ) : (
                        <Minus size={13} />
                      )}
                      <span>{trendLabel}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl theme-panel-muted theme-heading text-xs font-bold">
                      {trend.markets_count}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
