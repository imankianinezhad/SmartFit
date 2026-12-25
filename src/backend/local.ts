import type { AuthUser, UserData } from '@/types'
import { AuthError, type Backend, type SharePayload } from './types'
import { emptyData, migrate } from './defaults'
import { hashPassword, packPayload, randomHex, safeEqual, unpackPayload } from './crypto'
import { uid } from '@/lib/utils'

/**
 * Local backend: everything is stored in this browser's localStorage, namespaced per account.
 * Passwords are salted and hashed with PBKDF2 (never stored in plain text), but note that local mode
 * protects data only from other accounts in the app UI – anyone with access to this browser profile
 * can read localStorage. Use the Supabase backend for real multi-device, server-enforced security.
 */

interface StoredUser { id: string; email: string; name: string; salt: string; hash: string; createdAt: string }

const USERS = 'smartfit:users'
const SESSION = 'smartfit:session'
const dataKey = (id: string) => `smartfit:data:${id}`

function readUsers(): StoredUser[] {
  try { return JSON.parse(localStorage.getItem(USERS) || '[]') } catch { return [] }
}
function writeUsers(u: StoredUser[]) { localStorage.setItem(USERS, JSON.stringify(u)) }

const toAuth = (u: StoredUser): AuthUser => ({ id: u.id, email: u.email, name: u.name })

/** Accounts left in this browser by the earlier, device-only version. */
export function localAccounts(): { label: string; data: UserData }[] {
  return readUsers().filter((u) => u.email !== 'demo@smartfit.local').flatMap((u) => {
    try {
      const raw = localStorage.getItem(dataKey(u.id))
      const data = raw ? migrate(JSON.parse(raw)) : null
      return data?.profile ? [{ label: u.name || u.email, data }] : []
    } catch { return [] }
  })
}

export function createLocalBackend(): Backend {
  return {
    mode: 'local',
    async getSession() {
      const id = localStorage.getItem(SESSION)
      const u = readUsers().find((x) => x.id === id)
      return u ? toAuth(u) : null
    },
    async signUp(email, password, name) {
      email = email.trim().toLowerCase()
      const users = readUsers()
      if (users.some((u) => u.email === email)) throw new AuthError('email_taken')
      const salt = randomHex()
      const hash = await hashPassword(password, salt)
      const user: StoredUser = { id: uid(), email, name: name.trim(), salt, hash, createdAt: new Date().toISOString() }
      writeUsers([...users, user])
      localStorage.setItem(SESSION, user.id)
      return toAuth(user)
    },
    async signIn(email, password) {
      email = email.trim().toLowerCase()
      const u = readUsers().find((x) => x.email === email)
      if (!u) throw new AuthError('invalid_credentials')
      const hash = await hashPassword(password, u.salt)
      if (!safeEqual(hash, u.hash)) throw new AuthError('invalid_credentials')
      localStorage.setItem(SESSION, u.id)
      return toAuth(u)
    },
    async signOut() { localStorage.removeItem(SESSION) },
    async loadData(userId) {
      try {
        const raw = localStorage.getItem(dataKey(userId))
        return raw ? migrate(JSON.parse(raw)) : emptyData()
      } catch { return emptyData() }
    },
    async saveData(userId, data: UserData) {
      localStorage.setItem(dataKey(userId), JSON.stringify(data))
    },
    async deleteAllData(userId) {
      localStorage.removeItem(dataKey(userId))
      writeUsers(readUsers().filter((u) => u.id !== userId))
      localStorage.removeItem(SESSION)
    },
    /** Local mode has no server: the snapshot is compressed into the URL fragment, which browsers never send to servers. */
    async createShare(_userId, payload: SharePayload) {
      const packed = await packPayload(payload)
      return `${location.origin}${location.pathname}#/shared?d=${packed}`
    },
    async readShare(token) {
      try { return await unpackPayload<SharePayload>(token) } catch { return null }
    },
    async revokeShares() { /* fragment links contain the data itself and cannot be revoked server-side */ },
  }
}
