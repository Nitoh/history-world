import { buildMonastery } from './market-monastery'
import type { MarketCharacters } from '../rendering/fishmonger'
import * as THREE from 'three'
import limewash from '../textures/limewash.jpg'
import linen from '../textures/linen.jpg'
import brickColor from '../textures/market-brick-diff.webp'
import brickNormal from '../textures/market-brick-nor_gl.webp'
import pavingColor from '../textures/market-paving-diff.webp'
import pavingNormal from '../textures/market-paving-nor_gl.webp'
import timberColor from '../textures/wood.webp'
import timberNormal from '../textures/wood-normal.webp'
import { createMarketPeople } from './market-people'
import { addMorningSky } from '../history-renderer'
import { createBuildingRenderer } from '../rendering/buildings'

const stations = {
  cloth: { title: 'Tuch und Gewandhaus', text: 'Tuchplomben aus Lübecker Grabungen belegen den Handel mit Stoffen. Das Gewandhaus der Gewandschneider stand am Markt und wurde Teil des Rathauses.' },
  fish: { title: 'Fisch und Salz', text: 'Salz machte Fisch länger haltbar. Lübeck war in den Ostseehandel mit Fisch eingebunden. Die ausgestellten Fässer und Körbe veranschaulichen das, ihre genaue Anordnung ist frei ergänzt.' },
  clothier: { title: 'Tuchhändlerin am Stand', text: 'Ich zeige dir verschieden dichte Gewebe. Händler und Käufer konnten Herkunft und Herkunftssiegel eines Tuchs prüfen. Die Figur und ihre Worte sind für die Szene erfunden.' },
  fishmonger: { title: 'Fischverkäufer am Stand', text: 'Mit Salz hält der Fang länger. Über die Ostsee gelangte unter anderem gesalzener Hering nach Lübeck. Die Figur und ihre Worte sind für die Szene erfunden.' },
  weaver: { title: 'Kundin am Tuchstand', text: 'Ich nehme den Stoff zwischen die Finger. Für einen Mantel suche ich ein dichteres Gewebe. Frei gestaltete Marktszene.' },
  cook: { title: 'Käufer am Fischstand', text: 'Ich sehe nach dem Fang, bevor ich weiter zu den anderen Ständen gehe. Frei gestaltete Marktszene.' },
  potter: { title: 'Verkäufer von Tonware', text: 'Hier stehen Krüge und Schalen zur Auswahl. Figur und Warenangebot sind für diesen Rundgang gestaltet.' },
  'fruit-seller': { title: 'Obsthändlerin', text: 'Ich lege die Früchte so aus, dass meine Kundschaft sie sehen kann. Die Auslage ist eine szenische Ergänzung.' },
  porter: { title: 'Lastenträger auf dem Markt', text: 'Waren mussten zwischen Schiff, Speicher und Markt bewegt werden. Dieser Lastenträger ist eine erfundene Figur, die diese Arbeit veranschaulicht.' },
  monk: { title: 'Ordensbruder auf dem Markt', text: 'Der Ordensbruder ist eine erfundene Figur. Klöster und geistliche Gemeinschaften gehörten zum Stadtleben im mittelalterlichen Lübeck.' },
  shopper: { title: 'Käuferin aus der Stadt', text: 'Regionale Märkte verbanden Stadt und Umland. Die Käuferin und ihr Weg sind für die Szene erfunden.' },
  journeyman: { title: 'Handwerksgeselle', text: 'Handwerk prägte die mittelalterliche Stadt. Der Geselle und sein Weg dienen der Veranschaulichung.' },
  'town-gate': { title: 'Bewachtes Stadttor', text: 'Der Durchgang ist geschlossen. Später führt dieses Tor zu weiteren Schauplätzen. Das heutige Lübecker Burgtor entstand 1444 anstelle eines romanischen Tores. Dieser Rundbogenbau veranschaulicht den älteren Tortyp. Maße, Dach und Standort am Spielmarkt sind rekonstruiert.' },
  'gate-guard-left': { title: 'Ritter an der Torwache', text: 'Halt. Der Durchgang bleibt geschlossen. Auf dem Markt kannst du dich frei umsehen.' },
  'gate-guard-right': { title: 'Ritter an der Torwache', text: 'Jenseits des Tores liegt ein künftiger Schauplatz. Heute endet dein Rundgang auf dieser Seite der Mauer.' },
  cloister: { title: 'St. Katharinen und St. Johannis', text: 'St. Katharinen war ein Franziskanerkloster. In St. Johannis lebten nach der Trennung von 1245 Zisterzienserinnen. Der Rundgang rückt beide Orte näher zusammen. Treppe, Raumfolge und Personen sind für das Spiel gestaltet.' },
  guardian: { title: 'Franziskaner-Guardian', text: 'Ich trage die Verantwortung für unsere Brüder und teile die Aufgaben im Konvent ein. Tretet ruhig in die Kirche.' },
  sacristan: { title: 'Franziskaner-Sakristan', text: 'Ich bereite die Bücher, Leuchter und Gewänder für den Gottesdienst vor.' },
  abbess: { title: 'Äbtissin von St. Johannis', text: 'Ich leite den Konvent der Schwestern. Unser Haus ist St. Johannis. Der Garten gehört zu unserem eigenen Bereich.' },
  sister: { title: 'Schwester im Garten', text: 'Ich pflege die Kräuterbeete. Ein Teil der Ernte kommt in die Küche, anderes trocknen wir für den Winter.' },
  well: { title: 'Brunnen am Platz', text: 'Ein Brunnen veranschaulicht, wie Anwohner und Gewerbe Wasser schöpfen konnten. Seine genaue Lage ist eine freie Ergänzung dieser Szene.' },
  council: { title: 'Rathaus und St. Marien', text: 'Markt, Rathaus und St. Marien bildeten ein räumlich enges Zentrum von Handel, städtischer Herrschaft und Religion. Die Fassaden und Sichtachsen sind für diese Szene vereinfacht.' },
} as const

export { stations }

export function buildMarket(scene: THREE.Scene, anisotropy: number, redraw: () => void, characters: MarketCharacters, speaking: (id: string) => boolean) {
  const solids: THREE.Mesh[] = []
  const obstacles: THREE.Box3[] = []
  const block = new THREE.BoxGeometry()
  function texture(url: string, repeatX: number, repeatY: number, color: boolean) {
    const map = new THREE.TextureLoader().load(url, redraw)
    map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(repeatX, repeatY)
    map.anisotropy = anisotropy
    return map
  }
  const surface = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.87 })
  function material(color: number, colorUrl: string, normalUrl: string, x: number, y: number, relief: number) {
    const result = surface(color)
    result.map = texture(colorUrl, x, y, true)
    result.normalMap = texture(normalUrl, x, y, false)
    result.normalScale.setScalar(relief)
    return result
  }
  const brick = material(0xdcc1a9, brickColor, brickNormal, 2, 3, 0.74)
  const cobble = material(0xc6b7a2, pavingColor, pavingNormal, 19, 21, 0.8)
  // Break up the repeated paving with worn tracks and damp patches in world space.
  cobble.roughness = 0.84
  cobble.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 marketPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n marketPosition = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = `
      varying vec3 marketPosition;
      float groundHash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float groundNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(groundHash(i),groundHash(i+vec2(1,0)),f.x),
          mix(groundHash(i+vec2(0,1)),groundHash(i+vec2(1,1)),f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      vec2 ground = marketPosition.xz;
      float irregularity = groundNoise(ground*.8)*.72 + groundNoise(ground*3.0)*.28;
      float track = 1.0-smoothstep(.5,2.5,abs(ground.x-sin(ground.y*.24)*1.5));
      float damp = smoothstep(.56,.76,irregularity)*track*smoothstep(-.08,.0,marketPosition.y);
      diffuseColor.rgb *= mix(.76,1.16,groundNoise(ground*.32))*(1.0-.34*damp);
      roughnessFactor = mix(roughnessFactor,.24,damp);
    `)
  }
  const oak = material(0xc7a488, timberColor, timberNormal, 1, 1, 0.47)
  const plaster = surface(0xf1e5ce)
  plaster.map = texture(limewash, 1.4, 1.6, true)
  const dark = surface(0x392c21)
  const roof = material(0x945347, brickColor, brickNormal, 2.0, 2.2, 0.46)
  const copper = surface(0x436058)
  const stone = surface(0xb3a58e)
  const canvasCloth = [0x9b6549, 0xc0a77e, 0x677468].map(color => surface(color))
  const garments = [0x4d5148, 0x805149, 0x65644a, 0x9a8067].map(color => surface(color))

  const textile = texture(linen, 1, 1, true)
  for (const fabric of canvasCloth) fabric.map = textile
  const weave = texture(linen, 4, 6, true)
  for (const garment of garments) garment.map = weave
  for (const fabric of canvasCloth) fabric.side = THREE.DoubleSide

  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const object = new THREE.Mesh(geometry, material)
    object.position.set(x, y, z)
    object.castShadow = true
    object.receiveShadow = true
    scene.add(object)
    return object
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number,
    material: THREE.Material, collision = false, station?: keyof typeof stations) {
    const object = mesh(block, material, x, y, z)
    object.scale.set(w, h, d)
    if (collision) obstacles.push(new THREE.Box3().setFromObject(object))
    if (station) object.userData.exhibitId = station
    if (collision || station) solids.push(object)
    return object
  }


  scene.background = new THREE.Color(0xc4d4dc)
  scene.fog = new THREE.Fog(0xc4d4dc, 32, 65)
  const wellX = -6.8
  const wellZ = 16.5
  const groundPlan = new THREE.Shape([
    new THREE.Vector2(-21.5, -31.5), new THREE.Vector2(21.5, -31.5),
    new THREE.Vector2(21.5, 19.5), new THREE.Vector2(-21.5, 19.5),
  ])
  groundPlan.holes.push(new THREE.Path().absarc(wellX, -wellZ, 1.04, 0, Math.PI * 2, true))
  const groundMesh = new THREE.ShapeGeometry(groundPlan, 24)
  const groundPoints = groundMesh.getAttribute('position')
  const groundUV = groundMesh.getAttribute('uv')
  for (let i = 0; i < groundPoints.count; i++) {
    groundUV.setXY(i, (groundPoints.getX(i) + 21.5) / 43, (groundPoints.getY(i) + 31.5) / 51)
  }
  mesh(groundMesh, cobble, 0, 0, 0).rotation.x = -Math.PI / 2
  scene.add(new THREE.HemisphereLight(0xe7eff9, 0x978c7c, 1.10))
  const sun = new THREE.DirectionalLight(0xffe5bc, 2.32)
  sun.position.set(-21, 19, 14)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -33
  sun.shadow.camera.right = sun.shadow.camera.top = 33
  sun.shadow.camera.far = 75
  sun.shadow.normalBias = 0.018
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  sun.target.position.set(11, 0, 9)
  scene.add(sun, sun.target)
  const updateSky = addMorningSky(scene, sun.position)
  updateSky(0, new THREE.Vector3(0, 1.64, 12.6))

  const architecture = createBuildingRenderer({
    masonry: brick, plaster, timber: oak, stone, tile: roof, recess: dark,
  })
  function house(x: number, z: number, width: number, height: number, timberFrame: boolean, angle: number, variation: number) {
    const { object, collision } = architecture.house({ width, height, timberFrame, variation, loadingLoft: angle === 0 && x > 0 })
    // Deep loading lofts and projecting joists on the frontage behind the fish stall.
    if (angle === 0 && x > 0) {
      const sill = height * .46
      for (const side of [-1, 1]) {
        architecture.box(object, oak, side * width * .44, sill-.20, .21, .14, .34, .42, .02)
        architecture.box(object, oak, side * width * .34, height+.62, .125,
          .08, .96, .12, .01).rotation.z = side*.29
      }
      architecture.box(object, oak, 0, height+.98, .35, .14, .17, .95, .016)
      const pulley = new THREE.Mesh(new THREE.TorusGeometry(.115,.029,8,24),dark)
      pulley.position.set(0,height+.81,.72)
      object.add(pulley)
      architecture.box(object, dark, .108, height+.17,.72,.018,1.35,.018)
      architecture.box(object, stone, 0,sill,.18,width+.18,.17,.41,.028)
    }
    object.position.set(x, 0, z)
    object.rotation.y = angle
    scene.add(object)
    object.updateMatrixWorld(true)
    obstacles.push(new THREE.Box3().setFromObject(collision))
    solids.push(collision)
  }
  for (const [index, x] of [-14.3, -10.7, -7.15, 8.3, 12.2, 15.4].entries()) {
    house(x, -12 + (index % 2) * 0.38, 3.15, 4.8 + (index % 3) * 0.62, index % 2 === 0, 0, index)
  }
  for (const side of [-1, 1]) {
    for (let z = -11; z <= 24; z += 4.9) {
      if (Math.abs(z - (side < 0 ? 3.7 : 13.5)) < 0.1) continue
      house(side * 16.8, z, 4.3, 5.2 + (Math.round(z) % 3 + 2) * 0.24,
        z < 0 || z > 12, -side * Math.PI / 2, Math.round(z))
    }
  }

  // St. Marien silhouette behind the market frontage. Exterior detail is schematic.
  box(0, 4.4, -17.2, 11.0, 8.8, 4, brick)
  for (const x of [-2.15, 2.15]) {
    box(x, 7.55, -16.65, 2.85, 15.1, 2.95, brick)
    const spire = mesh(new THREE.ConeGeometry(2.05, 6.4, 4), copper, x, 18.05, -16.65)
    spire.rotation.y = Math.PI / 4
    architecture.opening(scene, { x, bottom: 11.75, z: -15.15, width: 0.48, height: 2.30, pointed: true })
    architecture.box(scene, stone, x, 14.97, -16.65, 2.99, 0.13, 3.09, 0.045)
  }
  box(0.4, 2.35, -10.5, 11.3, 4.7, 3.4, brick, true, 'council')
  for (const x of [-4.45, -2.15, 0.15, 2.45, 4.75]) {
    architecture.opening(scene, { x, bottom: 0.014, z: -8.75, width: 1.52, height: 2.04, pointed: true, door: true })
    architecture.opening(scene, { x, bottom: 2.73, z: -8.75, width: 0.64, height: 0.96, pointed: true })
    box(x, 5.29, -8.93, 1.1, 1.17, 0.28, brick)
  }

  // Masonry closes the perimeter behind the rows of houses.
  for (const x of [-19.1, 19.1]) {
    const side = Math.sign(x)
    const lane = side < 0 ? 3.7 : 13.5
    for (const [start,end] of [[-17.5,lane-2.5],[lane+2.5,28.5]]) {
      box(x,3.10,(start+end)/2,1.55,6.2,end-start,brick,true)
      box(x,6.21,(start+end)/2,1.72,.23,end-start,stone)
    }
    box(side * 26.5, -.10, lane, 10, .20, 5.8, cobble)
    for (const edge of [-1,1]) {
      for (let n=0;n<3;n++) house(side*(21.1+n*4.05),lane+edge*(2.62+n*.12),
        3.75,4.2+n*.37,true,edge>0?Math.PI:0,n+3)
    }
    if (side > 0) continue
    house(side*32.7,lane+.7,6.4,5,true,-side*Math.PI/2,5)
    // Timber works at the mouth leave a view along the lane while blocking travel.
    obstacles.push(new THREE.Box3(new THREE.Vector3(side*16.65-.08,0,lane-2.53),
      new THREE.Vector3(side*16.65+.08,1.08,lane+2.53)))
    for (const offset of [-2.35,0,2.35]) box(side*16.65,.57,lane+offset,.14,1.14,.14,oak)
    for (const y of [.39,.85]) box(side*16.65,y,lane,.12,.12,4.85,oak)

  }
  box(0, 2.96, -16.85, 38.4, 5.9, 1.1, brick, true)
  box(0, 5.94, -16.85, 38.55, 0.22, 1.28, stone)
  const gateZ = 27
  for (const side of [-1, 1]) {
    box(side * 12.3, 3.15, gateZ, 13.6, 6.3, 1.74, brick, true)
    box(side * 12.3, 6.34, gateZ, 13.8, 0.25, 1.9, stone)
    for (let x = 7.4; x < 19; x += 2.2) box(side * x, 6.83, gateZ, 1.14, 0.79, 1.62, brick)
  }
  const innerGate = 2.48
  const spring = 2.82
  const front = gateZ - 1.82
  const gatehouse = new THREE.Shape()
  gatehouse.moveTo(-5.65,0)
  gatehouse.lineTo(-innerGate,0)
  gatehouse.lineTo(-innerGate,spring)
  gatehouse.absarc(0,spring,innerGate,Math.PI,0,true)
  gatehouse.lineTo(innerGate,0)
  gatehouse.lineTo(5.65,0)
  gatehouse.lineTo(5.65,8.25)
  gatehouse.lineTo(-5.65,8.25)
  gatehouse.closePath()
  mesh(new THREE.ExtrudeGeometry(gatehouse,{depth:4.1,bevelEnabled:false}),brick,0,0,front)
  for (const side of [-1,1]) {
    obstacles.push(new THREE.Box3(new THREE.Vector3(side*4.05-1.58,0,front),
      new THREE.Vector3(side*4.05+1.58,8.25,front+4.1)))
    box(side*2.65,spring/2,front-.075,.32,spring,.16,brick)
  }
  for (let i=0;i<31;i++) {
    const a=i*Math.PI/31+.007,b=(i+1)*Math.PI/31-.007
    const wedge=new THREE.Shape()
    wedge.absarc(0,0,innerGate+.32,a,b,false)
    wedge.absarc(0,0,innerGate,b,a,true)
    wedge.closePath()
    mesh(new THREE.ExtrudeGeometry(wedge,{depth:.16,bevelEnabled:false}),brick,0,spring,front-.14)
  }
  for (const x of [-4.2,-2.1,0,2.1,4.2]) {
    box(x,6.7,front-.035,.23,1.08,.08,dark)
    box(x,6.13,front-.09,.38,.09,.20,stone)
  }
  for (const y of [5.74,7.92,8.22]) box(0,y,gateZ+.22,11.65,.14,4.45,brick)
  const gable=new THREE.Shape()
  gable.moveTo(-2.36,0); gable.lineTo(0,3.32); gable.lineTo(2.36,0); gable.closePath()
  const ridge=mesh(new THREE.ExtrudeGeometry(gable,{depth:11.72,bevelEnabled:false}),roof,-5.86,8.30,gateZ+.22)
  ridge.rotation.y=Math.PI/2
  const leaf = new THREE.Shape()
  leaf.moveTo(-innerGate,0); leaf.lineTo(innerGate,0); leaf.lineTo(innerGate,spring)
  leaf.absarc(0,spring,innerGate,0,Math.PI,false); leaf.closePath()
  mesh(new THREE.ExtrudeGeometry(leaf,{depth:.22,bevelEnabled:false}),oak,0,0,gateZ-.42)
  // The threshold stays closed until a destination is connected.
  const gateCollision = new THREE.Mesh(block, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))
  gateCollision.position.set(0, 1.59, gateZ - 0.46)
  gateCollision.scale.set(innerGate * 2, 3.18, 0.22)
  gateCollision.userData.exhibitId = 'town-gate'
  scene.add(gateCollision)
  obstacles.push(new THREE.Box3().setFromObject(gateCollision))
  solids.push(gateCollision)
  for (let i=-7;i<=7;i++) {
    const x=i*.32
    const h=spring+Math.sqrt(innerGate**2-x*x)
    box(x,h/2,gateZ-.435,.018,h,.026,dark)
  }
  for(const side of [-1,1]) for(const y of [.64,2.18,3.22]) {
    box(side*1.41,y,gateZ-.48,1.83,.11,.085,dark)
    for(const x of [.67,1.24,1.94]) mesh(new THREE.SphereGeometry(.046,8,6),dark,side*x,y,gateZ-.54)
  }

  const caskGeometry = new THREE.LatheGeometry([
    [0.27, 0], [0.31, 0.055], [0.35, 0.31], [0.35, 0.44], [0.28, 0.70],
  ].map(([radius, y]) => new THREE.Vector2(radius, y)), 20)
  function barrel(x: number, z: number) {
    mesh(caskGeometry, oak, x, 0, z)
    for (const y of [0.135, 0.55]) mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.043, 20, 1, true), dark, x, y, z)
    mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.035, 20), oak, x, 0.681, z)
  }

  const pottery = surface(0xa56443)
  const jug = new THREE.LatheGeometry([[0,0],[0.085,0],[0.13,0.10],[0.12,0.19],[0.067,0.245],
    [0.071,0.29],[0.061,0.29],[0.059,0.25]].map(([r,y]) => new THREE.Vector2(r,y)), 24)
  const handle = new THREE.TorusGeometry(0.064, 0.013, 8, 18)
  const apple = new THREE.LatheGeometry([[0,.044],[.012,.052],[.03,.064],[.05,.061],
    [.065,.045],[.071,.02],[.069,-.003],[.059,-.031],[.042,-.052],[.024,-.057],[0,-.048]]
    .reverse().map(([r,y]) => new THREE.Vector2(r,y)), 40)
  const skin = apple.getAttribute('position')
  for (let i = 0; i < skin.count; i++) {
    const a = Math.atan2(skin.getX(i), skin.getZ(i))
    const lobe = 1 + .042 * Math.cos(5*a) + .024 * Math.sin(2*a)
    skin.setXYZ(i, skin.getX(i)*lobe, skin.getY(i) + .003*Math.cos(5*a), skin.getZ(i)*lobe)
  }
  apple.computeVertexNormals()
  const peel = document.createElement('canvas')
  peel.width = 512
  peel.height = 256
  const ctx = peel.getContext('2d')!
  const pigment = ctx.createImageData(512,256)
  let seed = 928
  for (let y=0; y<256; y++) for (let x=0; x<512; x++) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    const angle = x*Math.PI/256
    const blush = .5+.25*Math.cos(angle)+.18*Math.sin(9*angle+Math.sin(y/70))+.07*Math.cos(31*angle+y/95)
    const fleck = seed%83===0 ? 44 : seed%11-5
    pigment.data.set([128+51*blush+fleck,126-96*blush+fleck,41-22*blush+fleck,255],(y*512+x)*4)
  }
  ctx.putImageData(pigment,0,0)
  const peelMap = new THREE.CanvasTexture(peel)
  peelMap.colorSpace = THREE.SRGBColorSpace
  const fruit = [0xffedcc,0xe4db98,0xe2ab8f].map(color => new THREE.MeshStandardMaterial({color,map:peelMap,roughness:.49}))
  const stem = new THREE.CylinderGeometry(.003,.004,.034,6)
  const fishBody = new THREE.SphereGeometry(1,32,18)
  const fishVertices = fishBody.getAttribute('position')
  const colors=[]
  for(let i=0;i<fishVertices.count;i++) {
    const u=fishVertices.getX(i), v=fishVertices.getY(i), w=fishVertices.getZ(i)
    const girth=.72+.28*u
    fishVertices.setXYZ(i,u*.21,v*.052*girth,w*.090*girth+.012*Math.sin(3*u))
    const tint=new THREE.Color(0xc6bfa7).lerp(new THREE.Color(0x384d4c),Math.max(0,w)*.9)
    colors.push(tint.r,tint.g,tint.b)
  }
  fishBody.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  fishBody.computeVertexNormals()
  const scales=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.31})
  const tailOutline=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(-.107,.073),
    new THREE.Vector2(-.077,.003),new THREE.Vector2(-.105,-.067)])
  const tailFin=new THREE.ShapeGeometry(tailOutline)
  tailFin.rotateX(-Math.PI/2)
  const fin=surface(0x696b52)
  fin.side=THREE.DoubleSide
  const fishEye=new THREE.SphereGeometry(.011,10,8)
  function layFish(x:number,z:number,n:number) {
    const catchItem=new THREE.Group()
    const body=new THREE.Mesh(fishBody,scales)
    const tail=new THREE.Mesh(tailFin,fin)
    tail.position.x=-.18
    const eye=new THREE.Mesh(fishEye,dark)
    eye.position.set(.133,.03,-.017)
    catchItem.add(body,tail,eye)
    catchItem.position.set(x,.944,z)
    catchItem.rotation.y=Math.sin(n*2.2)*.63+(n%3===0?Math.PI:0)
    catchItem.scale.setScalar(.75+.28*(.5+.5*Math.cos(n*3.9)))
    scene.add(catchItem)
  }
  function stall(x: number, z: number, index: number, station?: keyof typeof stations) {
    box(x, 0.83, z, 2.65, 0.13, 1.12, oak, true, station)
    for (const dx of [-1.25, 1.25]) for (const dz of [-0.63, 0.63]) {
      box(x + dx, 1.10, z + dz, 0.095, 2.2 + (dz < 0 ? 0.26 : 0), 0.095, oak)
    }
    for (let strip = 0; strip < 7; strip++) {
      const fabric = canvasCloth[(index + (strip % 2)) % 3]
      const cloth = new THREE.PlaneGeometry(0.43, 1.78, 5, 14)
      const vertices = cloth.getAttribute('position')
      for (let v = 0; v < vertices.count; v++) {
        const across = vertices.getX(v)
        const along = 0.5 - vertices.getY(v) / 1.78
        const sag = 0.16 * Math.sin(Math.PI * along)
        const fringe = Math.max(0, along - 0.90) * (1.5 + 0.32 * Math.cos(across * 15))
        vertices.setXYZ(v, across, 0.18 - along * 0.34 - sag - fringe,
          -0.81 + Math.min(along, 0.90) * 1.80)
      }
      cloth.computeVertexNormals()
      mesh(cloth, fabric, x - 1.29 + strip * 0.43, 2.40, z)
    }
    for (let item = 0; item < 5; item++) {
      if (station === 'fish') {
        layFish(x-.98+item*.47,z-.17+.07*Math.sin(item),item)
        if(item!==2) layFish(x-.87+item*.43,z+.15,item+5)
      } else if (!station && x > 0) {
        for (let row = 0; row < 2; row++) {
          const px = x - 0.94 + item * 0.43 + row * 0.08
          const pz = z - 0.20 + row * 0.40
          const width=.77+.14*((item+row)%4), height=.74+.17*((2*item+row)%4)
          mesh(jug,pottery,px,.90,pz).scale.set(width,height,width)
          mesh(handle,pottery,px+.109*width,.90+.19*height,pz).scale.set(width,height,width)
        }
      } else if (!station) {
        for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) {
          const n = item*6+row*2+col
          const px = x-1.07+item*.43+col*.145+.067*Math.sin(n*13)
          const pz = z-.19+row*.169+.057*Math.cos(n*7)
          const size = .84+.21*(.5+.5*Math.sin(n*3.4))
          const base = .9+.057*size
          const body = mesh(apple, fruit[n%3], px, base, pz)
          body.rotation.set(.14*Math.sin(n), n*2.4, .13*Math.cos(n))
          body.scale.setScalar(size)
          mesh(stem,dark,px+.004,base+.06*size,pz).rotation.z = -.23

        }
      } else {
        const px=x-.99+item*.48
        if(item<2) {
          for(let layer=0;layer<2+item;layer++)
            box(px,.93+layer*.057,z, .40-layer*.019,.054,.49,garments[(item+layer)%4]).rotation.y=.07*(layer-1)
        } else {
          const bolt=mesh(new THREE.CylinderGeometry(.093,.091,.54,32),garments[item%4],px,.99,z)
          bolt.rotation.x=Math.PI/2
          mesh(new THREE.CylinderGeometry(.031,.031,.575,20),oak,px,.99,z).rotation.x=Math.PI/2
          if(item===4) {
            const swatch=new THREE.PlaneGeometry(.38,.82,12,20)
            const points=swatch.getAttribute('position')
            for(let k=0;k<points.count;k++) {
              const u=points.getX(k), t=.41-points.getY(k)
              points.setXYZ(k,u,.918-Math.max(0,t-.42)*.91+.012*Math.cos(u*30),
                .14+Math.min(t,.42)+.035*Math.sin(Math.max(0,t-.42)*9))
            }
            swatch.computeVertexNormals()
            mesh(swatch,garments[2],px,0,z)
          }
        }
      }
    }
    if (!station && x < 0) {
      for (const dz of [-.37,.37]) box(x,.954,z+dz,2.59,.105,.035,oak)
      for (const dx of [-1.27,0,1.27]) box(x+dx,.953,z,.035,.105,.75,oak)
    }
    barrel(x - 1.72, z - 0.52)
  }
  stall(-4.65, 5.8, 0, 'cloth')
  stall(4.85, 5.55, 2, 'fish')
  stall(-6.15, -1.2, 1)
  stall(6.22, -1.1, 0)
  barrel(8, 5.35)
  barrel(8.65, 5.45)

  const wicker = material(0xb18a59, linen, timberNormal, 3, 2, 0.18)
  const clay = pottery.clone()
  clay.roughness = 0.66
  const hoops = surface(0x836241)
  const basketBody = new THREE.LatheGeometry([[0,0],[.27,0],[.31,.045],[.38,.24],
    [.385,.29],[.35,.29],[.32,.22],[.25,.045],[0,.034]]
    .map(([radius,height])=>new THREE.Vector2(radius,height)),32)
  const basketRim = new THREE.TorusGeometry(.37,.022,8,36)
  function basket(x:number,y:number,z:number, scale:number) {
    mesh(basketBody,wicker,x,y,z).scale.setScalar(scale)
    const rim=mesh(basketRim,hoops,x,y+.286*scale,z)
    rim.scale.setScalar(scale)
    rim.rotation.x=Math.PI/2
  }
  function crate(x:number,z:number, rotation:number) {
    const crate = new THREE.Group()
    crate.position.set(x,0,z)
    crate.rotation.y=rotation
    scene.add(crate)
    const board = (x:number,y:number,z:number,w:number,h:number,d:number) => {
      const part=new THREE.Mesh(block,oak)
      part.position.set(x,y,z)
      part.scale.set(w,h,d)
      part.castShadow=part.receiveShadow=true
      crate.add(part)
    }
    board(0,.055,0,.65,.075,.50)
    for (const side of [-1,1]) for (const y of [.12,.23,.34]) {
      board(side*.31,y,0,.045,.088,.51)
      board(0,y,side*.25,.64,.088,.045)
    }
    crate.updateMatrixWorld(true)
    obstacles.push(new THREE.Box3().setFromObject(crate))
  }
  for (const [x,z,angle] of [[-6.32,5.46,.36],[6.57,5.73,-.29],[7.98,-1.13,.26],[-16.05,7.1,-.11],[15.55,10.3,.8]]) crate(x,z,angle)
  basket(-5.17,0,6.48,.7)
  basket(-6.68,0,-.47,.82)
  basket(3.93,0,6.15,.8)
  basket(-21.1,0,5.42,1.1)
  basket(22.1,0,11.84,.94)
  for (const [x,z] of [[7.15,-.77],[7.42,-.92],[7.62,-.60]]) {
    mesh(jug,clay,x,0,z).scale.setScalar(1.55)
    mesh(handle,clay,x+.169,.294,z).scale.setScalar(1.55)
  }

  // The wider gate approach doubles as a yard with a well and handcart.
  const shaft = new THREE.CylinderGeometry(1.035, 1.035, 2.0, 48, 6, true)
  const shaftMaterial = brick.clone()
  shaftMaterial.side = THREE.BackSide
  mesh(shaft, shaftMaterial, wellX, -.90, wellZ)
  const water = new THREE.MeshStandardMaterial({ color: 0x4a6255, roughness: .22, metalness: .28 })
  const pool = mesh(new THREE.CircleGeometry(1.031, 48), water, wellX, -1.74, wellZ)
  pool.rotation.x = -Math.PI / 2
  for (let i = 0; i < 5; i++) {
    const seam = mesh(new THREE.TorusGeometry(1.03, .014, 4, 48), stone, wellX, -.22 - i * .31, wellZ)
    seam.rotation.x = Math.PI / 2
  }
  const ring = new THREE.LatheGeometry([
    [1.20, 0], [1.25, 0.11], [1.25, 0.62], [1.31, 0.70], [1.31, 0.80], [1.035, 0.80], [1.035, 0.02],
  ].map(([radius, height]) => new THREE.Vector2(radius, height)), 30)
  mesh(ring, brick, wellX, 0, wellZ)
  box(wellX, 0.42, wellZ, 2.27, 0.82, 2.27, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), true, 'well')
  for (const dx of [-1.17, 1.17]) box(wellX + dx, 1.13, wellZ, 0.13, 2.26, 0.13, oak)
  box(wellX, 2.16, wellZ, 2.60, 0.17, 0.18, oak)
  const winch = mesh(new THREE.CylinderGeometry(.1, .1, 2.45, 20), oak, wellX, 1.75, wellZ)
  winch.rotation.z = Math.PI / 2
  const crank = mesh(new THREE.TorusGeometry(.25, .029, 10, 28), dark, wellX + 1.25, 1.75, wellZ)
  crank.rotation.y = Math.PI / 2
  box(wellX + 1.36, 1.99, wellZ, .23, .06, .06, oak)
  box(wellX, 1.29, wellZ, 0.016, 0.88, 0.016, dark)
  mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.24, 14, 1, true), oak, wellX, 0.93, wellZ)
  const cartX = 8.5
  const cartZ = 17.3
  box(cartX, 0.65, cartZ, 1.48, 0.18, 2.5, oak, true)
  for (const dx of [-0.72, 0.72]) {
    box(cartX + dx, 0.90, cartZ, 0.08, 0.46, 2.5, oak)
    const wheel = mesh(new THREE.TorusGeometry(0.53, 0.065, 10, 28), oak, cartX + dx * 1.22, 0.59, cartZ)
    wheel.rotation.y = Math.PI / 2
    for (let index = 0; index < 4; index++) {
      box(cartX + dx * 1.22, 0.59, cartZ, 0.065, 1.0, 0.055, oak).rotation.x = index * Math.PI / 4
    }
    box(cartX + dx * 0.85, 0.59, cartZ + 1.92, 0.093, 0.12, 1.45, oak).rotation.x = -0.16
  }
  for (const [x, z] of [[8.8, 20.1], [9.48, 20.1], [-13.9, 8.5], [13.8, -5.4]]) barrel(x, z)

  const walks = buildMonastery(scene, solids, obstacles, { brick, stone, oak, roof, cobble, plaster, dark })
  const tick = createMarketPeople(scene, solids, obstacles, characters, speaking)

  return {
    solids, obstacles,
    surfaces: [{ x: 0, z: 5.5, width: 38.9, depth: 47.2, height: 0 }, ...walks],
    exhibits: {} as Record<string, THREE.Vector3>,
    displayBook() {},
    tick(delta: number, viewer: THREE.Vector3) { updateSky(delta, viewer); tick(delta, viewer) },
  }
}
