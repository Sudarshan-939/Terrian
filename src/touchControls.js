// Mobile-only input, mapped to the same gameplay actions as desktop.
// Pointer IDs let movement, look and action buttons operate simultaneously.
export const touchEnabled = () => new URLSearchParams(location.search).get('touch') === '1' ||
  (new URLSearchParams(location.search).get('touch') !== '0' && matchMedia('(pointer: coarse) and (hover: none)').matches)
export function installTouchControls({canvas, touchKeys, mode, look, shoulder, zoom}) {
  if (!touchEnabled()) return {reset(){},sync(){}}
  document.body.classList.add('touch-game')
  const root=document.createElement('div')
  root.id='touchControls'
  root.setAttribute('aria-label','Touch gameplay controls')
  root.innerHTML='<div id="touchStick" role="group" aria-label="Movement joystick"><span>MOVE</span><i></i></div><div id="touchActions" role="group" aria-label="Gameplay actions"></div><div id="touchHint">Drag scene to look</div>'
  document.body.append(root)
  const stick=root.querySelector('#touchStick'), knob=stick.querySelector('i'), actions=root.querySelector('#touchActions'), hint=root.querySelector('#touchHint')
  const held=new Map(), movement=new Set()
  let stickId=null, lookId=null, lastX=0,lastY=0
  const refresh=()=>{touchKeys.clear();for(const k of movement)touchKeys.add(k);for(const k of held.values())touchKeys.add(k)}
  function reset(){
    movement.clear();held.clear();touchKeys.clear();stickId=null;lookId=null;knob.style.transform=''
    for(const b of actions.querySelectorAll('button'))b.classList.remove('held')
  }
  function move(e){
    if(e.pointerId!==stickId)return
    const b=stick.getBoundingClientRect(), radius=b.width*.35
    let x=(e.clientX-b.left-b.width/2)/radius,y=(e.clientY-b.top-b.height/2)/radius
    const len=Math.hypot(x,y);if(len>1){x/=len;y/=len}
    knob.style.transform='translate('+x*radius+'px,'+y*radius+'px)'
    movement.clear()
    if(y<-.23)movement.add('KeyW');if(y>.23)movement.add('KeyS')
    if(x<-.23)movement.add('KeyA');if(x>.23)movement.add('KeyD')
    refresh()
  }
  stick.addEventListener('pointerdown',e=>{
    if(stickId!==null||e.pointerType==='mouse')return
    e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);move(e)
  })
  stick.addEventListener('pointermove',move)
  function releaseStick(e){if(e.pointerId===stickId){stickId=null;movement.clear();knob.style.transform='';refresh()}}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,releaseStick)
  function button(label,key,fn){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.action=key||label
    if(fn){b.addEventListener('click',e=>{e.preventDefault();fn()})}
    else{
      b.addEventListener('pointerdown',e=>{
        if(e.pointerType==='mouse')return
        e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,key);b.classList.add('held');refresh()
      })
      const release=e=>{held.delete(e.pointerId);if(![...held.values()].includes(key))b.classList.remove('held');refresh()}
      for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,release)
    }
    actions.append(b)
  }
  function sync(){
    reset();actions.replaceChildren()
    const current=mode()
    root.dataset.mode=current
    stick.querySelector('span').textContent=current==='drive'?'DRIVE':current==='drone'?'PAN':'MOVE'
    if(current==='walk'){
      button('Run','ShiftLeft');button('Jump','Space');button('Crouch','KeyC');button('Shoulder',null,shoulder)
      button('Zoom +',null,()=>zoom(-220));button('Zoom −',null,()=>zoom(220))
      hint.textContent='Drag scene to look'
    }else if(current==='drive'){
      button('Gas','KeyW');button('Brake','KeyS');button('Left','KeyA');button('Right','KeyD')
      hint.textContent='Drag joystick or use driving pedals'
    }else{
      button('Up','KeyE');button('Down','KeyQ');button('Boost','ShiftLeft')
      hint.textContent='Drag scene to orbit · Pinch to zoom'
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||mode()!=='walk'||lookId!==null)return
    lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY
    canvas.setPointerCapture?.(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==lookId||mode()!=='walk')return
    look((e.clientX-lastX)*1.5,(e.clientY-lastY)*1.5)
    lastX=e.clientX;lastY=e.clientY
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(e.pointerId===lookId)lookId=null})
  addEventListener('blur',reset);addEventListener('pagehide',reset)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
  sync()
  return {reset,sync}
}
