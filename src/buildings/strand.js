// Sunset Strand. All dimensions are in parcel coordinates before the
// district profile transform. Preserve the existing lobby and sign.
export function strandHotel(p,b,hall){
  const side=p.variant<.5?-1:1
  const style=Math.min(2,Math.floor(p.variant*3))
  const stucco=[0xefe4d0,0xd6dace,0xf2dfca][style]
  const band=[0x297477,0xb36247,0x447084][style],frame=0x354751
  const top=p.h+.12, base=Math.min(.62,top*.33)
  hall(0,0,1.74,1.56,base,stucco)
  const n=Math.max(3,Math.min(12,Math.round((top-base)*p.r*p.profile[1]/.32)))
  const floor=(top-base)/n
  const towerX=side*.595
  // Each slab sits on the one below. Recess the facade in groups of
  // floors to form accessible terraces facing the promenade.
  for(let i=0;i<n;i++){
    const step=style===0?Math.floor(3*i/n):style===1?+(i>=n*.62):Math.floor(2*i/n)
    const y=base+floor*i,width=1.51-.135*step
    const x=side*(.03+.049*step),front=.547-step*(style===1?.25:.145)
    const depth=front+.717,t=front-depth/2
    const lip=Math.min(.04,floor*.145)
    b(stucco,x,y,t,width,floor,depth)
    b(0x335261,x,y+floor*.19,t,width+.014,floor*.67,depth+.014,'glass')
    b(stucco,x,y,t+.071,width+.139,lip,depth+.185)
    b(band,x,y+lip,front+.136,width+.14,.012,.048,'steel')
    const rail=y+floor*.425
    b(frame,x,rail,front+.146,width+.126,.013,.014,'steel')
    for(const k of [-1,1]){
      b(frame,x+k*(width*.5+.06),rail,t+.071,.014,.013,depth+.153,'steel')
      for(const j of [-1,0,1]){
        b(stucco,x+k*(width*.5+.014),y,t+j*depth*.31,.032,floor,.044)
        b(frame,x+k*(width*.5+.06),y,t+j*depth*.31,.011,rail-y,.012,'steel')
      }
    }
    for(let j=0;j<=5;j++){
      const u=x+width*(j/5-.5)
      b(stucco,u,y,front+.02,.034,floor,.066)
      b(frame,u,y,front+.146,.011,rail-y,.014,'steel')
      if(j===5)continue
      b(frame,u+width*.1,y,front+.012,.012,floor,.017,'steel')
      if((j*7+i*3+style)%5===0)
        b(0xdac5a6,u+width*.056,y+.22*floor,front+.011,width*.078,floor*.57,.009)
    }
  }
  // Continuous circulation tower with narrow stair lights. The layered
  // cornice returns around the corner instead of ending in mid-air.
  b(stucco,towerX,base,-.024,.282,top-base+.085,1.41)
  b(band,towerX,base,.692,.165,top-base+.112,.044,'stone')
  for(const k of [-1,0,1]){
    const h=top-base+.2-.064*Math.abs(k)
    b(stucco,towerX+.068*k,base,.721,.032,h,.067)
  }
  for(let i=0;i<n;i++)
    b(0x3e646e,towerX-side*.114,base+(i+.2)*floor,.687,.047,.6*floor,.018,'glass')
  for(let j=0;j<3;j++)
    b(j===1?band:stucco,towerX,top+j*.037,.5,.345-j*.022,.036,.406,'stone','round')
  return n
}
