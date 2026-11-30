import { plantCloisterGarden } from './cloister-garden'
import { buildCityHorizon } from './city-horizon'
import * as THREE from 'three'
import retableUrl from '../textures/berswordt.jpg'

type Finish = 'brick' | 'stone' | 'oak' | 'roof' | 'cobble' | 'plaster' | 'dark'
export type ConventBox = (material: Finish,x:number,y:number,z:number,length:number,height:number,width:number,wall?:boolean)=>THREE.Mesh
interface Wing {
  scene: THREE.Scene
  targets: THREE.Mesh[]
  materials: Record<Finish,THREE.Material>
  box: ConventBox
  piece: (geometry:THREE.BufferGeometry,material:Finish,x:number,y:number,z:number)=>THREE.Mesh
  paving: (x:number,z:number,length:number,width:number,height:number,material?:Finish)=>void
  arch: (x:number,z:number,base:number,half:number,spring:number,rise:number,thickness:number,material:Finish)=>void
}

// Coordinates across the nave are relative to the entrance axis.
export function buildConventWing({scene,targets,materials,box,piece,paving,arch}: Wing) {
  const floor = .84, upper = 3.90
  const mark = (mesh:THREE.Mesh,id:string) => {mesh.userData.exhibitId=id; targets.push(mesh)}
  const glass = new THREE.MeshStandardMaterial({color:0xb1b9ad,emissive:0x786747,emissiveIntensity:.45,roughness:.65})
  const brass = new THREE.MeshStandardMaterial({color:0xbc9857,metalness:.55,roughness:.42})
  paving(54.15,0,16,11.6,floor)
  for (const side of [-1,1]) {
    // Doorways in the south aisle lead to the cloister and stair.
    if (side<0) box('brick',54.15,2.24,-5.88,16.2,2.8,.42,true)
    else for (const [x,length] of [[47.0,1.7],[53.8,7.8],[60.85,2.7]]) box('brick',x,2.24,5.88,length,2.8,.42,true)
    box('plaster',54.15,7.0,side*5.88,16.3,1.4,.43)
    box('roof',54.15,8.16,side*3.04,16.7,.20,6.82).rotation.x=side*.43
    for (let bay=0;bay<5;bay++) {
      const x=47.45+bay*3.20
      box('brick',x,5.05,side*5.88,.46,2.98,.48)
      const pane=box('stone',x+1.6,4.87,side*5.88,2.75,3.03,.14)
      pane.material=glass
      box('stone',x+1.6,4.87,side*5.77,.09,3.03,.18)
      box('stone',x+1.6,4.74,side*5.77,2.75,.095,.18)
      const z=side*4.32
      piece(new THREE.CylinderGeometry(.17,.24,4.67,12),'brick',x,3.18,z)
      box('stone',x,1.06,z,.55,.44,.55,true)
      box('stone',x,5.43,z,.52,.2,.52)
      if(bay<4 && (side<0 || bay>0)) {
        const benchX=x+1.1
        box('oak',benchX,1.32,side*2.50,.43,.095,2.70,true)
        box('oak',benchX-.19,1.55,side*2.50,.08,.52,2.70)
        for(const offset of [-.98,.98]) box('oak',benchX,1.08,side*2.5+offset,.32,.47,.12)
      }
    }
  }
  const vault=new THREE.PlaneGeometry(16.2,11.7,32,28)
  const points=vault.getAttribute('position')
  for(let i=0;i<points.count;i++){
    const x=points.getX(i), z=points.getY(i)
    points.setXYZ(i,x,5.45+2.65*(1-Math.pow(Math.abs(z)/5.85,1.65))+.13*Math.sin((x+8.1)*Math.PI/3.2)**2,z)
  }
  vault.computeVertexNormals()
  piece(vault,'plaster',54.15,0,0)
  for(let i=0;i<5;i++) arch(47.45+3.2*i,0,floor,4.32,4.60,2.54,.13,'stone')
  box('brick',62.3,4.78,0,.45,7.88,12,true)
  box('stone',60.1,1.32,0,1.45,.96,3.0,true)
  box('plaster',60.1,1.85,0,1.65,.14,3.3)
  const map=new THREE.TextureLoader().load(retableUrl)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=8
  box('oak',60.84,3.38,0,.26,3.27,2.46,true)
  const image=new THREE.Mesh(new THREE.PlaneGeometry(2.17,3.0),new THREE.MeshStandardMaterial({map,roughness:.74}))
  image.rotation.y=-Math.PI/2
  image.position.set(60.69,3.38,13.5)
  scene.add(image)
  mark(image,'retable')
  for(const side of [-1,1]){
    box('stone',60.67,3.38,side*1.15,.10,3.21,.089).material=brass
    box('stone',60.65,3.38+side*1.55,0,.1,.08,2.32).material=brass
    piece(new THREE.LatheGeometry([[.14,0],[.14,.06],[.055,.12],[.04,.38],[.1,.42]].map(([x,y])=>new THREE.Vector2(x,y)),20),'stone',59.66,1.93,side*1.22).material=brass
    piece(new THREE.CylinderGeometry(.04,.05,.31,12),'plaster',59.66,2.49,side*1.22)
  }

  // Cloister with separate chapter room and upper writing chamber.
  paving(54.15,10.26,16,8.92,floor)
  box('brick',46.10,3.0,10.3,.35,4.4,9.0,true)
  box('brick',62.22,3.0,10.3,.35,4.4,9.0,true)
  box('brick',54.15,3.25,14.89,16.4,4.9,.4,true)
  for(const side of [-1,1]){
    // Keep the garden open to daylight and the writing chamber clear at eye height.
    if (side < 0) box('roof',50.43,6.70,7.23,9.0,.16,2.9).rotation.x=-.18
    for(const x of [47,50.3,53.6,56.9,60.2]){
      piece(new THREE.CylinderGeometry(.11,.17,3.41,12),'stone',x,2.54,(side<0 ? 8.17 : 14.51))
      box('stone',x,1.0,(side<0 ? 8.17 : 14.51),.41,.32,.41,true)
    }
  }
  box('brick',56.5,2.245,13.27,.34,2.81,3.0,true)
  const seat=box('oak',59.25,1.32,13.66,3.9,.96,.43,true)
  mark(seat,'chapter')
  // The women's receiving garden is enclosed, with its own threshold and notice.
  for (const [x,length] of [[47.32,2.1],[53.0,5.25]]) {
    box('brick',x,1.39,11.12,length,1.10,.28,true)
    box('stone',x,1.98,11.12,length+.05,.08,.32)
  }
  mark(box('oak',50.53,2.17,11.10,.44,.45,.13),'johannis')
  plantCloisterGarden(scene, box, 13.5)
  // 18 risers running east. The landing continues into a distinct furnished room.
  for(let i=0;i<18;i++){
    const x=49.18+i*.33, y=floor+(i+1)*.17
    paving(x,7.36,.33,1.92,y,'oak')
    if(i%3===0) box('oak',x,y+.48,8.32,.07,.96,.07,true)
  }
  box('oak',52,3.44,8.32,6.6,.09,.1).rotation.z=Math.atan2(.17,.33)
  paving(58.15,7.36,6.39,2.20,upper,'oak')
  paving(58.15,11.15,6.39,5.38,upper,'oak')
  for(const side of [-1,1]) {
    const wallZ = 10.03 + side * 3.87
    if (side < 0) box('brick',58.15,5.48,wallZ,6.55,3.16,.28,true)
    else {
      box('brick',58.15,4.42,wallZ,6.55,1.04,.34,true)
      box('brick',58.15,6.76,wallZ,6.55,.60,.34,true)
      for (const [x,w] of [[55.49,1.22],[58.15,1.80],[60.81,1.22]]) {
        box('brick',x,5.70,wallZ,w,1.53,.34,true)
      }
      for (const x of [56.68,59.62]) {
        box('stone',x,4.96,wallZ,1.32,.12,.52)
        box('stone',x,5.68,wallZ,.08,1.49,.18)
        box('stone',x,5.99,wallZ,1.22,.065,.18)
      }
    }
    box('roof',58.15,7.57,10.03+side*2.0,7,.17,4.57).rotation.x=side*.45
  }
  // The boarded ceiling closes the roof void at both gable ends.
  box('oak',58.16,7.07,10.03,6.73,.14,8.02)
  box('brick',54.87,6.65,7.47,.28,.84,2.76)
  box('brick',54.87,5.48,8.65,.28,3.16,.41,true)
  box('stone',54.87,6.23,7.34,.40,.19,2.14)
  // A deep east window lights the writing desk. The opening passes through the wall.
  for (const side of [-1,1]) box('brick',61.49,5.46,10.02+side*2.69,.30,3.12,2.46,true)
  box('brick',61.49,4.38,10.02,.30,.96,3.0,true)
  box('brick',61.49,6.59,10.02,.30,.86,3.0,true)
  box('stone',61.28,4.85,10.02,.45,.13,3.14)
  for(const offset of [-.63,.63]) box('stone',61.42,5.53,10.02+offset,.18,1.27,.09)
  for(let i=0;i<6;i++){
    const x=55.3+i*1.08
    box('oak',x,6.91,10.02,.14,.17,7.62)
    box('oak',x,3.68,10.02,.14,.21,7.63)
  }
  for(const z of [8.6,10,11.4,12.8,13.65]) box('oak',55.02,4.44,z,.08,1.08,.08,true)
  box('oak',55.02,4.96,11.14,.12,.10,5.16,true)
  box('plaster',54.86,5.46,11.45,.25,3.12,5.08,true)
  const desk=box('oak',59.6,4.82,11.95,1.15,.10,1.66,true)
  desk.rotation.z=.12
  mark(desk,'scriptorium')
  for(const x of [59.15,60.05]) for(const z of [11.27,12.63]) box('oak',x,4.36,z,.09,.92,.09)
  box('plaster',59.6,4.91,11.9,.62,.04,.42)
  // Shelved codices, a reading stool and a second writing place.
  for (const x of [55.34,57.4]) box('oak',x,4.94,13.43,.09,2.1,.42)
  for (let tier=0;tier<3;tier++) {
    const y=4.18+tier*.65
    box('oak',56.37,y,13.43,2.15,.085,.45)
    for (let i=0;i<8;i++) {
      const h=.29+.13*Math.abs(Math.sin(i*2+tier)), x=55.54+i*.19
      box(i%3?'dark':'oak',x,y+.05+h/2,13.39,.14,h,.30)
      box('plaster',x,y+.05+h,13.40,.11,.015,.25)
    }
  }
  box('oak',58.59,4.38,11.91,.54,.10,.55,true)
  for(const x of [58.39,58.79]) for(const z of [11.71,12.11]) box('oak',x,4.14,z,.07,.45,.07)
  const sunlight=new THREE.PointLight(0xffdec0,34,19)
  sunlight.position.set(58.8,5.4,13.5)
  scene.add(sunlight)
  buildCityHorizon(box)
}
