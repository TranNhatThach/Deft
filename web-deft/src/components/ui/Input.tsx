import React from 'react';
import { Icon } from '@/components/Icon';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hideLabel?: boolean;
  error?: string;
  successMessage?: string;
  helperText?: string;
  leftIcon?: string;
  rightAdornment?: React.ReactNode;
  compact?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      hideLabel = false,
      error,
      successMessage,
      helperText,
      leftIcon,
      rightAdornment,
      compact = false,
      className = '',
      ...rest
    },
    ref,
  ) => {
    const messageId = id ? `${id}-feedback` : undefined;
    const hasError = Boolean(error);
    const hasSuccess = !hasError && Boolean(successMessage);

    const stateBorder = hasError
      ? 'border-exceeded focus:border-exceeded focus:ring-exceeded/15'
      : hasSuccess
        ? 'border-safe focus:border-safe focus:ring-safe/15'
        : 'border-hairline focus:border-brand focus:ring-brand/15';

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={id}
            className={
              hideLabel
                ? 'sr-only'
                : 'mb-1.5 block text-xs font-semibold text-ink-secondary'
            }
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <Icon
              name={leftIcon}
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
          )}
          <input
            ref={ref}
            id={id}
            aria-invalid={hasError || undefined}
            aria-describedby={error || successMessage || helperText ? messageId : undefined}
            className={`w-full rounded-xl border bg-subtle/55 text-sm text-ink transition-colors placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 ${
              compact ? 'h-9 text-xs' : 'h-11'
            } ${leftIcon ? 'pl-10' : 'px-3.5'} ${rightAdornment ? 'pr-11' : 'pr-3.5'} ${stateBorder} ${className}`}
            {...rest}
          />
          {rightAdornment && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2">{rightAdornment}</div>
          )}
        </div>
        {hasError ? (
          <p id={messageId} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-exceeded">
            <Icon name="alert-circle" size={13} className="shrink-0" />
            <span>{error}</span>
          </p>
        ) : hasSuccess ? (
          <p id={messageId} className="mt-1.5 flex items-center gap-1.5 text-xs text-safe">
            <Icon name="check-circle-2" size={13} className="shrink-0" />
            <span>{successMessage}</span>
          </p>
        ) : helperText ? (
          <p id={messageId} className="mt-1.5 text-xs text-ink-muted">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hideLabel?: boolean;
  error?: string;
  compact?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ id, label, hideLabel = false, error, compact = false, className = '', children, ...rest }, ref) => {
    const errorId = id ? `${id}-error` : undefined;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={id}
            className={
              hideLabel
                ? 'sr-only'
                : 'mb-1.5 block text-xs font-semibold text-ink-secondary'
            }
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={id}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-xl border bg-subtle/55 px-3.5 text-ink transition-colors focus:bg-surface focus:outline-none focus:ring-2 ${
            compact ? 'h-9 text-xs' : 'h-11 text-sm'
          } ${
            error
              ? 'border-exceeded focus:border-exceeded focus:ring-exceeded/15'
              : 'border-hairline focus:border-brand focus:ring-brand/15'
          } ${className}`}
          {...rest}
        >
          {children}
        </select>
        {error && (
          <p id={errorId} role="alert" className="mt-1.5 text-xs text-exceeded">
            {error}
          </p>
        )}
      </div>
    );
  },
);

Select.displayName = 'Select';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ id, label, error, className = '', ...rest }, ref) => {
    const errorId = id ? `${id}-error` : undefined;
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full resize-none rounded-xl border bg-subtle/55 px-3.5 py-2.5 text-sm text-ink transition-colors placeholder:text-ink-muted focus:bg-surface focus:outline-none focus:ring-2 ${
            error
              ? 'border-exceeded focus:border-exceeded focus:ring-exceeded/15'
              : 'border-hairline focus:border-brand focus:ring-brand/15'
          } ${className}`}
          {...rest}
        />
        {error && (
          <p id={errorId} role="alert" className="mt-1.5 text-xs text-exceeded">
            {error}
          </p>
        )}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
