import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  ShieldCheck,
  Sprout,
  Bug,
  Image as ImageIcon,
  Printer,
  AlertTriangle,
  FileText,
  Activity,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { useTranslation } from '../../hooks/useTranslation';
import TranslatedText from '../common/TranslatedText';

export default function PredictionResult({ result, onBack }) {
  const { t } = useTranslation();

  const handlePrint = () => {
    window.print();
  };

  const radius = 36;
  const strokeWidth = 7;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (result.confidence / 100) * circumference;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr] animate-fade-in-up print:grid-cols-1">
      <Card>
        <div
          className={`p-6 md:p-7 text-white flex flex-wrap items-center justify-between gap-4 ${
            result.isHealthy
              ? 'hero-glossy'
              : 'bg-gradient-to-r from-amber-600 to-rose-600 dark:from-amber-700 dark:to-rose-700'
          }`}
        >
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-85">
              {t('prediction.diagnostic_assessment')}
            </span>
            <h2 className="font-heading text-2xl font-bold text-white flex items-center gap-2">
              <ShieldCheck size={24} />
              <span>{t('prediction.analysis_report')}</span>
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm px-4 py-1.5 text-xs font-bold uppercase tracking-wider">
            {result.isHealthy ? (
              <>
                <CheckCircle2 size={15} className="text-emerald-200" />
                <span>{t('prediction.healthy_status')}</span>
              </>
            ) : (
              <>
                <AlertTriangle size={15} className="text-amber-200" />
                <span>{t('prediction.issue_detected')}</span>
              </>
            )}
          </div>
        </div>

        <CardContent className="space-y-7 p-6 md:p-8">
          <div className="grid gap-6 md:grid-cols-[0.9fr_1.1fr]">
            <div className="relative theme-panel-muted rounded-2xl overflow-hidden min-h-[240px] flex items-center justify-center">
              {result.imagePreview ? (
                <>
                  <img
                    src={result.imagePreview}
                    alt={t('prediction.leaf_photo')}
                    className="h-full w-full object-cover max-h-[280px]"
                  />
                  <div className="absolute bottom-2.5 right-2.5 bg-black/65 backdrop-blur-sm text-[10px] text-white px-2.5 py-1 rounded-full font-mono">
                    {t('prediction.regions_analyzed')}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-center">
                  <ImageIcon size={32} className="theme-brand-text mb-2" />
                  <p className="text-xs font-semibold theme-subtle">{t('prediction.no_image')}</p>
                </div>
              )}
            </div>

            <div className="space-y-5 flex flex-col justify-between">
              <div className="flex items-center gap-4">
                <div className="relative flex items-center justify-center h-20 w-20 flex-shrink-0">
                  <svg className="w-full h-full -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      className="stroke-primary-500/15 fill-transparent"
                      strokeWidth={strokeWidth}
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      className={`fill-transparent transition-all duration-700 ${
                        result.isHealthy
                          ? 'stroke-emerald-500'
                          : result.confidence > 75
                          ? 'stroke-rose-500'
                          : 'stroke-amber-500'
                      }`}
                      strokeWidth={strokeWidth}
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-sm font-bold theme-heading">
                    {result.confidence}%
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider theme-brand-text">
                    {t('prediction.primary_diagnosis')}
                  </span>
                  <h3 className="font-heading text-xl font-bold theme-heading mt-0.5">
                    {result.isHealthy ? (
                      t('prediction.healthy_leaf')
                    ) : (
                      <TranslatedText text={result.disease} />
                    )}
                  </h3>
                  <p className="text-xs theme-subtle mt-1 font-semibold">
                    {t('prediction.crop_family')}:{' '}
                    <span className="theme-brand-text">
                      {t(`prediction.crops.${result.crop}`, result.crop)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="theme-panel-muted rounded-xl p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider theme-subtle">
                    {t('prediction.classifier_output')}
                  </p>
                  <p className="mt-1 text-xs font-mono font-bold theme-heading truncate" title={result.predictedClass}>
                    {result.predictedClass}
                  </p>
                </div>

                <div className="theme-panel-muted rounded-xl p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider theme-subtle">
                    {t('prediction.health_status')}
                  </p>
                  <p className="mt-1 text-xs font-bold theme-heading">
                    {result.isHealthy
                      ? t('prediction.healthy_sample')
                      : t('prediction.infected_sample')}
                  </p>
                </div>
              </div>

              {result.notes && (
                <div className="theme-panel-muted rounded-xl p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider theme-subtle">
                    {t('prediction.field_notes')}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed theme-heading">{result.notes}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3.5">
            <h3 className="font-heading flex items-center gap-2 text-sm font-bold uppercase tracking-wider theme-heading border-b theme-border pb-2">
              <Sprout size={16} className="theme-brand-text" />
              <span>{t('prediction.action_protocol')}</span>
            </h3>

            <div className="grid gap-3.5 sm:grid-cols-3">
              {result.recommendations.map((rec, index) => {
                let badgeClass = 'status-success';
                let icon = <Sprout size={15} />;
                let header = t('prediction.culture_response');

                if (index === 0) {
                  badgeClass = 'status-info';
                  icon = <Droplets size={15} />;
                  header = t('prediction.water_airflow');
                } else if (index === 2) {
                  badgeClass = 'status-danger';
                  icon = <Bug size={15} />;
                  header = t('prediction.pest_chemical');
                }

                return (
                  <div
                    key={index}
                    className="theme-panel-muted rounded-2xl p-4 space-y-2 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider theme-subtle">
                        {header}
                      </span>
                      <div className={`p-1.5 rounded-lg ${badgeClass}`}>{icon}</div>
                    </div>
                    <p className="text-xs leading-relaxed theme-heading">
                      <TranslatedText text={rec} />
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {result.topPredictions?.length > 1 && (
            <div className="space-y-3.5">
              <h3 className="font-heading flex items-center gap-2 text-sm font-bold uppercase tracking-wider theme-heading border-b theme-border pb-2">
                <Activity size={16} className="theme-brand-text" />
                <span>{t('prediction.alternative_matches')}</span>
              </h3>

              <div className="space-y-3">
                {result.topPredictions.map((pred) => (
                  <div key={pred.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="theme-heading">
                        {t(`prediction.crops.${pred.crop}`, pred.crop)}:{' '}
                        <span className="theme-subtle font-medium">
                          <TranslatedText text={pred.disease} />
                        </span>
                      </span>
                      <span className="theme-brand-text font-bold">{pred.confidence}%</span>
                    </div>
                    <div className="h-2 w-full bg-primary-500/15 rounded-full overflow-hidden">
                      <div
                        className="h-full theme-button rounded-full"
                        style={{ width: `${pred.confidence}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 print:hidden">
        <div className="agri-card p-5 space-y-4">
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider theme-heading">
            {t('prediction.diagnostic_actions')}
          </h3>
          <div className="flex flex-col gap-2.5">
            <Button
              onClick={handlePrint}
              variant="outline"
              className="w-full rounded-full py-2.5 text-xs font-bold uppercase tracking-wider"
            >
              <Printer size={14} />
              <span>{t('prediction.export_pdf')}</span>
            </Button>

            <Button
              onClick={onBack}
              className="w-full rounded-full py-2.5 text-xs font-bold uppercase tracking-wider"
            >
              <ArrowLeft size={14} />
              <span>{t('prediction.assess_another')}</span>
            </Button>
          </div>
        </div>

        <div className="agri-card p-5 space-y-2.5">
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider theme-brand-text flex items-center gap-1.5">
            <FileText size={14} />
            <span>{t('prediction.assessment_note')}</span>
          </h3>
          <p className="text-xs leading-relaxed theme-subtle">
            {t('prediction.assessment_note_desc')}
          </p>
        </div>
      </div>
    </div>
  );
}
