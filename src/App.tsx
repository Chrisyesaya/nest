import { MotionConfig } from 'motion/react'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Layout } from './components/Layout'
import { Loading } from './components/Loading'
import { NewVersionNotice } from './components/NewVersionNotice'
import { ToastProvider } from './components/Toast'
import { SettingsPage } from './pages/SettingsPage'
import { DemoStore } from './store/DemoStore'
import { tabs } from './tabs'

const AccountApp = lazy(() => import('./AccountApp'))

export function App({ isDemo }: { isDemo: boolean }) {
  const screens = (
    <ToastProvider>
      <NewVersionNotice />
      <Routes>
        <Route element={<Layout />}>
          {tabs.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
          <Route path="/pengaturan" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ToastProvider>
  )
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        {isDemo ? (
          <DemoStore>{screens}</DemoStore>
        ) : (
          <Suspense fallback={<Loading />}>
            <AccountApp>{screens}</AccountApp>
          </Suspense>
        )}
      </ErrorBoundary>
    </MotionConfig>
  )
}
