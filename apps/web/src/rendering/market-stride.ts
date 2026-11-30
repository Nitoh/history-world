import * as THREE from 'three'

// Transfer local rotation deltas through world bind space. Each target keeps
// its own rest translations, segment lengths, skin weights and clothing.
export function marketStride(source: THREE.Object3D, clip: THREE.AnimationClip, target: THREE.Object3D, elder: boolean) {
  source.updateMatrixWorld(true)
  target.updateMatrixWorld(true)
  const tracks: THREE.KeyframeTrack[] = []
  const parts = [
    ['Arm','Arm','upper_arm'], ['ForeArm','ForeArm','forearm'],
    ['UpLeg','UpLeg','thigh'], ['Leg','Leg','shin'], ['Foot','Foot','foot'],
    ['Shoulder','Shoulder','shoulder'],
  ]
  for (const [part, modern, old] of parts) for (const side of ['L','R']) {
    const name = (side === 'L' ? 'Left' : 'Right') + part
    const from = source.getObjectByName(name)
    const to = target.getObjectByName(elder ? old + side : modern + '_' + side)
    const track = clip.tracks.find(t => t.name === name + '.quaternion')
    if (!from || !to || !track) continue
    const basis = to.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(from.getWorldQuaternion(new THREE.Quaternion()))
    const inverseBasis = basis.clone().invert()
    // Remove the clip's mean pose. The two artists used different arm
    // elevations in bind pose; copying that offset lifts the elbows.
    const first = new THREE.Quaternion().fromArray(track.values)
    const mean = new THREE.Vector4(0,0,0,0)
    const key = new THREE.Quaternion()
    for (let i=0;i<track.values.length;i+=4) {
      key.fromArray(track.values,i)
      const sign = first.dot(key) < 0 ? -1 : 1
      mean.x += sign*key.x
      mean.y += sign*key.y
      mean.z += sign*key.z
      mean.w += sign*key.w
    }
    const bindInverse = new THREE.Quaternion(mean.x,mean.y,mean.z,mean.w).normalize().invert()
    const q = new THREE.Quaternion()
    const values = new Float32Array(track.values.length)
    for (let i = 0; i < values.length; i += 4) {
      q.fromArray(track.values,i).premultiply(bindInverse).premultiply(basis).multiply(inverseBasis).premultiply(to.quaternion).normalize().toArray(values,i)
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(to.name + '.quaternion',track.times,values))
  }
  const mixer = new THREE.AnimationMixer(target)
  mixer.clipAction(new THREE.AnimationClip('market-stride',clip.duration,tracks)).play()
  const joints = tracks.map(track => {
    const bone = target.getObjectByName(track.name.split('.')[0])!
    return {bone, idle:new THREE.Quaternion(), inverseBind:bone.quaternion.clone().invert()}
  })
  const delta = new THREE.Quaternion()
  const blended = new THREE.Quaternion()
  return (dt: number, weight: number) => {
    if (weight < .001) return
    for (const {bone,idle} of joints) idle.copy(bone.quaternion)
    mixer.update(dt)
    for (const {bone,idle,inverseBind} of joints) {
      delta.copy(inverseBind).multiply(bone.quaternion)
      blended.identity().slerp(delta,weight)
      bone.quaternion.copy(idle).multiply(blended)
    }
  }
}
