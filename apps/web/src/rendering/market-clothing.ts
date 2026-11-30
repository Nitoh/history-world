import * as THREE from 'three'
import linenUrl from '../textures/linen.jpg'

export function makeGarmentFinish() {
  const linen = new THREE.TextureLoader().load(linenUrl)
  linen.wrapS = linen.wrapT = THREE.RepeatWrapping
  linen.anisotropy = 8
  return (material: THREE.MeshStandardMaterial) => {
    material.onBeforeCompile = shader => {
      shader.uniforms.garmentLinen = {value: linen}
      shader.vertexShader = 'attribute vec3 garmentRest; varying vec3 fabricPoint;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n fabricPoint=garmentRest;')
      shader.fragmentShader = 'uniform sampler2D garmentLinen; varying vec3 fabricPoint;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          vec2 clothUV = vec2(fabricPoint.x + .64*fabricPoint.z, fabricPoint.y);
          float cloth = texture2D(garmentLinen,clothUV*3.4).r;
          float waist = 1.0-smoothstep(.011,.022,abs(fabricPoint.y-.975));
          float hem = 1.0-smoothstep(.008,.015,abs(fabricPoint.y-.16));
          float sleeve = smoothstep(.18,.28,abs(fabricPoint.x));
          diffuseColor.rgb *= (.69+.53*cloth) * (1.-.38*waist*(1.-sleeve)-.17*hem);
        `)
    }
  }
}
