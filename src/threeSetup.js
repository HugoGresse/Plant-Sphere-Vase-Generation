import { AmbientLight, DirectionalLight, MathUtils, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import Stats from 'three/addons/libs/stats.module.js'
import { Settings } from '../settings.js'

const FOV = 60
const FRAMING_MARGIN = 1.7
const MAX_PIXEL_RATIO = 2

export const fitCameraDistance = (radius, verticalFovDeg, aspect, margin = FRAMING_MARGIN) => {
    const halfVertical = MathUtils.degToRad(verticalFovDeg) / 2
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * aspect)
    return (radius * margin) / Math.sin(Math.min(halfVertical, halfHorizontal))
}

const addLights = (scene) => {
    scene.add(new AmbientLight(0x222222))

    const light = new DirectionalLight(0x00ffff, Settings.lightIntensity)
    light.position.set(Settings.cylinderWidth * 20, Settings.cylinderWidth * 20, Settings.cylinderHeight * 10)
    light.castShadow = true
    light.shadow.camera.zoom = 4
    scene.add(light)

    const light2 = new DirectionalLight(0xff0000, Settings.lightIntensity)
    light2.position.set(Settings.cylinderWidth, 0, -Settings.cylinderHeight * 60)
    scene.add(light2)

    const light3 = new DirectionalLight(0xff00ff, Settings.lightIntensity)
    light3.position.set(-Settings.cylinderWidth * 60, 0, -Settings.cylinderHeight)
    scene.add(light3)

    const bottomLight = new DirectionalLight(0x8899ff, Settings.lightIntensity * 0.6)
    bottomLight.position.set(Settings.cylinderWidth * 5, -Settings.cylinderHeight * 20, Settings.cylinderWidth * 5)
    scene.add(bottomLight)
}

export const threeSetup = (container) => {
    const scene = new Scene()
    const camera = new PerspectiveCamera(FOV, 1, 0.1, 2000)
    camera.position.set(0, 0.6, 1).normalize()

    const renderer = new WebGLRenderer({ antialias: true })
    renderer.shadowMap.enabled = true
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
    container.prepend(renderer.domElement)

    const stats = new Stats()
    stats.dom.classList.add('stats')
    container.appendChild(stats.dom)

    addLights(scene)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enablePan = false
    controls.enableDamping = true

    const subjectRadius = Math.hypot(Settings.cylinderWidth, Settings.cylinderHeight / 2)

    const resize = () => {
        const { clientWidth: width, clientHeight: height } = container
        if (!width || !height) return

        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        camera.position.setLength(fitCameraDistance(subjectRadius, FOV, camera.aspect))
        controls.update()
    }

    new ResizeObserver(resize).observe(container)
    resize()

    return { scene, camera, renderer, controls, stats }
}
