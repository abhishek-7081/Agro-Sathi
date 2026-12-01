import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, X, LogOut, Wheat, ChevronRight, ChevronDown, Stars } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import LanguageSelector from '../ui/LanguageSelector';
import ThemeToggle from '../ui/ThemeToggle';
import { Button } from '../ui/button';
import { PRIMARY_NAV_ROUTES, TOOL_NAV_ROUTES, ROUTES } from '../../lib/routes';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toolsRef = useRef(null);
  const { t } = useTranslation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
    setToolsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target)) {
        setToolsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = useMemo(
    () => PRIMARY_NAV_ROUTES.map((item) => ({ ...item, label: t(item.labelKey) })),
    [t]
  );

  const toolLinks = useMemo(
    () => TOOL_NAV_ROUTES.map((item) => ({ ...item, label: t(item.labelKey) })),
    [t]
  );

  const isToolActive = toolLinks.some((item) => location.pathname === item.to);

  const handleLogout = () => {
    logout();
    navigate(ROUTES.login);
  };

  return (
    <nav
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled ? 'theme-nav' : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex h-16 lg:h-[72px] items-center justify-between gap-3">
          {/* Brand */}
          <Link to={ROUTES.home} className="flex items-center gap-2.5 flex-shrink-0 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl theme-button shadow-agri transition-transform duration-200 group-hover:scale-105">
              <Wheat size={20} strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <p className="font-heading text-base lg:text-lg font-bold tracking-tight theme-heading">
                {t('common.app_name')}
              </p>
              <p className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.14em] theme-subtle">
                {t('common.platform_tagline')}
              </p>
            </div>
          </Link>

          {/* Desktop Primary Nav */}
          <div className="hidden xl:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`rounded-full px-3.5 py-2 text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap ${
                    isActive ? 'theme-brand-chip' : 'theme-nav-link'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            {/* Farm Tools Dropdown */}
            <div className="relative" ref={toolsRef}>
              <button
                type="button"
                onClick={() => setToolsOpen((prev) => !prev)}
                aria-expanded={toolsOpen}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold tracking-wide transition-all duration-200 whitespace-nowrap ${
                  isToolActive || toolsOpen ? 'theme-brand-chip' : 'theme-nav-link'
                }`}
              >
                <Stars size={13} />
                <span>{t('nav.more_tools')}</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${toolsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {toolsOpen && (
                <div className="theme-surface-strong absolute left-0 mt-2 w-56 rounded-2xl p-2 shadow-premium-xl animate-fade-in z-50">
                  {toolLinks.map((item) => {
                    const active = location.pathname === item.to;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                          active ? 'theme-brand-chip' : 'theme-nav-link'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronRight size={14} className="opacity-60" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Desktop Controls */}
          <div className="hidden xl:flex items-center gap-2 flex-shrink-0">
            <ThemeToggle />
            <LanguageSelector />

            {user ? (
              <div className="flex items-center gap-1.5 pl-1">
                <Link
                  to={ROUTES.profile}
                  className="theme-panel flex items-center gap-2.5 rounded-full py-1 pl-1.5 pr-3.5 transition-all hover:border-primary-500/40"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full theme-button text-xs font-bold text-white">
                    {user?.fullName?.charAt(0)?.toUpperCase() || 'F'}
                  </div>
                  <div className="leading-tight">
                    <p className="text-[10px] font-semibold uppercase tracking-wider theme-subtle">
                      {t('common.farmer')}
                    </p>
                    <p className="text-xs font-bold theme-heading">
                      {user?.fullName?.split(' ')[0] || t('common.farmer')}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="theme-panel rounded-full p-2.5 theme-subtle transition-colors hover:text-red-500"
                  title={t('common.logout')}
                  aria-label={t('common.logout')}
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-1">
                <Link
                  to={ROUTES.login}
                  className="theme-button-secondary rounded-full px-4 py-2 text-xs font-semibold"
                >
                  {t('common.login')}
                </Link>
                <Link
                  to={ROUTES.register}
                  className="theme-button rounded-full px-4 py-2 text-xs font-semibold"
                >
                  {t('common.register')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile/Tablet Quick Controls + Hamburger */}
          <div className="flex xl:hidden items-center gap-2">
            <div className="hidden sm:flex items-center gap-2">
              <ThemeToggle />
              <LanguageSelector />
            </div>
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="theme-panel rounded-xl p-2.5 theme-brand-text"
              aria-label={t('common.toggle_navigation')}
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {isOpen && (
          <div className="xl:hidden pb-4 pt-1 animate-fade-in">
            <div className="theme-surface-strong flex flex-col gap-3 rounded-3xl p-4 shadow-premium-xl max-h-[82vh] overflow-y-auto">
              <div className="flex sm:hidden items-center justify-between gap-2 pb-2 border-b theme-border">
                <ThemeToggle />
                <LanguageSelector />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      location.pathname === link.to ? 'theme-brand-chip' : 'theme-nav-link'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ChevronRight size={15} className="opacity-60" />
                  </Link>
                ))}
              </div>

              <div className="border-t theme-border pt-3">
                <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-wider theme-subtle">
                  {t('nav.more_tools')}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {toolLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                        location.pathname === link.to ? 'theme-brand-chip' : 'theme-nav-link'
                      }`}
                    >
                      <span className="truncate">{link.label}</span>
                      <ChevronRight size={13} className="flex-shrink-0 opacity-60" />
                    </Link>
                  ))}
                </div>
              </div>

              {user ? (
                <div className="mt-1 flex flex-col sm:flex-row gap-2.5 border-t theme-border pt-3">
                  <Link
                    to={ROUTES.profile}
                    className="theme-panel-muted flex-1 flex items-center gap-3 rounded-xl px-3.5 py-2.5"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full theme-button text-xs font-bold text-white">
                      {user?.fullName?.charAt(0)?.toUpperCase() || 'F'}
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider theme-subtle">
                        {t('common.profile')}
                      </p>
                      <p className="text-sm font-bold theme-heading">
                        {user?.fullName || t('common.farmer')}
                      </p>
                    </div>
                  </Link>
                  <Button variant="danger" onClick={handleLogout} className="rounded-xl py-2.5">
                    <LogOut size={16} />
                    {t('common.logout')}
                  </Button>
                </div>
              ) : (
                <div className="mt-1 grid grid-cols-2 gap-2.5 border-t theme-border pt-3">
                  <Link
                    to={ROUTES.login}
                    className="theme-button-secondary rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
                  >
                    {t('common.login')}
                  </Link>
                  <Link
                    to={ROUTES.register}
                    className="theme-button rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
                  >
                    {t('common.register')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
