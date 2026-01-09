'use client';

import { useState, useEffect, useCallback } from 'react';
import { Job } from '@prisma/client';
import { JobTable } from '@/components/JobTable';
import { JobForm } from '@/components/JobForm';
import { STATUS_OPTIONS, StatusValue, JobFormData, ApiResponse } from '@/lib/types';
import styles from './page.module.css';

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchJobs = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search) params.set('search', search);

    const res = await fetch(`/api/jobs?${params}`);
    const data: ApiResponse<Job[]> = await res.json();
    if (data.success && data.data) {
      setJobs(data.data);
    }
    setLoading(false);
  }, [statusFilter, search]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSave = async (formData: JobFormData) => {
    if (editingJob) {
      const res = await fetch(`/api/jobs/${editingJob.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data: ApiResponse<Job> = await res.json();
      if (data.success) {
        await fetchJobs();
        setShowForm(false);
        setEditingJob(null);
      }
    } else {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data: ApiResponse<Job> = await res.json();
      if (data.success) {
        await fetchJobs();
        setShowForm(false);
      }
    }
  };

  const handleEdit = (job: Job) => {
    setEditingJob(job);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
    const data: ApiResponse<null> = await res.json();
    if (data.success) {
      await fetchJobs();
    }
  };

  const handleStatusChange = async (id: string, status: StatusValue) => {
    const res = await fetch(`/api/jobs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data: ApiResponse<Job> = await res.json();
    if (data.success) {
      await fetchJobs();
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
          placeholder="Search company or role..."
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
      </div>

      <div className={styles.tableCard}>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : (
          <JobTable
            jobs={jobs}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
          />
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
