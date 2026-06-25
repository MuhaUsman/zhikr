import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type User = {
  id: string
  username: string
  is_admin: boolean
  created_at: string
}

export type Entry = {
  id: string
  user_id: string
  username: string
  drood_count: number
  ayta_count: number
  note: string | null
  created_at: string
}

export type GlobalTotals = {
  id: number
  drood_total: number
  ayta_total: number
  drood_cycle: number
  last_drood_reset: string | null
  last_ayta_reset: string | null
  updated_at: string
}

export type ResetLog = {
  id: string
  type: 'drood' | 'ayta'
  reset_by: string
  drood_total_at_reset: number
  ayta_total_at_reset: number
  reason: string | null
  created_at: string
}
