import { Leaf, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from '../../hooks/useTranslation';

const ThemeToggle = () => {
  const { theme, setTheme, themes } = useTheme();
  const { t } = useTranslation();

  const iconMap = {
    green: Leaf,
    dark: Moon,
  };

  return (
    <div
      className="theme-panel inline-flex items-center gap-1 rounded-full p-1"
      role="group"
      aria-label={t('theme.label')}
    >
      {themes.map((option) => {
        const Icon = iconMap[option.id] || Leaf;
        const active = option.id === theme;
        const label = t(option.labelKey, option.defaultLabel);

        return (
          <button
            key={option.id}
            type="button"
            onClick={() => setTheme(option.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
              active ? 'theme-toggle-active' : 'theme-toggle-inactive'
            }`}
            aria-pressed={active}
            title={option.id === 'dark' ? t('theme.switch_to_dark') : t('theme.switch_to_green')}
          >
            <Icon size={14} />
            <span className="hidden 2xl:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ThemeToggle;
