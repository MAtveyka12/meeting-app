import React, { useEffect, useState } from 'react'

export type NotificationType = 'success' | 'error' | 'info' | 'warning'

export interface NotificationData {
  id: string
  type: NotificationType
  title: string
  message: string
  duration?: number
}

interface NotificationProps {
  notification: NotificationData
  onRemove: (id: string) => void
}

export default function Notification({ notification, onRemove }: NotificationProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    // Анимация появления
    const showTimer = setTimeout(() => setIsVisible(true), 100)
    
    // Автоматическое скрытие
    const duration = notification.duration || 5000
    const hideTimer = setTimeout(() => {
      setIsLeaving(true)
      setTimeout(() => onRemove(notification.id), 300)
    }, duration)

    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }
  }, [notification.id, notification.duration, onRemove])

  const getIcon = () => {
    switch (notification.type) {
      case 'success':
        return '✨'
      case 'error':
        return '💥'
      case 'warning':
        return '⚠️'
      case 'info':
      default:
        return '💡'
    }
  }

  const getGradient = () => {
    switch (notification.type) {
      case 'success':
        return 'from-emerald-400 via-green-500 to-teal-600'
      case 'error':
        return 'from-red-400 via-rose-500 to-pink-600'
      case 'warning':
        return 'from-yellow-400 via-amber-500 to-orange-600'
      case 'info':
      default:
        return 'from-blue-400 via-indigo-500 to-purple-600'
    }
  }

  const getGlowColor = () => {
    switch (notification.type) {
      case 'success':
        return 'shadow-emerald-500/50'
      case 'error':
        return 'shadow-red-500/50'
      case 'warning':
        return 'shadow-yellow-500/50'
      case 'info':
      default:
        return 'shadow-blue-500/50'
    }
  }

  const handleClose = () => {
    setIsLeaving(true)
    setTimeout(() => onRemove(notification.id), 300)
  }

  return (
    <div
      className={`
        max-w-sm w-full
        transform transition-all duration-500 ease-out
        ${isVisible && !isLeaving ? 'translate-x-0 opacity-100 scale-100' : 'translate-x-full opacity-0 scale-95'}
        ${isLeaving ? 'translate-x-full opacity-0 scale-95' : ''}
        relative z-50
      `}
    >
      <div className={`
        relative overflow-hidden
        bg-white/95 backdrop-blur-xl
        border border-white/20
        rounded-2xl shadow-2xl
        ${getGlowColor()}
        hover:shadow-3xl hover:scale-105
        transition-all duration-300 ease-out
        cursor-pointer
      `}>
        {/* Градиентный фон */}
        <div className={`
          absolute inset-0 bg-gradient-to-r ${getGradient()} opacity-5
        `} />

        {/* Контент */}
        <div className="relative p-5">
          <div className="flex items-start gap-4">
            {/* Иконка с анимацией */}
            <div className={`
              flex-shrink-0 w-12 h-12 rounded-xl
              bg-gradient-to-r ${getGradient()}
              flex items-center justify-center
              text-2xl shadow-lg
              animate-pulse
            `}>
              {getIcon()}
            </div>
            
            {/* Текст */}
            <div className="flex-1 min-w-0">
              <div className="font-bold text-gray-800 text-lg mb-1 leading-tight">
                {notification.title}
              </div>
              <div className="text-gray-600 text-sm leading-relaxed">
                {notification.message}
              </div>
            </div>
            
            {/* Кнопка закрытия */}
            <button
              onClick={handleClose}
              className="
                flex-shrink-0 w-8 h-8 rounded-full
                bg-gray-100 hover:bg-gray-200
                flex items-center justify-center
                text-gray-500 hover:text-gray-700
                transition-all duration-200
                hover:scale-110
              "
              aria-label="Закрыть уведомление"
              title="Закрыть уведомление"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Декоративные элементы */}
        <div className="absolute -top-2 -right-2 w-4 h-4 bg-gradient-to-r from-white/20 to-transparent rounded-full" />
        <div className="absolute -bottom-2 -left-2 w-6 h-6 bg-gradient-to-r from-transparent to-white/10 rounded-full" />
      </div>
    </div>
  )
}