import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Calendar, Sprout, Droplets, Sun, ChevronRight } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';

const MONTH_KEYS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function CropCalendar() {
  const { t } = useTranslation();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedCrop, setSelectedCrop] = useState('all');

  const crops = [
    { id: 'wheat', season: 'Rabi', months: [10, 11, 0, 1, 2, 3] },
    { id: 'rice', season: 'Kharif', months: [5, 6, 7, 8, 9] },
    { id: 'cotton', season: 'Kharif', months: [5, 6, 7, 8, 9, 10] },
    { id: 'sugarcane', season: 'Year-round', months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
    { id: 'maize', season: 'Kharif', months: [5, 6, 7, 8] },
    { id: 'pulses', season: 'Rabi', months: [9, 10, 11, 0, 1, 2] },
  ];

  const activities = {
    wheat: {
      10: {
        sowing: 'wheat_10_sowing',
        irrigation: 'wheat_10_irrigation',
        fertilizer: 'wheat_10_fertilizer',
      },
      11: { irrigation: 'wheat_11_irrigation', pest: 'wheat_11_pest' },
      0: { irrigation: 'wheat_0_irrigation', fertilizer: 'wheat_0_fertilizer' },
      1: { irrigation: 'wheat_1_irrigation', pest: 'wheat_1_pest' },
      2: { harvest: 'wheat_2_harvest', irrigation: 'wheat_2_irrigation' },
    },
    rice: {
      5: { sowing: 'rice_5_sowing', irrigation: 'rice_5_irrigation' },
      6: { transplant: 'rice_6_transplant', irrigation: 'rice_6_irrigation' },
      7: { irrigation: 'rice_7_irrigation', fertilizer: 'rice_7_fertilizer' },
      8: { irrigation: 'rice_8_irrigation', pest: 'rice_8_pest' },
      9: { harvest: 'rice_9_harvest', irrigation: 'rice_9_irrigation' },
    },
  };

  const monthName = t(`cropcalendar.months.${MONTH_KEYS[selectedMonth]}`);
  const filteredCrops =
    selectedCrop === 'all' ? crops : crops.filter((c) => c.id === selectedCrop);

  const currentMonthActivities = filteredCrops
    .filter((crop) => crop.months.includes(selectedMonth))
    .map((crop) => ({
      cropId: crop.id,
      crop: t(`cropcalendar.crops.${crop.id}`),
      season: t(`cropcalendar.seasons.${crop.season}`, crop.season),
      activities: activities[crop.id]?.[selectedMonth] || { general: 'general_maintenance' },
    }));

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <header className="flex items-center gap-4 animate-fade-in-up">
          <div className="p-3.5 rounded-2xl theme-button shadow-agri text-white">
            <Calendar size={28} />
          </div>
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('cropcalendar.title')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-0.5">
              {t('cropcalendar.subtitle', { month: monthName })}
            </p>
          </div>
        </header>

        {/* Month Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm uppercase tracking-wider">
              {t('cropcalendar.select_month')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2.5">
              {MONTH_KEYS.map((key, idx) => {
                const active = selectedMonth === idx;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedMonth(idx)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                      active
                        ? 'theme-button text-white shadow-agri'
                        : 'theme-panel-muted theme-body hover:border-primary-500/40'
                    }`}
                  >
                    {t(`cropcalendar.months.${key}`)}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('cropcalendar.filter_by_crop')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSelectedCrop('all')}
                  className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                    selectedCrop === 'all' ? 'theme-brand-chip' : 'theme-nav-link'
                  }`}
                >
                  <span>{t('cropcalendar.all_commodities')}</span>
                  <ChevronRight size={16} />
                </button>
                {crops.map((crop) => (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => setSelectedCrop(crop.id)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl text-sm font-semibold transition-all ${
                      selectedCrop === crop.id ? 'theme-brand-chip' : 'theme-nav-link'
                    }`}
                  >
                    <span>{t(`cropcalendar.crops.${crop.id}`)}</span>
                    <Badge variant="secondary" className="text-[10px]">
                      {t(`cropcalendar.seasons.${crop.season}`, crop.season)}
                    </Badge>
                  </button>
                ))}
              </CardContent>
            </Card>

            <div className="hero-glossy rounded-3xl p-6 text-white space-y-4">
              <div className="flex items-center gap-3">
                <Sun size={24} className="text-amber-300" />
                <div>
                  <p className="text-[11px] font-bold text-emerald-200 uppercase tracking-wider">
                    {t('cropcalendar.seasonal_outlook')}
                  </p>
                  <p className="font-heading font-bold text-lg">
                    {t('cropcalendar.forecast_label', { month: monthName })}
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/10">
                  <span className="text-emerald-100">{t('cropcalendar.avg_temp_label')}</span>
                  <span className="font-bold">{t('cropcalendar.avg_temp_val')}</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-white/10">
                  <span className="text-emerald-100">{t('cropcalendar.rainfall_label')}</span>
                  <span className="font-bold">{t('cropcalendar.rainfall_val')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Activities */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-xl sm:text-2xl font-bold theme-heading">
                {t('cropcalendar.activities_for', { month: monthName })}
              </h2>
              <Badge>
                {t('cropcalendar.tasks_identified', { count: currentMonthActivities.length })}
              </Badge>
            </div>

            {currentMonthActivities.length > 0 ? (
              <div className="grid grid-cols-1 gap-5">
                {currentMonthActivities.map((item, idx) => (
                  <Card key={idx} className="overflow-hidden">
                    <div className="flex flex-col md:flex-row">
                      <div className="md:w-1/3 hero-glossy p-6 flex flex-col justify-between text-white relative">
                        <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
                          <Sprout size={88} strokeWidth={1} />
                        </div>
                        <div className="relative z-10">
                          <p className="text-xs font-bold uppercase tracking-wider text-emerald-200 mb-1">
                            {item.season}
                          </p>
                          <h3 className="font-heading text-2xl font-bold text-white">{item.crop}</h3>
                        </div>
                        <div className="relative z-10 mt-4 p-2 bg-white/15 rounded-xl w-fit">
                          <Droplets size={20} />
                        </div>
                      </div>

                      <div className="md:w-2/3 p-6">
                        <div className="space-y-4">
                          {Object.entries(item.activities).map(([typeKey, textKey]) => (
                            <div key={typeKey} className="flex items-start gap-3.5">
                              <div className="p-2 rounded-xl theme-brand-chip flex-shrink-0">
                                <ChevronRight size={16} />
                              </div>
                              <div>
                                <p className="text-[11px] font-bold uppercase theme-subtle tracking-wider">
                                  {t(`cropcalendar.activity_types.${typeKey}`, typeKey)}
                                </p>
                                <p className="text-base font-bold theme-heading">
                                  {t(`cropcalendar.activity_texts.${textKey}`, textKey)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-16 text-center space-y-4">
                  <Calendar size={42} className="theme-subtle mx-auto opacity-50" />
                  <p className="text-base font-semibold theme-subtle">
                    {t('cropcalendar.no_activities')}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCrop('all')}
                    className="theme-brand-text text-sm font-bold hover:underline"
                  >
                    {t('cropcalendar.view_all_crops', { month: monthName })}
                  </button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
