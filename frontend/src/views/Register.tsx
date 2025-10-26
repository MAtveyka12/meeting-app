import React, { useState } from 'react'
import { API } from '../api'
import { setSession } from '../lib/auth'
import { useNotifications } from '../contexts/NotificationContext'

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'student'|'supervisor'>('student')
  const [error, setError] = useState<string|undefined>()
  const [loading, setLoading] = useState(false)
  const { success, error: showError } = useNotifications()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(undefined)
    setLoading(true)
    try {
      const base = API.auth.endsWith('/') ? API.auth.slice(0,-1) : API.auth
      const res = await fetch(`${base}/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      })
      if (!res.ok) {
        const text = await res.text()
        setError(text || 'Registration failed')
        showError(
          'Ошибка регистрации',
          'Не удалось создать аккаунт. Проверьте данные.',
          5000
        )
        return
      }
      const data = await res.json()
      setSession(data.access_token || data.AccessToken || data.accessToken)
      success(
        '🎉 Добро пожаловать!',
        'Аккаунт успешно создан. Добро пожаловать в AcademicMatch!',
        4000
      )
      setTimeout(() => {
        location.href = '/app'
      }, 1000)
    } catch (err: any) {
      setError('Network error. Please try again.')
      showError(
        'Ошибка сети',
        'Проблемы с подключением. Проверьте интернет.',
        5000
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-purple-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">M</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">AcademicMatch</h1>
          <p className="text-blue-200">Присоединяйтесь к академическому сообществу</p>
        </div>

        {/* Register Form */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20 shadow-2xl">
          <h2 className="text-2xl font-semibold text-white mb-6 text-center">Создать аккаунт</h2>
          
          <form onSubmit={onSubmit} className="space-y-6">
            <div>
              <input 
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" 
                placeholder="Email" 
                value={email} 
                onChange={e=>setEmail(e.target.value)}
                type="email"
                required
              />
            </div>
            
            <div>
              <input 
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" 
                type="password" 
                placeholder="Пароль" 
                value={password} 
                onChange={e=>setPassword(e.target.value)}
                required
              />
            </div>
            
            <div>
              <select 
                aria-label="Роль" 
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" 
                value={role} 
                onChange={e=>setRole(e.target.value as any)}
              >
                <option value="student" className="bg-gray-800 text-white">🎓 Студент</option>
                <option value="supervisor" className="bg-gray-800 text-white">👨‍🏫 Руководитель</option>
              </select>
            </div>
            
            {error && (
              <div className="bg-red-500/20 border border-red-500/30 rounded-xl px-4 py-3 text-red-200 text-sm">
                {error}
              </div>
            )}
            
            <button 
              disabled={loading} 
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-60 text-white rounded-xl px-4 py-3 font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {loading ? 'Создаём…' : 'Создать аккаунт'}
            </button>
            
            <div className="text-center">
              <span className="text-gray-300">Есть аккаунт? </span>
              <a href="/login" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
                Войти
              </a>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}


