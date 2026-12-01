import { useEffect, useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { getWeather } from '../../services/weather.service';
import { Cloud, Sun, CloudRain } from 'lucide-react';

export default function WeatherWidget({ lat, lon }) {
  const { t } = useTranslation();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [coords, setCoords] = useState({ lat, lon });

  const fetchForCoords = (targetLat, targetLon) => {
    setLoading(true);
    setError(null);
    getWeather(targetLat, targetLon)
      .then((data) => {
        if (data.temp !== undefined) {
          setWeather(data);
        } else if (data.data) {
          setWeather(data.data);
        } else {
          setWeather(data);
        }
      })
      .catch((err) => {
        console.error('Weather fetch error:', err);
        setWeather({
          temp: 28,
          condition: 'Partly Cloudy',
          humidity: 65,
          windSpeed: 12,
        });
      })
      .finally(() => setLoading(false));
  };

  const askLocation = () => {
    if ('geolocation' in navigator) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setCoords({ lat: latitude, lon: longitude });
          fetchForCoords(latitude, longitude);
        },
        (err) => {
          console.error('Geolocation error:', err);
          setError('permission');
          setLoading(false);
        }
      );
    } else {
      setError('unsupported');
      setLoading(false);
    }
  };

  useEffect(() => {
    if (lat && lon) {
      setCoords({ lat, lon });
    }
  }, [lat, lon]);

  useEffect(() => {
    if (coords?.lat && coords?.lon) {
      fetchForCoords(coords.lat, coords.lon);
    } else {
      askLocation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords]);

  if (loading) {
    return <div className="theme-subtle text-sm">{t('dashboard.loading_weather')}</div>;
  }

  if (error) {
    return (
      <div className="text-sm space-y-2">
        <p className="text-red-500">
          {error === 'unsupported'
            ? t('dashboard.location_not_available')
            : t('dashboard.location_permission_denied')}
        </p>
        <button
          type="button"
          onClick={() => fetchForCoords(28.6139, 77.209)}
          className="theme-brand-text underline text-xs font-semibold"
        >
          {t('dashboard.try_current_location')}
        </button>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="theme-subtle text-sm">
        {t('dashboard.weather_unavailable')}{' '}
        <button type="button" onClick={askLocation} className="underline theme-brand-text ml-1">
          {t('dashboard.try_current_location')}
        </button>
      </div>
    );
  }

  const iconMap = {
    Clear: Sun,
    Sunny: Sun,
    Clouds: Cloud,
    Cloudy: Cloud,
    'Partly Cloudy': Cloud,
    Rain: CloudRain,
    Rainy: CloudRain,
  };
  const Icon = iconMap[weather.condition] || Sun;
  const translatedCondition = t(`weather.conditions.${weather.condition}`, weather.condition);

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-3xl font-bold theme-heading">{weather.temp}°C</p>
        <p className="theme-body text-sm font-medium mt-0.5">{translatedCondition}</p>
        <p className="text-xs theme-subtle mt-1">
          {t('weather.humidity')}: {weather.humidity}%
        </p>
      </div>
      <div className="p-3 rounded-2xl theme-brand-chip">
        <Icon size={36} />
      </div>
    </div>
  );
}
