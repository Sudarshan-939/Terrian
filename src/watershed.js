// Offline-style terrain pass at world creation. Solve on the continuous grid
// before splitting render tiles, and after parcels are reserved but before hillside planting.
const smooth=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
export function watershed({height,water,colors,nx,nz,width,depth,protectedAt,noise}){
  const stride=nx+1,dx=width/nx,dz=depth/nz
  const directions=[-stride,1,stride,-1,1-stride,1+stride,-1+stride,-1-stride]
  const lengths=[dz,dx,dz,dx,...Array(4).fill(Math.hypot(dx,dz))]
  const weight=new Float32Array(height.length)
  const original=height.slice(),eligible=[]
  // Two ranges follow the long axis of the peninsula, split by the
  // Westfield floodplain. Keep every transport corridor at its surveyed grade.
  for(let j=1;j<nz;j++){
    const z=j*dz-depth/2
    for(let i=1;i<nx&&i*dx-width/2< -118;i++){
      const k=j*stride+i,x=i*dx-width/2
      if(x< -231||height[k]<.8||water[k]<3)continue
      const north=smooth(-123,-102,z)*smooth(-29,-58,z)
      const south=smooth(6,28,z)*smooth(100,69,z)*smooth(-137,-171,x)
      const mask=(north+south)*smooth(-118,-161,x)*smooth(-231,-213,x)*
        smooth(.8,3,height[k])*smooth(3,12,water[k])
      if(!mask||protectedAt(x,z,k))continue
      weight[k]=mask
      eligible.push(k)
    }
  }
  // Ease relief into exclusion margins in grid space, including diagonals.
  for(let pass=1;pass<=8;pass++){
    const cap=smooth(0,9,pass)
    for(const k of eligible)if(weight[k]>cap){
      for(const off of directions)if(weight[k+off]<smooth(0,9,pass-1)+1e-6){
        weight[k]=cap;break
      }
    }
  }
  for(const k of eligible){
    const x=(k%stride)*dx-width/2,z=Math.floor(k/stride)*dz-depth/2
    const axis=(z<0?-190:-174)+8*Math.sin(z*.083)+3*noise(z*.08,4)
    const across=x-axis
    const crest=Math.exp(-Math.abs(across)*.081)
    const spur=1-Math.abs(noise(.056*x+.011*z,.081*z))
    const folds=1-Math.abs(noise(.162*x+.093*z,.14*z))
    // Suppress isolated peaks and replace them with a connected divide.
    height[k]+=weight[k]*(crest*(3.1+1.7*spur)+1.65*(spur-.65)+.76*(folds-.64))
  }
  const flux=new Float32Array(height.length),sediment=new Float64Array(height.length)
  const delta=new Float32Array(height.length)
  let exportSediment=0,eroded=0,deposited=0
  // D8 runoff. Descending order guarantees all upstream water arrives before
  // channel incision. Transport what the current can carry and deposit excess.
  for(let pass=0;pass<3;pass++){
    eligible.sort((a,b)=>height[b]-height[a])
    for(const k of eligible){flux[k]=1;sediment[k]=0;delta[k]=0}
    for(const k of eligible){
      let grade=0,to=k
      for(let i=0;i<8;i++){
        const j=k+directions[i],s=(height[k]-height[j])/lengths[i]
        if(s>grade){to=j;grade=s}
      }
      const capacity=.053*Math.sqrt(flux[k])*grade
      const change=weight[k]*Math.max(-.118,Math.min(.076,(sediment[k]-capacity)*.64))
      delta[k]=change
      if(change<0)eroded-=change
      else deposited+=change
      if(to!==k&&weight[to]){
        flux[to]+=flux[k]
        sediment[to]+=sediment[k]-change
      }else exportSediment+=sediment[k]-change
    }
    for(const k of eligible)height[k]+=delta[k]
  }
  // Conservative talus relaxation. Never move material into a protected cell.
  for(let pass=0;pass<5;pass++){
    for(const k of eligible)delta[k]=0
    for(const k of eligible)for(let i=0;i<4;i++){
      const q=k+directions[i],excess=height[k]-height[q]-.62*lengths[i]
      if(excess<=0||!weight[q])continue
      const transfer=excess*.18*Math.min(weight[k],weight[q])
      delta[q]+=transfer
      delta[k]-=transfer
    }
    for(const k of eligible)height[k]+=delta[k]
  }
  let uplift=0,cut=0,wet=0
  for(const k of eligible){
    const slope=Math.hypot((height[k-1]-height[k+1])/(2*dx),(height[k-stride]-height[k+stride])/(2*dz))
    const damp=smooth(2,24,flux[k])
    const rock=Math.max(smooth(.37,.92,slope),smooth(7.6,11,height[k])*.85)
    const tint=[.095+.20*rock-.053*damp,.16+.093*rock-.039*damp,.065+.15*rock-.012*damp]
    for(let i=0;i<3;i++)colors[k*3+i]+=weight[k]*(tint[i]-colors[k*3+i])
    if(damp>.5)wet++
    uplift=Math.max(uplift,height[k]-original[k])
    cut=Math.max(cut,original[k]-height[k])
  }
  return {cells:eligible.length,wet,uplift,cut,eroded,deposited,exportSediment}
}
