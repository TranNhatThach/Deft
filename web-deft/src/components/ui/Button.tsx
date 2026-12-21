import React from 'react';
import { Icon } from '@/components/Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: string;
  rightIcon?: string;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'skin-btn-primary bg-brand text-white shadow-xs hover:bg-brand-hover active:scale-[0.99] disabled:opacity-55',
  secondary:
    'skin-btn-secondary border border-hairline bg-surface text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-50',
  soft:
    'skin-btn-soft border border-brand-border/80 bg-brand-soft text-brand-text hover:bg-brand/15 disabled:opacity-50',
  ghost:
    'bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-50',
  danger:
    'bg-exceeded text-white hover:bg-exceeded/90 active:scale-[0.99] disabled:opacity-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs rounded-xl gap-1.5',
  md: 'h-10 px-4 text-xs font-semibold rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm font-semibold rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      className = '',
      type = 'button',
      children,
      ...rest
    },
    ref,
  ) => {
    const iconSize = size === 'lg' ? 16 : 15;
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`inline-flex shrink-0 items-center justify-center font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
          fullWidth ? 'w-full' : ''
        } ${className}`}
        {...rest}
      >
        {loading ? (
          <Icon name="loader-2" size={iconSize} className="animate-spin" forceLucide />
        ) : (
          leftIcon && <Icon name={leftIcon} size={iconSize} forceLucide={variant === 'primary' || variant === 'danger'} />
        )}
        {children}
        {!loading && rightIcon && <Icon name={rightIcon} size={iconSize} forceLucide={variant === 'primary' || variant === 'danger'} />}
      </button>
    );
  },
);

Button.displayName = 'Button';
