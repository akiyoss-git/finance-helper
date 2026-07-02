import React from 'react';
import { SegmentedControl } from './SegmentedControl';
import { useT } from '@/i18n';
import type { Priority } from '@/types';

export interface PrioritySelectorProps {
  value: Priority;
  onChange: (value: Priority) => void;
  color?: string;
}

export function PrioritySelector({ value, onChange, color = '#8B5CF6' }: PrioritySelectorProps) {
  const { t } = useT();
  return (
    <SegmentedControl<Priority>
      options={[
        { value: 'low', label: t.priority_low, color },
        { value: 'medium', label: t.priority_medium, color },
        { value: 'high', label: t.priority_high, color },
      ]}
      value={value}
      onChange={onChange}
    />
  );
}
