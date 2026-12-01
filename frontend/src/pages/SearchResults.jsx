import { useSearchParams, Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Search, MapPin, TrendingUp, FileSearch } from 'lucide-react';
import { globalSearch } from '../services/search.service';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import SchemeCard from '../components/schemes/SchemeCard';
import Loader from '../components/ui/loader';
import { ROUTES } from '../lib/routes';
import { useTranslation } from '../hooks/useTranslation';

export default function SearchResults() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState({ schemes: [], commodities: [], markets: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (!query) {
      setResults({ schemes: [], commodities: [], markets: [] });
      setLoading(false);
      return undefined;
    }

    setLoading(true);

    globalSearch(query)
      .then((data) => {
        if (active) {
          setResults({
            schemes: data?.schemes || [],
            commodities: data?.commodities || [],
            markets: data?.markets || [],
          });
        }
      })
      .catch(() => {
        if (active) {
          setResults({ schemes: [], commodities: [], markets: [] });
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [query]);

  const totalCount = useMemo(
    () => results.schemes.length + results.commodities.length + results.markets.length,
    [results]
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="py-8 md:py-12 animate-fade-in">
      <div className="mx-auto max-w-6xl px-4 space-y-8">
        <header className="theme-panel rounded-3xl p-6 md:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="theme-brand-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider">
                <Search size={14} />
                <span>{t('search.unified_search')}</span>
              </div>
              <h1 className="font-heading mt-4 text-2xl sm:text-3xl md:text-4xl font-bold theme-heading">
                {t('search.results_for', { query: query || t('search.your_search') })}
              </h1>
              <p className="mt-2 max-w-2xl text-sm sm:text-base theme-subtle">
                {t('search.subtitle')}
              </p>
            </div>

            <div className="theme-panel-muted rounded-2xl px-5 py-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle">
                {t('search.matches_found')}
              </p>
              <p className="mt-1 text-3xl font-bold theme-brand-text">{totalCount}</p>
            </div>
          </div>
        </header>

        {!query ? (
          <div className="theme-panel rounded-3xl p-12 text-center">
            <FileSearch size={32} className="mx-auto theme-brand-text" />
            <p className="mt-4 text-base font-semibold theme-heading">{t('search.empty_prompt')}</p>
          </div>
        ) : (
          <Tabs defaultValue="schemes" className="space-y-6">
            <TabsList className="theme-panel flex w-full flex-wrap gap-2 rounded-2xl p-2">
              <TabsTrigger value="schemes" className="rounded-xl px-4 py-2.5 text-xs font-bold uppercase">
                {t('search.schemes_tab', { count: results.schemes.length })}
              </TabsTrigger>
              <TabsTrigger value="commodities" className="rounded-xl px-4 py-2.5 text-xs font-bold uppercase">
                {t('search.commodities_tab', { count: results.commodities.length })}
              </TabsTrigger>
              <TabsTrigger value="markets" className="rounded-xl px-4 py-2.5 text-xs font-bold uppercase">
                {t('search.markets_tab', { count: results.markets.length })}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="schemes">
              {results.schemes.length ? (
                <div className="grid gap-6 md:grid-cols-2">
                  {results.schemes.map((scheme) => (
                    <SchemeCard key={scheme.id} scheme={scheme} />
                  ))}
                </div>
              ) : (
                <EmptyState message={t('search.no_schemes')} />
              )}
            </TabsContent>

            <TabsContent value="commodities">
              {results.commodities.length ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {results.commodities.map((commodity) => (
                    <Link
                      key={commodity}
                      to={`${ROUTES.markets}?commodity=${encodeURIComponent(commodity)}`}
                      className="agri-card agri-card-interactive flex items-center gap-3.5 p-5"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl theme-brand-chip">
                        <TrendingUp size={18} />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle">
                          {t('search.commodity_label')}
                        </p>
                        <p className="text-base font-bold theme-heading">
                          {t(`crops_list.${commodity}`, commodity)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState message={t('search.no_commodities')} />
              )}
            </TabsContent>

            <TabsContent value="markets">
              {results.markets.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {results.markets.map((market) => (
                    <Link
                      key={`${market.market}-${market.state}`}
                      to={`${ROUTES.markets}?market=${encodeURIComponent(market.market || '')}`}
                      className="agri-card agri-card-interactive flex items-center gap-3.5 p-5"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl theme-brand-chip">
                        <MapPin size={18} />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle">
                          {t('search.market_label')}
                        </p>
                        <p className="text-base font-bold theme-heading">{market.market}</p>
                        <p className="text-sm theme-subtle">{market.state}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState message={t('search.no_markets')} />
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="theme-panel rounded-3xl p-10 text-center">
      <p className="text-sm font-semibold theme-subtle">{message}</p>
    </div>
  );
}
