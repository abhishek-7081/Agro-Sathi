import { useEffect, useState } from 'react';
import { getLatestPrices } from '../../services/market.service';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { Button } from '../ui/button';
import { useTranslation } from '../../hooks/useTranslation';
import { ROUTES } from '../../lib/routes';

export default function PriceSummary({ state }) {
  const { t } = useTranslation();
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fallbackPrices = [
      { id: 1, commodity: 'Wheat', market: 'Delhi', modal_price: 2180, trend: 'up' },
      { id: 2, commodity: 'Rice', market: 'Mumbai', modal_price: 1850, trend: 'down' },
      { id: 3, commodity: 'Cotton', market: 'Ahmedabad', modal_price: 6200, trend: 'up' },
    ];

    if (!state) {
      setPrices(fallbackPrices);
      setLoading(false);
      return;
    }

    getLatestPrices({ state, limit: 3 })
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.prices || data?.data || [];
        setPrices(list.length ? list : fallbackPrices);
      })
      .catch((error) => {
        console.error('Error fetching prices:', error);
        setPrices(fallbackPrices);
      })
      .finally(() => setLoading(false));
  }, [state]);

  if (loading) return <div className="theme-subtle text-sm">{t('common.loading')}</div>;
  if (prices.length === 0) return <div className="theme-subtle text-sm">{t('dashboard.no_prices')}</div>;

  return (
    <div>
      <ul className="space-y-2.5 mb-4">
        {prices.map((p) => (
          <li
            key={p.id}
            className="theme-panel-muted flex items-center justify-between p-3 rounded-xl transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm theme-heading truncate">
                  {t(`crops_list.${p.commodity}`, p.commodity)}
                </span>
                {p.trend === 'up' ? (
                  <TrendingUp size={14} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                ) : (
                  <TrendingDown size={14} className="text-red-500 flex-shrink-0" />
                )}
              </div>
              <span className="text-xs theme-subtle">{p.market}</span>
            </div>
            <span className="font-bold text-sm theme-brand-text">₹{p.modal_price}</span>
          </li>
        ))}
      </ul>
      <Link to={ROUTES.markets}>
        <Button size="sm" variant="outline" className="w-full text-xs">
          <span>{t('dashboard.view_all_prices')}</span>
          <ArrowRight size={12} />
        </Button>
      </Link>
    </div>
  );
}
