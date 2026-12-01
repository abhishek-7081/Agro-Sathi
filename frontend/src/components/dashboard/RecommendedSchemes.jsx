import { useEffect, useState } from 'react';
import { getSchemes } from '../../services/schemes.service';
import SchemeCard from '../schemes/SchemeCard';
import { useTranslation } from '../../hooks/useTranslation';

export default function RecommendedSchemes({ state }) {
  const { t } = useTranslation();
  const [schemes, setSchemes] = useState([]);

  useEffect(() => {
    async function fetchSchemes() {
      try {
        const response = await getSchemes({ state, limit: 2 });
        const list = Array.isArray(response)
          ? response
          : response?.data || response?.schemes || [];
        setSchemes(list.slice(0, 2));
      } catch (error) {
        console.error('Error fetching schemes:', error);
        setSchemes([]);
      }
    }
    fetchSchemes();
  }, [state]);

  if (schemes.length === 0) {
    return <p className="theme-subtle text-sm">{t('dashboard.no_schemes')}</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {schemes.map((scheme) => (
        <SchemeCard key={scheme.id} scheme={scheme} />
      ))}
    </div>
  );
}
