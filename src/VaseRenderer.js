import { Evaluator, Operation, OperationGroup, SUBTRACTION } from 'three-bvh-csg'
import { CutDepth, Resolution, Settings } from '../settings.js'
import { CylinderGeometry, SphereGeometry } from 'three'
import { getMaterial } from './getMaterial.js'
import { GUI } from 'three/addons/libs/lil-gui.module.min.js'

export const sphereCenters = (settings) => {
    const centers = []
    const distance = settings.cylinderWidth * settings.sphereOffset

    for (let j = 0; j < settings.layerCount; j++) {
        const y = settings.cylinderHeight / settings.layerCount * j * 2 * settings.verticalLayerOffset - settings.cylinderHeight / 2 - settings.bottomOffset
        for (let i = 0; i < settings.sphereCount; i++) {
            const angle = (i / settings.sphereCount) * 2 * Math.PI + settings.verticalRadiusOffset * j
            centers.push({ x: distance * Math.cos(angle), y, z: distance * Math.sin(angle) })
        }
    }

    return centers
}

export const cutDepth = ({ cylinderWidth, sphereOffset, sphereRadius }) =>
    (sphereRadius - cylinderWidth * (sphereOffset - 1)) / cylinderWidth

export const clampCutDepth = (depth) => Math.min(CutDepth.max, Math.max(CutDepth.min, depth))

export const sphereRadiusForDepth = ({ cylinderWidth, sphereOffset }, depth) =>
    cylinderWidth * (sphereOffset - 1 + depth)

export const sphereRadiusBounds = (settings) => ({
    min: sphereRadiusForDepth(settings, CutDepth.min),
    max: sphereRadiusForDepth(settings, CutDepth.max),
})

export class VaseRenderer {

    renderedFinalGeometry = null

    settings = null
    isUpdating = false

    constructor(scene, camera, renderer, controls, stats, guiContainer) {
        this.scene = scene
        this.camera = camera
        this.renderer = renderer
        this.controls = controls
        this.stats = stats
        this.settings = { ...Settings }

        this.evaluator = new Evaluator()
        this.evaluator.attributes = ['position', 'normal']
        this.evaluator.useGroups = false

        this.material = getMaterial(this.settings)

        this.gui = new GUI({ container: guiContainer, title: 'Parameters' })
        this.setupGUI()

        // TODO : replace CSH lib by https://github.com/evanw/csg.js/pull/19
    }

    setupGUI() {
        const refresh = () => {
            this.settings = { ...Settings }
            if (!this.isUpdating) this.update()
        }

        const keepCutDepth = (previous) => {
            Settings.sphereRadius = sphereRadiusForDepth(Settings, clampCutDepth(cutDepth(previous)))
            const { min, max } = sphereRadiusBounds(Settings)
            sphereRadius.min(min).max(max).updateDisplay()
        }

        const body = this.gui.addFolder('Body')
        body.add(Settings, 'cylinderWidth', 20, 40).name('Radius').onChange(() => {
            // TODO : https://github.com/josdirksen/learning-threejs/blob/master/chapter-05/06-basic-3d-geometries-cylinder.html#L65
            keepCutDepth(this.settings)
            refresh()
        })

        const cuts = this.gui.addFolder('Sphere cuts')
        const { min, max } = sphereRadiusBounds(Settings)
        const sphereRadius = cuts.add(Settings, 'sphereRadius', min, max).decimals(1).name('Radius').onChange(refresh)
        cuts.add(Settings, 'sphereOffset', 1, 3).name('Distance').onChange(() => {
            keepCutDepth(this.settings)
            refresh()
        })
        cuts.add(Settings, 'sphereCount', 4, 20, 1).name('Per layer').onChange(refresh)
        cuts.add(Settings, 'verticalLayerOffset', 1, 3).name('Layer spacing').onChange(refresh)
        cuts.add(Settings, 'verticalRadiusOffset', 1, 2).name('Layer twist').onChange(refresh)
    }

    createHoles(sphereGeometry, settings) {
        return sphereCenters(settings).map(({ x, y, z }) => {
            const hole = new Operation(sphereGeometry, this.material)
            hole.position.set(x, y, z)
            hole.operation = SUBTRACTION
            return hole
        })
    }

    buildMesh({ cylinderSegments, sphereSegments }) {
        const { settings } = this
        const cylinderGeometry = new CylinderGeometry(settings.cylinderWidth, settings.cylinderWidth, settings.cylinderHeight, cylinderSegments)
        const sphereGeometry = new SphereGeometry(settings.sphereRadius, sphereSegments, sphereSegments)

        const root = new Operation(cylinderGeometry, this.material)
        const holes = new OperationGroup()
        holes.add(...this.createHoles(sphereGeometry, settings))
        root.add(holes)

        const mesh = this.evaluator.evaluateHierarchy(root)
        mesh.material = this.material

        cylinderGeometry.dispose()
        sphereGeometry.dispose()

        return mesh
    }

    buildExportMesh() {
        return this.buildMesh(Resolution.export)
    }

    update() {
        if (this.isUpdating) return
        this.isUpdating = true

        if (this.renderedFinalGeometry) {
            this.scene.remove(this.renderedFinalGeometry)
            this.renderedFinalGeometry.geometry.dispose()
        }
        this.renderedFinalGeometry = this.buildMesh(Resolution.preview)
        this.scene.add(this.renderedFinalGeometry)

        this.isUpdating = false
    }

}
