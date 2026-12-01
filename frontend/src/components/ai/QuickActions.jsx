import { useTranslation } from '../../hooks/useTranslation';
import { CloudSun, BarChart3, Bug, Gift, Calendar, Sprout, TrendingUp, Droplets } from 'lucide-react';

export default function QuickActions({ onSelect }) {
  const { t } = useTranslation();

  const actions = [
    {
      label: t('ai_chat.quick_actions.weather'),
      query: 'What is the weather forecast for my location?',
      icon: CloudSun,
    },
    {
      label: t('ai_chat.quick_actions.wheat_prices'),
      query: 'What are the latest wheat prices?',
      icon: BarChart3,
    },
    {
      label: t('ai_chat.quick_actions.pest_control'),
      query: 'How to control pests in tomato plants?',
      icon: Bug,
    },
    {
      label: t('ai_chat.quick_actions.pm_kisan'),
      query: 'Tell me about PM-KISAN scheme',
      icon: Gift,
    },
    {
      label: t('ai_chat.quick_actions.crop_calendar'),
      query: 'What crops should I plant this month?',
      icon: Calendar,
    },
    {
      label: t('ai_chat.quick_actions.fertilizer_advice'),
      query: 'What fertilizers should I use for rice cultivation?',
      icon: Sprout,
    },
    {
      label: t('ai_chat.quick_actions.market_trends'),
      query: 'Show me market trends for cotton',
      icon: TrendingUp,
    },
    {
      label: t('ai_chat.quick_actions.irrigation_tips'),
      query: 'Best irrigation practices for wheat',
      icon: Droplets,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
      {actions.map((action, i) => {
        const Icon = action.icon;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(action.query)}
            className="agri-card agri-card-interactive p-4 flex flex-col items-center gap-2.5 text-center"
          >
            <div className="p-2.5 rounded-xl theme-brand-chip">
              <Icon size={20} />
            </div>
            <span className="text-xs font-semibold theme-heading leading-snug">
              {action.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
