import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalBackend } from '@/backend/local'
import { hashPassword, packPayload, safeEqual, unpackPayload } from '@/backend/crypto'
import { buildDemoData } from '@/store/demo'
import { migrate } from '@/backend/defaults'

describe('crypto', () => {
  it('hashes with salt, deterministically', async () => {
    const a = await hashPassword('secret123', 'aa', 1000)
    expect(a).toBe(await hashPassword('secret123', 'aa', 1000))
    expect(a).not.toBe(await hashPassword('secret123', 'bb', 1000))
    expect(safeEqual(a, a)).toBe(true)
    expect(safeEqual(a, a.slice(0, -1) + '0')).toBe(a.endsWith('0'))
  })
  it('round-trips share payloads', async () => {
    const p = { kind: 'recipe', lang: 'fa', title: 'قورمه سبزی', data: { x: [1, 2, 3] } }
    expect(await unpackPayload(await packPayload(p))).toEqual(p)
  })
})

describe('local backend', () => {
  beforeEach(() => localStorage.clear())
  it('signs up, rejects bad passwords and duplicate emails, isolates data', async () => {
    const b = createLocalBackend()
    const u = await b.signUp('A@Example.com', 'password1', 'A')
    expect(u.email).toBe('a@example.com')
    await expect(b.signUp('a@example.com', 'password1', 'A')).rejects.toMatchObject({ code: 'email_taken' })
    await b.signOut()
    await expect(b.signIn('a@example.com', 'wrong-pass')).rejects.toMatchObject({ code: 'invalid_credentials' })
    const again = await b.signIn('a@example.com', 'password1')
    expect(again.id).toBe(u.id)
    const raw = localStorage.getItem('smartfit:users')!
    expect(raw).not.toContain('password1')
    const data = buildDemoData('en')
    await b.saveData(u.id, data, ['foodLog'])
    const v = await b.signUp('b@example.com', 'password2', 'B')
    expect((await b.loadData(v.id)).foodLog).toHaveLength(0)
    expect((await b.loadData(u.id)).foodLog.length).toBe(data.foodLog.length)
  })
})

describe('demo data', () => {
  it('is complete and migrates cleanly', () => {
    const d = migrate(buildDemoData('fa'))
    expect(d.profile).toBeTruthy()
    expect(d.foodLog.length).toBeGreaterThan(40)
    expect(d.plans.length).toBeGreaterThan(0)
    expect(d.supplements.length).toBeGreaterThan(0)
  })
})
