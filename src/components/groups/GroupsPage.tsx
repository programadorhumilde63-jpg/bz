import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Plus, Search, Users, MessageCircle, Calendar, CheckCircle } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useGroups } from '../../contexts/GroupsContext'
import { MessagesProvider } from '../../contexts/MessagesContext'
import { LoadingSpinner } from '../LoadingSpinner'
import { Toast } from '../Toast'
import { ChatRoom } from '../chat/ChatRoom'
import { GroupWithMemberCount } from '../../lib/supabase'

export const GroupsPage: React.FC = () => {
  const { profile, signOut } = useAuth()
  const { groups, loading, joinGroup, leaveGroup } = useGroups()
  const [searchTerm, setSearchTerm] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [selectedGroup, setSelectedGroup] = useState<GroupWithMemberCount | null>(null)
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

  const filteredGroups = groups.filter(group =>
    group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleSignOut = async () => {
    await signOut()
  }

  const handleJoinGroup = async (groupId: string, groupName: string) => {
    setActionLoading(groupId)
    try {
      const { error } = await joinGroup(groupId)
      if (error) {
        if (error.message.includes('duplicate key')) {
          showToast('warning', 'Você já é membro deste grupo!')
        } else {
          showToast('error', 'Erro ao entrar no grupo. Tente novamente.')
        }
      } else {
        showToast('success', `Você entrou no grupo "${groupName}"!`)
      }
    } catch (error) {
      showToast('error', 'Erro inesperado. Tente novamente.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleLeaveGroup = async (groupId: string, groupName: string) => {
    setActionLoading(groupId)
    try {
      const { error } = await leaveGroup(groupId)
      if (error) {
        showToast('error', 'Erro ao sair do grupo. Tente novamente.')
      } else {
        showToast('success', `Você saiu do grupo "${groupName}".`)
      }
    } catch (error) {
      showToast('error', 'Erro inesperado. Tente novamente.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleEnterChat = (group: GroupWithMemberCount) => {
    if (!group.is_member) {
      showToast('warning', 'Você precisa entrar no grupo primeiro!')
      return
    }
    setSelectedGroup(group)
  }

  const handleBackToGroups = () => {
    setSelectedGroup(null)
  }

  const userGroups = groups.filter(group => group.is_member)
  const totalMembers = groups.reduce((acc, group) => acc + group.member_count, 0)

  if (selectedGroup) {
    return (
      <MessagesProvider>
        <ChatRoom group={selectedGroup} onBack={handleBackToGroups} />
      </MessagesProvider>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" className="mx-auto mb-4" />
          <p className="text-gray-600">Carregando grupos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast
        type={toast.type}
        message={toast.message}
        isVisible={toast.isVisible}
        onClose={hideToast}
      />

      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center justify-center w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">BZ's-4life</h1>
                <p className="text-sm text-gray-600">Seus Grupos</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Link to="/profile" className="flex items-center gap-2 group cursor-pointer">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.full_name || 'Avatar'} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-medium text-blue-600">
                      {profile?.full_name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <span className="hidden sm:inline text-sm font-medium text-gray-700 group-hover:text-blue-600 transition-colors">
                  {profile?.full_name || 'Usuário'}
                </span>
              </Link>
              
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Olá, {profile?.full_name?.split(' ')[0] || 'Usuário'}! 👋
          </h2>
          <p className="text-gray-600">
            Encontre e participe de grupos que interessam você
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar grupos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            <Plus className="w-5 h-5" />
            Criar Grupo
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{groups.length}</p>
                <p className="text-sm text-gray-600">Grupos Disponíveis</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{userGroups.length}</p>
                <p className="text-sm text-gray-600">Meus Grupos</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{totalMembers}</p>
                <p className="text-sm text-gray-600">Total de Membros</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Eventos</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group) => (
            <div
              key={group.id}
              className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-200"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-100 to-purple-100 rounded-xl flex items-center justify-center">
                      <span className="text-2xl font-bold text-blue-600">
                        {group.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{group.name}</h3>
                      <p className="text-sm text-gray-500">{group.member_count} membros</p>
                    </div>
                  </div>
                  {group.is_member && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Membro
                    </span>
                  )}
                </div>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                  {group.description}
                </p>
                
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    Criado em {new Date(group.created_at).toLocaleDateString('pt-BR')}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    {group.is_member ? (
                      <>
                        <button
                          onClick={() => handleEnterChat(group)}
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Chat
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          onClick={() => handleLeaveGroup(group.id, group.name)}
                          disabled={actionLoading === group.id}
                          className="flex items-center gap-1 text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
                        >
                          {actionLoading === group.id && <LoadingSpinner size="sm" />}
                          Sair
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleJoinGroup(group.id, group.name)}
                        disabled={actionLoading === group.id}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium disabled:opacity-50"
                      >
                        {actionLoading === group.id && <LoadingSpinner size="sm" />}
                        Entrar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {groups.length === 0 && !loading && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum grupo encontrado
            </h3>
            <p className="text-gray-600">
              Seja o primeiro a criar um grupo!
            </p>
          </div>
        )}

        {filteredGroups.length === 0 && searchTerm && groups.length > 0 && (
          <div className="text-center py-12">
            <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum grupo encontrado
            </h3>
            <p className="text-gray-600">
              Tente buscar com outras palavras-chave
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
