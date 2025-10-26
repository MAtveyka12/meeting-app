import React from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { clearSession } from '../lib/auth'

export default function Dashboard() {
  const loc = useLocation()
  const tab = (path: string, label: string, icon: string) => {
    const isActive = (path === '' && loc.pathname === '/app') || 
                   (path !== '' && loc.pathname === `/app/${path}`)
    return (
      <Link to={path} className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-gray-200'}`}>
        <span className="text-lg">{icon}</span>
        {label}
      </Link>
    )
  }

  function handleLogout() {
    clearSession()
    location.href = '/login'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">M</span>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">AcademicMatch</h1>
                <p className="text-xs text-gray-500">Академические связи</p>
              </div>
            </div>
            
            <div className="flex items-center gap-1">
              {tab('', 'Рекомендации', '🎯')}
              {tab('matches', 'Match', '💫')}
              {tab('chat', 'Чаты', '💬')}
              {tab('profile', 'Профиль', '👤')}
              {tab('preferences', 'Настройки', '⚙️')}
            </div>

            <button
              onClick={handleLogout}
              className="group flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105"
              title="Выйти из аккаунта"
            >
              <span className="text-base group-hover:rotate-12 transition-transform duration-200">🚪</span>
              <span>Выйти</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Outlet />
      </div>
    </div>
  )
}


