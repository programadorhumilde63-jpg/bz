import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { GroupsProvider } from './contexts/GroupsContext'
import { AuthForm } from './components/auth/AuthForm'
import { GroupsPage } from './components/groups/GroupsPage'
import { ProfilePage } from './components/profile/ProfilePage'
import { LoadingSpinner } from './components/LoadingSpinner'

const AppRouter: React.FC = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" className="mx-auto mb-4" />
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/auth"
        element={user ? <Navigate to="/groups" replace /> : <AuthForm />}
      />
      <Route
        path="/groups"
        element={
          user ? (
            <GroupsProvider>
              <GroupsPage />
            </GroupsProvider>
          ) : (
            <Navigate to="/auth" replace />
          )
        }
      />
      <Route
        path="/profile"
        element={user ? <ProfilePage /> : <Navigate to="/auth" replace />}
      />
      <Route
        path="/"
        element={<Navigate to={user ? "/groups" : "/auth"} replace />}
      />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRouter />
      </Router>
    </AuthProvider>
  )
}

export default App
