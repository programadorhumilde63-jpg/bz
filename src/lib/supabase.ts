import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Profile = {
  id: string
  full_name: string
  avatar_url: string
  created_at: string
}

export type Group = {
  id: string
  name: string
  description: string
  created_at: string
}

export type GroupMember = {
  id: string
  group_id: string
  user_id: string
  joined_at: string
}

export type GroupWithMemberCount = Group & {
  member_count: number
  is_member: boolean
}

export type Message = {
  id: string
  group_id: string
  user_id: string
  content: string
  created_at: string
}

export type MessageWithProfile = Message & {
  full_name: string
  avatar_url: string
}
