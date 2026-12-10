import { create } from 'zustand'
import type { Household, User } from '@/types/api'

const STORAGE_KEY = 'money-ui-auth'

interface PersistedAuth {
  accessToken: string | null
  refreshToken: string | null
  user: User | null
  households: Household[]
  activeHouseholdId: string | null
}

function loadAuth(): PersistedAuth {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { accessToken: null, refreshToken: null, user: null, households: [], activeHouseholdId: null }
    const parsed = JSON.parse(raw) as Partial<PersistedAuth>
    return {
      accessToken: parsed.accessToken || null,
      refreshToken: parsed.refreshToken || null,
      user: parsed.user || null,
      households: Array.isArray(parsed.households) ? parsed.households : [],
      activeHouseholdId: parsed.activeHouseholdId || null,
    }
  } catch {
    return { accessToken: null, refreshToken: null, user: null, households: [], activeHouseholdId: null }
  }
}

function persistAuth(state: PersistedAuth) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore storage errors
  }
}

export interface AuthState extends PersistedAuth {
  setSession: (payload: {
    accessToken: string
    refreshToken: string
    user: User
    households: Household[]
  }) => void
  setAccessToken: (accessToken: string, refreshToken?: string) => void
  setUser: (user: User) => void
  setHouseholds: (households: Household[]) => void
  setActiveHouseholdId: (id: string) => void
  clearSession: () => void
}

const initial = loadAuth()

export const useAuthStore = create<AuthState>((set, get) => ({
  ...initial,

  setSession: ({ accessToken, refreshToken, user, households }) => {
    const currentActive = get().activeHouseholdId
    const validActive = households.some((h) => h.id === currentActive)
      ? currentActive
      : households[0]?.id || null
    const next: PersistedAuth = {
      accessToken,
      refreshToken,
      user,
      households,
      activeHouseholdId: validActive,
    }
    persistAuth(next)
    set(next)
  },

  setAccessToken: (accessToken, refreshToken) => {
    const cur = get()
    const next: PersistedAuth = {
      accessToken,
      refreshToken: refreshToken || cur.refreshToken,
      user: cur.user,
      households: cur.households,
      activeHouseholdId: cur.activeHouseholdId,
    }
    persistAuth(next)
    set({ accessToken: next.accessToken, refreshToken: next.refreshToken })
  },

  setUser: (user) => {
    const cur = get()
    const next: PersistedAuth = { ...cur, user }
    persistAuth(next)
    set({ user })
  },

  setHouseholds: (households) => {
    const cur = get()
    const validActive = households.some((h) => h.id === cur.activeHouseholdId)
      ? cur.activeHouseholdId
      : households[0]?.id || null
    const next: PersistedAuth = { ...cur, households, activeHouseholdId: validActive }
    persistAuth(next)
    set({ households, activeHouseholdId: validActive })
  },

  setActiveHouseholdId: (activeHouseholdId) => {
    const cur = get()
    const next: PersistedAuth = { ...cur, activeHouseholdId }
    persistAuth(next)
    set({ activeHouseholdId })
  },

  clearSession: () => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      households: [],
      activeHouseholdId: null,
    })
  },
}))
