import { MotionConfig } from 'motion/react'
import { Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ToastProvider } from './components/Toast'
import { DemoStore } from './store/DemoStore'
import { tabs } from './tabs'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DemoStore>
        <ToastProvider>
          <Routes>
            <Route element={<Layout />}>
              {tabs.map(({ path, Page }) => (
                <Route key={path} path={path} element={<Page />} />
              ))}
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </DemoStore>
    </MotionConfig>
  )
}
