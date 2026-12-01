import { useState, useEffect } from 'react';
import { getPriceTrends } from '../services/market.service';
import { BarChart3, TrendingUp, Stars } from 'lucide-react';
import Loader from '../components/ui/loader';
import { useTranslation } from '../hooks/useTranslation';
import TrendStats from '../components/market/TrendStats';
import TrendTable from '../components/market/TrendTable';

export default function MarketTrends() {
  const { t } = useTranslation();
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrend, setSelectedTrend] = useState(0);

  useEffect(() => {
    loadTrends();
  }, []);

  const loadTrends = async () => {
    try {
      setLoading(true);
      const data = await getPriceTrends();
      const list = Array.isArray(data) ? data : data?.data || [];
      setTrends(list);
      if (list.length > 0) setSelectedTrend(0);
    } catch (error) {
      console.error('Error loading trends:', error);
    } finally {
      setLoading(false);
    }
  };

  const currentTrend = trends[selectedTrend] || {};

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fade-in-up">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl theme-button shadow-agri text-white">
              <BarChart3 size={28} />
            </div>
            <div>
              <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
                {t('market_trends.title')}
              </h1>
              <p className="theme-subtle text-sm mt-1 flex items-center gap-1.5">
                <Stars size={14} className="theme-brand-text flex-shrink-0" />
                <span>{t('market_trends.subtitle')}</span>
              </p>
            </div>
          </div>

          {trends.length > 0 && (
            <div className="theme-panel flex items-center gap-3 p-2 rounded-2xl w-full md:w-auto">
              <span className="text-xs font-bold uppercase tracking-wider theme-subtle px-2 whitespace-nowrap">
                {t('market_trends.select_commodity')}
              </span>
              <select
                value={selectedTrend}
                onChange={(e) => setSelectedTrend(Number(e.target.value))}
                className="theme-input py-2 min-w-[160px]"
              >
                {trends.map((item, idx) => (
                  <option key={idx} value={idx}>
                    {t(`crops_list.${item.commodity}`, item.commodity)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </header>

        {loading ? (
          <div className="py-20">
            <Loader label={t('market_trends.analyzing_data')} />
          </div>
        ) : (
          <div className="space-y-8">
            {trends.length > 0 && <TrendStats trend={currentTrend} />}

            <div className="space-y-4 animate-fade-in-up">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-heading text-lg font-bold theme-heading flex items-center gap-2.5">
                  <TrendingUp size={20} className="theme-brand-text" />
                  <span>{t('market_trends.comprehensive_analysis')}</span>
                </h2>
                <span className="text-xs font-medium theme-subtle">
                  {t('market_trends.showing_count', { count: trends.length })}
                </span>
              </div>
              <TrendTable
                trends={trends}
                selectedIdx={selectedTrend}
                onSelect={setSelectedTrend}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
