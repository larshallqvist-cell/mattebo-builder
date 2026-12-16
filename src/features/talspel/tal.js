export function next(t){
 const s=t.split('').sort()
 const low=Number(s.join(''))
 return String(Number(s.reverse().join(''))-low).padStart(4,'0')
}

export function mount(root, rpc, teacher=false){
 const demo=!rpc, key='mattebo-talrum'
 let state, busy=false, live=true, cache='', pupil=false
 let code=demo?'':sessionStorage.getItem(key)||''
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const button=(a,label,cls='')=>`<button type="button" class="${cls}" data-a="${a}">${label}</button>`
 const startForm=()=>`<form><label>Rumskod<input name="k" required maxlength="8" value="${demo?'TEST':esc(code)}" ${demo?'readonly':''}></label>
 <label>Förnamn<input name="one" required maxlength="19"></label><label>Kompisens förnamn (valfritt)<input name="two" maxlength="19"></label>
 <label>Starttal · 1000–9999<input name="v" inputmode="numeric" pattern="[1-9][0-9]{3}" maxlength="4" required placeholder="Minst två olika siffror"></label>
 <button>Anslut och skicka starttal</button></form>`
 let lastShown=-1, seen=new Set(), celebrated=false
 function render(){
  if(!state){lastShown=-1;seen.clear();celebrated=false}
  const s=state
  let body=''
  if(!s){
   body=`<section><h2>${demo?'Prova på egen hand':'Anslut till klassen'}</h2>
   ${demo?'<p>Testa lärarvyn med sex simulerade lag eller fyll i formuläret för att själv delta. Du kan växla vy mellan varven.</p>':''}
   ${teacher||demo?button('create',demo?'Prova lärarvyn':'Skapa rum'):''}
   ${startForm()}</section>`
  }else{
   const {round:r,teams:t,shown,done}=s
   const me=t.find(x=>x.mine), host=demo?!pupil:s.host
   const count=t.filter(x=>x.ready).length, ready=count===t.length&&count>0
   const all=shown&&ready&&t.every(x=>x.nums[r]==='6174')
   const stage=r?'Varv '+r+' av 7':'Starttal'
   body=`<nav><strong>Rum ${s.code}</strong><b>${stage}</b><span>${count} av ${t.length} lag klara</span>
   ${demo&&me?button('switch',host?'Elevvy':'Lärarvy','soft'):''}
   ${host&&!done?(shown?(all?button('finish','Avslöja hemligheten'):'')+(r<7?button('next','Starta varv '+(r+1)):''):ready?button('show',r?'Visa allas svar':'Visa starttalen och lås rummet'):''):''}</nav>`
   if(done){
    const hits=t.map(x=>x.nums.indexOf('6174'))
    const freq=Array.from({length:8},(_,i)=>hits.filter(h=>h===i).length)
    body+=`<section class="end"><div><strong>6174</strong><h2>Kaprekars konstant</h2>7641 − 1467 = 6174</div>
    <div>Antal lag per varv till första träffen<div class="bars">${freq.map((f,i)=>`<div><b>${f}</b><i style="height:${80*f/Math.max(...freq)}px"></i>${i||'Start'}</div>`).join('')}</div></div></section>`
   }else if(!host&&me){
    body+=`<section><h2>${esc(me.name)}</h2>
    <strong class="number">${me.nums.at(-1)}</strong>
    ${shown?'Jämför talen på tavlan. Vänta på läraren.':me.ready?'Inskickat! Vänta tills läraren visar allas tal.':
    '<p>Bilda största och minsta talet med alla fyra siffror. Ta det största minus det minsta. Behåll nollorna.</p><p>Räkna var för sig på papper. Jämför era svar.</p><form><label>Nytt tal<input name="v" inputmode="numeric" pattern="[0-9]{1,4}" maxlength="4" required autocomplete="off"></label><button>Skicka in</button></form>'}</section>`
   }
   const reveal=shown&&!done&&lastShown!==r
   if(shown)lastShown=r
   body+=`<div class="scroll"><table><thead><tr><th>Lag</th><th>Start</th>${[1,2,3,4,5,6,7].map(i=>'<th>'+i+'</th>').join('')}</tr></thead><tbody>${t.map((x,row)=>`<tr><th>${esc(x.name)}</th>${Array.from({length:8},(_,i)=>{
    const val=i===r&&!shown?(x.ready?'✓':'…'):x.nums[i]||''
    const first=val==='6174'&&x.nums.indexOf('6174')===i
    const fresh=first&&!seen.has(x.id)&&shown&&i===r
    if(first)seen.add(x.id)
    const style=val==='6174'?(done?'hit':first?'first'+(fresh?' ignite':''):'gold'):i===r?'now':''
    if(reveal&&i===r)return `<td class="${style} reveal" style="--delay:${row*1500}ms"><span>${val}</span></td>`
    return `<td class="${style}" style="animation-delay:${i*100}ms">${val}</td>`
   }).join('')}</tr>`).join('')}</tbody></table></div>`
   if(!t.length) body+='<section>Visa rumskoden för eleverna. Ett konto och en dator per lag.</section>'
   if(host&&!shown&&t.length)body+='<details><summary>Hantera lag</summary>'+t.map(x=>button('remove-'+x.id,'Ta bort '+esc(x.name),'soft')).join('')+'</details>'
   body+=host?button('close','Avsluta och radera rummet','soft'):button('leave','Till startsidan','soft')
  }
  root.innerHTML=`<main><header>MATTEBO &nbsp; / &nbsp; MATEMATIKLABBET ${demo?' · LOKAL DEMO':''}</header><h1>Det hemliga talet</h1><div role="alert"></div>${body}</main>`
  if(s?.done && !celebrated && typeof matchMedia==='function' && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   celebrated=true
   const layer=document.createElement('div')
   layer.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999'
   layer.setAttribute('aria-hidden','true')
   root.append(layer)
   for(let j=0;j<144;j++){
    const bit=document.createElement('i'), side=j%2?1:-1
    const x=side*(8+Math.random()*74), y=15+Math.random()*68
    bit.style.cssText='position:absolute;top:80%;left:'+(side===1?0:100)+'%;width:9px;height:15px;background:'+['#ffca44','#63edce','#ff6555','#fff','#ba97ff'][j%5]
    layer.append(bit)
    bit.animate(Array.from({length:31},(_,i)=>{
     const t=i/30
     return {transform:'translate('+x*t+'vw,'+(4*y*t*(t-1)+24*t*t)+'vh) rotate('+(t*920*side)+'deg) rotateY('+t*1440+'deg)',opacity:Math.min(1,6*(1-t))}
    }),{duration:2250+Math.random()*950,delay:Math.random()*550,fill:'both'})
   }
   setTimeout(()=>layer.remove(),4000)
  }

 }
 function simulate(a,v,n){
  if(a==='join'||a==='create'){
   if(a==='join'&&(!n||next(v)==='0000'))throw Error('Ange namn och ett tal med minst två olika siffror.')
   pupil=a==='join'
   const teams=['1004','3524','2111','2024','7641','9831'].map((num,i)=>({name:['Alva & Sam','Kim','Lo & Max','Nora','Alex & Liv','Mira'][i],nums:[num],id:i,ready:true}))
   if(pupil)teams.push({name:n,nums:[v],id:6,mine:true,ready:true})
   return {teams,round:0,shown:false,code:'TEST'}
  }
  const s=state, me=s.teams.find(x=>x.mine)
  if(a==='switch')pupil=!pupil
  if(a==='show')s.shown=true
  if(a==='next'){
   s.round++;s.shown=false
   for(const x of s.teams)if(x.mine)x.ready=false
   else x.nums.push(next(x.nums.at(-1)))
   pupil=!!me
  }
  if(a==='send'){
   if(v.padStart(4,'0')!==next(me.nums.at(-1)))throw Error('Kontrollera uträkningen och försök igen.')
   me.nums.push(v.padStart(4,'0'));me.ready=true
  }
  if(a==='remove'){s.teams=s.teams.filter(x=>String(x.id)!==v)}
  if(a==='finish')s.done=true
  return s
 }
 async function act(a,v='',n='',k=code){
  if(!live)return
  if(busy){if(a!=='read')root.querySelector('[role=alert]').textContent='Uppdatering pågår. Tryck igen om ett ögonblick.';return}
  busy=true
  try{
   if(a==='leave'||a==='close'){
    if(a==='close'&&!confirm('Radera rummet och alla svar?'))return
    if(!demo&&a==='close')await rpc({a,k,r:state.round})
    if(!demo)sessionStorage.removeItem(key)
    code='';state=null;cache='';render();return
   }
   const data=demo?simulate(a,v,n):await rpc({a,k,v,n,r:state?.round??-1})
   if(!live)return
   code=data.code
   if(!demo)sessionStorage.setItem(key,code)
   const sig=JSON.stringify(data)
   if(a==='read'&&sig===cache){
    const msg=root.querySelector('[role=alert]')
    if(msg.dataset.network)msg.textContent=''
    return
   }
   const input=root.querySelector('input[name=v]')
   const draft=a==='read'&&state?.round===data.round&&input?input.value:''
   const focus=input&&root.getRootNode().activeElement===input
   state=data;cache=sig;render()
   const dest=root.querySelector('input[name=v]')
   if(draft&&dest){dest.value=draft;if(focus)dest.focus()}
  }catch(e){
   if(!live)return
   const msg=root.querySelector('[role=alert]')
   msg.textContent=e.message||'Kunde inte ansluta.'
   msg.dataset.network=a==='read'?'1':''
   if(a==='read'&&!state)code=''
  }finally{busy=false}
 }
 root.onclick=e=>{
  const a=e.target.closest('button')?.dataset.a
  if(a?.startsWith('remove-')){
   if(confirm('Ta bort laget och alla dess svar?'))act('remove',a.slice(7))
  }else if(a)act(a)
 }
 root.onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target)
  if(state)act('send',f.get('v'))
  else act('join',f.get('v'),[f.get('one').trim(),f.get('two').trim()].filter(Boolean).join(' & '),f.get('k').trim().toUpperCase())
 }
 render()
 if(code)act('read')
 const timer=setInterval(()=>{if(!demo&&code&&!state?.done&&!document.hidden)act('read')},2000)
 return ()=>{live=false;clearInterval(timer);root.onclick=root.onsubmit=null;root.replaceChildren()}
}
