'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Job } from '@prisma/client';
import { JobTable } from '@/components/JobTable';
import { JobForm } from '@/components/JobForm';
import { SummaryBar } from '@/components/SummaryBar';
import { STATUS_OPTIONS, SOURCE_OPTIONS, JobFormData, ApiResponse } from '@/lib/types';
import styles from './page.module.css';

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [search]);

  const fetchJobs = useCallback(async () => {
    try {
      setError(null);
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (sourceFilter !== 'all') params.set('source', sourceFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);

      const res = await fetch(`/api/jobs?${params}`);
      if (!res.ok) {
        throw new Error('Failed to fetch jobs');
      }
      const data: ApiResponse<Job[]> = await res.json();
      if (data.success && data.data) {
        setJobs(data.data);
      } else {
        throw new Error(data.error || 'Failed to fetch jobs');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, sourceFilter, debouncedSearch, dateFrom, dateTo]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSave = async (formData: JobFormData) => {
    try {
      setError(null);
      if (editingJob) {
        const res = await fetch(`/api/jobs/${editingJob.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (!res.ok) {
          throw new Error('Failed to update job');
        }
        const data: ApiResponse<Job> = await res.json();
        if (data.success) {
          await fetchJobs();
          setShowForm(false);
          setEditingJob(null);
        } else {
          throw new Error(data.error || 'Failed to update job');
        }
      } else {
        const res = await fetch('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (!res.ok) {
          throw new Error('Failed to create job');
        }
        const data: ApiResponse<Job> = await res.json();
        if (data.success) {
          await fetchJobs();
          setShowForm(false);
        } else {
          throw new Error(data.error || 'Failed to create job');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save job');
    }
  };

  const handleEdit = (job: Job) => {
    setEditingJob(job);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    try {
      setError(null);
      const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error('Failed to delete job');
      }
      const data: ApiResponse<null> = await res.json();
      if (data.success) {
        await fetchJobs();
      } else {
        throw new Error(data.error || 'Failed to delete job');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete job');
    }
  };


  const handleCloseForm = () => {
    setShowForm(false);
    setEditingJob(null);
  };

  return (
    <main className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Job Tracker</h1>
        <button className={styles.addBtn} onClick={() => setShowForm(true)}>
          + Add Job
        </button>
      </div>

      <div className={styles.filters}>
        <input
          type="text"
          placeholder="Search company, role, agency..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.searchInput}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.statusFilter}
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className={styles.sourceFilter}
        >
          <option value="all">All Sources</option>
          {SOURCE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <label className={styles.dateLabel}>
          From
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              const val = e.target.value;
              setDateFrom(val);
              if (val && dateTo && val > dateTo) setDateTo(val);
            }}
            className={styles.dateInput}
          />
        </label>
        <label className={styles.dateLabel}>
          To
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              const val = e.target.value;
              setDateTo(val);
              if (val && dateFrom && val < dateFrom) setDateFrom(val);
            }}
            className={styles.dateInput}
          />
        </label>
        {(search || statusFilter !== 'all' || sourceFilter !== 'all' || dateFrom || dateTo) && (
          <button
            className={styles.clearBtn}
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setSourceFilter('all');
              setDateFrom('');
              setDateTo('');
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => setError(null)} className={styles.errorDismiss}>
            Dismiss
          </button>
        </div>
      )}

      <div className={styles.tableCard}>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : (
          <>
            <SummaryBar jobs={jobs} />
            <JobTable
              jobs={jobs}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </>
        )}
      </div>

      {showForm && (
        <JobForm
          job={editingJob}
          onSave={handleSave}
          onClose={handleCloseForm}
        />
      )}
    </main>
  );
}
