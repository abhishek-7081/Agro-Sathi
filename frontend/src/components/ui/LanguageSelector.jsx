import { Languages } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function LanguageSelector() {
  const { language, setLanguage, languages, t } = useTranslation();

  return (
    <div className="theme-panel inline-flex items-center gap-2 rounded-full px-3 py-1.5 transition-all duration-200">
      <Languages size={15} className="theme-brand-text flex-shrink-0" aria-hidden="true" />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label={t('language.select_language')}
        className="bg-transparent border-none text-xs font-semibold theme-heading pr-1 cursor-pointer outline-none"
      >
        {languages.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-strong)' }}
          >
            {lang.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
}
