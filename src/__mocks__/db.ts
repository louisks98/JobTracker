import { vi, beforeEach } from 'vitest'
import { mockDeep, mockReset, DeepMockProxy } from 'vitest-mock-extended'
import { PrismaClient } from '@prisma/client'

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: mockDeep<PrismaClient>(),
}))

vi.mock('@/lib/db', () => ({
  prisma: prismaMock,
}))

beforeEach(() => {
  mockReset(prismaMock)
})

export { prismaMock }
export type MockPrismaClient = DeepMockProxy<PrismaClient>
