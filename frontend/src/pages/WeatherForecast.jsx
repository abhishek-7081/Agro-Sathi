import { useState, useEffect } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { getForecast } from '../services/weather.service';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Cloud, Sun, CloudRain, Wind, Droplets, Thermometer, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/ui/loader';

export default function WeatherForecast() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(0);
  const [locationError, setLocationError] = useState(null);

  useEffect(() => {
    const fetchByCoords = (lat, lon) => {
      loadForecast(lat, lon);
    };

    if (user?.latitude && user?.longitude) {
      fetchByCoords(user.latitude, user.longitude);
    } else if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          fetchByCoords(pos.coords.latitude, pos.coords.longitude);
        },
        (err) => {
          console.warn('Geolocation error', err);
          setLocationError(t('dashboard.location_permission_denied'));
          loadForecast(28.6139, 77.209);
        }
      );
    } else {
      setLocationError(t('dashboard.location_not_available'));
      loadForecast(28.6139, 77.209);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadForecast = async (lat, lon) => {
    try {
      setLoading(true);
      const data = await getForecast(lat, lon);
      const locationLabel = user?.village || t('dashboard.your_area');
      if (data.forecast) {
        setForecast({
          location: data.location || locationLabel,
          current: data.current || {},
          forecast: data.forecast,
        });
      } else if (Array.isArray(data)) {
        setForecast({
          location: locationLabel,
          current: data[0] || {},
          forecast: data.slice(1),
        });
      } else {
        setForecast(data);
      }
    } catch (error) {
      console.error('Error loading forecast:', error);
      setForecast({
        location: user?.village || t('dashboard.your_area'),
        current: {
          temp: 28,
          condition: 'Partly Cloudy',
          humidity: 65,
          windSpeed: 12,
          pressure: 1013,
        },
        forecast: [
          { day: 'Today', temp: 28, condition: 'Partly Cloudy', humidity: 65, windSpeed: 12, rainChance: 20 },
          { day: 'Tomorrow', temp: 30, condition: 'Sunny', humidity: 60, windSpeed: 10, rainChance: 10 },
          { day: 'Day 3', temp: 27, condition: 'Cloudy', humidity: 70, windSpeed: 15, rainChance: 40 },
          { day: 'Day 4', temp: 26, condition: 'Rainy', humidity: 80, windSpeed: 18, rainChance: 70 },
          { day: 'Day 5', temp: 29, condition: 'Sunny', humidity: 55, windSpeed: 8, rainChance: 5 },
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (condition = '') => {
    const cond = condition.toLowerCase();
    if (cond.includes('rain')) return CloudRain;
    if (cond.includes('cloud')) return Cloud;
    return Sun;
  };

  const translateDay = (day) => {
    if (day === 'Today') return t('weather.today');
    if (day === 'Tomorrow') return t('weather.tomorrow');
    return day;
  };

  const translateCondition = (cond) => t(`weather.conditions.${cond}`, cond);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!forecast || !forecast.forecast?.length) {
    return (
      <div className="py-10">
        <div className="container mx-auto px-4 max-w-4xl">
          <Card>
            <CardContent className="py-12 text-center theme-subtle">
              {locationError || t('dashboard.location_not_available')}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const selectedForecast = forecast.forecast[selectedDay] || forecast.forecast[0];

  const recommendations = [
    selectedForecast.rainChance > 50 && t('weather.rec_rain'),
    selectedForecast.temp > 30 && t('weather.rec_heat'),
    selectedForecast.windSpeed > 15 && t('weather.rec_wind'),
    selectedForecast.humidity > 75 && t('weather.rec_humidity'),
    selectedForecast.condition?.toLowerCase().includes('sunny') && t('weather.rec_sunny'),
  ].filter(Boolean);

  return (
    <div className="py-8 md:py-10 animate-fade-in">
      <div className="container mx-auto px-4 max-w-7xl space-y-8">
        <header className="flex items-center gap-4 animate-fade-in-up">
          <div className="p-3.5 rounded-2xl theme-button shadow-agri text-white">
            <Cloud size={28} />
          </div>
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold theme-heading">
              {t('weather.title')}
            </h1>
            <p className="theme-subtle text-sm sm:text-base mt-0.5">
              {t('weather.subtitle', { location: forecast.location })}
            </p>
          </div>
        </header>

        {/* Current Weather Glossy Hero Card */}
        <div className="hero-glossy rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Sun size={120} strokeWidth={1} />
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4">
              <p className="text-emerald-100 font-bold uppercase tracking-widest text-xs mb-2">
                {t('weather.currently')}
              </p>
              <div className="flex items-baseline gap-1.5 mb-1">
                <span className="text-6xl sm:text-7xl font-bold tracking-tight">
                  {forecast.current.temp}°
                </span>
                <span className="text-2xl font-medium opacity-85">C</span>
              </div>
              <p className="text-xl font-semibold text-emerald-50">
                {translateCondition(forecast.current.condition)}
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                <div className="flex items-center gap-2 text-emerald-100 mb-1.5">
                  <Droplets size={17} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {t('weather.humidity')}
                  </span>
                </div>
                <span className="text-2xl font-bold">{forecast.current.humidity}%</span>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                <div className="flex items-center gap-2 text-emerald-100 mb-1.5">
                  <Wind size={17} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {t('weather.wind')}
                  </span>
                </div>
                <span className="text-2xl font-bold">{forecast.current.windSpeed} km/h</span>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/15">
                <div className="flex items-center gap-2 text-emerald-100 mb-1.5">
                  <Thermometer size={17} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {t('weather.pressure')}
                  </span>
                </div>
                <span className="text-2xl font-bold">{forecast.current.pressure} hPa</span>
              </div>
            </div>
          </div>
        </div>

        {/* Day Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {forecast.forecast.map((day, idx) => {
            const Icon = getWeatherIcon(day.condition);
            const active = selectedDay === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedDay(idx)}
                className={`agri-card flex flex-col items-center p-5 transition-all duration-200 ${
                  active
                    ? 'ring-2 ring-primary-500 -translate-y-1'
                    : 'opacity-90 hover:opacity-100 hover:-translate-y-0.5'
                }`}
              >
                <p className={`text-xs font-bold uppercase tracking-wider mb-3 ${active ? 'theme-brand-text' : 'theme-subtle'}`}>
                  {translateDay(day.day)}
                </p>
                <Icon
                  size={34}
                  className={`mb-3 ${active ? 'theme-brand-text' : 'theme-subtle'}`}
                />
                <p className="text-xl font-bold theme-heading">{day.temp}°C</p>
                <p className="text-xs mt-1.5 font-medium theme-subtle truncate w-full text-center">
                  {translateCondition(day.condition)}
                </p>
              </button>
            );
          })}
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2.5">
                <Badge>{t('weather.details')}</Badge>
                <span>
                  {t('weather.detailed_forecast', { day: translateDay(selectedForecast.day) })}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  {
                    icon: <Thermometer size={18} />,
                    label: t('weather.temperature'),
                    value: `${selectedForecast.temp}°C`,
                    cls: 'status-warning',
                  },
                  {
                    icon: <Droplets size={18} />,
                    label: t('weather.humidity'),
                    value: `${selectedForecast.humidity}%`,
                    cls: 'status-info',
                  },
                  {
                    icon: <Wind size={18} />,
                    label: t('weather.wind'),
                    value: `${selectedForecast.windSpeed} km/h`,
                    cls: 'theme-brand-chip',
                  },
                  {
                    icon: <CloudRain size={18} />,
                    label: t('weather.rain_chance'),
                    value: `${selectedForecast.rainChance}%`,
                    cls: 'status-info',
                  },
                ].map((stat, i) => (
                  <div key={i} className="theme-panel-muted rounded-2xl p-4">
                    <div className={`p-2 w-fit rounded-xl mb-2.5 ${stat.cls}`}>{stat.icon}</div>
                    <p className="text-[11px] font-bold uppercase tracking-wider theme-subtle mb-0.5">
                      {stat.label}
                    </p>
                    <p className="text-xl font-bold theme-heading">{stat.value}</p>
                  </div>
                ))}
              </div>

              {recommendations.length > 0 && (
                <div className="theme-panel-muted rounded-2xl p-5">
                  <h3 className="font-heading font-bold theme-heading mb-3 flex items-center gap-2">
                    <Sprout size={18} className="theme-brand-text" />
                    <span>{t('weather.recommendations_title')}</span>
                  </h3>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {recommendations.map((text, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm theme-body">
                        <span className="theme-brand-text font-bold">•</span>
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="hero-glossy rounded-3xl p-6 sm:p-7 text-white space-y-5">
            <h3 className="font-heading text-lg font-bold text-white flex items-center gap-2">
              <span className="p-2 bg-white/15 rounded-xl">
                <Wind size={18} />
              </span>
              <span>{t('weather.agri_insights')}</span>
            </h3>
            <div className="space-y-4">
              <div className="border-l-2 border-emerald-300/60 pl-4 py-1">
                <p className="text-xs font-bold text-emerald-200 uppercase mb-1">
                  {t('weather.crop_tip')}
                </p>
                <p className="text-sm text-emerald-50">
                  {t('weather.crop_tip_text', {
                    condition: translateCondition(selectedForecast.condition),
                  })}
                </p>
              </div>
              <div className="border-l-2 border-emerald-300/60 pl-4 py-1">
                <p className="text-xs font-bold text-emerald-200 uppercase mb-1">
                  {t('weather.alert_label')}
                </p>
                <p className="text-sm text-emerald-50">{t('weather.alert_text')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
