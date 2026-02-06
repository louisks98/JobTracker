'use client';

import { useState, useEffect } from 'react';
import { Job } from '@prisma/client';
import { STATUS_OPTIONS, SOURCE_OPTIONS, JobFormData } from '@/lib/types';
import styles from './JobForm.module.css';

interface JobFormProps {
  job?: Job | null;
  onSave: (data: JobFormData) => Promise<void>;
  onClose: () => void;
}

export function JobForm({ job, onSave, onClose }: JobFormProps) {
  const [formData, setFormData] = useState<JobFormData>({
    jobRole: '',
    company: '',
    dateApplied: new Date().toISOString().split('T')[0],
    status: 'applied',
    jobLink: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    notes: '',
    source: 'self_applied',
    agency: '',
    jobDescription: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (job) {
      setFormData({
        jobRole: job.jobRole,
        company: job.company,
        dateApplied: new Date(job.dateApplied).toISOString().split('T')[0],
        status: job.status,
        jobLink: job.jobLink || '',
        contactName: job.contactName || '',
        contactEmail: job.contactEmail || '',
        contactPhone: job.contactPhone || '',
        notes: job.notes || '',
        source: job.source || 'self_applied',
        agency: job.agency || '',
        jobDescription: job.jobDescription || '',
      });
    }
  }, [job]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const newErrors: Record<string, string> = {};
    if (!formData.jobRole.trim()) newErrors.jobRole = 'Required';
    if (!formData.company.trim()) newErrors.company = 'Required';
    if (!formData.dateApplied) newErrors.dateApplied = 'Required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      await onSave(formData);
    } catch (error) {
      setErrors({ submit: 'Failed to save. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>{job ? 'Edit Job' : 'Add Job'}</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="company">Company *</label>
            <input
              id="company"
              name="company"
              value={formData.company}
              onChange={handleChange}
              className={errors.company ? styles.errorInput : ''}
            />
            {errors.company && <span className={styles.error}>{errors.company}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="jobRole">Job Role *</label>
            <input
              id="jobRole"
              name="jobRole"
              value={formData.jobRole}
              onChange={handleChange}
              className={errors.jobRole ? styles.errorInput : ''}
            />
            {errors.jobRole && <span className={styles.error}>{errors.jobRole}</span>}
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="dateApplied">Date Applied *</label>
              <input
                id="dateApplied"
                name="dateApplied"
                type="date"
                value={formData.dateApplied}
                onChange={handleChange}
                className={errors.dateApplied ? styles.errorInput : ''}
              />
              {errors.dateApplied && <span className={styles.error}>{errors.dateApplied}</span>}
            </div>

            <div className={styles.field}>
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="source">Source</label>
              <select
                id="source"
                name="source"
                value={formData.source}
                onChange={handleChange}
              >
                {SOURCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {formData.source === 'recruiter' && (
              <div className={styles.field}>
                <label htmlFor="agency">Agency</label>
                <input
                  id="agency"
                  name="agency"
                  value={formData.agency}
                  onChange={handleChange}
                />
              </div>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="jobLink">Job Posting Link</label>
            <input
              id="jobLink"
              name="jobLink"
              type="url"
              value={formData.jobLink}
              onChange={handleChange}
              placeholder="https://..."
            />
          </div>

          <div className={styles.section}>
            <h3>Contact Info</h3>
            <div className={styles.field}>
              <label htmlFor="contactName">Name</label>
              <input
                id="contactName"
                name="contactName"
                value={formData.contactName}
                onChange={handleChange}
              />
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="contactEmail">Email</label>
                <input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  value={formData.contactEmail}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="contactPhone">Phone</label>
                <input
                  id="contactPhone"
                  name="contactPhone"
                  type="tel"
                  value={formData.contactPhone}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="jobDescription">Job Description</label>
            <textarea
              id="jobDescription"
              name="jobDescription"
              value={formData.jobDescription}
              onChange={handleChange}
              rows={8}
              placeholder="Paste job description here..."
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
            />
          </div>

          {errors.submit && <div className={styles.submitError}>{errors.submit}</div>}

          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={styles.saveBtn}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
