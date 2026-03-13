import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import GLBModelLoader from './GLBModelLoader'
import GLTFModelLoader from './GLTFModelLoader'
import './ThreeScene.css'

function ThreeScene() {
  const canvasRef = useRef(null)
  const [models, setModels] = useState([])
  const sceneRef = useRef(null)
  const cameraRef = useRef(null)
  const rendererRef = useRef(null)

  useEffect(() => {
    if (!canvasRef.current) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x000000)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      10000
    )
    camera.position.set(0, 0, 300)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true
    })
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(window.devicePixelRatio)
    rendererRef.current = renderer

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8)
    scene.add(ambientLight)

    const pointLight = new THREE.PointLight(0xffffff, 1, 1000)
    pointLight.position.set(0, 0, 0)
    scene.add(pointLight)

    const addModel = (model) => {
      scene.add(model)
      setModels(prev => [...prev, model])
    }

    const animate = () => {
      requestAnimationFrame(animate)

      models.forEach((model, index) => {
        model.rotation.y += 0.001 + (index * 0.0005)
      })

      renderer.render(scene, camera)
    }

    animate()

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      models.forEach(model => {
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
        scene.remove(model)
      })
      renderer.dispose()
    }
  }, [models])

  const glbModels = [
    { path: './mode/星球glbMode/3d_planet.glb', position: { x: -200, y: 0, z: 0 }, scale: 20 },
    // { path: './mode/星球glbMode/alien_planet.glb', position: { x: -150, y: 100, z: 0 }, scale: 15 },
    // { path: './mode/星球glbMode/cute_little_planet.glb', position: { x: -100, y: -80, z: 0 }, scale: 10 },
    // { path: './mode/星球glbMode/fire_planet.glb', position: { x: -50, y: 50, z: 0 }, scale: 15 },
    // { path: './mode/星球glbMode/generic_planet.glb', position: { x: 0, y: -100, z: 0 }, scale: 25 },
    // { path: './mode/星球glbMode/green_planet.glb', position: { x: 50, y: 80, z: 0 }, scale: 20 },
    // { path: './mode/星球glbMode/lava_planet.glb', position: { x: 100, y: -50, z: 0 }, scale: 15 },
    // { path: './mode/星球glbMode/low_poly_planet_earth.glb', position: { x: 150, y: 100, z: 0 }, scale: 15 },
    // { path: './mode/星球glbMode/mercury_planet.glb', position: { x: 200, y: -80, z: 0 }, scale: 10 },
    // { path: './mode/星球glbMode/planet_earth.glb', position: { x: -180, y: -150, z: 0 }, scale: 15 },
    // { path: './mode/星球glbMode/saturn_planet.glb', position: { x: 180, y: -120, z: 0 }, scale: 25 }
  ]

  const gltfModels = [
    { path: './mode/星球gltfMode/fractured_planet/scene.gltf', position: { x: -120, y: 150, z: 0 }, scale: 30 },
    // { path: './mode/星球gltfMode/planet/scene.gltf', position: { x: -70, y: -150, z: 0 }, scale: 20 },
    // { path: './mode/星球gltfMode/planet_earth/scene.gltf', position: { x: 70, y: 120, z: 0 }, scale: 15 },
    // { path: './mode/星球gltfMode/planet_saturn/scene.gltf', position: { x: 120, y: -150, z: 0 }, scale: 20 },
    // { path: './mode/星球gltfMode/sci_fi_planet/scene.gltf', position: { x: 220, y: 50, z: 0 }, scale: 25 },
    // { path: './mode/星球gltfMode/world_earth_planet/scene.gltf', position: { x: -220, y: -50, z: 0 }, scale: 15 }
  ]

  return (
    <>
      <canvas ref={canvasRef} className="three-canvas" />
      {glbModels.map((model, index) => (
        <GLBModelLoader
          key={`glb-${index}`}
          modelPath={model.path}
          position={model.position}
          rotation={{ x: 0, y: 0, z: 0 }}
          scale={model.scale}
          onLoad={(model) => {
            if (sceneRef.current) {
              sceneRef.current.add(model)
              setModels(prev => [...prev, model])
            }
          }}
        />
      ))}
      {gltfModels.map((model, index) => (
        <GLTFModelLoader
          key={`gltf-${index}`}
          modelPath={model.path}
          position={model.position}
          rotation={{ x: 0, y: 0, z: 0 }}
          scale={model.scale}
          onLoad={(model) => {
            if (sceneRef.current) {
              sceneRef.current.add(model)
              setModels(prev => [...prev, model])
            }
          }}
        />
      ))}
    </>
  )
}

export default ThreeScene
