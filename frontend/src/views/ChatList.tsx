import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API, authHeader } from '../api'
import { useNotifications } from '../contexts/NotificationContext'
import { getChats, Chat, clearAllChatData } from '../lib/chatStorage'

type ChatProfile = {
  user_id: string
  name: string
  role: string
  location: string
  research_area: string
}

export default function ChatList() {
  const [chats, setChats] = useState<Chat[]>([])
  const [profiles, setProfiles] = useState<Map<string, ChatProfile>>(new Map())
  const [loading, setLoading] = useState(true)
  const { error: showError, success } = useNotifications()

  useEffect(() => {
    loadChats()
  }, [])

  const loadChats = async () => {
    try {
      setLoading(true)
      
      // Загружаем чаты из локального хранилища
      const localChats = getChats()
      setChats(localChats)
      
      // Получаем профили всех участников чатов
      const allUserIds = new Set<string>()
      localChats.forEach((chat: Chat) => {
        chat.participants.forEach(userId => allUserIds.add(userId))
      })
      
      // Загружаем профили (пробуем API, но не критично если не работает)
      const profilePromises = Array.from(allUserIds).map(async (userId) => {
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
      const profilesMap = new Map<string, ChatProfile>()
      
      profileResults.forEach(result => {
        if (result) {
          profilesMap.set(result.userId, result.profile)
        }
      })
      
      setProfiles(profilesMap)
    } catch (error) {
      console.error('Error loading chats:', error)
      // Не показываем ошибку, так как локальные чаты всегда работают
    } finally {
      setLoading(false)
    }
  }

  const handleClearAllChats = () => {
    if (window.confirm('Вы уверены, что хотите удалить все чаты и сообщения? Это действие нельзя отменить.')) {
      clearAllChatData()
      setChats([])
      setProfiles(new Map())
      success(
        '🗑️ Чаты очищены',
        'Все чаты и сообщения были удалены.',
        3000
      )
    }
  }

  const getOtherParticipant = (chat: Chat) => {
    // Предполагаем, что первый участник - это текущий пользователь
    // В реальном приложении нужно получить ID текущего пользователя из JWT
    const currentUserId = 'current_user'
    return chat.participants.find(id => id !== currentUserId) || chat.participants[0]
  }

  const formatLastMessage = (chat: Chat) => {
    if (!chat.last_message) return 'Нет сообщений'
    const message = chat.last_message.body
    return message.length > 50 ? message.substring(0, 50) + '...' : message
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
    } else if (days === 1) {
      return 'Вчера'
    } else if (days < 7) {
      return date.toLocaleDateString('ru-RU', { weekday: 'short' })
    } else {
      return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-gray-500">Загрузка чатов...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Чаты</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={handleClearAllChats}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium"
            title="Удалить все чаты и сообщения"
          >
            🗑️ Очистить все
          </button>
          <button
            onClick={loadChats}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Обновить
          </button>
        </div>
      </div>

      {chats.length > 0 ? (
        <div className="space-y-4">
          {chats.map((chat) => {
            const otherUserId = getOtherParticipant(chat)
            const profile = profiles.get(otherUserId)
            
            return (
              <Link
                key={chat.id}
                to={`/app/chat/${otherUserId}`}
                className="block bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 card-hover"
              >
                <div className="flex items-center gap-4">
                  {/* Аватар */}
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {profile?.role === 'student' ? '🎓' : '👨‍🏫'}
                    </span>
                  </div>
                  
                  {/* Информация о чате */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-gray-800 truncate">
                        {profile?.name || 'Пользователь'}
                      </h3>
                      <span className="text-sm text-gray-500">
                        {formatTime(chat.last_message?.created_at || chat.created_at)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm text-gray-500 capitalize">
                        {profile?.role === 'student' ? 'Студент' : 'Руководитель'}
                      </span>
                      {profile?.location && (
                        <>
                          <span className="text-gray-300">•</span>
                          <span className="text-sm text-gray-500">📍 {profile.location}</span>
                        </>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-600 truncate">
                      {formatLastMessage(chat)}
                    </p>
                  </div>
                  
                  {/* Индикатор новых сообщений */}
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">💬</div>
          <div className="text-xl font-semibold text-gray-700 mb-2">Пока нет чатов</div>
          <div className="text-gray-500 mb-6">Найдите match в разделе рекомендаций и начните общение!</div>
          <Link 
            to="/app/matches"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            💫 Перейти к Match
          </Link>
        </div>
      )}
    </div>
  )
}

