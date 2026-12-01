import { useAuth } from '../context/AuthContext';
import WeatherWidget from '../components/dashboard/WeatherWidget';
import PriceSummary from '../components/dashboard/PriceSummary';
import ActiveAlerts from '../components/dashboard/ActiveAlerts';
import RecommendedSchemes from '../components/dashboard/RecommendedSchemes';
import SearchBar from '../components/ui/SearchBar';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  AlertCircle,
  Sprout,
  Wind,
  BarChart3,
  Calendar,
  Truck,
  DollarSign,
  MessageSquare,
  ScanLine,
  ArrowRight,
  Stars,
} from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { ROUTES } from '../lib/routes';

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();

  if (!user) {
    const features = [
      {
        to: ROUTES.markets,
        icon: TrendingUp,
        title: t('dashboard.feature_market_prices'),
        desc: t('dashboard.feature_market_desc'),
      },
      {
        to: ROUTES.schemes,
        icon: Sprout,
        title: t('dashboard.feature_schemes'),
        desc: t('dashboard.feature_schemes_desc'),
      },
      {
        to: ROUTES.chat,
        icon: Wind,
        title: t('dashboard.feature_ai'),
        desc: t('dashboard.feature_ai_desc'),
      },
      {
        to: ROUTES.shipments,
        icon: Truck,
        title: t('dashboard.feature_shipments'),
        desc: t('dashboard.feature_shipments_desc'),
      },
      {
        to: ROUTES.calculator,
        icon: DollarSign,
        title: t('dashboard.feature_calculator'),
        desc: t('dashboard.feature_calculator_desc'),
      },
      {
        to: ROUTES.forum,
        icon: MessageSquare,
        title: t('dashboard.feature_forum'),
        desc: t('dashboard.feature_forum_desc'),
      },
    ];

    return (
      <div className="py-12 md:py-20 relative overflow-hidden">
        <div className="container mx-auto px-4 relative z-10 max-w-6xl">
          <section className="text-center mb-16 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full theme-brand-chip text-xs font-bold uppercase tracking-widest mb-6">
              <Stars size={14} />
              <span>{t('common.app_name')}</span>
            </div>

            <h1 className="font-heading text-3xl sm:text-5xl md:text-6xl font-extrabold mb-5 theme-heading leading-tight tracking-tight max-w-4xl mx-auto">
              {t('dashboard.smart_agri_title')}
            </h1>

            <p className="text-base sm:text-lg theme-subtle max-w-2xl mx-auto mb-8 leading-relaxed">
              {t('dashboard.smart_agri_subtitle')}
            </p>

            <div className="flex justify-center mb-8">
              <SearchBar />
            </div>

            <div className="flex flex-wrap justify-center gap-4">
              <Link
                to={ROUTES.login}
                className="btn-premium theme-button px-8 py-3.5 text-sm sm:text-base"
              >
                <span>{t('dashboard.get_started')}</span>
                <ArrowRight size={17} />
              </Link>
              <Link
                to={ROUTES.register}
                className="btn-premium theme-button-secondary px-8 py-3.5 text-sm sm:text-base"
              >
                {t('dashboard.sign_up')}
              </Link>
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <Link
                  key={feature.to}
                  to={feature.to}
                  className="agri-card agri-card-interactive p-7 group animate-fade-in-up flex flex-col justify-between"
                  style={{ animationDelay: `${idx * 0.06}s`, animationFillMode: 'both' }}
                >
                  <div>
                    <div className="w-12 h-12 rounded-2xl theme-button flex items-center justify-center mb-5 text-white transition-transform duration-300 group-hover:scale-105">
                      <Icon size={24} strokeWidth={1.9} />
                    </div>
                    <h3 className="font-heading text-base font-bold theme-heading mb-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                      {feature.title}
                    </h3>
                    <p className="text-sm theme-subtle leading-relaxed">{feature.desc}</p>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold theme-brand-text">
                    <span>{t('common.view_details')}</span>
                    <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const quickActions = [
    { to: ROUTES.markets, icon: BarChart3, label: t('dashboard.view_prices') },
    { to: ROUTES.schemes, icon: Sprout, label: t('dashboard.browse_schemes') },
    { to: ROUTES.prediction, icon: ScanLine, label: t('dashboard.plant_disease_detection') },
    { to: ROUTES.chat, icon: Wind, label: t('dashboard.ask_ai') },
    { to: ROUTES.calendar, icon: Calendar, label: t('dashboard.crop_calendar') },
    { to: ROUTES.shipments, icon: Truck, label: t('dashboard.track_shipments') },
    { to: ROUTES.calculator, icon: DollarSign, label: t('dashboard.profit_calculator') },
    { to: ROUTES.forum, icon: MessageSquare, label: t('dashboard.community_forum') },
  ];

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-10">
        {/* Welcome Banner */}
        <header className="hero-glossy rounded-3xl p-6 sm:p-8 text-white animate-fade-in-up">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm px-3.5 py-1 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                <span>{t('dashboard.live_updates')}</span>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight">
                {t('dashboard.welcome_farmer', { name: user?.fullName || t('common.farmer') })}
              </h1>
              <p className="text-sm text-emerald-50/90 max-w-xl">
                {t('dashboard.smart_agri_subtitle')}
              </p>
            </div>

            <div className="w-full lg:w-80">
              <SearchBar />
            </div>
          </div>
        </header>

        {/* Quick Actions Grid */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-heading text-lg font-bold theme-heading border-l-4 border-primary-600 pl-3">
              {t('dashboard.quick_actions')}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
            {quickActions.map((action, i) => (
              <Link
                key={action.to}
                to={action.to}
                className="agri-card agri-card-interactive flex flex-col items-center justify-center p-4 text-center animate-fade-in-up"
                style={{ animationDelay: `${i * 0.03}s`, animationFillMode: 'both' }}
              >
                <div className="p-3 rounded-2xl theme-brand-chip mb-3">
                  <action.icon size={22} strokeWidth={1.9} />
                </div>
                <span className="text-xs font-semibold theme-heading leading-snug line-clamp-2">
                  {action.label}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Dashboard Widgets Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Wind size={18} className="theme-brand-text" />
                  <span>
                    {t('dashboard.weather_in')} {user?.village || t('dashboard.your_area')}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <WeatherWidget lat={user?.latitude} lon={user?.longitude} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertCircle size={18} className="text-amber-500" />
                  <span>{t('dashboard.active_alerts')}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ActiveAlerts />
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <TrendingUp size={20} className="theme-brand-text" />
                  <span>{t('dashboard.today_prices')}</span>
                </CardTitle>
                <Link
                  to={ROUTES.markets}
                  className="theme-brand-text text-xs font-bold hover:underline inline-flex items-center gap-1"
                >
                  <span>{t('dashboard.view_all')}</span>
                  <ArrowRight size={13} />
                </Link>
              </CardHeader>
              <CardContent>
                <PriceSummary state={user?.state} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <Sprout size={20} className="theme-brand-text" />
                  <span>{t('dashboard.recommended_schemes')}</span>
                </CardTitle>
                <Link
                  to={ROUTES.schemes}
                  className="theme-brand-text text-xs font-bold hover:underline inline-flex items-center gap-1"
                >
                  <span>{t('dashboard.view_all')}</span>
                  <ArrowRight size={13} />
                </Link>
              </CardHeader>
              <CardContent>
                <RecommendedSchemes state={user?.state} crops={user?.crops_grown} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
