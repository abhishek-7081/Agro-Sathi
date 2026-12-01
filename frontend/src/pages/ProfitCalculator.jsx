import { useState } from 'react';
import { DollarSign, TrendingUp, AlertCircle, CheckCircle, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { useTranslation } from '../hooks/useTranslation';
import api from '../services/api';
import TranslatedText from '../components/common/TranslatedText';

export default function ProfitCalculator() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    cropType: 'Wheat',
    landArea: '',
    productionCost: '',
    expectedYield: '',
    expectedPrice: '',
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError('');
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data } = await api.post('/profit-calculator/calculate', formData);
      setResult(data.data);
      setError('');
    } catch (err) {
      setError(
        err.response?.data?.errors?.[0] ||
          err.response?.data?.message ||
          t('calculator.server_error')
      );
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const getRiskStatusClass = (level = '') => {
    if (level.includes('Low') && !level.includes('Medium')) return 'status-success';
    if (level.includes('Medium') && !level.includes('High')) return 'status-warning';
    if (level.includes('High')) return 'status-danger';
    return 'theme-panel-muted';
  };

  const crops = [
    'Wheat',
    'Rice',
    'Cotton',
    'Sugarcane',
    'Corn',
    'Potato',
    'Tomato',
    'Onion',
    'Soybean',
    'Barley',
  ];

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <header className="flex items-center gap-3.5 animate-fade-in-up">
          <div className="p-3 rounded-2xl theme-button text-white shadow-agri">
            <DollarSign size={26} />
          </div>
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('calculator.title')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-0.5">{t('calculator.subtitle')}</p>
          </div>
        </header>

        <div className="grid lg:grid-cols-3 gap-6 items-start">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap size={18} className="theme-brand-text" />
                <span>{t('calculator.input_title')}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCalculate} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('calculator.crop_type')}
                  </label>
                  <select
                    name="cropType"
                    value={formData.cropType}
                    onChange={handleInputChange}
                    className="theme-input"
                  >
                    {crops.map((crop) => (
                      <option key={crop} value={crop}>
                        {t(`crops_list.${crop}`, crop)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('calculator.land_area')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="landArea"
                    value={formData.landArea}
                    onChange={handleInputChange}
                    placeholder={t('calculator.land_area_placeholder')}
                    className="theme-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('calculator.production_cost')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="productionCost"
                    value={formData.productionCost}
                    onChange={handleInputChange}
                    placeholder={t('calculator.cost_placeholder')}
                    className="theme-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('calculator.expected_yield')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="expectedYield"
                    value={formData.expectedYield}
                    onChange={handleInputChange}
                    placeholder={t('calculator.yield_placeholder')}
                    className="theme-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('calculator.expected_price')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="expectedPrice"
                    value={formData.expectedPrice}
                    onChange={handleInputChange}
                    placeholder={t('calculator.price_placeholder')}
                    className="theme-input"
                  />
                </div>

                {error && (
                  <div className="status-danger p-3 rounded-xl text-sm flex items-start gap-2">
                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button type="submit" disabled={loading} className="w-full py-3">
                  {loading ? t('calculator.calculating') : t('calculator.calculate_btn')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            {result ? (
              <div className="space-y-5 animate-fade-in-up">
                <Card
                  className={
                    result.summary.estimatedProfit >= 0
                      ? 'border-emerald-500/40'
                      : 'border-red-500/40'
                  }
                >
                  <CardHeader>
                    <CardTitle className="text-xl flex items-center gap-2">
                      {result.summary.estimatedProfit >= 0 ? (
                        <>
                          <TrendingUp className="text-emerald-600 dark:text-emerald-400" size={24} />
                          <span>{t('calculator.profit_expected')}</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="text-red-500" size={24} />
                          <span>{t('calculator.loss_expected')}</span>
                        </>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="theme-panel-muted p-4 rounded-2xl">
                        <p className="theme-subtle text-xs font-semibold uppercase mb-1">
                          {t('calculator.total_revenue')}
                        </p>
                        <p className="text-2xl font-bold theme-brand-text">
                          ₹{result.summary.totalRevenue.toLocaleString()}
                        </p>
                      </div>
                      <div className="theme-panel-muted p-4 rounded-2xl">
                        <p className="theme-subtle text-xs font-semibold uppercase mb-1">
                          {t('calculator.total_cost')}
                        </p>
                        <p className="text-2xl font-bold theme-heading">
                          ₹{result.summary.totalCost.toLocaleString()}
                        </p>
                      </div>
                      <div
                        className={`sm:col-span-2 p-5 rounded-2xl ${
                          result.summary.estimatedProfit >= 0 ? 'status-success' : 'status-danger'
                        }`}
                      >
                        <p className="text-xs font-semibold uppercase mb-1 opacity-85">
                          {t('calculator.estimated_profit')}
                        </p>
                        <p className="text-3xl font-bold">
                          ₹{result.summary.estimatedProfit.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('calculator.financial_metrics')}</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex justify-between items-center p-3.5 theme-panel-muted rounded-xl">
                      <span className="text-sm theme-subtle">{t('calculator.profit_margin')}</span>
                      <span className="font-bold theme-brand-text">
                        {result.summary.profitMarginPercent}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3.5 theme-panel-muted rounded-xl">
                      <span className="text-sm theme-subtle">{t('calculator.roi')}</span>
                      <span className="font-bold theme-brand-text">{result.summary.roiPercent}%</span>
                    </div>
                    <div className="flex justify-between items-center p-3.5 theme-panel-muted rounded-xl">
                      <span className="text-sm theme-subtle">{t('calculator.cost_per_unit')}</span>
                      <span className="font-bold theme-heading">
                        ₹{result.unitAnalysis.costPerUnit}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3.5 theme-panel-muted rounded-xl">
                      <span className="text-sm theme-subtle">
                        {t('calculator.revenue_per_unit')}
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        ₹{result.unitAnalysis.revenuePerUnit}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <div className={`rounded-3xl p-6 ${getRiskStatusClass(result.riskIndicator.level)}`}>
                  <h3 className="font-heading text-base font-bold flex items-center gap-2 mb-2">
                    <AlertCircle size={18} />
                    <span>
                      {t('calculator.risk_indicator')}:{' '}
                      <TranslatedText text={result.riskIndicator.level} />
                    </span>
                  </h3>
                  <p className="text-sm opacity-90">
                    <TranslatedText text={result.riskIndicator.reasoning} />
                  </p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="theme-brand-text" size={18} />
                      <span>{t('calculator.recommendations')}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {result.recommendations.map((rec, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm theme-body">
                          <span className="theme-brand-text font-bold">•</span>
                          <span>
                            <TranslatedText text={rec} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="min-h-[360px] flex items-center justify-center">
                <CardContent className="text-center py-12 space-y-3">
                  <div className="w-16 h-16 rounded-2xl theme-brand-chip flex items-center justify-center mx-auto">
                    <DollarSign size={32} />
                  </div>
                  <p className="theme-subtle text-base max-w-md mx-auto">
                    {t('calculator.empty_prompt')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
