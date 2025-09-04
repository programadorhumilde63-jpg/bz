import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase, Group, GroupWithMemberCount } from '../lib/supabase'
import { useAuth } from './AuthContext'

interface GroupsContextType {
  groups: GroupWithMemberCount[]
  loading: boolean
  joinGroup: (groupId: string) => Promise<{ error: any }>
  leaveGroup: (groupId: string) => Promise<{ error: any }>
  refreshGroups: () => Promise<void>
}

const GroupsContext = createContext<GroupsContextType | undefined>(undefined)

export const useGroups = () => {
  const context = useContext(GroupsContext)
  if (context === undefined) {
    throw new Error('useGroups must be used within a GroupsProvider')
  }
  return context
}

export const GroupsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [groups, setGroups] = useState<GroupWithMemberCount[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  const fetchGroups = async () => {
    if (!user) {
      setGroups([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)

      // Fetch groups with member count and user membership status
      const { data, error } = await supabase
        .from('groups')
        .select(`
          *,
          group_members!group_members_group_id_fkey(count),
          user_membership:group_members!group_members_group_id_fkey(
            user_id
          )
        `)
        .eq('user_membership.user_id', user.id)

      if (error) {
        console.error('Error fetching groups:', error)
        return
      }

      // Get member counts for each group
      const groupsWithData = await Promise.all(
        data.map(async (group) => {
          // Get member count
          const { count } = await supabase
            .from('group_members')
            .select('*', { count: 'exact', head: true })
            .eq('group_id', group.id)

          // Check if current user is a member
          const { data: membershipData } = await supabase
            .from('group_members')
            .select('id')
            .eq('group_id', group.id)
            .eq('user_id', user.id)

          return {
            ...group,
            member_count: count || 0,
            is_member: (membershipData && membershipData.length > 0) || false
          }
        })
      )

      setGroups(groupsWithData)
    } catch (error) {
      console.error('Error fetching groups:', error)
    } finally {
      setLoading(false)
    }
  }

  const joinGroup = async (groupId: string) => {
    if (!user) {
      return { error: { message: 'User not authenticated' } }
    }

    try {
      const { error } = await supabase
        .from('group_members')
        .insert({
          group_id: groupId,
          user_id: user.id
        })

      if (!error) {
        // Refresh groups to update UI
        await fetchGroups()
      }

      return { error }
    } catch (error) {
      return { error }
    }
  }

  const leaveGroup = async (groupId: string) => {
    if (!user) {
      return { error: { message: 'User not authenticated' } }
    }

    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id)

      if (!error) {
        // Refresh groups to update UI
        await fetchGroups()
      }

      return { error }
    } catch (error) {
      return { error }
    }
  }

  useEffect(() => {
    fetchGroups()
  }, [user])

  const value = {
    groups,
    loading,
    joinGroup,
    leaveGroup,
    refreshGroups: fetchGroups
  }

  return (
    <GroupsContext.Provider value={value}>
      {children}
    </GroupsContext.Provider>
  )
}
