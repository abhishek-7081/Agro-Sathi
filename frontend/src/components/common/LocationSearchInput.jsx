import { useEffect } from 'react';
import usePlacesAutocomplete, { getGeocode, getLatLng } from 'use-places-autocomplete';
import { useLoadScript } from '@react-google-maps/api';
import { MapPin, Loader, Navigation } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

const libraries = ['places'];

const LocationSearchInput = ({
  label,
  value,
  onChange,
  onLocationSelect,
  placeholder,
  error,
}) => {
  const { t } = useTranslation();
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries,
  });

  if (loadError) {
    return (
      <div className="space-y-1.5">
        <label className="block text-sm font-semibold theme-heading">{label}</label>
        <input
          value={value?.address || ''}
          onChange={onChange}
          placeholder={placeholder || t('location.search_address')}
          className="theme-input"
        />
        <p className="text-red-500 text-xs">{t('location.maps_error')}</p>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="space-y-1.5">
        <label className="block text-sm font-semibold theme-heading">{label}</label>
        <input
          value={value?.address || ''}
          onChange={onChange}
          placeholder={placeholder || t('location.search_address')}
          className="theme-input"
        />
        <div className="theme-subtle text-xs flex items-center gap-1.5">
          <Loader className="animate-spin w-3.5 h-3.5" />
          <span>{t('location.loading_maps')}</span>
        </div>
      </div>
    );
  }

  return (
    <PlacesAutocomplete
      label={label}
      value={value}
      onChange={onChange}
      onLocationSelect={onLocationSelect}
      placeholder={placeholder}
      error={error}
    />
  );
};

const PlacesAutocomplete = ({
  label,
  value,
  onChange,
  onLocationSelect,
  placeholder,
  error,
}) => {
  const { t } = useTranslation();
  const {
    ready,
    value: searchValue,
    suggestions: { status, data },
    setValue,
    clearSuggestions,
  } = usePlacesAutocomplete({
    debounce: 300,
    defaultValue: value?.address || '',
  });

  useEffect(() => {
    if (value?.address && value.address !== searchValue) {
      setValue(value.address, false);
    }
  }, [value, setValue, searchValue]);

  const handleInput = (e) => {
    if (ready) {
      setValue(e.target.value);
    }
    onChange(e);
  };

  const handleSelect = async (address) => {
    setValue(address, false);
    clearSuggestions();

    try {
      const results = await getGeocode({ address });
      const { lat, lng } = await getLatLng(results[0]);
      onLocationSelect({ address, latitude: lat, longitude: lng });
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const handleCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const response = await fetch(
              `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}`
            );
            const resData = await response.json();
            if (resData.results?.[0]) {
              const address = resData.results[0].formatted_address;
              setValue(address, false);
              onLocationSelect({ address, latitude, longitude });
            }
          } catch (err) {
            console.error('Geocoding error:', err);
          }
        },
        (err) => {
          console.error('Geolocation error:', err);
          alert(t('location.unavailable'));
        }
      );
    } else {
      alert(t('location.not_supported'));
    }
  };

  return (
    <div className="relative">
      <label className="block text-sm font-semibold theme-heading mb-1.5">{label}</label>
      <div className="relative flex gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-subtle" />
          <input
            value={ready ? searchValue : (value?.address || '')}
            onChange={handleInput}
            placeholder={placeholder || t('location.search_address')}
            className="theme-input pl-9"
          />
          {status === 'OK' && (
            <ul className="theme-surface-strong absolute z-20 w-full rounded-xl shadow-premium-lg mt-1 max-h-56 overflow-y-auto">
              {data.map(({ place_id, description }) => (
                <li
                  key={place_id}
                  onClick={() => handleSelect(description)}
                  className="px-4 py-2.5 hover:bg-primary-500/10 cursor-pointer text-sm theme-heading"
                >
                  {description}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          onClick={handleCurrentLocation}
          className="theme-button-secondary p-2.5 rounded-xl"
          title={t('location.use_current')}
        >
          <Navigation className="w-4 h-4" />
        </button>
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

export default LocationSearchInput;
