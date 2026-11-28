import { lazy, Suspense } from 'react'
import App from './App.jsx'

const Admin = lazy(() => import('./Admin.jsx'))
const TeaStory = lazy(() => import('./TeaStory.jsx'))
const adminPath = window.location.pathname === '/admin'
const storyPath = /^\/trai-nghiem\/?$/.test(window.location.pathname)

export default function Root() {
  return (
    <Suspense fallback={<main className="section" role="status">Đang tải…</main>}>
      {adminPath ? <Admin /> : storyPath ? <TeaStory /> : <App />}
    </Suspense>
  )
}
