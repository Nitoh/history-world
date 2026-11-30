import * as THREE from 'three'

export function conventMotion(model: THREE.Object3D, older: boolean, other: boolean, id: string, speaking: () => boolean) {
  const activeJoints = new Map<THREE.Object3D, THREE.Quaternion>()
  const joint = (name: string, axis = new THREE.Vector3(1, 0, 0)) => {
    const bone = model.getObjectByName(name)
    const rest = bone?.quaternion.clone()
    if (!bone || !rest) return () => {}
    axis.applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert())
    activeJoints.set(bone, rest)
    const rotation = new THREE.Quaternion()
    return (angle: number) => bone.quaternion.multiply(rotation.setFromAxisAngle(axis, angle))
  }
  const left = joint(older ? 'thighL' : 'UpLeg_L')
  const right = joint(older ? 'thighR' : 'UpLeg_R')
  const kneeLeft = joint(older ? 'shinL' : 'Leg_L')
  const kneeRight = joint(older ? 'shinR' : 'Leg_R')
  const armLeft = joint(older ? 'upper_armL' : 'Arm_L', new THREE.Vector3(0, 0, 1))
  const armRight = joint(older ? 'upper_armR' : 'Arm_R', new THREE.Vector3(0, 0, 1))
  const nod = joint(older ? 'head' : 'Head')
  const forearmLeft = joint(older ? 'forearmL' : 'ForeArm_L')
  const forearmRight = joint(older ? 'forearmR' : 'ForeArm_R')
  const lean = joint(older ? 'chest' : 'Spine1')
  const swingLeft = joint(older ? 'upper_armL' : 'Arm_L')
  const swingRight = joint(older ? 'upper_armR' : 'Arm_R')
  const hips = joint(older ? 'hips' : 'Hips', new THREE.Vector3(0, 0, 1))
  const lookTowards = joint(older ? 'neck' : 'Neck', new THREE.Vector3(0, 1, 0))
  const ankleLeft = joint(older ? 'footL' : 'Foot_L')
  const ankleRight = joint(older ? 'footR' : 'Foot_R')
  const turn = joint(older ? 'chest' : 'Spine1', new THREE.Vector3(0, 1, 0))
  const palm = joint(older ? 'handR' : 'Hand_R', new THREE.Vector3(0, 0, 1))
  const shoulderLeft = joint(older ? 'shoulderL' : 'Shoulder_L', new THREE.Vector3(0,1,0))
  const shoulderRight = joint(older ? 'shoulderR' : 'Shoulder_R', new THREE.Vector3(0,1,0))
  const restsHand = ['monk','guardian','abbess','clothier'].includes(id)
  const rhythm = id === 'guardian' ? .68 : id === 'sacristan' ? 1.17 : older ? .83 : 1
  const fingers = ['L','R'].flatMap(side =>
    ['index','middle','ring','pinky'].flatMap((digit,index) =>
      ['01','02'].map(segment => ({
        curl: joint('f_' + digit + segment + side, new THREE.Vector3(side === 'L' ? 1 : -1, 0, .22)),
        resting: .13 + index * .06 + (segment === '02' ? .07 : 0),
      }))))
  const listening = id === 'guardian' || id === 'abbess'
  let gait = id.length * .76
  let attention = 0
  let conversation = 0
  const pose = (phase: number, walking: number, close: boolean, delta: number) => {
    for (const [bone, rest] of activeJoints) bone.quaternion.copy(rest)
    gait += delta * 6.65
    attention = THREE.MathUtils.damp(attention, Number(close), 5, delta)
    conversation = THREE.MathUtils.damp(conversation, Number(speaking()), 4, delta)
    const stride = Math.sin(gait) * walking * (older ? .33 : .38)
    const sway = Math.cos(gait) * walking
    const breathe = Math.sin(phase * .55 * rhythm)
    const gesture = conversation * (.55 + .45 * Math.sin(phase * 1.35))
    left(stride)
    right(-stride)
    kneeLeft(Math.max(0, stride) * 1.4)
    kneeRight(Math.max(0, -stride) * 1.4)
    const resting = (1 - walking) * (1 - conversation)
    shoulderLeft(.08 * breathe - stride * .27)
    shoulderRight(-.06 * breathe + stride * .23)
    swingLeft(-resting * (restsHand ? .38 : .16) -stride * .95 - .13 * breathe - gesture * .33)
    swingRight(stride * .93 + .11 * breathe - gesture * .47)
    armLeft((older ? -.18 : -.57) - sway * .07 - gesture * .08)
    armRight((older ? .18 : .57) - sway * .07 + gesture * .16)
    forearmLeft(-resting * (restsHand ? .70 : .19) - .22 - .13 * breathe - Math.max(0, stride) * .35 - gesture * .24)
    forearmRight(-resting * (id === 'sister' ? .63 : .18) - .28 + .16 * breathe + Math.min(0, stride) * .38 - gesture * .44)
    ankleLeft(-.45 * stride - .19 * Math.max(0, Math.sin(gait + .8)) * walking)
    ankleRight(.45 * stride - .19 * Math.max(0, -Math.sin(gait + .8)) * walking)
    turn(-stride * .34 + breathe * .04 + gesture * .11)
    palm(.08 * breathe + gesture * (listening ? .19 : .38))
    for (const finger of fingers) finger.curl(finger.resting * (1 - gesture * .68) + .025 * breathe)
    hips(sway * .046 + breathe * .014)
    lean((other ? .046 : -.02) + breathe * .024 + stride * .1)
    nod(.045 - attention * .09 + breathe * .025 + gesture * .065)
    lookTowards(Math.sin(phase * .7) * (.085 - attention * .065))
    return Math.abs(Math.sin(gait)) * walking * .021
  }
  pose(0, 0, false, 0)
  return pose
}
