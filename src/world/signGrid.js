// Keep the same 2048-square texture budget per 512 boards. The canvas
// lettering is drawn at design scale and compressed to its actual row.
export const capacity=512
export function signGrid(count){
 const columns=8, width=2048,height=2048
 if(!Number.isInteger(count)||count<1||count>capacity)throw RangeError('Invalid sign sheet size')
 const row=count>256?32:64
 return {width,height,scale:row/64,cell(i){
   if(!Number.isInteger(i)||i<0||i>=count)throw RangeError('Sign outside sheet')
   const u=(i%columns)*256, v=Math.floor(i/columns)*64
   return {u,v,uv:(l,j)=>[(u+2+252*l)/width,1-(v+62-60*j)*row/(64*height)]}
 }}
}
