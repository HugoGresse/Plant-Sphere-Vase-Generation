import '../style.css'
import { threeSetup } from './threeSetup.js'
import { fromMesh, mimeType } from './stlExporter/StlExporter.js'
import { VaseRenderer } from './VaseRenderer.js'

const { scene, camera, renderer, controls, stats } = threeSetup(document.getElementById('viewer'))

const vaseRenderer = new VaseRenderer(scene, camera, renderer, controls, stats, document.getElementById('controls'))

vaseRenderer.update()

const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))

const exportButton = document.getElementById('export')

exportButton.addEventListener('click', async () => {
    const label = exportButton.textContent
    exportButton.disabled = true
    exportButton.textContent = 'Generating high-res STL…'
    await nextPaint()

    let result
    try {
        const mesh = vaseRenderer.buildExportMesh()
        result = fromMesh(mesh, true)
        mesh.geometry.dispose()
    } finally {
        exportButton.disabled = false
        exportButton.textContent = label
    }

    const blob = new Blob([result], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'plant-pot.stl'
    a.click()
    URL.revokeObjectURL(url)
})

renderer.setAnimationLoop(() => {
    scene.rotation.y += 0.002
    controls.update()
    renderer.render(scene, camera)
    stats.update()
})
