import { Job } from '@prisma/client';
import { STATUS_OPTIONS } from '@/lib/types';
import styles from './SummaryBar.module.css';

interface SummaryBarProps {
  jobs: Job[];
}

export function SummaryBar({ jobs }: SummaryBarProps) {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    counts.set(job.status, (counts.get(job.status) ?? 0) + 1);
  }

  return (
    <div className={styles.bar}>
      <span className={styles.total}>
        {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
      </span>
      {STATUS_OPTIONS.map((opt) => {
        const count = counts.get(opt.value);
        if (!count) return null;
        return (
          <span
            key={opt.value}
            className={styles.badge}
            style={{
              backgroundColor: `${opt.color}18`,
              color: opt.color,
            }}
          >
            <span className={styles.badgeCount}>{count}</span>
            {opt.label}
          </span>
        );
      })}
    </div>
  );
}
