import React, { useEffect, useState } from 'react'
import { API, authHeader } from '../api'
import { useNotifications } from '../contexts/NotificationContext'

type Candidate = {
  user_id: string
  role: string
  research_areas: string[]
  publications: string[]
  location: string
  score: number
}

export default function Recommendations() {
  const [items, setItems] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<string>('')
  const [likingUsers, setLikingUsers] = useState<Set<string>>(new Set())
  const { success, error: showError } = useNotifications()

  useEffect(() => {
    (async () => {
      const r = await fetch(`${API.matching}/api/v1/recommendations`, { headers: { ...authHeader() } })
      if (r.ok) setItems(await r.json()); else setMessage('Нет рекомендаций')
      setLoading(false)
    })()
  }, [])

  async function like(userId: string) {
    // Добавляем пользователя в список лайкающих для анимации
    setLikingUsers(prev => new Set([...prev, userId]))
    
    try {
      const response = await fetch(`${API.matching}/api/v1/like/${userId}`, { method:'POST', headers: { ...authHeader() } })
      if (response.ok) {
        const data = await response.json()
        
        // Небольшая задержка для показа анимации
        setTimeout(() => {
          // Убираем пользователя из списка рекомендаций
          setItems(prev => prev.filter(item => item.user_id !== userId))
          // Убираем из списка лайкающих
          setLikingUsers(prev => {
            const newSet = new Set(prev)
            newSet.delete(userId)
            return newSet
          })
          
          // Показываем уведомление
          if (data.matched) {
            success(
              '🎉 Взаимная симпатия!',
              'У вас новый матч! Теперь вы можете начать общение.',
              6000
            )
          } else {
            success(
              '💫 Лайк отправлен',
              'Ваш лайк доставлен. Ждем ответа!',
              4000
            )
          }
        }, 1500) // 1.5 секунды анимации
      } else {
        // Убираем из списка лайкающих при ошибке
        setLikingUsers(prev => {
          const newSet = new Set(prev)
          newSet.delete(userId)
          return newSet
        })
        showError(
          'Ошибка отправки',
          'Не удалось отправить лайк. Попробуйте еще раз.',
          5000
        )
      }
    } catch (error) {
      console.error('Error sending like:', error)
      setLikingUsers(prev => {
        const newSet = new Set(prev)
        newSet.delete(userId)
        return newSet
      })
      showError(
        'Ошибка сети',
        'Проблемы с подключением. Проверьте интернет.',
        5000
      )
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-pulse text-gray-500">Загрузка рекомендаций…</div>
    </div>
  )
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map(c => {
          const isLiking = likingUsers.has(c.user_id)
          return (
            <div key={c.user_id} className={`bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 card-hover relative ${isLiking ? 'like-pulse' : ''}`}>
              {/* Анимация сердечка при лайке */}
              {isLiking && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-r from-pink-500/20 to-red-500/20 rounded-2xl z-10">
                  <div className="text-6xl heart-beat">💖</div>
                </div>
              )}
              
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {c.role === 'student' ? '🎓' : '👨‍🏫'}
                    </span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800 capitalize">{c.role === 'student' ? 'Студент' : 'Руководитель'}</div>
                    <div className="text-sm text-gray-500">📍 {c.location}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-purple-600">{c.score.toFixed(1)}</div>
                  <div className="text-xs text-gray-500">совместимость</div>
                </div>
              </div>
              
              <div className="space-y-3">
                <div>
                  <div className="text-sm font-medium text-gray-700 mb-1">Научные области:</div>
                  <div className="text-sm text-gray-600">{c.research_areas?.join(', ') || 'Не указано'}</div>
                </div>
                
                <div>
                  <div className="text-sm font-medium text-gray-700 mb-1">Публикации:</div>
                  <div className="text-sm text-gray-600">{c.publications?.length || 0} работ</div>
                </div>
              </div>
              
              <button 
                onClick={() => like(c.user_id)} 
                disabled={isLiking}
                className={`w-full mt-4 font-semibold py-3 px-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-2 ${
                  isLiking 
                    ? 'bg-gradient-to-r from-pink-500 to-red-500 text-white cursor-not-allowed' 
                    : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white'
                }`}
              >
                {isLiking ? (
                  <>
                    <span className="animate-spin">💖</span>
                    <span>Отправляем лайк...</span>
                  </>
                ) : (
                  <>
                    <span>💫</span>
                    <span>Отправить лайк</span>
                  </>
                )}
              </button>
            </div>
          )
        })}
      
      {items.length === 0 && (
        <div className="text-center py-12 col-span-full">
          <div className="text-6xl mb-4">🔍</div>
          <div className="text-xl font-semibold text-gray-700 mb-2">{message || 'Нет подходящих кандидатов'}</div>
          <div className="text-gray-500">Попробуйте обновить профиль или предпочтения</div>
        </div>
      )}
    </div>
  )
}


