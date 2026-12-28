export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variants = {
    primary:
      'bg-[#064E3B] hover:bg-[#047857] text-white shadow-sm border border-[#064E3B]',
    gold:
      'fv-gold-gradient hover:brightness-105 text-[#04261C] font-semibold shadow-sm border border-[#B88A1E]/40',
    secondary:
      'bg-white hover:bg-[#F0F5F2] text-[#06231A] border border-[#D4E0DA] shadow-xs',
    danger: 'bg-rose-600 hover:bg-rose-500 text-white shadow-xs',
    warning: 'bg-[#D4AF37] hover:bg-[#C39B24] text-[#04261C] font-semibold',
    success: 'bg-[#047857] hover:bg-[#059669] text-white shadow-xs',
    ghost: 'hover:bg-[#EBF2EE] text-[#355248]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
