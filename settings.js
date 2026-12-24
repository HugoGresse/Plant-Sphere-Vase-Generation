export const Settings = {

    cylinderWidth: 30,
    cylinderHeight: 50,

    color: 0x6666ff,
    lightIntensity: 3,

    sphereRadius: 34,
    sphereCount: 9,
    sphereOffset : 2, // multiply, make the sphere further from the cylender center

    bottomOffset : 5,
    layerCount: 4, // 4
    verticalLayerOffset: 0.8, // offset between each layer
    verticalRadiusOffset : 1.05, // rotate each sphere layer

}

export const Resolution = {
    preview: { cylinderSegments: 32, sphereSegments: 24 },
    export: { cylinderSegments: 128, sphereSegments: 96 },
}

// Share of the cylinder radius carved by the spheres: lower is invisible, higher leaves a thin spindle
export const CutDepth = { min: 0.1, max: 0.5 }
