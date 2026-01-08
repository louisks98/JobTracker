export const STATUS_OPTIONS = [
  { value: 'applied', label: 'Applied', color: '#3b82f6' },
  { value: 'first_contact', label: 'First Contact', color: '#8b5cf6' },
  { value: 'interview', label: 'Interview', color: '#eab308' },
  { value: 'offer', label: 'Offer', color: '#f97316' },
  { value: 'accepted', label: 'Accepted', color: '#22c55e' },
  { value: 'rejected', label: 'Rejected', color: '#ef4444' },
] as const;

export type StatusValue = typeof STATUS_OPTIONS[number]['value'];

export interface JobFormData {
  jobRole: string;
  company: string;
  dateApplied: string;
  status: StatusValue;
  jobLink?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: Record<string, string>;
}
