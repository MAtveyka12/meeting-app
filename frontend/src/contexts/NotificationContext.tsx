import React, { createContext, useContext, useState, ReactNode } from 'react'
import Notification, { NotificationData, NotificationType } from '../components/Notification'

interface NotificationContextType {
  addNotification: (notification: Omit<NotificationData, 'id'>) => void
  removeNotification: (id: string) => void
  success: (title: string, message: string, duration?: number) => void
  error: (title: string, message: string, duration?: number) => void
  info: (title: string, message: string, duration?: number) => void
  warning: (title: string, message: string, duration?: number) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}

interface NotificationProviderProps {
  children: ReactNode
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationData[]>([])

  const addNotification = (notification: Omit<NotificationData, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9)
    const newNotification: NotificationData = {
      ...notification,
      id,
    }
    setNotifications(prev => [...prev, newNotification])
  }

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const success = (title: string, message: string, duration?: number) => {
    addNotification({ type: 'success', title, message, duration })
  }

  const error = (title: string, message: string, duration?: number) => {
    addNotification({ type: 'error', title, message, duration })
  }

  const info = (title: string, message: string, duration?: number) => {
    addNotification({ type: 'info', title, message, duration })
  }

  const warning = (title: string, message: string, duration?: number) => {
    addNotification({ type: 'warning', title, message, duration })
  }

  return (
    <NotificationContext.Provider value={{
      addNotification,
      removeNotification,
      success,
      error,
      info,
      warning,
    }}>
      {children}
      
      {/* Контейнер для уведомлений */}
      <div className="fixed bottom-6 right-6 z-50 space-y-3 notification-container">
        {notifications.map((notification, index) => (
          <div
            key={notification.id}
            className={`transform transition-all duration-300 ease-out notification-item-${index}`}
          >
            <Notification
              notification={notification}
              onRemove={removeNotification}
            />
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  )
}
