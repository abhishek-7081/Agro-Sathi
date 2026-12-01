import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Leaf, Eye, EyeOff, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import ThemeToggle from '../components/ui/ThemeToggle';
import LanguageSelector from '../components/ui/LanguageSelector';
import { ROUTES } from '../lib/routes';

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (data) => {
    try {
      setIsLoading(true);
      setError('');
      await login(`+91${data.phone}`, data.password);
      navigate(ROUTES.home);
    } catch (err) {
      setError(err.response?.data?.message || t('auth.login_failed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-shell min-h-screen flex flex-col justify-between py-6 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Top bar */}
      <div className="container mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3 relative z-10">
        <Link
          to={ROUTES.home}
          className="theme-panel inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold theme-heading hover:border-primary-500/40 transition-colors"
        >
          <ArrowLeft size={14} />
          <span>{t('common.home')}</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSelector />
        </div>
      </div>

      {/* Main Card */}
      <div className="my-auto py-8 flex items-center justify-center relative z-10">
        <div className="max-w-md w-full space-y-6 animate-fade-in-up">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl theme-button shadow-agri-lg">
              <Leaf size={32} className="text-white" />
            </div>
            <h1 className="font-heading text-3xl font-bold theme-heading">
              {t('common.app_name')}
            </h1>
            <p className="mt-1 text-sm theme-subtle">{t('common.platform_tagline')}</p>
          </div>

          <div className="theme-surface-strong rounded-3xl p-6 sm:p-8 shadow-premium-xl">
            <div className="text-center mb-6">
              <h2 className="font-heading text-2xl font-bold theme-heading">
                {t('auth.welcome_back')}
              </h2>
              <p className="mt-1 text-sm theme-subtle">{t('auth.sign_in_dashboard')}</p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label htmlFor="phone" className="block text-sm font-semibold theme-heading mb-2">
                  {t('auth.mobile_number')}
                </label>
                <input
                  id="phone"
                  type="tel"
                  placeholder={t('auth.enter_phone')}
                  {...register('phone', {
                    required: t('auth.phone_required'),
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: t('auth.invalid_phone'),
                    },
                  })}
                  className="theme-input"
                />
                {errors.phone && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-500">
                    <AlertCircle size={13} />
                    <span>{errors.phone.message}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold theme-heading mb-2">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('auth.enter_password')}
                    {...register('password', {
                      required: t('auth.password_required'),
                      minLength: {
                        value: 6,
                        message: t('auth.password_min'),
                      },
                    })}
                    className="theme-input pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 theme-subtle hover:text-primary-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-500">
                    <AlertCircle size={13} />
                    <span>{errors.password.message}</span>
                  </p>
                )}
              </div>

              {error && (
                <div className="status-danger flex items-start gap-2.5 rounded-xl p-3.5 text-sm font-medium">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="theme-button w-full rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{t('auth.signing_in')}</span>
                  </>
                ) : (
                  <span>{t('auth.sign_in')}</span>
                )}
              </button>
            </form>

            <div className="my-6 relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t theme-border" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 py-0.5 rounded-full theme-surface-soft theme-subtle font-medium">
                  {t('auth.new_to_smart_agri')}
                </span>
              </div>
            </div>

            <Link
              to={ROUTES.register}
              className="theme-button-secondary block w-full text-center py-3 px-4 rounded-xl text-sm font-semibold"
            >
              {t('auth.create_account')}
            </Link>
          </div>

          <p className="text-center text-xs theme-subtle">
            {t('auth.by_signing')}{' '}
            <span className="theme-brand-text font-semibold">{t('auth.terms_of_service')}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
