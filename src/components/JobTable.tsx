'use client';

import { useState, Fragment } from 'react';
import { Job } from '@prisma/client';
import { SourceBadge } from './SourceBadge';
import { STATUS_OPTIONS, StatusValue, SourceValue } from '@/lib/types';
import styles from './JobTable.module.css';

interface JobTableProps {
  jobs: Job[];
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: StatusValue) => void;
}

type SortField = 'company' | 'jobRole' | 'source' | 'agency' | 'dateApplied' | 'status';
type SortDirection = 'asc' | 'desc';

function SortIcon({ field, sortField, sortDirection }: { field: SortField; sortField: SortField; sortDirection: SortDirection }) {
  if (sortField !== field) return <span className={styles.sortIcon}>↕</span>;
  return <span className={styles.sortIcon}>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
}

export function JobTable({ jobs, onEdit, onDelete, onStatusChange }: JobTableProps) {
  const [sortField, setSortField] = useState<SortField>('dateApplied');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const sortedJobs = [...jobs].sort((a, b) => {
    let aVal: string | number = '';
    let bVal: string | number = '';

    if (sortField === 'dateApplied') {
      aVal = new Date(a.dateApplied).getTime();
      bVal = new Date(b.dateApplied).getTime();
    } else {
      aVal = String(a[sortField] || '').toLowerCase();
      bVal = String(b[sortField] || '').toLowerCase();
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
      timeZone: 'UTC',
    });
  };

  if (jobs.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No applications yet. Add your first one!</p>
      </div>
    );
  }

  const columnCount = 7;

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th onClick={() => handleSort('company')}>
              Company <SortIcon field="company" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('jobRole')}>
              Role <SortIcon field="jobRole" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('source')}>
              Source <SortIcon field="source" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('agency')}>
              Agency <SortIcon field="agency" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('dateApplied')}>
              Date Applied <SortIcon field="dateApplied" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th onClick={() => handleSort('status')}>
              Status <SortIcon field="status" sortField={sortField} sortDirection={sortDirection} />
            </th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedJobs.map((job) => {
            const isExpanded = expandedRows.has(job.id);
            return (
              <Fragment key={job.id}>
                <tr onClick={() => onEdit(job)}>
                  <td className={styles.company}>
                    {job.jobDescription && (
                      <button
                        className={`${styles.expandBtn} ${isExpanded ? styles.expanded : ''}`}
                        onClick={(e) => toggleExpand(job.id, e)}
                        title={isExpanded ? 'Collapse' : 'Expand job description'}
                      >
                        &#9654;
                      </button>
                    )}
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
                  <td>
                    <SourceBadge source={job.source as SourceValue} />
                  </td>
                  <td className={styles.agency}>{job.agency || '—'}</td>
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
                {isExpanded && job.jobDescription && (
                  <tr className={styles.expandedRow}>
                    <td colSpan={columnCount} className={styles.expandedContent}>
                      <div className={styles.jobDescription}>
                        <strong>Job Description</strong>
                        <p>{job.jobDescription}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
