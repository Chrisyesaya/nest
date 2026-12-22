import { MotionConfig } from 'motion/react'
import { Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { tabs } from './tabs'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route element={<Layout />}>
          {tabs.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MotionConfig>
  )
}
