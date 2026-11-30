import * as THREE from 'three'
import type { ConventBox } from './convent-wing'

// Raised herb beds flank the path from the reception gate. All geometry is original.
export function plantCloisterGarden(scene: THREE.Scene, box: ConventBox, originZ: number) {
  const leaf = new THREE.PlaneGeometry(2, 2, 4, 8)
  const vertices = leaf.getAttribute('position')
  for (let i=0;i<vertices.count;i++) {
    const t = (vertices.getY(i)+1)/2, u = vertices.getX(i)
    const edge = .06 + .94*Math.sin(Math.PI*t)**.86
    vertices.setXYZ(i,u*edge,2*t-1,.42*t*t + .16*Math.abs(u)*edge)
  }
  leaf.computeVertexNormals()
  const beds = [[47.65, 12.95], [53.45, 12.95]]
  const rows = 4, columns = 9, leaves = 7
  const foliage = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({roughness: .83, side: THREE.DoubleSide}),
    beds.length * rows * columns * leaves)
  const placement = new THREE.Object3D()
  let index = 0
  for (const [cx, cz] of beds) {
    box('dark', cx, 1.01, cz, 2.45, .34, 1.52, true)
    for (const side of [-1, 1]) {
      box('brick', cx, 1.05, cz + side * .81, 2.70, .42, .12)
      box('brick', cx + side * 1.29, 1.05, cz, .12, .42, 1.51)
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
      const x = cx + (c - 4) * .265, z = originZ + cz + (r - 1.5) * .34
      for (let i = 0; i < leaves; i++) {
        const a = i * 2.4 + c + r, height = .12 + .055 * Math.cos(c * r + i)
        placement.position.set(x + Math.sin(a) * .065, 1.20 + height * .60, z + Math.cos(a) * .065)
        placement.rotation.set(0, a, .65 + .22 * Math.sin(c + i), 'YXZ')
        placement.scale.set(.034 + .012 * Math.cos(r), height, .028)
        placement.updateMatrix()
        foliage.setMatrixAt(index, placement.matrix)
        foliage.setColorAt(index++, new THREE.Color().setHSL(.19 + .025 * Math.sin(c + r), .48 + .045 * r, .12 + .018 * i))
      }
    }
  }
  foliage.castShadow = foliage.receiveShadow = true
  scene.add(foliage)
}
