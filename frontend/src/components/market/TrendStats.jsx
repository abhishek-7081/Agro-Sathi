import { DollarSign, BarChart3, TrendingUp, TrendingDown, ArrowRightLeft } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function TrendStats({ trend }) {
  const { t } = useTranslation();
  const isUp = trend.trend === 'up';

  const stats = [
    {
      label: t('market_trends.stats_current_price'),
      value: `₹${trend.latest_price}`,
      icon: DollarSign,
      pillClass: 'theme-brand-chip',
      valueClass: 'theme-brand-text',
    },
    {
      label: t('market_trends.stats_average_price'),
      value: `₹${trend.average_price}`,
      icon: BarChart3,
      pillClass: 'status-info',
      valueClass: 'theme-heading',
    },
    {
      label: t('market_trends.stats_price_change'),
      value: `${isUp ? '+' : ''}${trend.percentChange}%`,
      icon: isUp ? TrendingUp : TrendingDown,
      pillClass: isUp ? 'status-success' : 'status-danger',
      valueClass: isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
    },
    {
      label: t('market_trends.stats_price_range'),
      value: `₹${trend.min_price} - ₹${trend.max_price}`,
      icon: ArrowRightLeft,
      pillClass: 'status-warning',
      valueClass: 'theme-heading',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-in-up">
      {stats.map((stat, i) => (
        <div
          key={i}
          className="agri-card p-6 relative overflow-hidden"
          style={{ animationDelay: `${i * 0.06}s`, animationFillMode: 'both' }}
        >
          <div className="flex items-center justify-between gap-3 relative z-10">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle mb-1.5">
                {stat.label}
              </p>
              <p className={`text-xl sm:text-2xl font-bold tracking-tight truncate ${stat.valueClass}`}>
                {stat.value}
              </p>
            </div>
            <div className={`p-3.5 rounded-2xl flex-shrink-0 ${stat.pillClass}`}>
              <stat.icon size={22} strokeWidth={2.2} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
