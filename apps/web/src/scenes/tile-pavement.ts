import * as THREE from 'three'

// Handmade fired-clay tiles with offset joints, chipped edges and uneven firing.
export function makeTilePavement() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  let seed = 737
  const noise = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  ctx.fillStyle = '#877762'
  ctx.fillRect(0, 0, 512, 512)
  const colors = ['#ad7256','#bc8665','#ab6851','#c29b78','#a97560','#b49678']
  for (let row = 0; row < 8; row++) for (let col = -1; col < 8; col++) {
    const x = col * 64 + (row % 2) * 32, y = row * 64
    ctx.fillStyle = colors[Math.floor(noise() * colors.length)]
    ctx.fillRect(x + 1, y + 1, 62, 62)
    ctx.fillStyle = '#ead2a84a'
    ctx.fillRect(x + 2, y + 2, 60, 1)
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = noise() > .5 ? '#4931261a' : '#eddbb31f'
      ctx.fillRect(x + 2 + noise() * 58, y + 2 + noise() * 58, 1 + noise() * 2, 1)
    }
  }
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return new THREE.MeshStandardMaterial({map, roughness: .89, bumpMap: map, bumpScale: .016})
}
