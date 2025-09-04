import React, { useState, useEffect, useRef } from 'react'
import { Send, ArrowLeft } from 'lucide-react'
import { useMessages } from '../../contexts/MessagesContext'
import { useAuth } from '../../contexts/AuthContext'
import { LoadingSpinner } from '../LoadingSpinner'
import { Toast } from '../Toast'
import { GroupWithMemberCount } from '../../lib/supabase'

interface ChatRoomProps {
  group: GroupWithMemberCount
  onBack: () => void
}

export const ChatRoom: React.FC<ChatRoomProps> = ({ group, onBack }) => {
  const { messages, loading, sendMessage, subscribeToMessages } = useMessages()
  const { user, profile } = useAuth()
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [toast, setToast] = useState<{
    type: 'success' | 'error' | 'warning'
    message: string
    isVisible: boolean
  }>({
    type: 'success',
    message: '',
    isVisible: false
  })

  const showToast = (type: 'success' | 'error' | 'warning', message: string) => {
    setToast({ type, message, isVisible: true })
  }

  const hideToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }))
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    // Subscribe to messages for this group
    const unsubscribe = subscribeToMessages(group.id)
    
    return unsubscribe
  }, [group.id, subscribeToMessages])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newMessage.trim()) return

    setSending(true)
    
    try {
      const { error } = await sendMessage(group.id, newMessage)
      
      if (error) {
        if (error.message.includes('Message content invalid')) {
          showToast('warning', 'Mensagem deve ter entre 1 e 1000 caracteres.')
        } else {
          showToast('error', 'Erro ao enviar mensagem. Tente novamente.')
        }
      } else {
        setNewMessage('')
      }
    } catch (error) {
      showToast('error', 'Erro inesperado. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getAvatarUrl = (avatarUrl: string, fullName: string) => {
    if (avatarUrl) {
      return avatarUrl
    }
    // Fallback para inicial do nome
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random&size=40`
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Toast
        type={toast.type}
        message={toast.message}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />

      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-100 to-purple-100 rounded-xl flex items-center justify-center">
              <span className="text-lg font-bold text-blue-600">
                {group.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="font-semibold text-gray-900">{group.name}</h1>
              <p className="text-sm text-gray-500">{group.member_count} membros</p>
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading && (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-blue-600">
                {group.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Bem-vindo ao {group.name}!
            </h3>
            <p className="text-gray-600">
              Seja o primeiro a enviar uma mensagem.
            </p>
          </div>
        )}

        {messages.map((message) => {
          const isOwnMessage = message.user_id === user?.id
          
          return (
            <div
              key={message.id}
              className={`flex gap-3 ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {!isOwnMessage && (
                <img
                  src={getAvatarUrl(message.avatar_url, message.full_name)}
                  alt={message.full_name}
                  className="w-8 h-8 rounded-full flex-shrink-0"
                />
              )}
              
              <div className={`max-w-xs lg:max-w-md ${isOwnMessage ? 'text-right' : 'text-left'}`}>
                {!isOwnMessage && (
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    {message.full_name}
                  </p>
                )}
                
                <div
                  className={`inline-block p-3 rounded-2xl ${
                    isOwnMessage
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-900 shadow-sm border'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>
                
                <p className={`text-xs text-gray-500 mt-1 ${isOwnMessage ? 'text-right' : 'text-left'}`}>
                  {formatTime(message.created_at)}
                </p>
              </div>

              {isOwnMessage && (
                <div className="w-8 h-8 rounded-full flex-shrink-0 bg-blue-100 flex items-center justify-center">
                  <span className="text-sm font-medium text-blue-600">
                    {profile?.full_name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
              )}
            </div>
          )
        })}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-white border-t p-4">
        <form onSubmit={handleSendMessage} className="flex gap-3">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Digite sua mensagem..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength={1000}
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="px-4 py-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {sending ? (
              <LoadingSpinner size="sm" className="text-white" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
        
        <p className="text-xs text-gray-500 mt-2 text-center">
          {newMessage.length}/1000 caracteres
        </p>
      </div>
    </div>
  )
}
