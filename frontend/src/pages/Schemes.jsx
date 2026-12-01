import { useState, useEffect } from 'react';
import { getSchemes } from '../services/schemes.service';
import SchemeCard from '../components/schemes/SchemeCard';
import SchemeFilters from '../components/schemes/SchemeFilters';
import SchemeNews from '../components/schemes/SchemeNews';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import Loader from '../components/ui/loader';
import { Search, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';

export default function Schemes() {
  const { t } = useTranslation();
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ category: '', state: '', search: '' });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });

  useEffect(() => {
    loadSchemes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, pagination.page]);

  const loadSchemes = async () => {
    setLoading(true);
    try {
      const response = await getSchemes({
        ...filters,
        page: pagination.page,
        limit: pagination.limit,
      });
      const schemeData = Array.isArray(response) ? response : response.data || [];
      const total = response.pagination?.total ?? schemeData.length ?? 0;
      setSchemes(schemeData);
      setPagination((prev) => ({ ...prev, total }));
    } catch (error) {
      console.error('Error loading schemes:', error);
      setSchemes([]);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl">
        <header className="mb-8 animate-fade-in-up">
          <h1 className="font-heading text-3xl md:text-4xl font-bold mb-2 theme-heading">
            {t('schemes.title')}
          </h1>
          <p className="theme-subtle text-sm sm:text-base">{t('schemes.subtitle')}</p>
        </header>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <aside className="w-full lg:w-72 flex-shrink-0 space-y-6">
            <div className="lg:sticky lg:top-24 p-5 rounded-3xl theme-panel">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-heading text-base font-bold theme-heading">
                  {t('schemes.filters')}
                </h2>
                {(filters.category || filters.state || filters.search) && (
                  <button
                    type="button"
                    onClick={() => setFilters({ category: '', state: '', search: '' })}
                    className="text-xs font-semibold theme-brand-text hover:underline"
                  >
                    {t('schemes.clear_filters')}
                  </button>
                )}
              </div>
              <SchemeFilters filters={filters} setFilters={setFilters} />
            </div>

            <SchemeNews />
          </aside>

          <main className="flex-1 w-full min-w-0 space-y-6">
            <div>
              <div className="relative">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 theme-brand-text pointer-events-none"
                  size={18}
                />
                <Input
                  type="search"
                  placeholder={t('schemes.search_placeholder')}
                  value={filters.search}
                  onChange={(e) => {
                    setPagination((p) => ({ ...p, page: 1 }));
                    setFilters({ ...filters, search: e.target.value });
                  }}
                  className="pl-11 pr-10 py-3 rounded-2xl"
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => setFilters({ ...filters, search: '' })}
                    aria-label={t('common.close')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 theme-subtle hover:text-primary-600"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              {filters.search && (
                <p className="mt-2 text-xs theme-subtle">
                  {t('schemes.searching_for')}{' '}
                  <span className="font-semibold theme-heading">"{filters.search}"</span>
                </p>
              )}
            </div>

            {loading ? (
              <div className="flex justify-center items-center py-20">
                <Loader />
              </div>
            ) : (
              <>
                {schemes.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {schemes.map((scheme, idx) => (
                      <div
                        key={scheme.id}
                        className="animate-fade-in-up"
                        style={{
                          animationDelay: `${Math.min(idx * 0.05, 0.25)}s`,
                          animationFillMode: 'both',
                        }}
                      >
                        <SchemeCard scheme={scheme} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="theme-panel rounded-3xl text-center py-16 px-4">
                    <p className="text-lg font-bold theme-heading mb-1">
                      {t('schemes.no_schemes_found')}
                    </p>
                    <p className="text-sm theme-subtle">{t('schemes.try_adjusting_search')}</p>
                  </div>
                )}

                {schemes.length > 0 && (
                  <div className="theme-panel-muted p-4 rounded-2xl">
                    <p className="text-sm theme-body font-medium">
                      {t('schemes.showing_summary', { count: schemes.length })}
                    </p>
                  </div>
                )}

                {schemes.length > 0 && totalPages > 1 && (
                  <div className="theme-panel flex flex-wrap items-center justify-center gap-4 p-4 rounded-2xl">
                    <Button
                      onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                      disabled={pagination.page === 1}
                    >
                      <ChevronLeft size={16} />
                      <span>{t('common.previous')}</span>
                    </Button>
                    <span className="theme-heading text-sm font-semibold">
                      {t('schemes.page')}{' '}
                      <span className="theme-brand-text">{pagination.page}</span>{' '}
                      {t('schemes.of')}{' '}
                      <span className="theme-brand-text">{totalPages}</span>
                    </span>
                    <Button
                      onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                      disabled={pagination.page >= totalPages}
                    >
                      <span>{t('common.next')}</span>
                      <ChevronRight size={16} />
                    </Button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
