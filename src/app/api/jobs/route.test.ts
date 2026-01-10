import { describe, it, expect } from 'vitest'
import { GET } from './route'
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
    expect(prismaMock.job.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { dateApplied: 'desc' },
    })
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
})
