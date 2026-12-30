export async function captureNetwork(page){
 await page.addInitScript(()=>{
 const send=Worker.prototype.postMessage
 Worker.prototype.postMessage=function(data,...rest){
   if(data.network){
     const locks=new Map()
     window.network=JSON.stringify(data,(key,value)=>{
       if(key==='lock' && value){
         if(!locks.has(value)) locks.set(value,locks.size)
         return locks.get(value)
       }
       return ArrayBuffer.isView(value)?Array.from(value):value
     })
   }
   return send.call(this,data,...rest)
 }
})
}
