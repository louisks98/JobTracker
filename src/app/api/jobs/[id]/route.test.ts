import { describe, it, expect } from 'vitest'
import { Status } from '@prisma/client'
import { GET, PUT, PATCH, DELETE } from './route'
import { prismaMock } from '@/__mocks__/db'
import { createRequest, createMockJob, createParams } from '@/__mocks__/helpers'

describe('GET /api/jobs/[id]', () => {
  it('returns job when found', async () => {
    const mockJob = createMockJob({ id: 'test-id' })
    prismaMock.job.findUnique.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id')
    const response = await GET(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data.id).toBe('test-id')
    expect(prismaMock.job.findUnique).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      include: {
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
    })
  })

  it('includes statusHistory with job', async () => {
    const mockJob = createMockJob({ id: 'test-id' })
    prismaMock.job.findUnique.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id')
    await GET(request, createParams('test-id'))

    expect(prismaMock.job.findUnique).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      include: {
        statusHistory: { orderBy: { changedAt: 'asc' } },
      },
    })
  })

  it('returns 404 when job not found', async () => {
    prismaMock.job.findUnique.mockResolvedValue(null)

    const request = createRequest('http://localhost/api/jobs/nonexistent')
    const response = await GET(request, createParams('nonexistent'))
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.success).toBe(false)
    expect(data.error).toBe('Job not found')
  })

  it('returns 500 when database error occurs', async () => {
    prismaMock.job.findUnique.mockRejectedValue(new Error('DB error'))

    const request = createRequest('http://localhost/api/jobs/test-id')
    const response = await GET(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.success).toBe(false)
    expect(data.error).toBe('Failed to fetch job')
  })
})

describe('PUT /api/jobs/[id]', () => {
  it('updates job with valid data', async () => {
    const mockJob = createMockJob({ id: 'test-id', company: 'Updated Corp' })
    prismaMock.job.findUnique.mockResolvedValue(createMockJob({ id: 'test-id', status: 'interview' as Status }))
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Senior Engineer',
        company: 'Updated Corp',
        dateApplied: '2026-01-15',
        status: 'interview',
      },
    })
    const response = await PUT(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data.company).toBe('Updated Corp')
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.objectContaining({
        jobRole: 'Senior Engineer',
        company: 'Updated Corp',
        status: 'interview',
      }),
    })
  })

  it('rejects missing required fields', async () => {
    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Engineer',
      },
    })
    const response = await PUT(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.company).toBe('Required')
    expect(data.details?.dateApplied).toBe('Required')
  })

  it('returns 500 when database error occurs', async () => {
    prismaMock.job.findUnique.mockResolvedValue(createMockJob({ id: 'test-id' }))
    prismaMock.job.update.mockRejectedValue(new Error('DB error'))

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Engineer',
        company: 'Corp',
        dateApplied: '2026-01-15',
        status: 'applied',
      },
    })
    const response = await PUT(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.success).toBe(false)
    expect(data.error).toBe('Failed to update job')
  })

  it('updates job with source, agency, and jobDescription', async () => {
    const mockJob = createMockJob({
      id: 'test-id',
      source: 'recruiter' as any,
      agency: 'TechStaff Inc',
      jobDescription: 'Full stack role',
    })
    prismaMock.job.findUnique.mockResolvedValue(createMockJob({ id: 'test-id', status: 'contacted' as Status }))
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Senior Engineer',
        company: 'Updated Corp',
        dateApplied: '2026-01-15',
        status: 'contacted',
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Full stack role',
      },
    })
    const response = await PUT(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.objectContaining({
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Full stack role',
      }),
    })
  })

  it('creates status history entry when status changes', async () => {
    const existingJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
    const updatedJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
    prismaMock.job.findUnique.mockResolvedValue(existingJob)
    prismaMock.job.update.mockResolvedValue(updatedJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Senior Engineer',
        company: 'Updated Corp',
        dateApplied: '2026-01-15',
        status: 'interview',
      },
    })
    await PUT(request, createParams('test-id'))

    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.objectContaining({
        status: 'interview',
        statusHistory: {
          create: { status: 'interview' },
        },
      }),
    })
  })

  it('does not create status history entry when status unchanged', async () => {
    const existingJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
    const updatedJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
    prismaMock.job.findUnique.mockResolvedValue(existingJob)
    prismaMock.job.update.mockResolvedValue(updatedJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PUT',
      body: {
        jobRole: 'Senior Engineer',
        company: 'Updated Corp',
        dateApplied: '2026-01-15',
        status: 'applied',
      },
    })
    await PUT(request, createParams('test-id'))

    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.not.objectContaining({
        statusHistory: expect.anything(),
      }),
    })
  })
})

describe('PATCH /api/jobs/[id]', () => {
  it('updates only provided fields', async () => {
    const mockJob = createMockJob({ id: 'test-id', status: 'interview' })
    prismaMock.job.findUnique.mockResolvedValue(createMockJob({ id: 'test-id', status: 'interview' as Status }))
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: { status: 'interview' },
    })
    const response = await PATCH(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: { status: 'interview' },
    })
  })

  it('can update multiple fields', async () => {
    const mockJob = createMockJob({
      id: 'test-id',
      status: 'offer',
      notes: 'Great opportunity'
    })
    prismaMock.job.findUnique.mockResolvedValue(createMockJob({ id: 'test-id', status: 'offer' as Status }))
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: {
        status: 'offer',
        notes: 'Great opportunity',
      },
    })
    const response = await PATCH(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: {
        status: 'offer',
        notes: 'Great opportunity',
      },
    })
  })

  it('updates source, agency, and jobDescription', async () => {
    const mockJob = createMockJob({
      id: 'test-id',
      source: 'recruiter' as any,
      agency: 'TechStaff Inc',
      jobDescription: 'Updated description',
    })
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: {
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Updated description',
      },
    })
    const response = await PATCH(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: {
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Updated description',
      },
    })
  })

  it('returns 500 when database error occurs', async () => {
    prismaMock.job.findUnique.mockResolvedValue(createMockJob({ id: 'test-id', status: 'interview' as Status }))
    prismaMock.job.update.mockRejectedValue(new Error('DB error'))

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: { status: 'interview' },
    })
    const response = await PATCH(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.success).toBe(false)
    expect(data.error).toBe('Failed to update job')
  })

  it('creates status history entry when status changes', async () => {
    const existingJob = createMockJob({ id: 'test-id', status: 'applied' as Status })
    const updatedJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
    prismaMock.job.findUnique.mockResolvedValue(existingJob)
    prismaMock.job.update.mockResolvedValue(updatedJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: { status: 'interview' },
    })
    await PATCH(request, createParams('test-id'))

    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.objectContaining({
        status: 'interview',
        statusHistory: {
          create: { status: 'interview' },
        },
      }),
    })
  })

  it('does not create status history when status unchanged', async () => {
    const existingJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
    const updatedJob = createMockJob({ id: 'test-id', status: 'interview' as Status })
    prismaMock.job.findUnique.mockResolvedValue(existingJob)
    prismaMock.job.update.mockResolvedValue(updatedJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: { status: 'interview' },
    })
    await PATCH(request, createParams('test-id'))

    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.not.objectContaining({
        statusHistory: expect.anything(),
      }),
    })
  })

  it('does not create status history when status not in body', async () => {
    const mockJob = createMockJob({ id: 'test-id', notes: 'Updated notes' })
    prismaMock.job.update.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'PATCH',
      body: { notes: 'Updated notes' },
    })
    await PATCH(request, createParams('test-id'))

    expect(prismaMock.job.findUnique).not.toHaveBeenCalled()
    expect(prismaMock.job.update).toHaveBeenCalledWith({
      where: { id: 'test-id' },
      data: expect.not.objectContaining({
        statusHistory: expect.anything(),
      }),
    })
  })
})

describe('DELETE /api/jobs/[id]', () => {
  it('deletes job and returns success', async () => {
    const mockJob = createMockJob({ id: 'test-id' })
    prismaMock.job.delete.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'DELETE',
    })
    const response = await DELETE(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data).toBeNull()
    expect(prismaMock.job.delete).toHaveBeenCalledWith({
      where: { id: 'test-id' },
    })
  })

  it('returns 500 when database error occurs', async () => {
    prismaMock.job.delete.mockRejectedValue(new Error('DB error'))

    const request = createRequest('http://localhost/api/jobs/test-id', {
      method: 'DELETE',
    })
    const response = await DELETE(request, createParams('test-id'))
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.success).toBe(false)
    expect(data.error).toBe('Failed to delete job')
  })
})
