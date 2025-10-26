import React, { useEffect, useState } from 'react'
import { API, authHeader } from '../api'
import { Link } from 'react-router-dom'
import { useNotifications } from '../contexts/NotificationContext'
import { createChat, getChatByParticipant } from '../lib/chatStorage'

type MatchProfile = {
  user_id: string
  name: string
  role: string
  location: string
  research_area: string
}

export default function Matches() {
  const [items, setItems] = useState<string[]>([])
  const [profiles, setProfiles] = useState<Map<string, MatchProfile>>(new Map())
  const [loading, setLoading] = useState(true)
  const { success, error: showError } = useNotifications()

  const handleStartChat = async (userId: string, userName: string) => {
    try {
      // Проверяем, есть ли уже чат с этим пользователем
      const existingChat = getChatByParticipant(userId)
      
      if (existingChat) {
        success(
          '💬 Переход к чату',
          `Открываем существующий чат с ${userName}`,
          3000
        )
      } else {
        // Создаем новый чат
        const chat = createChat(userId)
        success(
          '💬 Чат создан',
          `Чат с ${userName} создан и сохранен! Переходим к общению.`,
          3000
        )
      }
      
      // Переходим к чату
      setTimeout(() => {
        window.location.href = `/app/chat/${userId}`
      }, 1000)
      
    } catch (error) {
      console.error('Error creating chat:', error)
      showError(
        'Ошибка создания чата',
        'Не удалось создать чат. Попробуйте еще раз.',
        5000
      )
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${API.matching}/api/v1/matches`, { headers: { ...authHeader() } })
        if (r.ok) { 
          const d = await r.json()
          const matchIds = d.matches || []
          setItems(matchIds)
          
          // Получаем профили для каждого матча
          if (matchIds.length > 0) {
            const profilePromises = matchIds.map(async (userId: string) => {
              try {
                const profileRes = await fetch(`${API.profile}/api/v1/users/${userId}/profile`, { 
                  headers: { ...authHeader() } 
                })
                if (profileRes.ok) {
                  const profile = await profileRes.json()
                  return { userId, profile }
                }
              } catch (e) {
                console.error('Error fetching profile:', e)
              }
              return null
            })
            
            const profileResults = await Promise.all(profilePromises)
            const profilesMap = new Map<string, MatchProfile>()
            
            profileResults.forEach(result => {
              if (result) {
                profilesMap.set(result.userId, result.profile)
              }
            })
            
            setProfiles(profilesMap)
          }
        }
      } catch (error) {
        console.error('Error fetching matches:', error)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-gray-500">Загрузка match…</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      
      {items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((userId, index) => {
            const profile = profiles.get(userId)
            return (
              <div key={userId} className="bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 card-hover">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-lg">👤</span>
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">{profile?.name || 'Пользователь'}</div>
                      <div className="text-sm text-gray-500 capitalize">{profile?.role === 'student' ? 'Студент' : 'Руководитель'}</div>
                      {profile?.location && (
                        <div className="text-xs text-gray-400">📍 {profile.location}</div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-green-600">💫</div>
                    <div className="text-xs text-gray-500">match</div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {profile?.research_area && (
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-1">🔬 Область исследований:</div>
                      <div className="text-sm text-gray-600">{profile.research_area}</div>
                    </div>
                  )}
                  
                  <div>
                    <div className="text-sm font-medium text-gray-700 mb-1">💬 Статус:</div>
                    <div className="text-sm text-gray-600">Взаимная симпатия</div>
                  </div>
                </div>
                
                <button 
                  onClick={() => handleStartChat(userId, profile?.name || 'Пользователь')}
                  className="w-full mt-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  💬 Начать общение
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">💫</div>
          <div className="text-xl font-semibold text-gray-700 mb-2">Пока нет match</div>
          <div className="text-gray-500 mb-6">Отправляйте лайки в разделе рекомендаций, чтобы найти взаимную симпатию!</div>
          <Link 
            to="/app"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            🎯 Перейти к рекомендациям
          </Link>
        </div>
      )}
    </div>
  )
}


