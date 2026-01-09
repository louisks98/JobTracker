'use client';

import { useState } from 'react';
import { Job } from '@prisma/client';
import { StatusBadge } from './StatusBadge';
import { STATUS_OPTIONS, StatusValue } from '@/lib/types';
import styles from './JobTable.module.css';

interface JobTableProps {
  jobs: Job[];
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: StatusValue) => void;
}

type SortField = 'company' | 'jobRole' | 'dateApplied' | 'status';
type SortDirection = 'asc' | 'desc';

export function JobTable({ jobs, onEdit, onDelete, onStatusChange }: JobTableProps) {
  const [sortField, setSortField] = useState<SortField>('dateApplied');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedJobs = [...jobs].sort((a, b) => {
    let aVal: any = a[sortField];
    let bVal: any = b[sortField];

    if (sortField === 'dateApplied') {
      aVal = new Date(aVal).getTime();
      bVal = new Date(bVal).getTime();
    } else {
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();
    }

    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleDeleteClick = (id: string) => {
    if (deleteConfirm === id) {
      onDelete(id);
      setDeleteConfirm(null);
    } else {
      setDeleteConfirm(id);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <span className={styles.sortIcon}>↕</span>;
    return <span className={styles.sortIcon}>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  if (jobs.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No applications yet. Add your first one!</p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th onClick={() => handleSort('company')}>
              Company <SortIcon field="company" />
            </th>
            <th onClick={() => handleSort('jobRole')}>
              Role <SortIcon field="jobRole" />
            </th>
            <th onClick={() => handleSort('dateApplied')}>
              Date Applied <SortIcon field="dateApplied" />
            </th>
            <th onClick={() => handleSort('status')}>
              Status <SortIcon field="status" />
            </th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedJobs.map((job) => (
            <tr key={job.id} onClick={() => onEdit(job)}>
              <td className={styles.company}>
                {job.company}
                {job.jobLink && (
                  <a
                    href={job.jobLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={styles.link}
                  >
                    ↗
                  </a>
                )}
              </td>
              <td>{job.jobRole}</td>
              <td>{formatDate(job.dateApplied)}</td>
              <td onClick={(e) => e.stopPropagation()}>
                <select
                  value={job.status}
                  onChange={(e) => onStatusChange(job.id, e.target.value as StatusValue)}
                  className={styles.statusSelect}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => handleDeleteClick(job.id)}
                  className={`${styles.deleteBtn} ${deleteConfirm === job.id ? styles.confirm : ''}`}
                  onBlur={() => setDeleteConfirm(null)}
                >
                  {deleteConfirm === job.id ? 'Confirm?' : 'Delete'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
