import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

function GLTFModelLoader({ modelPath, position, rotation, scale, onLoad }) {
  const modelRef = useRef(null)

  useEffect(() => {
    const loader = new GLTFLoader()
    let model = null

    loader.load(
      modelPath,
      (gltf) => {
        model = gltf.scene
        model.position.set(position.x, position.y, position.z)
        model.rotation.set(rotation.x, rotation.y, rotation.z)
        model.scale.set(scale, scale, scale)
        modelRef.current = model
        if (onLoad) onLoad(model)
        console.log(`GLTF 模型加载成功: ${modelPath}`)
      },
      (xhr) => {
        console.log(`${modelPath}: ${(xhr.loaded / xhr.total * 100).toFixed(0)}% 加载完成`)
      },
      (error) => {
        console.error(`GLTF 模型加载错误: ${modelPath}`, error)
      }
    )

    return () => {
      if (model) {
        model.traverse((object) => {
          if (object.geometry) object.geometry.dispose()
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
