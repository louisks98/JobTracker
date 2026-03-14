'use client';

import { useState, Fragment } from 'react';
import { Job } from '@prisma/client';
import { SourceBadge } from './SourceBadge';
import { StatusBadge } from './StatusBadge';
import { StatusValue, SourceValue } from '@/lib/types';
import styles from './JobTable.module.css';

interface StatusHistoryEntry {
  id: string;
  status: string;
  changedAt: string;
}

interface JobWithHistory extends Job {
  statusHistory?: StatusHistoryEntry[];
}

interface JobTableProps {
  jobs: JobWithHistory[];
  onEdit: (job: JobWithHistory) => void;
  onDelete: (id: string) => void;
}

type SortField = 'company' | 'jobRole' | 'source' | 'agency' | 'dateApplied' | 'status';
type SortDirection = 'asc' | 'desc';

function SortIcon({ field, sortField, sortDirection }: { field: SortField; sortField: SortField; sortDirection: SortDirection }) {
  if (sortField !== field) return <span className={styles.sortIcon}>↕</span>;
  return <span className={styles.sortIcon}>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
}

export function JobTable({ jobs, onEdit, onDelete }: JobTableProps) {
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
                <tr onClick={(e) => toggleExpand(job.id, e)}>
                  <td className={styles.company}>
                    <button
                      className={`${styles.expandBtn} ${isExpanded ? styles.expanded : ''}`}
                      onClick={(e) => toggleExpand(job.id, e)}
                      title={isExpanded ? 'Collapse' : 'Expand details'}
                    >
                      &#9654;
                    </button>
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
                  <td>
                    <StatusBadge status={job.status as StatusValue} />
                  </td>
                  <td className={styles.actions} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => onEdit(job)}
                      className={styles.editBtn}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteClick(job.id)}
                      className={`${styles.deleteBtn} ${deleteConfirm === job.id ? styles.confirm : ''}`}
                      onBlur={() => setDeleteConfirm(null)}
                    >
                      {deleteConfirm === job.id ? 'Confirm?' : 'Delete'}
                    </button>
                  </td>
                </tr>
                {isExpanded && (
                  <tr className={styles.expandedRow}>
                    <td colSpan={columnCount} className={styles.expandedContent}>
                      {job.jobDescription && (
                        <div className={styles.jobDescription}>
                          <strong>Job Description</strong>
                          <p>{job.jobDescription}</p>
                        </div>
                      )}
                      {job.statusHistory && job.statusHistory.length > 0 && (
                        <div className={styles.statusTimeline}>
                          <strong>Status History</strong>
                          <div className={styles.timelineEntries}>
                            {[...job.statusHistory].reverse().map((entry) => (
                              <div key={entry.id} className={styles.timelineEntry}>
                                <StatusBadge status={entry.status as StatusValue} />
                                <span className={styles.timelineDate}>
                                  {formatDate(new Date(entry.changedAt))}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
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
