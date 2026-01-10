import { describe, it, expect } from 'vitest'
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
      where: { id: 'test-id' }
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
