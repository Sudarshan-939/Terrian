// Plant in broken bands along dry backshore contours. A walkable gap
// repeats at each access corridor and the wet foreshore stays bare.
export function strandDunes({groundAt,wAt,sandy,clear,hash,part,palmAt}){
  const stats={stands:0,grasses:0,palms:0,lowest:Infinity}
  for(let i=-60;i<22;i+=.73)for(let j=97;j<129;j+=.8){
    const seed=i*91+j*31, x=i+hash(seed)*.63,z=j+hash(seed+2)*.66
    if(!sandy(x,z))continue
    const width=wAt(x,z)
    if(width<2.35||width>5.74||Math.abs(Math.sin((x+.29*z)*.41))<.27)continue
    const band=3.94+Math.sin(.86*x+.36*z)*.69
    if(Math.abs(width-band)>1.06*hash(seed+7)||!clear(x,z,.67))continue
    const dx=wAt(x+.12,z)-wAt(x-.12,z),dz=wAt(x,z+.12)-wAt(x,z-.12)
    const a=Math.atan2(-dx,dz),c=Math.cos(a),s=Math.sin(a)
    stats.stands++
    if(width>3.7&&hash(seed+3)>.77){
      palmAt(x,groundAt(x,z),z,.8+hash(seed+9)*1.05,a+seed)
      stats.palms++
    }
    for(let k=0;k<7;k++){
      const h=hash(seed+k*61),u=(k-3)*.127,v=.26*(h-.5)
      const X=x+u*c-v*s,Z=z+u*s+v*c,Y=groundAt(X,Z),d=wAt(X,Z)
      if(Y<.14||d<2.1||!sandy(X,Z))continue
      const size=.112+.18*hash(seed+14*k)
      part('shrub','planting',h<.38?0x87914e:h<.7?0x677442:0xb7a568,
        X,Y+.28*size-.009,Z,size,.56*size,.73*size,a+6*h)
      stats.lowest=Math.min(stats.lowest,d)
      stats.grasses++
    }
  }
  return stats
}
