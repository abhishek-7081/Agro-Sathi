import React from 'react';

export function Button({
  children,
  className = '',
  variant = 'default',
  size = 'default',
  asChild,
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 rounded-xl relative overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs',
    default: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const variants = {
    default: 'theme-button text-white',
    outline: 'theme-button-secondary',
    secondary: 'theme-button-secondary',
    danger:
      'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm hover:brightness-110',
    destructive:
      'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm hover:brightness-110',
    ghost: 'bg-transparent theme-nav-link',
  };

  const buttonVariant = variants[variant] ?? variants.default;
  const buttonSize = sizeStyles[size] ?? sizeStyles.default;

  const Comp = asChild ? 'span' : 'button';

  return (
    <Comp
      className={`${baseStyles} ${buttonSize} ${buttonVariant} ${className}`}
      {...(asChild ? {} : props)}
    >
      <span className="relative inline-flex items-center justify-center gap-2">{children}</span>
    </Comp>
  );
}
