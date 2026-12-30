// Positive depth. Match the original .3 bank gradient until five units
// offshore, then reach the 3.5-unit basin with zero terminal slope.
export function shelfDepth(distance){
  if(distance<=5)return distance*.3
  const t=Math.min(1,(distance-5)/8)
  return 1.5+t*(2.4+t*(1.2-1.6*t))
}

// Lower only the three support vertices of an intersected terrain triangle.
// The least-squares correction minimises total squared vertex movement.
export function clearTriangle(height,nx,nz,width,depth,x,z,cut){
  const fx=(x/width+.5)*nx,fz=(z/depth+.5)*nz
  const i=Math.floor(fx),j=Math.floor(fz)
  if(i<0||j<0||i>=nx||j>=nz)return
  const k=j*(nx+1)+i,u=fx-i,v=fz-j
  const ids=[u+v<=1?k:k+nx+2,k+1,k+nx+1]
  const weights=u+v<=1?[1-u-v,u,v]:[u+v-1,1-v,1-u]
  const norm=weights.reduce((s,w)=>s+w*w,0)
  for(let n=0;n<3;n++)height[ids[n]]-=weights[n]*cut/norm
}
