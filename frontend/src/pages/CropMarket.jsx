import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShoppingBag, Plus, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useTranslation } from '../hooks/useTranslation';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

export default function CropMarket() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [trades, setTrades] = useState([]);
  const [form, setForm] = useState({ crop: '', quantity: '', price_per_unit: '', type: 'sell' });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchTrades();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTrades = async () => {
    setLoading(true);
    try {
      const res = await api.get('/crop-trade');
      setTrades(res?.data?.trades || []);
    } catch (err) {
      console.error(err);
      setError(t('crop_market.load_failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!user) {
      setError(t('crop_market.login_required'));
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/crop-trade', form);
      setSuccess(t('crop_market.post_success'));
      setForm({ crop: '', quantity: '', price_per_unit: '', type: 'sell' });
      fetchTrades();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || t('crop_market.post_failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <header className="flex items-center gap-3.5 animate-fade-in-up">
          <div className="p-3 rounded-2xl theme-button text-white shadow-agri">
            <ShoppingBag size={26} />
          </div>
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('crop_market.title')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-0.5">{t('crop_market.subtitle')}</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Post Trade Form */}
          <Card className="lg:col-span-1 lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus size={18} className="theme-brand-text" />
                <span>{t('crop_market.post_trade')}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider theme-subtle mb-2">
                    {t('crop_market.trade_type')}
                  </label>
                  <div className="theme-panel-muted grid grid-cols-2 gap-1.5 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, type: 'sell' })}
                      className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                        form.type === 'sell' ? 'theme-toggle-active' : 'theme-toggle-inactive'
                      }`}
                    >
                      {t('crop_market.sell')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, type: 'buy' })}
                      className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                        form.type === 'buy' ? 'theme-toggle-active' : 'theme-toggle-inactive'
                      }`}
                    >
                      {t('crop_market.buy')}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold theme-heading mb-1.5">
                    {t('crop_market.crop_name')}
                  </label>
                  <input
                    name="crop"
                    value={form.crop}
                    onChange={handleChange}
                    placeholder={t('crop_market.crop_placeholder')}
                    className="theme-input"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold theme-heading mb-1.5">
                      {t('crop_market.quantity_kg')}
                    </label>
                    <input
                      name="quantity"
                      value={form.quantity}
                      onChange={handleChange}
                      placeholder="0"
                      type="number"
                      className="theme-input"
                      required
                      min="1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold theme-heading mb-1.5">
                      {t('crop_market.price_per_kg')}
                    </label>
                    <input
                      name="price_per_unit"
                      value={form.price_per_unit}
                      onChange={handleChange}
                      placeholder="0"
                      type="number"
                      className="theme-input"
                      required
                      min="1"
                    />
                  </div>
                </div>

                {error && (
                  <div className="status-danger p-3 text-sm rounded-xl font-medium">{error}</div>
                )}

                {success && (
                  <div className="status-success p-3 text-sm rounded-xl font-medium">{success}</div>
                )}

                <Button type="submit" disabled={submitting} className="w-full py-3">
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      <span>{t('crop_market.posting')}</span>
                    </>
                  ) : (
                    t('crop_market.post_trade')
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Trade Listings */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row justify-between items-center">
              <CardTitle>{t('crop_market.open_trades')}</CardTitle>
              <span className="text-xs font-semibold theme-subtle">
                {t('crop_market.active_listings', { count: trades.length })}
              </span>
            </CardHeader>

            {loading ? (
              <div className="p-12 text-center theme-subtle flex flex-col items-center gap-3">
                <Loader2 className="animate-spin theme-brand-text" size={28} />
                <p className="text-sm">{t('crop_market.loading_market')}</p>
              </div>
            ) : trades.length === 0 ? (
              <div className="p-12 text-center">
                <div className="theme-brand-chip w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <ShoppingBag size={28} />
                </div>
                <h3 className="font-heading text-lg font-bold theme-heading mb-1">
                  {t('crop_market.no_trades')}
                </h3>
                <p className="text-sm theme-subtle">{t('crop_market.be_first')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="theme-surface-soft border-b theme-border">
                    <tr>
                      <th className="px-5 py-3.5 text-[11px] font-bold theme-subtle uppercase tracking-wider">
                        {t('crop_market.table.type')}
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold theme-subtle uppercase tracking-wider">
                        {t('crop_market.table.crop')}
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold theme-subtle uppercase tracking-wider">
                        {t('crop_market.table.quantity')}
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold theme-subtle uppercase tracking-wider">
                        {t('crop_market.table.price_unit')}
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold theme-subtle uppercase tracking-wider">
                        {t('crop_market.table.total')}
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold theme-subtle uppercase tracking-wider">
                        {t('crop_market.table.status')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y theme-border">
                    {trades.map((trade) => (
                      <tr key={trade.id} className="hover:bg-primary-500/5 transition-colors">
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              trade.type === 'sell' ? 'status-success' : 'status-info'
                            }`}
                          >
                            {trade.type === 'sell' ? t('crop_market.sell') : t('crop_market.buy')}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap font-semibold theme-heading">
                          {t(`crops_list.${trade.crop}`, trade.crop)}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap theme-body">{trade.quantity} kg</td>
                        <td className="px-5 py-4 whitespace-nowrap theme-body font-medium">
                          ₹{trade.price_per_unit}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap theme-brand-text font-bold">
                          ₹{trade.total_price}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="theme-panel-muted theme-subtle text-xs font-semibold px-2.5 py-1 rounded-full">
                            {t(`crop_market.${trade.status}`, trade.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
