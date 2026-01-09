import { STATUS_OPTIONS, StatusValue } from '@/lib/types';
import styles from './StatusBadge.module.css';

interface StatusBadgeProps {
  status: StatusValue;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const option = STATUS_OPTIONS.find((s) => s.value === status);

  return (
    <span
      className={styles.badge}
      style={{ backgroundColor: option?.color || '#6b7280' }}
    >
      {option?.label || status}
    </span>
  );
}
