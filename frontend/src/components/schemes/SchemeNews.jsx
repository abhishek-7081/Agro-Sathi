import { useEffect, useState } from 'react';
import { getSchemeNews } from '../../services/schemes.service';
import Loader from '../ui/loader';
import { ExternalLink, Calendar, BookOpen } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from '../../hooks/useTranslation';
import TranslatedText from '../common/TranslatedText';

const SchemeNews = () => {
  const { t } = useTranslation();
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const data = await getSchemeNews();
        const list = Array.isArray(data) ? data : data?.data || [];
        setNews(list.slice(0, 5));
      } catch (err) {
        console.error('Failed to fetch scheme news:', err);
        setError('error');
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  if (loading) return <div className="flex justify-center p-4"><Loader /></div>;
  if (error || news.length === 0) return null;

  return (
    <div className="agri-card p-5 animate-fade-in-up">
      <div className="flex items-center gap-2.5 mb-4">
        <BookOpen className="theme-brand-text flex-shrink-0" size={20} />
        <h2 className="font-heading text-base font-bold theme-heading">
          {t('schemes.latest_news')}
        </h2>
      </div>

      <div className="space-y-3.5">
        {news.map((item, index) => (
          <div
            key={index}
            className="group border-b theme-border last:border-0 pb-3.5 last:pb-0"
          >
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <h3 className="text-sm font-semibold theme-heading group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors line-clamp-2 mb-1.5">
                <TranslatedText text={item.title} />
              </h3>

              <div className="flex flex-wrap items-center gap-2.5 text-xs theme-subtle">
                <span className="theme-brand-chip px-2 py-0.5 rounded-full font-semibold text-[11px]">
                  {typeof item.source === 'object' ? item.source?.title || 'News' : item.source}
                </span>
                <div className="flex items-center gap-1">
                  <Calendar size={12} />
                  <span>
                    {item.pubDate
                      ? format(new Date(item.pubDate), 'MMM d, yyyy')
                      : t('schemes.recent')}
                  </span>
                </div>
                <ExternalLink
                  size={12}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                />
              </div>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SchemeNews;
