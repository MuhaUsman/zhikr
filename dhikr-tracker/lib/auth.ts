import { sha256 } from 'js-sha256'
import { supabase, User } from './supabase'

export function hashPin(pin: string): string {
  return sha256(pin)
}

export async function signUp(username: string, pin: string): Promise<{ user: User | null; error: string | null }> {
  // Check if username taken
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('username', username.toLowerCase().trim())
    .single()

  if (existing) {
    return { user: null, error: 'Username already taken. Please choose another.' }
  }

  const pinHash = hashPin(pin)
  const { data, error } = await supabase
    .from('users')
    .insert({ username: username.toLowerCase().trim(), pin_hash: pinHash })
    .select()
    .single()

  if (error) return { user: null, error: error.message }
  return { user: data, error: null }
}

export async function signIn(username: string, pin: string): Promise<{ user: User | null; error: string | null }> {
  const pinHash = hashPin(pin)
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', username.toLowerCase().trim())
    .eq('pin_hash', pinHash)
    .single()

  if (error || !data) return { user: null, error: 'Invalid username or PIN.' }
  return { user: data, error: null }
}

export function saveSession(user: User) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('dhikr_user', JSON.stringify(user))
  }
}

export function getSession(): User | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem('dhikr_user')
  if (!raw) return null
  try { return JSON.parse(raw) } catch { return null }
}

export function clearSession() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('dhikr_user')
  }
}
