import type { AuthUser, RowChanges, UserData } from '@/types'

export type CollectionKey = 'foodLog' | 'water' | 'plans' | 'supplements' | 'supplementLogs' | 'workouts' | 'progress' | 'customFoods'
export const COLLECTIONS: CollectionKey[] = ['foodLog', 'water', 'plans', 'supplements', 'supplementLogs', 'workouts', 'progress', 'customFoods']

export interface SharePayload {
  kind: 'plan' | 'recipe' | 'grocery' | 'report'
  title: string
  lang: 'en' | 'fa'
  data: unknown
  createdAt: string
}

export interface Backend {
  mode: 'local' | 'supabase'
  getSession(): Promise<AuthUser | null>
  signUp(email: string, password: string, name: string): Promise<AuthUser>
  signIn(email: string, password: string): Promise<AuthUser>
  signOut(): Promise<void>
  loadData(userId: string): Promise<UserData>
  saveData(userId: string, data: UserData, changed: (keyof UserData)[], rows?: RowChanges): Promise<void>
  deleteAllData(userId: string): Promise<void>
  /** Create a share link; returns an absolute URL. */
  createShare(userId: string, payload: SharePayload, days: number): Promise<string>
  readShare(token: string): Promise<SharePayload | null>
  revokeShares(userId: string): Promise<void>
}

export type AuthErrorCode = 'invalid_credentials' | 'email_taken' | 'weak_password' | 'invalid_email' | 'network' | 'unknown'

export class AuthError extends Error {
  code: AuthErrorCode
  constructor(code: AuthErrorCode, message?: string) {
    super(message ?? code)
    this.code = code
    this.name = 'AuthError'
  }
}
