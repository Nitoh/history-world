import type { ConventBox } from './convent-wing'

export function buildCityHorizon(box: ConventBox) {
  // Ground and overlapping roof lines maintain the urban horizon from the gallery.
  box('cobble',48,-.45,1,80,.45,74)
  for(const side of [-1,1]) for(let row=0;row<2;row++) for(let i=0;i<9;i++){
    const x=21+i*5.4+row*1.7, z=side*(19+row*7.2)+(i%3)*.76
    const height=4.5+((i*7+row)%5)*.66
    box(i%3===0?'plaster':'brick',x,height/2,z,5.25,height,4.36)
    for(const slope of [-1,1]) box('roof',x+slope*1.31,height+.94,z,3.47,.17,4.76).rotation.z=-slope*.62
    for(const offset of [-1.15,1.15]) box('dark',x+offset,height*.64,z-side*2.20,.64,.99,.11)
  }
  for(let i=0;i<8;i++){
    const z=-18+i*6.1
    const h=5.2+(i%3)*1.1
    box('brick',68.7,h/2,z,4.65,h,5.3)
    for(const side of [-1,1]) box('roof',68.7,h+.98,z+side*1.33,5.1,.18,3.51).rotation.x=side*.63
    for(const offset of [-1.23,1.23]) box('dark',66.35,h*.64,z+offset,.1,.93,.55)
  }
}
