import { useState, useEffect } from 'react';
import { AlertCircle, Search, Cpu, HardDrive } from 'lucide-react';
import PredictionForm from '../components/prediction/PredictionForm';
import PredictionResult from '../components/prediction/PredictionResult';
import { predictPlantDisease, getPlantDiseaseHealth } from '../services/plantDisease.service';
import { useTranslation } from '../hooks/useTranslation';

const MAX_IMAGE_SIDE = 768;
const IMAGE_QUALITY = 0.9;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('IMAGE_READ_ERROR'));
    };

    image.src = objectUrl;
  });
}

async function fileToOptimizedDataUrl(file) {
  const image = await loadImage(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('CANVAS_ERROR');
  }

  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', IMAGE_QUALITY);
}

export default function Prediction() {
  const { t } = useTranslation();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modelStatus, setModelStatus] = useState({ checking: true, online: false });

  useEffect(() => {
    let active = true;
    async function checkHealth() {
      try {
        const health = await getPlantDiseaseHealth();
        if (active) {
          setModelStatus({ checking: false, online: !!health.ready });
        }
      } catch {
        if (active) {
          setModelStatus({ checking: false, online: false });
        }
      }
    }
    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  const handlePredict = async (formData) => {
    if (!formData.image) {
      setError(t('prediction.upload_required_err'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const imageBase64 = await fileToOptimizedDataUrl(formData.image);
      const prediction = await predictPlantDisease({
        imageBase64,
        fileName: formData.image.name,
      });

      setResult({
        ...prediction,
        imagePreview: formData.imagePreview || imageBase64,
        notes: formData.notes?.trim() || '',
      });
    } catch (predictionError) {
      let message = predictionError.response?.data?.message || predictionError.message;
      if (message === 'IMAGE_READ_ERROR') message = t('prediction.read_err');
      else if (message === 'CANVAS_ERROR') message = t('prediction.canvas_err');
      else if (!message) message = t('prediction.failed_err');

      setError(message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-6xl space-y-8">
        <header className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between border-b border-dashed theme-border pb-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="theme-panel inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider theme-subtle">
                <Search size={12} className="theme-brand-text" />
                <span>{t('prediction.workspace')}</span>
              </div>

              <div
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                  modelStatus.checking
                    ? 'status-warning'
                    : modelStatus.online
                    ? 'status-success'
                    : 'status-danger'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    modelStatus.checking
                      ? 'bg-amber-500 animate-pulse'
                      : modelStatus.online
                      ? 'bg-emerald-500 animate-ping'
                      : 'bg-red-500'
                  }`}
                />
                <span>
                  {modelStatus.checking
                    ? t('prediction.checking_model')
                    : modelStatus.online
                    ? t('prediction.service_online')
                    : t('prediction.service_offline')}
                </span>
              </div>
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold theme-heading">
              {t('prediction.title')}
            </h1>
            <p className="max-w-2xl text-sm sm:text-base leading-relaxed theme-subtle">
              {t('prediction.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 lg:w-auto">
            <div className="theme-panel flex items-start gap-3 rounded-2xl p-4 sm:w-56">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl theme-brand-chip flex-shrink-0">
                <Cpu size={18} />
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider theme-heading">
                  {t('prediction.active_model')}
                </h2>
                <p className="mt-1 text-xs theme-subtle">{t('prediction.cnn_classifier')}</p>
              </div>
            </div>

            <div className="theme-panel flex items-start gap-3 rounded-2xl p-4 sm:w-56">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl theme-brand-chip flex-shrink-0">
                <HardDrive size={18} />
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider theme-heading">
                  {t('prediction.local_inference')}
                </h2>
                <p className="mt-1 text-xs theme-subtle">{t('prediction.local_inference_desc')}</p>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div className="status-danger flex items-start gap-3 rounded-2xl px-5 py-4 text-sm font-medium animate-fade-in">
            <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div>
          {result ? (
            <PredictionResult result={result} onBack={() => setResult(null)} />
          ) : (
            <PredictionForm
              onSubmit={handlePredict}
              loading={loading}
              modelOnline={modelStatus.online}
            />
          )}
        </div>
      </div>
    </div>
  );
}
