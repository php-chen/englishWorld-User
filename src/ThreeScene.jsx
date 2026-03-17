import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import './ThreeScene.css'

/**
 * 场景管理器
 * 管理多个场景的切换和状态
 */
class SceneManager {
  constructor() {
    this.scenes = new Map()
    this.currentSceneId = null
    this.currentScene = null
  }

  /**
   * 添加场景
   * @param {string} id - 场景ID
   * @param {THREE.Scene} scene - 场景对象
   */
  addScene(id, scene) {
    this.scenes.set(id, scene)
    if (!this.currentSceneId) {
      this.currentSceneId = id
      this.currentScene = scene
    }
  }

  /**
   * 切换到指定场景
   * @param {string} id - 目标场景ID
   */
  switchToScene(id) {
    if (this.scenes.has(id)) {
      this.currentSceneId = id
      this.currentScene = this.scenes.get(id)
      console.log('切换到场景:', id)
    }
  }

  /**
   * 获取当前场景
   * @returns {THREE.Scene} 当前场景
   */
  getCurrentScene() {
    return this.currentScene
  }
}

/**
 * 平滑过渡类
 * 实现场景之间的平滑切换效果
 */
class SmoothTransition {
  constructor(renderer, sceneManager) {
    this.renderer = renderer
    this.sceneManager = sceneManager
    this.transitioning = false
    this.transitionProgress = 0
    this.transitionDuration = 1.0
    
    this.createTransitionOverlay()
  }

  /**
   * 创建过渡覆盖层
   */
  createTransitionOverlay() {
    this.overlayScene = new THREE.Scene()
    this.overlayCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    
    const geometry = new THREE.PlaneGeometry(2, 2)
    this.transitionMaterial = new THREE.ShaderMaterial({
      uniforms: {
        progress: { value: 0 },
        color: { value: new THREE.Color(0x000000) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float progress;
        uniform vec3 color;
        varying vec2 vUv;
        void main() {
          float alpha = smoothstep(0.0, 0.5, progress) * (1.0 - smoothstep(0.5, 1.0, progress)) * 2.0;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true
    })
    
    const mesh = new THREE.Mesh(geometry, this.transitionMaterial)
    this.overlayScene.add(mesh)
  }

  /**
   * 带过渡效果切换场景
   * @param {string} targetSceneId - 目标场景ID
   * @param {number} duration - 过渡持续时间（秒）
   */
  async switchWithTransition(targetSceneId, duration = 1.0) {
    if (this.transitioning) return
    
    this.transitioning = true
    this.transitionProgress = 0
    this.transitionDuration = duration
    const startTime = Date.now()
    
    return new Promise((resolve) => {
      const animate = () => {
        if (!this.transitioning) return
        
        const elapsed = (Date.now() - startTime) / 1000
        this.transitionProgress = Math.min(elapsed / this.transitionDuration, 1.0)
        
        this.transitionMaterial.uniforms.progress.value = this.transitionProgress
        
        if (this.transitionProgress >= 0.5 && this.sceneManager.currentSceneId !== targetSceneId) {
          this.sceneManager.switchToScene(targetSceneId)
        }
        
        if (this.transitionProgress >= 1.0) {
          this.transitioning = false
          resolve()
          return
        }
        
        requestAnimationFrame(animate)
      }
      
      animate()
    })
  }

  /**
   * 渲染过渡效果
   * @param {THREE.Scene} scene - 主场景
   * @param {THREE.Camera} camera - 主相机
   */
  render(scene, camera) {
    this.renderer.render(scene, camera)
    
    if (this.transitioning) {
      this.renderer.render(this.overlayScene, this.overlayCamera)
    }
  }
}

/**
 * 初始化Three.js场景
 * @returns {THREE.Scene} 场景对象
 */
function createScene() {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x000000)
  return scene
}

/**
 * 加载环境贴图
 * @param {THREE.Scene} scene - Three.js场景
 * @param {React.MutableRefObject} envTextureRef - 环境贴图引用
 */
function loadEnvironmentTexture(scene, envTextureRef) {
  const textureLoader = new THREE.TextureLoader()
  textureLoader.load(
    '/mode/贴图/bg1.png',
    (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping
      scene.background = texture
      scene.environment = texture
      envTextureRef.current = texture
      console.log('环境贴图加载成功')
    },
    undefined,
    (error) => {
      console.error('环境贴图加载错误', error)
    }
  )
}

/**
 * 初始化透视相机
 * @returns {THREE.PerspectiveCamera} 相机对象
 */
function createCamera() {
  const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    10000
  )
  camera.position.set(0, 50, 600)
  return camera
}

/**
 * 初始化WebGL渲染器
 * @param {HTMLCanvasElement} canvas - Canvas元素
 * @returns {THREE.WebGLRenderer} 渲染器对象
 */
function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
  })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(window.devicePixelRatio)
  return renderer
}

/**
 * 初始化轨道控制器
 * @param {THREE.PerspectiveCamera} camera - 相机对象
 * @param {HTMLElement} domElement - 渲染器DOM元素
 * @returns {OrbitControls} 控制器对象
 */
function createControls(camera, domElement) {
  const controls = new OrbitControls(camera, domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.enableZoom = true
  controls.enablePan = true
  controls.autoRotate = false
  controls.target.set(0, 0, 0)
  return controls
}

/**
 * 添加所有光源到场景
 * @param {THREE.Scene} scene - Three.js场景
 */
function addLights(scene) {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8)
  scene.add(ambientLight)

  const pointLight = new THREE.PointLight(0xffffff, 1, 1000)
  pointLight.position.set(0, 0, 0)
  scene.add(pointLight)

  const spotLight = new THREE.SpotLight(0xffddaa, 2, 2000, Math.PI / 6, 0.5, 1)
  spotLight.position.set(200, 300, 200)
  scene.add(spotLight)
  scene.add(spotLight.target)
  spotLight.target.position.set(0, 0, 0)

  const hemisphereLight = new THREE.HemisphereLight(0x87CEEB, 0x1a1a2e, 0.5)
  scene.add(hemisphereLight)
}

/**
 * 添加三轴线辅助对象
 * @param {THREE.Scene} scene - Three.js场景
 * @param {number} size - 轴线长度
 * @returns {THREE.AxesHelper} 三轴线辅助对象
 */
function addAxesHelper(scene, size = 200) {
  const axesHelper = new THREE.AxesHelper(size)
  scene.add(axesHelper)
  console.log('三轴线加载成功')
  return axesHelper
}

/**
 * 获取所有模型配置
 * @returns {Array} 模型配置数组
 */
function getAllModels() {
  return [
    { path: '/mode/星球glbMode/alien_planet.glb', name: 'alien_planet' },
    { path: '/mode/星球glbMode/b.glb', name: 'b' },
    { path: '/mode/星球glbMode/cute_little_planet.glb', name: 'cute_little_planet' },
    { path: '/mode/星球glbMode/fire_planet.glb', name: 'fire_planet' },
    { path: '/mode/星球glbMode/green_planet.glb', name: 'green_planet' },
    { path: '/mode/星球glbMode/lava_planet.glb', name: 'lava_planet' },
    { path: '/mode/星球glbMode/lava_planet (1).glb', name: 'lava_planet_1' },
    { path: '/mode/星球glbMode/little_purple_planet.glb', name: 'little_purple_planet' },
    { path: '/mode/星球glbMode/low_poly_planet_earth.glb', name: 'low_poly_planet_earth' },
    { path: '/mode/星球glbMode/mercury_planet.glb', name: 'mercury_planet' },
    { path: '/mode/星球glbMode/mercury_planet_brass_stylised.glb', name: 'mercury_planet_brass_stylised' },
    { path: '/mode/星球glbMode/p.glb', name: 'p' },
    { path: '/mode/星球glbMode/planet_beta_hydri___free_sample.glb', name: 'planet_beta_hydri' },
    { path: '/mode/星球glbMode/planet_earth.glb', name: 'planet_earth' },
    { path: '/mode/星球glbMode/planet_venus.glb', name: 'planet_venus' },
    { path: '/mode/星球glbMode/saturn_planet.glb', name: 'saturn_planet' },
    { path: '/mode/星球gltfMode/fractured_planet/scene.gltf', name: 'fractured_planet' },
    { path: '/mode/星球gltfMode/futuristic_sci-fi_planet_scanner_radar_thing/scene.gltf', name: 'futuristic_sci-fi_planet' },
    { path: '/mode/星球gltfMode/kamisama_planet/scene.gltf', name: 'kamisama_planet' },
    { path: '/mode/星球gltfMode/planet/scene.gltf', name: 'planet' },
    { path: '/mode/星球gltfMode/planet_art_3d_model/scene.gltf', name: 'planet_art_3d_model' },
    { path: '/mode/星球gltfMode/planet_earth/scene.gltf', name: 'planet_earth_gltf' },
    { path: '/mode/星球gltfMode/planet_megatropolis/scene.gltf', name: 'planet_megatropolis' },
    { path: '/mode/星球gltfMode/planet_saturn/scene.gltf', name: 'planet_saturn_gltf' },
    { path: '/mode/星球gltfMode/planet_ship/scene.gltf', name: 'planet_ship' },
    { path: '/mode/星球gltfMode/pop/scene.gltf', name: 'pop' },
    { path: '/mode/星球gltfMode/ringed_gas_giant_planet/scene.gltf', name: 'ringed_gas_giant_planet' },
    { path: '/mode/星球gltfMode/sci_fi_planet/scene.gltf', name: 'sci_fi_planet' },
    { path: '/mode/星球gltfMode/transformers-_the_planet_cybertron/scene.gltf', name: 'transformers_planet' },
    { path: '/mode/星球gltfMode/world_earth_planet/scene.gltf', name: 'world_earth_planet' }
  ]
}

/**
 * 归一化模型尺寸
 * @param {THREE.Object3D} model - 要归一化的模型
 * @param {number} targetSize - 目标最大尺寸
 */
function normalizeModelScale(model, targetSize = 60.0) {
  const box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z)

  if (maxDim === 0) return

  const scale = targetSize / maxDim
  model.scale.set(scale, scale, scale)
}

/**
 * 加载所有星球模型
 * @param {THREE.Scene} scene - Three.js场景
 * @param {Array} allModels - 模型配置数组
 * @param {React.MutableRefObject} modelsRef - 模型引用数组
 */
function loadAllPlanetModels(scene, allModels, modelsRef) {
  const loader = new GLTFLoader()
  const cols = 7
  const spacing = 120

  allModels.forEach((modelConfig, index) => {
    return
    const row = Math.floor(index / cols)
    const col = index % cols
    const x = (col - cols / 2) * spacing
    const y = (row - Math.ceil(allModels.length / cols) / 2) * spacing
    const z = 0
    loader.load(
      modelConfig.path,
      (gltf) => {
        const model = gltf.scene
        model.userData.name = modelConfig.name
        normalizeModelScale(model)
        model.position.set(x, y, z)
        scene.add(model)
        modelsRef.current.push(model)
      },
      (xhr) => {
        console.log(`${modelConfig.path}: ${(xhr.loaded / xhr.total * 100).toFixed(0)}% 加载完成`)
      },
      (error) => {
        console.error(`模型加载错误: ${modelConfig.path}`, error)
      }
    )
  })
}

/**
 * 加载宇宙背景
 * @param {THREE.Scene} scene - Three.js场景
 * @param {React.MutableRefObject} backgroundRef - 背景引用
 */
function loadUniverseBackground(scene, backgroundRef) {
  const loader = new GLTFLoader()
  loader.load(
    '/mode/宇宙背景/scene.gltf',
    (gltf) => {
      const background = gltf.scene
      background.position.set(0, 0, 0)
      background.scale.set(300, 300, 300)
      scene.add(background)
      backgroundRef.current = background
      console.log('宇宙背景加载成功')
    },
    (xhr) => {
      console.log(`宇宙背景: ${(xhr.loaded / xhr.total * 100).toFixed(0)}% 加载完成`)
    },
    (error) => {
      console.error('宇宙背景加载错误', error)
    }
  )
}

/**
 * 创建第二个场景（字母详情场景）
 * @param {string} letter - 字母
 * @returns {THREE.Scene} 场景对象
 */
function createLetterDetailScene(letter) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x1a1a2e)
  
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8)
  scene.add(ambientLight)
  
  const pointLight = new THREE.PointLight(0xffffff, 1, 1000)
  pointLight.position.set(50, 50, 50)
  scene.add(pointLight)
  
  const fontLoader = new FontLoader()
  fontLoader.load(
    'https://threejs.org/examples/fonts/helvetiker_regular.typeface.json',
    (font) => {
      const geometry = new TextGeometry(letter, {
        font: font,
        size: 150,
        height: 30,
        curveSegments: 12,
        bevelEnabled: true,
        bevelThickness: 5,
        bevelSize: 5,
        bevelOffset: 0,
        bevelSegments: 5
      })
      
      geometry.center()
      
      const material = new THREE.MeshPhongMaterial({
        color: 0x00ff88,
        shininess: 100,
        specular: 0x444444
      })
      
      const mesh = new THREE.Mesh(geometry, material)
      mesh.userData.name = letter
      mesh.position.set(0, 0, 0)
      scene.add(mesh)
      
      const backButton = createBackButton()
      scene.add(backButton)
    }
  )
  
  return scene
}

/**
 * 创建返回按钮
 * @returns {THREE.Group} 返回按钮组
 */
function createBackButton() {
  const group = new THREE.Group()
  
  const geometry = new THREE.BoxGeometry(80, 30, 5)
  const material = new THREE.MeshPhongMaterial({
    color: 0xff4444,
    shininess: 100
  })
  
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(0, -200, 0)
  mesh.userData.name = 'back'
  group.add(mesh)
  
  return group
}

/**
 * 创建动画循环
 * @param {THREE.WebGLRenderer} renderer - 渲染器
 * @param {SceneManager} sceneManager - 场景管理器
 * @param {SmoothTransition} transition - 过渡管理器
 * @param {THREE.PerspectiveCamera} camera - 相机
 * @param {OrbitControls} controls - 控制器
 * @param {React.MutableRefObject} modelsRef - 模型引用
 * @param {React.MutableRefObject} lettersRef - 字母模型引用
 * @param {React.MutableRefObject} backgroundRef - 背景引用
 * @returns {Function} 动画函数
 */
function createAnimationLoop(renderer, sceneManager, transition, camera, controls, modelsRef, lettersRef, backgroundRef) {
  const animate = () => {
    requestAnimationFrame(animate)
    controls.update()

    const currentScene = sceneManager.getCurrentScene()
    
    modelsRef.current.forEach((model, index) => {
      model.rotation.y += 0.001 + (index * 0.0005)
    })

    lettersRef.current.forEach((letter, index) => {
      letter.rotation.y += 0.002 + (index * 0.0002)
    })

    if (backgroundRef.current) {
      backgroundRef.current.rotation.y += 0.0011 
    }

    transition.render(currentScene, camera)
  }

  return animate
}

/**
 * 创建窗口大小调整处理函数
 * @param {THREE.PerspectiveCamera} camera - 相机
 * @param {THREE.WebGLRenderer} renderer - 渲染器
 * @returns {Function} 调整处理函数
 */
function createResizeHandler(camera, renderer) {
  return () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(window.innerWidth, window.innerHeight)
  }
}

/**
 * 设置点击检测
 * @param {HTMLElement} canvas - Canvas元素
 * @param {THREE.Camera} camera - 相机
 * @param {SceneManager} sceneManager - 场景管理器
 * @param {SmoothTransition} transition - 过渡管理器
 * @returns {Function} 点击事件移除函数
 */
function setupClickDetection(canvas, camera, sceneManager, transition) {
  const raycaster = new THREE.Raycaster()
  const mouse = new THREE.Vector2()

  const onMouseClick = async (event) => {
    const rect = canvas.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    raycaster.setFromCamera(mouse, camera)
    const currentScene = sceneManager.getCurrentScene()
    const allClickableObjects = []
    currentScene.traverse((obj) => {
      if (obj.userData.name) {
        allClickableObjects.push(obj)
      }
    })

    const intersects = raycaster.intersectObjects(allClickableObjects, true)

    if (intersects.length > 0) {
      let clickedModel = intersects[0].object
      while (clickedModel.parent && !clickedModel.userData.name) {
        clickedModel = clickedModel.parent
      }
      
      if (clickedModel.userData.name) {
        const name = clickedModel.userData.name
        console.log('点击了模型:', name)
        
        if (name === 'back') {
          await transition.switchWithTransition('main', 0.5)
        } else if (name.length === 1 && name >= 'A' && name <= 'Z') {
          const detailSceneId = `detail_${name}`
          if (!sceneManager.scenes.has(detailSceneId)) {
            const detailScene = createLetterDetailScene(name)
            sceneManager.addScene(detailSceneId, detailScene)
          }
          await transition.switchWithTransition(detailSceneId, 0.5)
        }
      }
    }
  }

  canvas.addEventListener('click', onMouseClick)

  return () => {
    canvas.removeEventListener('click', onMouseClick)
  }
}

/**
 * 创建清理函数
 * @param {Function} handleResize - 调整处理函数
 * @param {Function} removeClickHandler - 点击事件移除函数
 * @param {THREE.WebGLRenderer} renderer - 渲染器
 * @returns {Function} 清理函数
 */
function createCleanupFunction(handleResize, removeClickHandler, renderer) {
  return () => {
    window.removeEventListener('resize', handleResize)
    removeClickHandler()
    renderer.dispose()
  }
}

/**
 * 异步加载并生成 26 个英文字母的 3D 文字模型，按 7×4 网格排列在场景上方
 * 
 * @param {THREE.Scene} scene - 目标 Three.js 场景
 * @param {React.MutableRefObject<THREE.Mesh[]>} lettersRef - 用于收集字母模型的 ref 数组
 */
function loadAlphabetLetters(scene, lettersRef) {
  const fontLoader = new FontLoader()
  fontLoader.load(
    'https://threejs.org/examples/fonts/helvetiker_regular.typeface.json',
    (font) => {
      console.log('字体加载成功', font)
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
      const cols = 6
      const spacing = 160

      letters.split('').forEach((letter, index) => {
        const geometry = new TextGeometry(letter, {
          font: font,
          size: 88,
          height: 33,
          curveSegments: 12,
          bevelEnabled: true,
          bevelThickness: 2,
          bevelSize: 2,
          bevelOffset: 0,
          bevelSegments: 5
        })

        geometry.center()

        const material = new THREE.MeshPhongMaterial({
          color: new THREE.Color().setHSL(index / 26, 0.7, 0.6),
          shininess: 100,
          specular: 0x444444
        })

        const mesh = new THREE.Mesh(geometry, material)
        mesh.userData.name = letter

        const row = Math.floor(index / cols)
        const col = index % cols
        const x = (col - cols / 2 + 0.5) * spacing
        const y = (0 - row) * spacing + 300
        const z = 100

        mesh.position.set(x, y, z)
        scene.add(mesh)
        lettersRef.current.push(mesh)
      })
    },
    undefined,
    (error) => {
      console.error('字体加载错误', error)
    }
  )
}

/**
 * ThreeScene 组件 - 3D星球展示场景
 */
function ThreeScene() {
  const canvasRef = useRef(null)
  const cameraRef = useRef(null)
  const rendererRef = useRef(null)
  const controlsRef = useRef(null)
  const modelsRef = useRef([])
  const lettersRef = useRef([])
  const backgroundRef = useRef(null)
  const envTextureRef = useRef(null)
  const sceneManagerRef = useRef(null)
  const transitionRef = useRef(null)

  useEffect(() => {
    if (!canvasRef.current) return

    const sceneManager = new SceneManager()
    sceneManagerRef.current = sceneManager

    const mainScene = createScene()
    sceneManager.addScene('main', mainScene)

    loadEnvironmentTexture(mainScene, envTextureRef)

    const camera = createCamera()
    cameraRef.current = camera

    const renderer = createRenderer(canvasRef.current)
    rendererRef.current = renderer

    const transition = new SmoothTransition(renderer, sceneManager)
    transitionRef.current = transition

    const controls = createControls(camera, renderer.domElement)
    controlsRef.current = controls

    addLights(mainScene)

    addAxesHelper(mainScene, 300)

    const allModels = getAllModels()
    loadAllPlanetModels(mainScene, allModels, modelsRef)

    loadAlphabetLetters(mainScene, lettersRef)

    loadUniverseBackground(mainScene, backgroundRef)

    const animate = createAnimationLoop(
      renderer,
      sceneManager,
      transition,
      camera,
      controls,
      modelsRef,
      lettersRef,
      backgroundRef
    )
    animate()

    const handleResize = createResizeHandler(camera, renderer)
    window.addEventListener('resize', handleResize)

    const removeClickHandler = setupClickDetection(
      canvasRef.current,
      camera,
      sceneManager,
      transition
    )

    const cleanup = createCleanupFunction(
      handleResize,
      removeClickHandler,
      renderer
    )

    return cleanup
  }, [])

  return <canvas ref={canvasRef} className="three-canvas" />
}

export default ThreeScene
