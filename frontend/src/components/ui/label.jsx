export function Label({ className = '', children, ...props }) {
  return (
    <label
      className={`block text-sm font-semibold theme-heading leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${className}`}
      {...props}
    >
      {children}
    </label>
  );
}
