import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getLatestPrices } from '../services/market.service';
import PriceCard from '../components/market/PriceCard';
import PriceChart from '../components/market/PriceChart';
import FilterBar from '../components/market/FilterBar';
import Loader from '../components/ui/loader';
import { Button } from '../components/ui/button';
import { TrendingUp, TrendingDown, RefreshCw, Package } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';

export default function Markets() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [prices, setPrices] = useState([]);
  const [filteredPrices, setFilteredPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedCommodity, setSelectedCommodity] = useState(null);
  const [selectedMarket, setSelectedMarket] = useState(null);
  const [filters, setFilters] = useState({
    commodity: searchParams.get('commodity') || '',
    state: '',
    market: searchParams.get('market') || '',
  });

  useEffect(() => {
    loadPrices();
    const interval = setInterval(() => {
      loadPrices(true);
    }, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let filtered = prices;
    if (filters.commodity) {
      filtered = filtered.filter((p) =>
        p.commodity?.toLowerCase().includes(filters.commodity.toLowerCase())
      );
    }
    if (filters.state) {
      filtered = filtered.filter((p) => p.state === filters.state);
    }
    if (filters.market) {
      filtered = filtered.filter((p) =>
        p.market?.toLowerCase().includes(filters.market.toLowerCase())
      );
    }
    setFilteredPrices(filtered);
  }, [filters, prices]);

  const loadPrices = async (isAutoRefresh = false) => {
    if (!isAutoRefresh) setRefreshing(true);
    try {
      const data = await getLatestPrices();
      const list = Array.isArray(data) ? data : data?.data || data?.prices || [];
      setPrices(list);
      setFilteredPrices(list);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (error) {
      console.error('Error loading prices:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const upTrend = filteredPrices.filter((p) => p.trend === 'up').length;
  const downTrend = filteredPrices.filter((p) => p.trend === 'down').length;

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up">
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('markets.title')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-1">{t('markets.subtitle')}</p>
            {lastUpdated && (
              <p className="theme-subtle text-xs mt-1.5">
                {t('common.last_updated')}: {lastUpdated}
              </p>
            )}
          </div>
          <Button onClick={() => loadPrices(false)} disabled={refreshing} className="w-fit">
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? t('common.refreshing') : t('common.refresh')}</span>
          </Button>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="agri-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider theme-subtle">
                {t('markets.total_commodities')}
              </p>
              <p className="text-3xl font-bold theme-brand-text mt-1">{filteredPrices.length}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl theme-brand-chip flex items-center justify-center">
              <Package size={24} />
            </div>
          </div>

          <div className="agri-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider theme-subtle">
                {t('markets.price_increase')}
              </p>
              <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                ↑ {upTrend}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl status-success flex items-center justify-center">
              <TrendingUp size={24} />
            </div>
          </div>

          <div className="agri-card p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider theme-subtle">
                {t('markets.price_decrease')}
              </p>
              <p className="text-3xl font-bold text-red-600 dark:text-red-400 mt-1">
                ↓ {downTrend}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl status-danger flex items-center justify-center">
              <TrendingDown size={24} />
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <FilterBar filters={filters} setFilters={setFilters} />

        {/* Selected Chart */}
        {selectedCommodity && selectedMarket && (
          <div className="agri-card p-6 animate-fade-in">
            <h2 className="font-heading text-lg font-bold mb-4 theme-heading">
              {t('markets.price_trend')}:{' '}
              <span className="theme-brand-text">
                {t(`crops_list.${selectedCommodity}`, selectedCommodity)}
              </span>{' '}
              {t('markets.at')} <span className="theme-brand-text">{selectedMarket}</span>
            </h2>
            <PriceChart commodity={selectedCommodity} market={selectedMarket} />
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader />
          </div>
        ) : filteredPrices.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPrices.map((price, idx) => (
              <div
                key={price.id || `${price.commodity}-${price.market}-${idx}`}
                className="animate-fade-in-up"
                style={{ animationDelay: `${Math.min(idx * 0.04, 0.25)}s`, animationFillMode: 'both' }}
              >
                <PriceCard
                  price={price}
                  onClick={() => {
                    setSelectedCommodity(price.commodity);
                    setSelectedMarket(price.market);
                  }}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="theme-panel rounded-3xl text-center py-16 px-4">
            <p className="text-lg font-bold theme-heading mb-1">{t('markets.no_prices_found')}</p>
            <p className="text-sm theme-subtle">{t('markets.try_adjusting_filters')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
