import React from 'react'
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { getAccessToken } from './lib/auth'

const Login = React.lazy(() => import('./views/Login'))
const Register = React.lazy(() => import('./views/Register'))
const Dashboard = React.lazy(() => import('./views/Dashboard'))
const Profile = React.lazy(() => import('./views/Profile'))
const Preferences = React.lazy(() => import('./views/Preferences'))
const Recommendations = React.lazy(() => import('./views/Recommendations'))
const Matches = React.lazy(() => import('./views/Matches'))
const ChatList = React.lazy(() => import('./views/ChatList'))
const Chat = React.lazy(() => import('./views/Chat'))

function Protected({ children }: { children: React.ReactNode }) {
  const authed = !!getAccessToken()
  if (!authed) return <Navigate to="/login" replace />
  return <>{children}</>
}

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/app" replace /> },
  { path: '/login', element: <React.Suspense fallback={null}><Login /></React.Suspense> },
  { path: '/register', element: <React.Suspense fallback={null}><Register /></React.Suspense> },
  {
    path: '/app',
    element: (
      <Protected>
        <React.Suspense fallback={null}><Dashboard /></React.Suspense>
      </Protected>
    ),
    children: [
      { path: '', element: <React.Suspense fallback={null}><Recommendations /></React.Suspense> },
      { path: 'profile', element: <React.Suspense fallback={null}><Profile /></React.Suspense> },
      { path: 'preferences', element: <React.Suspense fallback={null}><Preferences /></React.Suspense> },
      { path: 'matches', element: <React.Suspense fallback={null}><Matches /></React.Suspense> },
      { path: 'chat', element: <React.Suspense fallback={null}><ChatList /></React.Suspense> },
      { path: 'chat/:chatId', element: <React.Suspense fallback={null}><Chat /></React.Suspense> },
    ]
  }
])

export default function AppRouter() {
  return <RouterProvider router={router} />
}


