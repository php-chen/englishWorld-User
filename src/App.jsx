import ThreeScene from './ThreeScene'
import './App.css'

/**
 * App 组件 - 应用的根组件
 * 
 * 功能：
 * - 包含整个3D场景
 * - 提供应用容器
 */
function App() {
  return (
    <div className="app-container">
      <ThreeScene />
    </div>
  )
}

export default App
