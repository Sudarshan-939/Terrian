import assert from 'node:assert/strict'
import {installTouchControls,touchEnabled} from './src/touchControls.js'
class E {
 constructor(){this.listeners={};this.children=[];this.style={};this.dataset={};this.classList={add(){},remove(){}}}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn)}
 send(name,e={}){for(const f of this.listeners[name]??[])f({...e,preventDefault(){}})}
 append(...xs){this.children.push(...xs)}
 replaceChildren(){this.children=[]}
 setAttribute(){}
 setPointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,width:120,height:120}}
 querySelectorAll(){return this.children}
 querySelector(s){return this.refs?.[s]}
 set innerHTML(_){this.refs={'#touchStick':new E(),'#touchActions':new E(),'#touchHint':new E()};this.refs['#touchStick'].refs={i:new E(),span:new E()}}
}
const body=new E(),doc=new E();doc.body=body;doc.createElement=()=>new E();globalThis.document=doc
globalThis.addEventListener=(...a)=>doc.addEventListener(...a)
globalThis.location={search:''};globalThis.matchMedia=()=>({matches:false})
assert.equal(touchEnabled(),false)
assert.equal(installTouchControls({}).sync(),undefined)
assert.equal(body.children.length,0)
globalThis.matchMedia=()=>({matches:true})
assert.equal(touchEnabled(),true)
const canvas=new E(),keys=new Set();let mode='walk',look=[],shoulder=0,zoom=[]
const controls=installTouchControls({canvas,touchKeys:keys,mode:()=>mode,look:(...d)=>look.push(d),shoulder:()=>shoulder++,zoom:d=>zoom.push(d)})
const root=body.children[0],stick=root.refs['#touchStick'],actions=root.refs['#touchActions']
const pointer=(id,x,y)=>({pointerId:id,pointerType:'touch',clientX:x,clientY:y})
stick.send('pointerdown',pointer(1,90,25))
assert.deepEqual([...keys].sort(),['KeyD','KeyW'])
actions.children[0].send('pointerdown',pointer(2,0,0))
assert(keys.has('ShiftLeft'));assert(keys.has('KeyW'))
canvas.send('pointerdown',pointer(3,40,40));canvas.send('pointermove',pointer(3,60,50))
assert.deepEqual(look,[[30,15]])
actions.children[0].send('pointercancel',pointer(2,0,0))
assert(!keys.has('ShiftLeft'));assert(keys.has('KeyW'))
stick.send('lostpointercapture',pointer(1,0,0));assert.equal(keys.size,0)
actions.children[3].send('click');actions.children[4].send('click');assert.equal(shoulder,1);assert.deepEqual(zoom,[-220])
mode='drive';controls.sync();assert.equal(root.dataset.mode,'drive')
actions.children[0].send('pointerdown',pointer(4,0,0));assert(keys.has('KeyW'))
actions.children[2].send('pointerdown',pointer(5,0,0));assert(keys.has('KeyA'))
actions.children[0].send('pointerup',pointer(4,0,0));assert(!keys.has('KeyW'));assert(keys.has('KeyA'))
mode='drone';controls.sync();assert.equal(keys.size,0);actions.children[0].send('pointerdown',pointer(6,0,0));assert(keys.has('KeyE'))
doc.send('blur');assert.equal(keys.size,0)
console.log('Touch tests pass: desktop hidden, diagonal joystick, simultaneous run/look, cancellation, drive pedals, drone altitude, mode reset.')
