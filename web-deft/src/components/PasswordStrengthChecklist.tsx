import React from 'react';
import { evaluatePasswordRules } from '@/utils/format';
import { Icon } from './Icon';

interface PasswordStrengthChecklistProps {
  password: string;
}

export const PasswordStrengthChecklist: React.FC<PasswordStrengthChecklistProps> = ({
  password,
}) => {
  const rules = evaluatePasswordRules(password);

  return (
    <ul
      className="mt-2.5 grid grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-2"
      aria-label="Tiêu chí độ mạnh mật khẩu"
    >
      {rules.map((rule) => (
        <li
          key={rule.id}
          className={`flex items-start gap-1.5 text-[11px] leading-snug transition-colors ${
            rule.passed ? 'text-safe' : 'text-ink-muted'
          }`}
        >
          <Icon name={rule.passed ? 'check-circle-2' : 'circle'} size={12} className="mt-0.5 shrink-0" />
          <span>{rule.label}</span>
        </li>
      ))}
    </ul>
  );
};
