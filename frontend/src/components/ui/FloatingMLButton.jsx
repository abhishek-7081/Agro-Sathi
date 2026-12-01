import { Bot } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import { ROUTES } from '../../lib/routes';

export default function FloatingMLButton() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const label = t('ml_button.label');
  const tooltip = t('ml_button.tooltip');

  if (location.pathname === ROUTES.prediction) return null;

  return (
    <button
      type="button"
      onClick={() => navigate(ROUTES.prediction)}
      className="fab-button fab-ml group relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl text-white transition-all duration-200 hover:-translate-y-1 hover:scale-105"
      aria-label={label}
      title={tooltip}
    >
      <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-amber-400 animate-ping" />
      <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-amber-400" />
      <Bot className="h-6 w-6 transition-transform duration-200 group-hover:rotate-12" />
      <span className="fab-tooltip hidden sm:inline-block">{tooltip}</span>
    </button>
  );
}
