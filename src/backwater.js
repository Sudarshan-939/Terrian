// Eastern backwater. Bound the tidal shelf to the lake outlet and first
// river bend. Never move the deep channel or build over transport routes.
import * as T from 'three'
const smooth=T.MathUtils.smoothstep
export function shelf({nx,nz,width,depth,height,water,colors,protectedAt,noise}){
  const dx=width/nx,dz=depth/nz
  let cells=0,cut=0,fill=0
  for(let j=Math.floor((depth/2-93)/dz);j*dz-depth/2< -66;j++)
    for(let i=Math.floor((width/2+126)/dx);i*dx-width/2<169;i++){
      const k=j*(nx+1)+i,x=i*dx-width/2,z=j*dz-depth/2
      const y=height[k],d=water[k]
      if(y<-.32||y>.31||d>0.64||d< -1.15||protectedAt(x,z))continue
      const edge=smooth(x,126,135)*(1-smooth(x,162,169))*smooth(z,-93,-87)*(1-smooth(z,-73,-66))
      const patch=.5+.5*noise(.74*x,.74*z)
      const damp=edge*(1-smooth(Math.abs(d),.23,d>0 ? .64:1.15))*(1-smooth(Math.abs(y),.13,.31))
      if(damp<.001)continue
      // Lower and flatten the wash line. An occasional muddy finger of
      // sediment reaches just above the shallows on the inner bend.
      const delta=damp*(.066*noise(x*.39+z*.21,z*.57)-.48*y+.028*patch)
      height[k]+=delta
      const mud=[.17+.04*patch,.125+.052*patch,.07+.023*patch]
      for(let c=0;c<3;c++)colors[k*3+c]+=damp*(mud[c]-colors[k*3+c])
      if(delta<0)cut-=delta
      else fill+=delta
      cells++
    }
  return {cells,cut,fill}
}

// A single visible batch per range. No alpha sorting, maps or shadow pass. Height is
// resampled per stem against the same triangle supporting the character.
export function reedBed({scene,groundAt,noise,protectedAt,dark={value:0}}){
  let seed=21553
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const pos=[],col=[],idx=[],sparse=[]
  let patches=0,blades=0,rootError=0
  for(let i=0;i<48000;i++){
    const x=128+random()*39,z=-91+random()*23,y=groundAt(x,z)
    if(y<-.055||y>.124)continue
    const cover=.61*noise(.74*x,.74*z)+.39*noise(x*3.2,z*3.2)
    const wet=1-smooth(Math.abs(y-.018),.008,.11)
    if(cover+.41*wet<.26||protectedAt(x,z))continue
    const slope=Math.hypot(groundAt(x+.1,z)-groundAt(x-.1,z),groundAt(x,z+.1)-groundAt(x,z-.1))/.2
    if(slope>.37)continue
    const scale=(.068+.113*wet)*(.73+.54*random())
    const dry=.4*random()+.56*(1-wet)
    const phase=6.28*random()
    patches++
    for(let n=0;n<8;n++){
      const a=phase+2.4*n,c=Math.cos(a),s=Math.sin(a)
      const X=x+.067*c*random(),Z=z+.067*s*random(),Y=groundAt(X,Z)
      const h=scale*(.55+.62*random()),w=.006+.0075*random()
      if(n>=4||Y+h<.023||Y>.15)continue
      const lean=h*(.08+.37*random()),b=pos.length/3
      const straw=dry+.14*random(),gain=.82+.44*random()
      function point(t,u,f){
        pos.push(X+c*lean*t*t-s*u*w+.017*t*t,Y+t*h-.008,Z+s*lean*t*t+c*u*w)
        col.push((.105+.28*straw)*gain*f,(.184+.126*straw)*gain*f,(.04+.046*straw)*gain*f)
      }
      point(0,-1,.25);point(0,1,.25);point(.67,-.53,1.04);point(.67,.53,1.04);point(1,0,1.7)
      idx.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4)
      if(n<3)sparse.push(b,b+1,b+4)
      rootError=Math.max(rootError,pos[b*3+1]-groundAt(pos[b*3],pos[b*3+2]))
      blades++
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // Thin leaf transmission. Fade the fill down with the day/night control.
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const patch=new T.LOD()
  patch.name='Eastgate backwater reeds'
  patch.position.set(148,0,-79)
  const simple=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(g.attributes))simple.setAttribute(name,attr)
  simple.setIndex(sparse)
  for(const geo of [g,simple]){
    const mesh=new T.Mesh(geo,mat)
    mesh.position.copy(patch.position).negate()
    mesh.receiveShadow=true
    mesh.onBeforeRender=()=>{
      const f=1-.97*dark.value
      mat.emissive.setRGB(.033*f,.048*f,.011*f)
    }
    patch.addLevel(mesh,geo===g?0:13,.12)
  }
  patch.addLevel(new T.Object3D(),56,.13)
  scene.add(patch)
  return {patches,blades,rootError,farTriangles:sparse.length/3}
}
