import { Stars } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import { ROUTES } from '../../lib/routes';

const FloatingActionButton = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  if (location.pathname === ROUTES.chat) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => navigate(ROUTES.chat)}
      className="fab-button fab-ai group relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl text-white transition-all duration-200 hover:-translate-y-1 hover:scale-105"
      title={t('common.ai_chat')}
      aria-label={t('common.ai_chat')}
    >
      <Stars className="h-6 w-6 transition-transform duration-200 group-hover:rotate-12" />
      <span className="fab-tooltip hidden sm:inline-block">{t('common.ai_chat')}</span>
    </button>
  );
};

export default FloatingActionButton;
