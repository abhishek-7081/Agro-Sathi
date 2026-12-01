import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { getSchemeById, applyToScheme } from '../../services/schemes.service';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '../ui/card';
import { Badge } from '../ui/badge';
import Loader from '../ui/loader';
import { useAuth } from '../../context/AuthContext';
import TranslatedText from '../common/TranslatedText';
import { ROUTES } from '../../lib/routes';

export default function SchemeDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    loadScheme();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadScheme = async () => {
    try {
      const res = await getSchemeById(id);
      setScheme(res?.data || res);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    setApplying(true);
    setStatusMessage('');
    setStatusError('');
    try {
      await applyToScheme(id);
      setStatusMessage(t('schemes.applied_success'));
    } catch {
      setStatusError(t('schemes.applied_failed'));
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <Loader />;
  if (!scheme) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-3xl text-center">
        <p className="theme-subtle mb-4">{t('schemes.no_schemes_found')}</p>
        <Link to={ROUTES.schemes}>
          <Button variant="outline">{t('schemes.back_to_schemes')}</Button>
        </Link>
      </div>
    );
  }

  const benefitsDisplay = Array.isArray(scheme.benefits)
    ? scheme.benefits.join(', ')
    : scheme.benefits;

  const ignore = [
    'id',
    '_id',
    'name',
    'description',
    'category',
    'eligibility',
    'eligibility_criteria',
    'benefits',
    'application_process',
    'documents_required',
    'state_specific',
    'deadline',
    'official_link',
    'website',
    'is_active',
    'created_at',
    'updated_at',
  ];

  const officialUrl = scheme.official_link || scheme.website;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6 animate-fade-in">
      <Link
        to={ROUTES.schemes}
        className="theme-panel inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold theme-heading"
      >
        <ArrowLeft size={14} />
        <span>{t('schemes.back_to_schemes')}</span>
      </Link>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="text-2xl">
            <TranslatedText text={scheme.name || t('schemes.scheme_details')} />
          </CardTitle>
          <Badge>
            {t(`schemes.categories.${scheme.category}`, scheme.category || 'General')}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-5">
          <p className="text-xs theme-subtle theme-panel-muted p-3.5 rounded-xl">
            {t('schemes.govt_data_notice')}
          </p>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider theme-brand-text mb-1">
              {t('schemes.description')}
            </h3>
            <p className="text-sm theme-body leading-relaxed">
              <TranslatedText text={scheme.description || t('schemes.no_description')} />
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider theme-brand-text mb-1">
              {t('schemes.eligibility')}
            </h3>
            <p className="text-sm theme-body leading-relaxed">
              <TranslatedText
                text={scheme.eligibility_criteria || scheme.eligibility || t('schemes.no_eligibility')}
              />
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider theme-brand-text mb-1">
              {t('schemes.benefits')}
            </h3>
            <p className="text-sm theme-body leading-relaxed">
              <TranslatedText text={benefitsDisplay || t('schemes.no_benefits')} />
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider theme-brand-text mb-1">
              {t('schemes.application_process')}
            </h3>
            <p className="text-sm theme-body leading-relaxed">
              <TranslatedText
                text={scheme.application_process || t('schemes.no_application_process')}
              />
            </p>
          </div>

          {scheme.documents_required?.length > 0 && (
            <div>
              <h3 className="font-heading text-sm font-bold uppercase tracking-wider theme-brand-text mb-1">
                {t('schemes.documents_required')}
              </h3>
              <ul className="list-disc pl-5 text-sm theme-body space-y-1">
                {scheme.documents_required.map((doc, i) => (
                  <li key={i}>
                    <TranslatedText text={doc} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {scheme.deadline && (
            <div>
              <h3 className="font-heading text-sm font-bold uppercase tracking-wider theme-brand-text mb-1">
                {t('schemes.deadline')}
              </h3>
              <p className="text-sm theme-body">
                {new Date(scheme.deadline).toLocaleDateString()}
              </p>
            </div>
          )}

          <div>
            {officialUrl ? (
              <a
                href={officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="theme-brand-text text-sm font-semibold hover:underline inline-flex items-center gap-1.5"
              >
                <span>{t('schemes.official_link')}</span>
                <ExternalLink size={14} />
              </a>
            ) : (
              <p className="text-xs theme-subtle">{t('schemes.no_official_link')}</p>
            )}
          </div>

          {Object.entries(scheme)
            .filter(([k, v]) => !ignore.includes(k) && v != null && v !== '')
            .map(([key, value]) => {
              const label = key.replace(/_/g, ' ');
              const display = ['start_date', 'deadline', 'last_updated', 'created_at'].includes(key)
                ? new Date(value).toLocaleDateString()
                : String(value);
              return (
                <div key={key}>
                  <h3 className="font-heading text-xs font-bold uppercase tracking-wider theme-subtle mb-0.5">
                    {label}
                  </h3>
                  <p className="text-sm theme-body">{display}</p>
                </div>
              );
            })}

          {statusMessage && (
            <div className="status-success p-3 rounded-xl text-sm font-semibold">
              {statusMessage}
            </div>
          )}
          {statusError && (
            <div className="status-danger p-3 rounded-xl text-sm font-semibold">
              {statusError}
            </div>
          )}
        </CardContent>

        {user && (
          <CardFooter>
            <Button onClick={handleApply} disabled={applying}>
              {applying ? t('schemes.applying') : t('schemes.apply_now')}
            </Button>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
