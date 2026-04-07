import { describe, it, expect } from 'vitest'
import { GET, POST } from './route'
import { prismaMock } from '@/__mocks__/db'
import { createRequest, createMockJob } from '@/__mocks__/helpers'

describe('GET /api/jobs', () => {
  it('returns all jobs when no filters', async () => {
    const mockJobs = [
      createMockJob({ id: '1', company: 'Acme' }),
      createMockJob({ id: '2', company: 'TechCo' }),
    ]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data).toHaveLength(2)
    expect(data.data[0].company).toBe('Acme')
    expect(data.data[1].company).toBe('TechCo')

    // Verify Prisma was called correctly (with empty where, correct orderBy)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        orderBy: { dateApplied: 'desc' },
      })
    )
  })

  it('filters by status when provided', async () => {
    const mockJobs = [createMockJob({ status: 'interview' })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?status=interview')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toHaveLength(1)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'interview' }),
      })
    )
  })

  it('filters by search term', async () => {
    const mockJobs = [createMockJob({ company: 'Google' })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?search=google')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({ company: expect.any(Object) }),
            expect.objectContaining({ jobRole: expect.any(Object) }),
          ]),
        }),
      })
    )
  })

  it('returns empty array when no matches', async () => {
    prismaMock.job.findMany.mockResolvedValue([])

    const request = createRequest('http://localhost/api/jobs?search=nonexistent')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data).toHaveLength(0)
  })

  it('filters by source when provided', async () => {
    const mockJobs = [createMockJob({ source: 'recruiter' as any })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?source=recruiter')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toHaveLength(1)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ source: 'recruiter' }),
      })
    )
  })

  it('includes statusHistory with jobs', async () => {
    const mockJobs = [
      createMockJob({ id: '1', company: 'Acme' }),
    ]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs')
    const response = await GET(request)

    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: {
          statusHistory: { orderBy: { changedAt: 'asc' } },
        },
      })
    )
  })

  it('search matches jobDescription and agency', async () => {
    const mockJobs = [createMockJob({ agency: 'TechStaff' })]
    prismaMock.job.findMany.mockResolvedValue(mockJobs)

    const request = createRequest('http://localhost/api/jobs?search=techstaff')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({ agency: expect.any(Object) }),
            expect.objectContaining({ jobDescription: expect.any(Object) }),
          ]),
        }),
      })
    )
  })
  it('filters by dateFrom only', async () => {
    prismaMock.job.findMany.mockResolvedValue([createMockJob()])

    const request = createRequest('http://localhost/api/jobs?dateFrom=2026-01-15')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          dateApplied: { gte: new Date('2026-01-15') },
        }),
      })
    )
  })

  it('filters by dateTo only', async () => {
    prismaMock.job.findMany.mockResolvedValue([createMockJob()])

    const request = createRequest('http://localhost/api/jobs?dateTo=2026-03-01')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          dateApplied: { lte: new Date('2026-03-01T23:59:59.999Z') },
        }),
      })
    )
  })

  it('filters by date range (both dateFrom and dateTo)', async () => {
    prismaMock.job.findMany.mockResolvedValue([createMockJob()])

    const request = createRequest('http://localhost/api/jobs?dateFrom=2026-01-15&dateTo=2026-03-01')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          dateApplied: {
            gte: new Date('2026-01-15'),
            lte: new Date('2026-03-01T23:59:59.999Z'),
          },
        }),
      })
    )
  })

  it('combines date filter with other filters', async () => {
    prismaMock.job.findMany.mockResolvedValue([createMockJob()])

    const request = createRequest('http://localhost/api/jobs?status=interview&dateFrom=2026-02-01')
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(prismaMock.job.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'interview',
          dateApplied: { gte: new Date('2026-02-01') },
        }),
      })
    )
  })
})

describe('POST /api/jobs', () => {
  it('creates job with valid data', async () => {
    const mockJob = createMockJob()
    prismaMock.job.create.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
        status: 'applied',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(prismaMock.job.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: expect.any(Date),
        status: 'applied',
      }),
    })

    expect(response.status).toBe(201)
    expect(data.success).toBe(true)
    expect(data.data).toEqual(JSON.parse(JSON.stringify(mockJob)))
  })

  it('rejects missing jobRole', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.jobRole).toBe('Required')
  })

  it('rejects missing company', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Engineer',
        dateApplied: '2026-01-01',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.company).toBe('Required')
  })

  it('rejects missing dateApplied', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Engineer',
        company: 'Acme',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.dateApplied).toBe('Required')
  })

  it('rejects empty body with all required field errors', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {},
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.jobRole).toBe('Required')
    expect(data.details?.company).toBe('Required')
    expect(data.details?.dateApplied).toBe('Required')
  })

  it('creates job with recruiter source, agency, and jobDescription', async () => {
    const mockJob = createMockJob({
      source: 'recruiter' as any,
      agency: 'TechStaff Inc',
      jobDescription: 'Senior React developer needed',
    })
    prismaMock.job.create.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
        status: 'contacted',
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Senior React developer needed',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(201)
    expect(data.success).toBe(true)
    expect(prismaMock.job.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        source: 'recruiter',
        agency: 'TechStaff Inc',
        jobDescription: 'Senior React developer needed',
      }),
    })
  })

  it('rejects invalid source value', async () => {
    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
        source: 'invalid_source',
      },
    })
    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.details?.source).toBe('Invalid source value')
  })

  it('creates initial status history entry with job', async () => {
    const mockJob = createMockJob()
    prismaMock.job.create.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
        status: 'applied',
      },
    })
    await POST(request)

    expect(prismaMock.job.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        statusHistory: {
          create: { status: 'applied' },
        },
      }),
    })
  })

  it('defaults source to self_applied when omitted', async () => {
    const mockJob = createMockJob()
    prismaMock.job.create.mockResolvedValue(mockJob)

    const request = createRequest('http://localhost/api/jobs', {
      method: 'POST',
      body: {
        jobRole: 'Software Engineer',
        company: 'Acme Corp',
        dateApplied: '2026-01-01',
      },
    })
    const response = await POST(request)

    expect(response.status).toBe(201)
    expect(prismaMock.job.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        source: 'self_applied',
      }),
    })
  })
})
