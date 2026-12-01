export function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default: 'theme-brand-chip',
    success: 'status-success',
    danger: 'status-danger',
    warning: 'status-warning',
    info: 'status-info',
    secondary: 'theme-panel-muted theme-subtle',
    outline: 'theme-panel theme-brand-text',
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold transition-transform duration-200 ${
        variants[variant] || variants.default
      } ${className}`}
    >
      {children}
    </span>
  );
}
