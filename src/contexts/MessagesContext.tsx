import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase, MessageWithProfile } from '../lib/supabase'
import { useAuth } from './AuthContext'

interface MessagesContextType {
  messages: MessageWithProfile[]
  loading: boolean
  sendMessage: (groupId: string, content: string) => Promise<{ error: any }>
  subscribeToMessages: (groupId: string) => () => void
}

const MessagesContext = createContext<MessagesContextType | undefined>(undefined)

export const useMessages = () => {
  const context = useContext(MessagesContext)
  if (context === undefined) {
    throw new Error('useMessages must be used within a MessagesProvider')
  }
  return context
}

export const MessagesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [messages, setMessages] = useState<MessageWithProfile[]>([])
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()

  const fetchMessages = async (groupId: string) => {
    if (!user || !groupId) return

    try {
      setLoading(true)
      
      const { data, error } = await supabase
        .from('messages_with_profiles')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true })

      if (error) {
        console.error('Error fetching messages:', error)
        return
      }

      setMessages(data || [])
    } catch (error) {
      console.error('Error fetching messages:', error)
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async (groupId: string, content: string) => {
    if (!user) {
      return { error: { message: 'User not authenticated' } }
    }

    if (!content.trim() || content.length > 1000) {
      return { error: { message: 'Message content invalid' } }
    }

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          group_id: groupId,
          user_id: user.id,
          content: content.trim()
        })

      return { error }
    } catch (error) {
      return { error }
    }
  }

  const subscribeToMessages = (groupId: string) => {
    if (!groupId) return () => {}

    // First, fetch existing messages
    fetchMessages(groupId)

    // Subscribe to real-time changes
    const subscription = supabase
      .channel(`messages-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `group_id=eq.${groupId}`
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            // Fetch the complete message with profile data
            const { data } = await supabase
              .from('messages_with_profiles')
              .select('*')
              .eq('id', payload.new.id)
              .single()

            if (data) {
              setMessages(prev => [...prev, data])
            }
          } else if (payload.eventType === 'DELETE') {
            setMessages(prev => prev.filter(msg => msg.id !== payload.old.id))
          } else if (payload.eventType === 'UPDATE') {
            // Fetch updated message with profile data
            const { data } = await supabase
              .from('messages_with_profiles')
              .select('*')
              .eq('id', payload.new.id)
              .single()

            if (data) {
              setMessages(prev => 
                prev.map(msg => msg.id === data.id ? data : msg)
              )
            }
          }
        }
      )
      .subscribe()

    // Return cleanup function
    return () => {
      subscription.unsubscribe()
      setMessages([])
    }
  }

  const value = {
    messages,
    loading,
    sendMessage,
    subscribeToMessages
  }

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  )
}
