import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {next,mount}=await import('data:text/javascript;base64,'+readFileSync('tal.js').toString('base64'))
const dist=Array(8).fill(0)
for(let i=1000;i<=9999;i++){
 if(i%1111===0)continue
 let t=String(i),j=0
 while(t!=='6174'){assert.ok(++j<=7);t=next(t)}
 dist[j]++
}
assert.deepEqual(dist,[1,356,519,2124,1124,1379,1508,1980])
assert.equal(next('6174'),'6174')
assert.equal(next('2111'),'0999')
console.log(dist)
const msg={dataset:{}}
const root={querySelector:s=>s.includes('alert')?msg:null,replaceChildren(){}}
globalThis.FormData=class{constructor(f){this.get=k=>f[k]}}
const click=a=>{
 assert.ok(root.innerHTML.includes('data-a="'+a+'"'),a)
 root.onclick({target:{closest:()=>({dataset:{a}})}})
}
const form=target=>root.onsubmit({target,preventDefault(){}})
let stop=mount(root)
try{
 click('create')
 for(let j=1;j<=7;j++){click('show');assert.equal(root.innerHTML.match(/ reveal"/g)?.length,6);assert.deepEqual([...root.innerHTML.matchAll(/--delay:(\d+)ms/g)].map(m=>Number(m[1])),[0,1500,3000,4500,6000,7500]);click('next');assert.ok(!root.innerHTML.includes(' reveal'))}
 click('show');click('finish')
 assert.match(root.innerHTML,/Kaprekars konstant/)
}finally{stop()}
stop=mount(root)
try{
 form({one:'Lo',two:'Kim',v:'2111',k:'TEST'})
 click('switch');click('show');assert.equal(root.innerHTML.match(/ reveal"/g)?.length,7);click('next');assert.ok(!root.innerHTML.includes(' reveal'))
 form({v:'123'})
 assert.match(msg.textContent,/Kontrollera/)
 form({v:'999'});click('switch')
 assert.ok(!root.innerHTML.includes('0999'))
 click('show');assert.match(root.innerHTML,/0999/)
 console.log('OK')
}finally{stop()}


