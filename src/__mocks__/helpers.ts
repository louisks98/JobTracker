import { NextRequest } from 'next/server'
import type { RequestInit as NextRequestInit } from 'next/dist/server/web/spec-extension/request'
import { Job, Status, Source, StatusHistory } from '@prisma/client'

export function createMockJob(overrides: Partial<Job> = {}): Job {
  return {
    id: 'test-uuid-123',
    jobRole: 'Software Engineer',
    company: 'Acme Corp',
    dateApplied: new Date('2026-01-01'),
    status: 'applied' as Status,
    source: 'self_applied' as Source,
    agency: null,
    jobDescription: null,
    jobLink: null,
    contactName: null,
    contactEmail: null,
    contactPhone: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

export function createMockStatusHistory(overrides: Partial<StatusHistory> = {}): StatusHistory {
  return {
    id: 'history-uuid-123',
    jobId: 'test-uuid-123',
    status: 'applied' as Status,
    changedAt: new Date('2026-01-01'),
    ...overrides,
  }
}

export function createRequest(
  url: string,
  options: {
    method?: string
    body?: object
  } = {}
): NextRequest {
  const { method = 'GET', body } = options

  const init: RequestInit = { method }
  if (body) {
    init.body = JSON.stringify(body)
    init.headers = { 'Content-Type': 'application/json' }
  }

  return new NextRequest(url, init as NextRequestInit)
}

export function createParams(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) }
}
