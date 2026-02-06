import { SOURCE_OPTIONS, SourceValue } from '@/lib/types';
import styles from './SourceBadge.module.css';

const SOURCE_COLORS: Record<string, string> = {
  self_applied: '#3b82f6',
  recruiter: '#8b5cf6',
  cold_outreach: '#f97316',
};

interface SourceBadgeProps {
  source: SourceValue;
}

export function SourceBadge({ source }: SourceBadgeProps) {
  const option = SOURCE_OPTIONS.find((s) => s.value === source);

  return (
    <span
      className={styles.badge}
      style={{ backgroundColor: SOURCE_COLORS[source] || '#6b7280' }}
    >
      {option?.label || source}
    </span>
  );
}
