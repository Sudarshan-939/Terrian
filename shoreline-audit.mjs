// Only expose survey arrays in the test browser. Inspect the final collision
// surface after lots and transportation have been placed.
export async function exposeSurvey(page){
  await page.route('**/src/terrain.js',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:await response.text()+'\nexport {riversW,height,waterZones};'})
  })
}
export async function survey(page){
  return page.evaluate(async()=>{
    const {riversW,height,waterZones,MW,MH,NX,NZ,groundAt}=await import('/src/terrain.js')
    const rivers=riversW.map(({p,w},index)=>{
      let length=0,last,first,maxRise=0,maxGrade=0,dry=0,min=Infinity,max=-Infinity,highPoint,steps=0
      for(let i=1;i<p.length;i++){
        const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z
        const len=Math.hypot(dx,dz),n=Math.ceil(len/.1)
        for(let j=i===1?0:1;j<=n;j++){
          const X=x+dx*j/n,Z=z+dz*j/n,h=groundAt(X,Z)
          if(!Number.isFinite(h))throw Error('Invalid riverbed')
          if(last!==undefined){
            length+=len/n
            maxRise=Math.max(maxRise,h-last)
            maxGrade=Math.max(maxGrade,Math.abs(h-last)*n/len)
          }else first=h
          if(h>=0)dry++
          if(h>max){max=h;highPoint=[X,Z]}
          min=Math.min(h,min)
          last=h;steps++
        }
      }
      return {id:index+1,halfWidth:w,length,steps,dry,min,max,highPoint,bedGrade:(last-first)/length,maxGrade,maxRise}
    })
    const groups={exposed:[],sheltered:[]}
    for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){
      const k=j*(NX+1)+i
      for(const offset of [1,NX+1]){
        if(offset===1?i===NX:j===NZ)continue
        const q=k+offset,a=height[k],b=height[q]
        if((a<0)===(b<0))continue
        const exposure=(waterZones[k*4+1]+waterZones[q*4+1])/510
        const slope=Math.abs(a-b)/(offset===1?MW/NX:MH/NZ)
        groups[exposure>.85?'exposed':'sheltered'].push({slope,x:i*MW/NX-MW/2,z:j*MH/NZ-MH/2})
      }
    }
    const coast={}
    for(const [name,list] of Object.entries(groups)){
      list.sort((a,b)=>a.slope-b.slope)
      coast[name]={crossings:list.length,p95:list[Math.floor(.95*list.length)].slope,steeperThanOne:list.filter(x=>x.slope>1).length,steepest:list.slice(-4)}
    }
    return {rivers,coast}
  })
}
