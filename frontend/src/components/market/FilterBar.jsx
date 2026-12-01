import { Search } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function FilterBar({ filters, setFilters }) {
  const { t } = useTranslation();

  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const states = [
    'Andhra Pradesh',
    'Assam',
    'Bihar',
    'Gujarat',
    'Haryana',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Tamil Nadu',
    'Telangana',
    'Uttar Pradesh',
    'West Bengal',
  ];

  return (
    <div className="theme-panel grid grid-cols-1 md:grid-cols-12 gap-3.5 p-4 rounded-2xl">
      <div className="md:col-span-5 relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 theme-brand-text pointer-events-none" size={17} />
        <input
          type="text"
          name="commodity"
          placeholder={t('markets.search_commodity')}
          value={filters.commodity}
          onChange={handleChange}
          className="theme-input pl-10"
        />
      </div>

      <div className="md:col-span-4">
        <select
          name="state"
          value={filters.state}
          onChange={handleChange}
          className="theme-input"
          aria-label={t('schemes.state')}
        >
          <option value="">{t('markets.all_states')}</option>
          {states.map((stateName) => (
            <option key={stateName} value={stateName}>
              {stateName}
            </option>
          ))}
        </select>
      </div>

      <div className="md:col-span-3">
        <input
          type="text"
          name="market"
          placeholder={t('markets.market_name')}
          value={filters.market}
          onChange={handleChange}
          className="theme-input"
        />
      </div>
    </div>
  );
}
