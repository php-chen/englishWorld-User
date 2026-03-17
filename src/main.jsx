import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

/**
 * 应用入口文件
 * 
 * 功能：
 * - 初始化React应用
 * - 挂载App组件到DOM
 * - 启用React严格模式
 */
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
