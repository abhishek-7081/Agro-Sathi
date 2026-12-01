import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import { ROUTES } from '../../lib/routes';
import {
  Store,
  Sprout,
  Bell,
  CloudSun,
  ScanLine,
  Truck,
  DollarSign,
  MessageSquare,
  ShoppingBag,
  Calendar,
} from 'lucide-react';

export default function FeaturesBar() {
  const { t } = useTranslation();
  const location = useLocation();

  const features = [
    { to: ROUTES.markets, label: t('common.market_prices'), icon: Store },
    { to: ROUTES.schemes, label: t('common.schemes'), icon: Sprout },
    { to: ROUTES.prediction, label: t('dashboard.plant_disease_detection'), icon: ScanLine },
    { to: ROUTES.weather, label: t('nav.weather'), icon: CloudSun },
    { to: ROUTES.calendar, label: t('nav.crop_calendar'), icon: Calendar },
    { to: ROUTES.cropMarket, label: t('dashboard.crop_market'), icon: ShoppingBag },
    { to: ROUTES.shipments, label: t('dashboard.shipments'), icon: Truck },
    { to: ROUTES.calculator, label: t('dashboard.profit_calc'), icon: DollarSign },
    { to: ROUTES.forum, label: t('dashboard.forum'), icon: MessageSquare },
    { to: ROUTES.alerts, label: t('common.alerts'), icon: Bell },
  ];

  return (
    <div className="theme-panel border-x-0 border-t-0 py-2.5 overflow-hidden select-none relative">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scroll-smooth">
          <div className="hidden sm:flex items-center gap-2 whitespace-nowrap border-r theme-border pr-4">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
            {/* Platform Features */}
            {/* <span className="text-[11px] uppercase font-bold tracking-wider theme-subtle">
              {t('dashboard.features_title')}
            </span> */}
          </div>

          <div className="flex items-center gap-2 min-w-max">
            {features.map((feature) => {
              const Icon = feature.icon;
              const isActive = location.pathname === feature.to;
              return (
                <Link
                  key={feature.to}
                  to={feature.to}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ${
                    isActive ? 'theme-button' : 'theme-nav-link'
                  }`}
                >
                  <Icon size={14} strokeWidth={isActive ? 2.4 : 2} />
                  <span>{feature.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
