// Локальное хранение чатов и сообщений
export interface Chat {
  id: string
  participants: string[]
  created_at: string
  last_message?: {
    body: string
    created_at: string
    sender_id: string
  }
}

export interface Message {
  id: string
  chat_id: string
  sender_id: string
  body: string
  created_at: string
}

const CHATS_KEY = 'meetingapp_chats'
const MESSAGES_KEY = 'meetingapp_messages'

// Получить текущего пользователя (упрощенная версия)
function getCurrentUserId(): string {
  // В реальном приложении это должно браться из JWT токена
  // Используем фиксированный ID для демонстрации
  return 'current_user'
}

// Чаты
export function getChats(): Chat[] {
  try {
    const chats = localStorage.getItem(CHATS_KEY)
    return chats ? JSON.parse(chats) : []
  } catch (error) {
    console.error('Error loading chats:', error)
    return []
  }
}

export function saveChats(chats: Chat[]): void {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats))
  } catch (error) {
    console.error('Error saving chats:', error)
  }
}

export function createChat(participantId: string): Chat {
  const chats = getChats()
  const currentUserId = getCurrentUserId()
  
  // Проверяем, есть ли уже чат с этим пользователем
  const existingChat = chats.find(chat => 
    chat.participants.includes(participantId) && chat.participants.includes(currentUserId)
  )
  
  if (existingChat) {
    console.log('Found existing chat:', existingChat.id)
    return existingChat
  }
  
  // Создаем новый чат
  const newChat: Chat = {
    id: `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    participants: [currentUserId, participantId],
    created_at: new Date().toISOString()
  }
  
  console.log('Creating new chat:', newChat.id, 'with participants:', newChat.participants)
  chats.push(newChat)
  saveChats(chats)
  return newChat
}

export function getChatById(chatId: string): Chat | null {
  const chats = getChats()
  return chats.find(chat => chat.id === chatId) || null
}

export function getChatByParticipant(participantId: string): Chat | null {
  const chats = getChats()
  const currentUserId = getCurrentUserId()
  const chat = chats.find(chat => 
    chat.participants.includes(participantId) && chat.participants.includes(currentUserId)
  )
  console.log('Looking for chat with participant:', participantId, 'current user:', currentUserId, 'found:', chat?.id)
  return chat || null
}

// Сообщения
export function getMessages(chatId: string): Message[] {
  try {
    const messages = localStorage.getItem(MESSAGES_KEY)
    const allMessages = messages ? JSON.parse(messages) : []
    return allMessages.filter((msg: Message) => msg.chat_id === chatId)
  } catch (error) {
    console.error('Error loading messages:', error)
    return []
  }
}

export function saveMessages(messages: Message[]): void {
  try {
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages))
  } catch (error) {
    console.error('Error saving messages:', error)
  }
}

export function addMessage(chatId: string, body: string, senderId: string = getCurrentUserId()): Message {
  const messages = getAllMessages()
  
  const newMessage: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    chat_id: chatId,
    sender_id: senderId,
    body: body,
    created_at: new Date().toISOString()
  }
  
  console.log('Adding message to chat:', chatId, 'message:', body)
  messages.push(newMessage)
  saveMessages(messages)
  
  // Обновляем last_message в чате
  updateChatLastMessage(chatId, newMessage)
  
  return newMessage
}

function getAllMessages(): Message[] {
  try {
    const messages = localStorage.getItem(MESSAGES_KEY)
    return messages ? JSON.parse(messages) : []
  } catch (error) {
    console.error('Error loading all messages:', error)
    return []
  }
}

function updateChatLastMessage(chatId: string, message: Message): void {
  const chats = getChats()
  const chatIndex = chats.findIndex(chat => chat.id === chatId)
  
  if (chatIndex !== -1) {
    chats[chatIndex].last_message = {
      body: message.body,
      created_at: message.created_at,
      sender_id: message.sender_id
    }
    console.log('Updated last message for chat:', chatId, 'message:', message.body)
    saveChats(chats)
  } else {
    console.error('Chat not found for updating last message:', chatId)
  }
}

// Очистка данных (для тестирования)
export function clearAllChatData(): void {
  localStorage.removeItem(CHATS_KEY)
  localStorage.removeItem(MESSAGES_KEY)
}

// Проверка и очистка старых данных при запуске
export function initializeChatStorage(): void {
  // Проверяем, есть ли флаг инициализации
  const initKey = 'meetingapp_chat_initialized'
  const isInitialized = localStorage.getItem(initKey)
  
  if (!isInitialized) {
    // Первый запуск - очищаем все данные чатов
    clearAllChatData()
    localStorage.setItem(initKey, 'true')
    console.log('Chat storage initialized - old data cleared')
  }
}
