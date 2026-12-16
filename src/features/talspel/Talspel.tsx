import {useEffect,useRef} from 'react'
import {supabase} from '@/integrations/supabase/client'
import css from './tal.css?inline'
import {mount} from './tal.js'

export default function Talspel({teacher=false}:{teacher?:boolean}) {
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const el=ref.current!
  const shadow=el.shadowRoot??el.attachShadow({mode:'open'})
  const style=document.createElement('style')
  style.textContent=css
  const root=document.createElement('div')
  shadow.replaceChildren(style,root)
  return mount(root,async args=>{
   const {data,error}=await supabase.rpc('talspel',args)
   if(error)throw error
   return data
  },teacher)
 },[teacher])
 return <div ref={ref}/>
}


