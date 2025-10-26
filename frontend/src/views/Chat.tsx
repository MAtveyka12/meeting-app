import React, { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { API, authHeader } from '../api'
import { useNotifications } from '../contexts/NotificationContext'
import { 
  getChatByParticipant, 
  createChat, 
  getMessages, 
  addMessage, 
  type Chat, 
  type Message 
} from '../lib/chatStorage'

export default function ChatView() {
  const { chatId } = useParams()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [chat, setChat] = useState<Chat | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const { success, error: showError } = useNotifications()

  useEffect(() => {
    if (!chatId) return
    setLoading(true)
    
    try {
      // Ищем существующий чат с этим пользователем
      let existingChat = getChatByParticipant(chatId)
      
      if (existingChat) {
        console.log('Found existing chat:', existingChat.id, 'loading messages...')
        setChat(existingChat)
        const chatMessages = getMessages(existingChat.id)
        console.log('Loaded messages:', chatMessages.length)
        setMessages(chatMessages)
      } else {
        console.log('No existing chat found, creating new one')
        // Создаем новый чат
        const newChat = createChat(chatId)
        setChat(newChat)
        setMessages([])
        success(
          '💬 Чат создан',
          'Новый чат успешно создан и сохранен! Можете начать общение.',
          4000
        )
      }
    } catch (error) {
      console.error('Error loading chat:', error)
      showError(
        'Ошибка загрузки чата',
        'Не удалось загрузить чат. Попробуйте еще раз.',
        5000
      )
    } finally {
      setLoading(false)
    }
  }, [chatId])

  function send() {
    if (!input.trim() || !chat || sending) return
    setSending(true)
    
    try {
      // Добавляем сообщение в локальное хранилище
      const newMessage = addMessage(chat.id, input)
      
      // Обновляем локальное состояние
      setMessages(prev => [...prev, newMessage])
      setInput('')
      
      success(
        '💬 Сообщение отправлено',
        'Ваше сообщение успешно сохранено!',
        3000
      )
    } catch (error) {
      console.error('Error sending message:', error)
      showError(
        'Ошибка отправки',
        'Не удалось отправить сообщение. Попробуйте еще раз.',
        5000
      )
    } finally {
      setSending(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  useEffect(() => { 
    listRef.current?.scrollTo({ top: 999999, behavior: 'smooth' }) 
  }, [messages])

  if (!chatId) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">💬</div>
        <div className="text-xl font-semibold text-gray-700 mb-2">Выберите чат</div>
        <div className="text-gray-500 mb-6">Перейдите в раздел Match и выберите пользователя для общения</div>
        <Link 
          to="/app/matches"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl"
        >
          💫 Перейти к Match
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-gray-500">Загрузка сообщений…</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl h-[70vh] shadow-lg">
      {/* Header */}
      <div className="p-4 border-b border-gray-200/50 bg-gradient-to-r from-blue-50 to-purple-50 rounded-t-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-lg">💬</span>
            </div>
            <div>
              <div className="font-semibold text-gray-800">Чат</div>
              <div className="text-sm text-gray-500">Общение с match</div>
            </div>
          </div>
          <Link
            to="/app/chat"
            className="px-3 py-1 text-sm bg-white/80 text-gray-600 hover:text-gray-900 hover:bg-white rounded-lg transition-colors"
          >
            ← К чатам
          </Link>
        </div>
      </div>

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-2">💬</div>
            <div className="text-gray-500">Начните общение!</div>
          </div>
        ) : (
          messages.map(m => (
            <div key={m.id} className={`flex ${m.sender_id === 'current_user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${
                m.sender_id === 'current_user' 
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white' 
                  : 'bg-gray-100 text-gray-800'
              }`}>
                <div className={`text-xs mb-1 ${
                  m.sender_id === 'current_user' ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  {new Date(m.created_at).toLocaleString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit'
                  })}
                </div>
                <div className="text-sm leading-relaxed">{m.body}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200/50 bg-gradient-to-r from-gray-50 to-blue-50 rounded-b-2xl">
        <div className="flex gap-3">
          <input 
            className="flex-1 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200" 
            placeholder="Напишите сообщение..." 
            value={input} 
            onChange={e => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={sending}
          />
          <button 
            onClick={send} 
            disabled={!input.trim() || sending}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-400 text-white rounded-xl px-6 py-3 font-semibold transition-all duration-200 shadow-lg hover:shadow-xl disabled:shadow-none flex items-center gap-2"
          >
            {sending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Отправка...
              </>
            ) : (
              <>
                <span>📤</span>
                Отправить
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}


