import { Vector3 } from 'three'

export const mimeType = 'application/vnd.ms-pki.stl'

const LITTLE_ENDIAN = true

function writeVectorAscii(dataView, { x, y, z }, isNormal) {
    dataView.data += `${isNormal ? 'facet normal' : 'vertex'} ${x} ${y} ${z}\n`
}

function writeVectorBinary(dataView, { x, y, z }) {
    writeFloat(dataView, x)
    writeFloat(dataView, y)
    writeFloat(dataView, z)
}

function writeFloat(dataView, float) {
    dataView.data.setFloat32(dataView.offset, float, LITTLE_ENDIAN)
    dataView.offset += 4
}

function geometryToData(geometry, binary) {
    const positionAttribute = geometry.attributes.position
    const indexAttribute = geometry.index

    if (!positionAttribute) {
        throw new Error('Geometry must have a position attribute')
    }

    let triangleCount
    if (indexAttribute) {
        triangleCount = indexAttribute.count / 3
    } else {
        triangleCount = positionAttribute.count / 3
    }

    let dataView
    if (binary) {
        const bufferSize = 84 + 50 * triangleCount
        const buffer = new ArrayBuffer(bufferSize)
        dataView = {
            data: new DataView(buffer),
            offset: 84,
        }

        dataView.data.setUint32(80, triangleCount, LITTLE_ENDIAN)
    } else {
        dataView = { data: 'solid\n' }
    }

    const writeVector = binary ? writeVectorBinary : writeVectorAscii

    const vertex = new Vector3()
    const normal = new Vector3()
    const va = new Vector3()
    const vb = new Vector3()
    const vc = new Vector3()
    const cb = new Vector3()
    const ab = new Vector3()

    for (let i = 0; i < triangleCount; i++) {
        const triangleIndex = i * 3

        // Get triangle vertices
        let a, b, c
        if (indexAttribute) {
            a = indexAttribute.getX(triangleIndex)
            b = indexAttribute.getX(triangleIndex + 1)
            c = indexAttribute.getX(triangleIndex + 2)
        } else {
            a = triangleIndex
            b = triangleIndex + 1
            c = triangleIndex + 2
        }

        // STL facet normal must match the counter-clockwise winding, so derive it
        // from the triangle itself (averaged vertex normals can point the wrong way)
        va.fromBufferAttribute(positionAttribute, a)
        vb.fromBufferAttribute(positionAttribute, b)
        vc.fromBufferAttribute(positionAttribute, c)
        cb.subVectors(vc, vb)
        ab.subVectors(va, vb)
        normal.crossVectors(cb, ab).normalize()

        writeVector(dataView, normal, true)

        if (!binary) {
            dataView.data += 'outer loop\n'
        }

        // Write vertices
        vertex.fromBufferAttribute(positionAttribute, a)
        writeVector(dataView, vertex, false)

        vertex.fromBufferAttribute(positionAttribute, b)
        writeVector(dataView, vertex, false)

        vertex.fromBufferAttribute(positionAttribute, c)
        writeVector(dataView, vertex, false)

        if (binary) {
            dataView.offset += 2
        } else {
            dataView.data += 'endloop\nendfacet\n'
        }
    }

    if (!binary) {
        dataView.data += 'endsolid'
    }

    return binary ? dataView.data.buffer : dataView.data
}

export function fromGeometry(geometry, matrix, binary = true) {
    if (!geometry.isBufferGeometry) {
        throw new Error('Geometry must be a BufferGeometry')
    }

    // Clone geometry to avoid modifying original
    geometry = geometry.clone()

    if (matrix && matrix.isMatrix4) {
        geometry.applyMatrix4(matrix)
    }

    return geometryToData(geometry, binary)
}

export function fromMesh(mesh, binary) {
    mesh.updateMatrix()

    return fromGeometry(mesh.geometry, mesh.matrix, binary)
}
