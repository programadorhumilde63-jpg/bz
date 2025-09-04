import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Mail, Camera, Save, LogOut } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { LoadingSpinner } from '../LoadingSpinner'
import { Toast } from '../Toast'

export const ProfilePage: React.FC = () => {
  const { user, profile, updateProfile, signOut } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{
    type: 'success' | 'error' | 'warning'
    message: string
    isVisible: boolean
  }>({ type: 'success', message: '', isVisible: false })

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '')
      setAvatarPreview(profile.avatar_url || null)
    }
  }, [profile])

  const showToast = (type: 'success' | 'error' | 'warning', message: string) => {
    setToast({ type, message, isVisible: true })
  }

  const hideToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }))
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        showToast('warning', 'A imagem deve ter no máximo 2MB.')
        return
      }
      setAvatarFile(file)
      setAvatarPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim()) {
      showToast('warning', 'O nome não pode estar vazio.')
      return
    }

    setLoading(true)
    try {
      const { error } = await updateProfile({
        full_name: fullName,
        ...(avatarFile && { avatar_file: avatarFile }),
      })

      if (error) {
        showToast('error', 'Erro ao atualizar perfil. Tente novamente.')
      } else {
        showToast('success', 'Perfil atualizado com sucesso!')
        setAvatarFile(null) // Reset file input after successful upload
      }
    } catch (error) {
      showToast('error', 'Ocorreu um erro inesperado.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/auth')
  }

  const getAvatarUrl = () => {
    if (avatarPreview) return avatarPreview
    if (profile?.full_name) {
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name)}&background=random&size=128`
    }
    return `https://ui-avatars.com/api/?name=?&background=random&size=128`
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast type={toast.type} message={toast.message} isVisible={toast.isVisible} onClose={hideToast} />

      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <button onClick={() => navigate('/groups')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h1 className="text-lg font-bold text-gray-900 ml-4">Editar Perfil</h1>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm border p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <img src={getAvatarUrl()} alt="Avatar" className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg" />
                <label htmlFor="avatar-upload" className="absolute -bottom-2 -right-2 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-colors">
                  <Camera className="w-5 h-5" />
                  <input id="avatar-upload" type="file" className="hidden" accept="image/png, image/jpeg" onChange={handleAvatarChange} />
                </label>
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900">{profile?.full_name}</h2>
                <p className="text-gray-500">{user?.email}</p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input id="fullName" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Seu nome completo" />
                </div>
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input id="email" type="email" value={user?.email || ''} disabled className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed" />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50">
                {loading && <LoadingSpinner size="sm" />}
                <Save className="w-4 h-4" />
                Salvar Alterações
              </button>
              <button type="button" onClick={handleSignOut} className="w-full flex items-center justify-center gap-2 bg-red-500 text-white py-2.5 rounded-lg font-medium hover:bg-red-600 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors">
                <LogOut className="w-4 h-4" />
                Sair
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
