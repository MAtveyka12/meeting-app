import React, { useEffect, useState } from 'react'
import { API } from '../api'
import { getAccessToken } from '../lib/auth'

export default function Notifications() {
  const [items, setItems] = useState<string[]>([])
  useEffect(() => {
    const token = getAccessToken()
    if (!token) return
    const ws = new WebSocket(`${API.notifWS}?token=${token}`)
    ws.onmessage = (e) => setItems(prev => [...prev, e.data])
    return () => ws.close()
  }, [])
  return (
    <div className="fixed bottom-4 right-4 space-y-2 z-50">
      {items.slice(-5).map((m, i) => (
        <div key={i} className="bg-gray-900 text-white px-4 py-2 rounded shadow-lg">
          {m}
        </div>
      ))}
    </div>
  )
}


