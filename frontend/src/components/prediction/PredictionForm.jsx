import { useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  ChevronRight,
  ScanLine,
  Sprout,
  ClipboardList,
  RefreshCw,
  HelpCircle,
  CheckCircle,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Card, CardContent } from '../ui/card';
import { useTranslation } from '../../hooks/useTranslation';

const SUPPORTED_CROPS = [
  'Apple',
  'Blueberry',
  'Cherry',
  'Corn',
  'Grape',
  'Orange',
  'Peach',
  'Pepper',
  'Potato',
  'Raspberry',
  'Soybean',
  'Squash',
  'Strawberry',
  'Tomato',
];

export default function PredictionForm({ onSubmit, loading, modelOnline }) {
  const { t } = useTranslation();
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [formData, setFormData] = useState({
    notes: '',
    image: null,
    imagePreview: '',
  });

  const summary = useMemo(
    () => [
      formData.image ? t('prediction.image_ready') : t('prediction.upload_required'),
      t('prediction.classes_count'),
      modelOnline ? t('prediction.model_connected') : t('prediction.model_offline'),
    ],
    [formData.image, modelOnline, t]
  );

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        const previewUrl = URL.createObjectURL(file);
        setFormData((prev) => ({ ...prev, image: file, imagePreview: previewUrl }));
      }
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setFormData((prev) => ({ ...prev, image: null, imagePreview: '' }));
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setFormData((prev) => ({ ...prev, image: file, imagePreview: previewUrl }));
  };

  const clearImage = (e) => {
    e.stopPropagation();
    setFormData((prev) => ({ ...prev, image: null, imagePreview: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr] animate-fade-in-up">
      <Card>
        <CardContent className="p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Image Upload */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle">
                      {t('prediction.leaf_photo')}
                    </p>
                    <h2 className="font-heading text-lg font-bold theme-heading">
                      {t('prediction.diagnostic_target')}
                    </h2>
                  </div>
                  {formData.imagePreview && (
                    <button
                      type="button"
                      onClick={clearImage}
                      className="status-danger inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                    >
                      <RefreshCw size={12} />
                      <span>{t('prediction.reset')}</span>
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />

                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative flex min-h-[290px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all duration-200 ${
                    dragActive
                      ? 'border-primary-500 bg-primary-500/10'
                      : 'theme-border theme-panel-muted hover:border-primary-500'
                  }`}
                >
                  {formData.imagePreview ? (
                    <div className="relative h-[250px] w-full overflow-hidden rounded-xl group">
                      <img
                        src={formData.imagePreview}
                        alt={t('prediction.leaf_photo')}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl">
                        <p className="text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2">
                          <ImagePlus size={15} />
                          <span>{t('prediction.change_image')}</span>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center p-4">
                      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl theme-brand-chip">
                        <ScanLine size={24} />
                      </div>
                      <p className="text-sm font-bold theme-heading">
                        {t('prediction.drag_drop')}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed theme-subtle max-w-xs">
                        {t('prediction.browse_hint')}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes & Tips */}
              <div className="flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label>{t('prediction.notes_label')}</Label>
                    <span className="text-[11px] theme-subtle font-mono">
                      {formData.notes.length}/350
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    maxLength={350}
                    className="theme-input resize-none"
                    placeholder={t('prediction.notes_placeholder')}
                    value={formData.notes}
                    onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
                  />
                </div>

                <div className="rounded-2xl theme-panel-muted p-4 space-y-1.5">
                  <div className="flex items-center gap-2 theme-brand-text">
                    <Sprout size={15} />
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      {t('prediction.analysis_scope')}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed theme-subtle">
                    {t('prediction.analysis_scope_desc')}
                  </p>
                </div>

                <div className="rounded-2xl theme-panel-muted p-4 space-y-1.5">
                  <div className="flex items-center gap-2 theme-brand-text">
                    <HelpCircle size={15} />
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      {t('prediction.scanning_tip')}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed theme-subtle">
                    {t('prediction.scanning_tip_desc')}
                  </p>
                </div>
              </div>
            </div>

            <div className="theme-panel-muted flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl theme-button text-white flex-shrink-0">
                  <ClipboardList size={17} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider theme-subtle">
                    {t('prediction.system_ready')}
                  </p>
                  <p className="text-xs font-semibold theme-heading">{summary.join(' • ')}</p>
                </div>
              </div>

              <Button
                type="submit"
                className="rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider min-w-[190px]"
                disabled={loading || !formData.image}
              >
                {loading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>{t('prediction.running_diagnosis')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('prediction.start_scanning')}</span>
                    <ChevronRight size={14} />
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Sidebar Guidance */}
      <div className="flex flex-col gap-5">
        <div className="agri-card p-5 space-y-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider theme-brand-text">
              {t('prediction.dataset_directory')}
            </span>
            <h3 className="font-heading text-sm font-bold theme-heading mt-0.5">
              {t('prediction.covered_crops')}
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_CROPS.map((crop) => (
              <span
                key={crop}
                className="theme-panel-muted text-xs font-semibold px-2.5 py-1 rounded-lg theme-heading"
              >
                {t(`prediction.crops.${crop}`, crop)}
              </span>
            ))}
          </div>
        </div>

        <div className="agri-card p-5 space-y-3.5">
          <h3 className="font-heading text-sm font-bold theme-heading">
            {t('prediction.checklist_title')}
          </h3>
          <ul className="space-y-2.5">
            {[
              t('prediction.checklist_1'),
              t('prediction.checklist_2'),
              t('prediction.checklist_3'),
              t('prediction.checklist_4'),
            ].map((text, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs theme-subtle">
                <CheckCircle size={15} className="theme-brand-text mt-0.5 flex-shrink-0" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
