import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/**
 * GLTFModelLoader 组件 - 加载GLTF格式的3D模型
 * 
 * 功能：
 * - 加载GLTF格式的3D模型文件
 * - 应用位置、旋转、缩放配置
 * - 加载完成后触发回调
 * - 组件卸载时清理资源
 * 
 * @param {string} modelPath - GLTF模型文件路径
 * @param {Object} position - 模型位置坐标 {x, y, z}
 * @param {Object} rotation - 模型旋转角度 {x, y, z}
 * @param {number} scale - 模型缩放比例
 * @param {Function} onLoad - 模型加载完成回调
 */
function GLTFModelLoader({ modelPath, position, rotation, scale, onLoad }) {
  const modelRef = useRef(null)

  useEffect(() => {
    const loader = new GLTFLoader()
    let model = null

    // 加载GLTF模型
    loader.load(
      modelPath,
      (gltf) => {
        model = gltf.scene
        // 应用位置
        model.position.set(position.x, position.y, position.z)
        // 应用旋转
        model.rotation.set(rotation.x, rotation.y, rotation.z)
        // 应用缩放
        model.scale.set(scale, scale, scale)
        modelRef.current = model
        // 触发加载完成回调
        if (onLoad) onLoad(model)
        console.log(`GLTF 模型加载成功: ${modelPath}`)
      },
      (xhr) => {
        // 加载进度
        console.log(`${modelPath}: ${(xhr.loaded / xhr.total * 100).toFixed(0)}% 加载完成`)
      },
      (error) => {
        // 加载错误
        console.error(`GLTF 模型加载错误: ${modelPath}`, error)
      }
    )

    // 组件卸载时清理模型资源
    return () => {
      if (model) {
        model.traverse((object) => {
          // 释放几何体资源
          if (object.geometry) object.geometry.dispose()
          // 释放材质资源
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach(material => material.dispose())
            } else {
              object.material.dispose()
            }
          }
        })
      }
    }
  }, [modelPath, position, rotation, scale, onLoad])

  return null
}

export default GLTFModelLoader
