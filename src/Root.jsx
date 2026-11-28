import { lazy, Suspense } from 'react'
import App from './App.jsx'

const Admin = import.meta.env.MODE === 'pages' ? null : lazy(() => import('./Admin.jsx'))
const TeaStory = import.meta.env.MODE === 'pages' ? null : lazy(() => import('./TeaStory.jsx'))

export default function Root() {
  if (import.meta.env.MODE === 'pages') return <App />
  const Page = window.location.pathname === '/admin' ? Admin
    : /^\/trai-nghiem\/?$/.test(window.location.pathname) ? TeaStory : App
  return (
    <Suspense fallback={<main className="section" role="status">Đang tải…</main>}>
      <Page />
    </Suspense>
  )
}
