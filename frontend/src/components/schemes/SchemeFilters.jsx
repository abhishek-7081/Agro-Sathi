import { useTranslation } from '../../hooks/useTranslation';

export default function SchemeFilters({ filters, setFilters }) {
  const { t } = useTranslation();
  const categories = ['subsidy', 'loan', 'insurance', 'training', 'other'];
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
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider theme-subtle mb-2.5">
          {t('schemes.category')}
        </h3>
        <div className="space-y-1.5">
          {categories.map((cat) => (
            <label
              key={cat}
              className="flex items-center gap-2.5 text-sm theme-body cursor-pointer py-1"
            >
              <input
                type="checkbox"
                checked={filters.category === cat}
                onChange={(e) =>
                  setFilters({ ...filters, category: e.target.checked ? cat : '' })
                }
                className="rounded accent-primary-600 h-4 w-4"
              />
              <span>{t(`schemes.categories.${cat}`, cat)}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider theme-subtle mb-2.5">
          {t('schemes.state')}
        </h3>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {states.map((stateName) => (
            <label
              key={stateName}
              className="flex items-center gap-2.5 text-sm theme-body cursor-pointer py-1"
            >
              <input
                type="checkbox"
                checked={filters.state === stateName}
                onChange={(e) =>
                  setFilters({ ...filters, state: e.target.checked ? stateName : '' })
                }
                className="rounded accent-primary-600 h-4 w-4"
              />
              <span>{stateName}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
