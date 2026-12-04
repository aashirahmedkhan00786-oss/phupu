import {useEffect,useState} from 'react'
import {createClient} from '@supabase/supabase-js'
const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
const WA=import.meta.env.VITE_WHATSAPP||'923001234567'
const PKR=n=>'₨ '+Number(n).toLocaleString('en-PK')
const price=p=>p.sale_price??p.price
const waNum=n=>'92'+String(n).replace(/\D/g,'').replace(/^(0|92)/,'')
const Btn=({c='',...p})=><button {...p} className={'rounded-full px-4 py-2 text-sm font-medium transition active:scale-95 disabled:opacity-40 '+c}/>
const pink='bg-rose text-white hover:bg-rosedeep'
const Modal=({close,children})=><div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center" onClick={close}><div className="bg-white w-full sm:max-w-lg max-h-[92vh] overflow-auto rounded-t-3xl sm:rounded-3xl p-5" onClick={e=>e.stopPropagation()}>{children}</div></div>
const Logo=({c=''})=><span className={'font-display font-bold tracking-wide '+c}>Glam <span className="text-rose">By</span> Rohan</span>

const Card=({p,onView,onAdd})=><div className="bg-white rounded-2xl overflow-hidden border border-pink-100 hover:shadow-xl transition">
 <div className="relative aspect-square bg-blush cursor-pointer overflow-hidden" onClick={onView}>
  {p.images?.[0]&&<img src={p.images[0]} alt={p.name} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition duration-500"/>}
  {p.sale_price&&<span className="absolute top-2 left-2 bg-black text-white text-xs px-2 py-1 rounded-full">-{Math.round(100-p.sale_price/p.price*100)}%</span>}
 </div>
 <div className="p-3"><h3 className="font-medium truncate">{p.name}</h3>
  <div className="mt-1"><b className="text-rosedeep">{PKR(price(p))}</b>{p.sale_price&&<s className="ml-2 text-xs text-gray-400">{PKR(p.price)}</s>}</div>
  <p className="text-xs text-gray-500">{p.stock>0?'In stock':'Out of stock'}</p>
  <div className="flex gap-2 mt-3"><Btn c={'flex-1 '+pink} disabled={!p.stock} onClick={onAdd}>Add to Cart</Btn><Btn c="border border-black" onClick={onView}>View</Btn></div></div></div>

const Sec=({id,title,list,...h})=>list.length>0&&<section id={id} className="max-w-6xl mx-auto px-4 py-8"><h2 className="font-display text-2xl sm:text-3xl mb-4">{title}</h2>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">{list.map(p=><Card key={p.id} p={p} onView={()=>h.onView(p)} onAdd={()=>h.onAdd(p)}/>)}</div></section>

function Checkout({lines,total,onDone,close}){
 const [f,setF]=useState({}),[err,setE]=useState(''),[busy,setB]=useState(false)
 const set=k=>e=>setF({...f,[k]:e.target.value})
 const submit=async e=>{e.preventDefault();setB(true);setE('')
  const {data,error}=await sb.rpc('place_order',{c:f,cart:lines.map(l=>({id:l.p.id,qty:l.qty}))});setB(false)
  error?setE(error.message):onDone({id:data,f,lines,total})}
 const F=[['name','Full Name',1],['phone','Phone Number (03xx xxxxxxx)',1,'tel'],['whatsapp','WhatsApp Number (optional)',0,'tel'],['city','City',1],['address','Complete Delivery Address',1],['notes','Order Notes (optional)',0]]
 return <Modal close={close}><h2 className="font-display text-2xl mb-3">Checkout</h2>
  <form onSubmit={submit} className="space-y-3">
   {F.map(([k,l,r,t])=><input key={k} required={!!r} type={t||'text'} placeholder={l} value={f[k]||''} onChange={set(k)} className="w-full border rounded-xl px-3 py-2"/>)}
   <div className="bg-blush rounded-xl p-3 text-sm space-y-1"><b>Order summary</b>
    {lines.map(l=><div key={l.p.id} className="flex justify-between"><span>{l.p.name} × {l.qty}</span><span>{PKR(price(l.p)*l.qty)}</span></div>)}
    <div className="flex justify-between font-semibold border-t pt-1"><span>Total (Cash on Delivery)</span><span>{PKR(total)}</span></div></div>
   <label className="flex gap-2 text-sm"><input type="radio" checked readOnly/> Cash on Delivery</label>
   {err&&<p className="text-red-600 text-sm">{err}</p>}
   <Btn c={'w-full py-3 '+pink} disabled={busy}>{busy?'Placing order…':'Place Order'}</Btn></form></Modal>}

function Store(){
 const [prods,setP]=useState([]),[cats,setC]=useState([]),[q,setQ]=useState(''),[cat,setCat]=useState(''),[max,setMax]=useState('')
 const [cart,setCart]=useState(()=>{try{return JSON.parse(localStorage.cart||'[]')}catch{return[]}})
 const [view,setView]=useState(null),[open,setOpen]=useState(false),[co,setCo]=useState(false),[done,setDone]=useState(null),[img,setImg]=useState(0)
 useEffect(()=>{sb.from('products').select('*').eq('published',true).order('created_at',{ascending:false}).then(r=>setP(r.data||[]));sb.from('categories').select('*').order('name').then(r=>setC(r.data||[]))},[])
 useEffect(()=>{localStorage.cart=JSON.stringify(cart)},[cart])
 const add=p=>{setCart(c=>c.find(x=>x.id===p.id)?c.map(x=>x.id===p.id?{...x,qty:Math.min(x.qty+1,p.stock)}:x):[...c,{id:p.id,qty:1}]);setOpen(true)}
 const qty=(id,d)=>setCart(c=>c.map(x=>x.id===id?{...x,qty:x.qty+d}:x).filter(x=>x.qty>0))
 const lines=cart.map(i=>({p:prods.find(p=>p.id===i.id),qty:i.qty})).filter(l=>l.p)
 const total=lines.reduce((s,l)=>s+price(l.p)*l.qty,0),count=lines.reduce((s,l)=>s+l.qty,0)
 const list=prods.filter(p=>(!cat||p.category_id===cat)&&(!max||price(p)<=+max)&&p.name.toLowerCase().includes(q.toLowerCase()))
 const h={onView:p=>{setView(p);setImg(0)},onAdd:add},filtering=q||cat||max
 const bs=cats.find(c=>c.name==='Best Sellers')?.id
 return <div className="font-sans">
  <header className="sticky top-0 z-40 bg-black text-white"><div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
   <a href="/"><Logo c="text-xl sm:text-2xl"/></a>
   <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search products…" aria-label="Search" className="flex-1 rounded-full bg-white/10 px-4 py-2 text-sm placeholder-white/50"/>
   <button onClick={()=>setOpen(true)} aria-label="Cart" className="relative text-xl">🛍<span className="absolute -top-2 -right-3 bg-rose text-xs rounded-full px-1.5">{count}</span></button></div>
   <nav className="max-w-6xl mx-auto px-4 pb-2 flex gap-4 text-sm overflow-x-auto whitespace-nowrap text-white/80">
    <a href="#shop">Shop</a><a href="#offers">Offers</a><a href="#about">About</a><a href="#contact">Contact</a></nav></header>
  <section className="bg-black text-white"><div className="max-w-6xl mx-auto px-4 py-16 sm:py-24 hero-in">
   <h1 className="font-display text-5xl sm:text-7xl leading-tight max-w-2xl">Glam, delivered to your door.</h1>
   <p className="mt-4 text-white/70 max-w-md">Fashion, beauty, bags, watches and more. Pay cash on delivery anywhere in Pakistan.</p>
   <a href="#shop"><Btn c={'mt-6 px-6 py-3 '+pink}>Shop now</Btn></a></div></section>
  <div className="max-w-6xl mx-auto px-4 pt-6 flex gap-2 overflow-x-auto" id="shop">
   {[{id:'',name:'All'},...cats].map(c=><Btn key={c.id} onClick={()=>setCat(c.id)} c={'whitespace-nowrap border '+(cat===c.id?'bg-black text-white':'bg-white')}>{c.name}</Btn>)}
   <input type="number" min="0" value={max} onChange={e=>setMax(e.target.value)} placeholder="Max price ₨" className="border rounded-full px-3 text-sm w-32 ml-auto"/></div>
  {!filtering&&<><Sec title="Featured" list={prods.filter(p=>p.featured)} {...h}/><Sec title="New Arrivals" list={prods.slice(0,4)} {...h}/>
   <Sec title="Best Sellers" list={prods.filter(p=>p.category_id===bs)} {...h}/><Sec id="offers" title="Special Offers" list={prods.filter(p=>p.sale_price)} {...h}/></>}
  <Sec title={filtering?'Results':'All Products'} list={list} {...h}/>
  {!list.length&&<p className="text-center py-10 text-gray-500">No products found. Try another search or category.</p>}
  <footer className="bg-black text-white mt-10"><div className="max-w-6xl mx-auto px-4 py-10 grid sm:grid-cols-3 gap-6 text-sm text-white/80">
   <div id="about"><Logo c="text-xl text-white"/><p className="mt-2">Glam By Rohan brings trending fashion and beauty to customers across Pakistan, with cash on delivery.</p></div>
   <div id="contact"><b className="text-white">Contact</b><p>WhatsApp: +{WA}</p><p>Email: hello@glambyrohan.com</p><a className="underline" href={`https://wa.me/${WA}`}>Chat on WhatsApp</a></div>
   <div><b className="text-white">Follow us</b><p><a href="https://instagram.com/" className="underline">Instagram</a> · <a href="https://facebook.com/" className="underline">Facebook</a> · <a href="https://tiktok.com/" className="underline">TikTok</a></p></div></div>
   <p className="text-center text-xs pb-6 text-white/50">© {new Date().getFullYear()} Glam By Rohan</p></footer>
  <a href={`https://wa.me/${WA}`} aria-label="WhatsApp" className="fixed bottom-4 right-4 z-30 bg-green-500 text-white rounded-full w-12 h-12 grid place-items-center text-xl shadow-lg">💬</a>
  {view&&<Modal close={()=>setView(null)}>
   <div className="aspect-square bg-blush rounded-2xl overflow-hidden">{view.images?.[img]&&<img src={view.images[img]} alt={view.name} className="w-full h-full object-cover"/>}</div>
   <div className="flex gap-2 mt-2 overflow-x-auto">{(view.images||[]).map((u,i)=><img key={u} src={u} onClick={()=>setImg(i)} alt="" className={'w-14 h-14 object-cover rounded-lg cursor-pointer '+(i===img?'ring-2 ring-rose':'')}/>)}</div>
   <h2 className="font-display text-2xl mt-3">{view.name}</h2>
   <div className="my-1"><b className="text-rosedeep text-lg">{PKR(price(view))}</b>{view.sale_price&&<s className="ml-2 text-gray-400">{PKR(view.price)}</s>}</div>
   <p className="text-sm text-gray-600 whitespace-pre-line">{view.description}</p>
   <p className="text-sm my-2">{view.stock>0?`In stock (${view.stock} left)`:'Out of stock'}</p>
   <Btn c={'w-full py-3 '+pink} disabled={!view.stock} onClick={()=>{add(view);setView(null)}}>Add to Cart</Btn></Modal>}
  {open&&<Modal close={()=>setOpen(false)}><h2 className="font-display text-2xl mb-3">Your Cart</h2>
   {!lines.length&&<p className="text-gray-500">Your cart is empty. Add something you love.</p>}
   {lines.map(l=><div key={l.p.id} className="flex items-center gap-3 py-2 border-b">
    <div className="w-14 h-14 bg-blush rounded-lg overflow-hidden">{l.p.images?.[0]&&<img src={l.p.images[0]} alt="" className="w-full h-full object-cover"/>}</div>
    <div className="flex-1 text-sm"><p className="font-medium">{l.p.name}</p><p>{PKR(price(l.p))}</p></div>
    <Btn c="border" onClick={()=>qty(l.p.id,-1)}>−</Btn><span>{l.qty}</span><Btn c="border" disabled={l.qty>=l.p.stock} onClick={()=>qty(l.p.id,1)}>+</Btn>
    <button aria-label="Remove" onClick={()=>qty(l.p.id,-999)}>🗑</button></div>)}
   {lines.length>0&&<><p className="flex justify-between font-semibold my-3"><span>Total</span><span>{PKR(total)}</span></p>
    <Btn c={'w-full py-3 '+pink} onClick={()=>{setOpen(false);setCo(true)}}>Proceed to Checkout</Btn></>}</Modal>}
  {co&&<Checkout lines={lines} total={total} close={()=>setCo(false)} onDone={o=>{setCo(false);setCart([]);setDone(o)}}/>}
  {done&&<Modal close={()=>setDone(null)}><h2 className="font-display text-2xl">Order confirmed 🎉</h2>
   <p className="text-sm mt-2">Thank you, {done.f.name}. Order <b>#{done.id.slice(0,8).toUpperCase()}</b> is placed. Pay {PKR(done.total)} in cash when it arrives at {done.f.address}, {done.f.city}.</p>
   <ul className="text-sm my-3">{done.lines.map(l=><li key={l.p.id}>{l.p.name} × {l.qty}</li>)}</ul>
   <a href={`https://wa.me/${WA}?text=${encodeURIComponent(`Hi Glam By Rohan, I placed order #${done.id.slice(0,8).toUpperCase()}`)}`}><Btn c="w-full py-3 bg-green-500 text-white">Message us on WhatsApp</Btn></a></Modal>}
 </div>}

function Orders(){
 const [o,setO]=useState([]),[flash,setF]=useState('')
 const S=['Pending','Confirmed','Processing','Shipped','Delivered','Cancelled']
 useEffect(()=>{sb.from('orders').select('*').order('created_at',{ascending:false}).then(r=>setO(r.data||[]))
  const ch=sb.channel('orders').on('postgres_changes',{event:'INSERT',schema:'public',table:'orders'},p=>{setO(x=>[p.new,...x]);setF(`New order from ${p.new.name} — ${PKR(p.new.total)}`)
   try{Notification.permission==='granted'&&new Notification('New order',{body:p.new.name})}catch{}}).subscribe()
  try{Notification.requestPermission()}catch{}
  return()=>{sb.removeChannel(ch)}},[])
 const setS=async(id,status)=>{await sb.from('orders').update({status}).eq('id',id);setO(x=>x.map(y=>y.id===id?{...y,status}:y))}
 const sales=o.filter(x=>x.status!=='Cancelled').reduce((s,x)=>s+Number(x.total),0)
 return <div>{flash&&<div className="bg-rose text-white rounded-xl p-3 mb-3" onClick={()=>setF('')}>{flash}</div>}
  <div className="grid grid-cols-3 gap-3 mb-4 text-center">{[['Orders',o.length],['Pending',o.filter(x=>x.status==='Pending').length],['Sales',PKR(sales)]].map(([a,b])=><div key={a} className="bg-white rounded-xl p-3 border"><p className="text-xs text-gray-500">{a}</p><b>{b}</b></div>)}</div>
  {o.map(x=><div key={x.id} className="bg-white border rounded-xl p-4 mb-3 text-sm">
   <div className="flex justify-between flex-wrap gap-2"><b>#{x.id.slice(0,8).toUpperCase()} · {new Date(x.created_at).toLocaleString('en-PK')}</b>
    <select value={x.status} onChange={e=>setS(x.id,e.target.value)} className="border rounded px-2">{S.map(s=><option key={s}>{s}</option>)}</select></div>
   <p className="mt-1">{x.name} · {x.phone}{x.whatsapp&&` · WA ${x.whatsapp}`}</p><p>{x.address}, {x.city}</p>{x.notes&&<p className="italic">“{x.notes}”</p>}
   <ul className="my-2">{x.items.map(i=><li key={i.id}>{i.name} × {i.qty} — {PKR(i.price*i.qty)}</li>)}</ul>
   <div className="flex justify-between items-center"><b>Total {PKR(x.total)} (COD)</b><a className="text-green-600 underline" href={`https://wa.me/${waNum(x.whatsapp||x.phone)}?text=${encodeURIComponent(`Assalam o Alaikum ${x.name}, your Glam By Rohan order #${x.id.slice(0,8).toUpperCase()} is ${x.status}.`)}`}>WhatsApp customer</a></div></div>)}
  {!o.length&&<p className="text-gray-500">No orders yet. New orders appear here instantly.</p>}</div>}

function Products({cats}){
 const [list,setL]=useState([]),[f,setF]=useState(null),[busy,setB]=useState(false),[files,setFiles]=useState([]),[err,setE]=useState('')
 const load=()=>sb.from('products').select('*').order('created_at',{ascending:false}).then(r=>setL(r.data||[]))
 useEffect(()=>{load()},[])
 const save=async e=>{e.preventDefault();setB(true);setE('')
  try{const urls=[...(f.images||[])]
   for(const file of files){const path=`${crypto.randomUUID()}-${file.name.replace(/[^\w.]/g,'_')}`
    const {error}=await sb.storage.from('products').upload(path,file);if(error)throw error
    urls.push(sb.storage.from('products').getPublicUrl(path).data.publicUrl)}
   const row={name:f.name,description:f.description||'',price:+f.price,sale_price:f.sale_price?+f.sale_price:null,category_id:f.category_id||null,stock:+f.stock||0,featured:!!f.featured,published:f.published!==false,images:urls}
   const {error}=f.id?await sb.from('products').update(row).eq('id',f.id):await sb.from('products').insert(row)
   if(error)throw error;setF(null);setFiles([]);load()}catch(x){setE(x.message)}setB(false)}
 const patch=async(p,v)=>{await sb.from('products').update(v).eq('id',p.id);load()}
 const del=async p=>{confirm(`Delete "${p.name}"?`)&&(await sb.from('products').delete().eq('id',p.id),load())}
 const set=k=>e=>setF({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value})
 return <div><Btn c={pink} onClick={()=>setF({published:true})}>+ Add product</Btn>
  {f&&<Modal close={()=>setF(null)}><form onSubmit={save} className="space-y-2">
   <h3 className="font-display text-xl">{f.id?'Edit product':'New product'}</h3>
   <input required placeholder="Name" value={f.name||''} onChange={set('name')} className="w-full border rounded-xl px-3 py-2"/>
   <textarea placeholder="Description" value={f.description||''} onChange={set('description')} className="w-full border rounded-xl px-3 py-2"/>
   <div className="grid grid-cols-3 gap-2">{[['price','Price'],['sale_price','Sale price'],['stock','Stock']].map(([k,l])=><input key={k} required={k!=='sale_price'} type="number" min="0" placeholder={l} value={f[k]??''} onChange={set(k)} className="border rounded-xl px-3 py-2"/>)}</div>
   <select value={f.category_id||''} onChange={set('category_id')} className="w-full border rounded-xl px-3 py-2"><option value="">No category</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
   <div className="flex gap-2 flex-wrap">{(f.images||[]).map(u=><span key={u} className="relative"><img src={u} alt="" className="w-14 h-14 object-cover rounded"/><button type="button" aria-label="Remove image" className="absolute -top-1 -right-1 bg-black text-white rounded-full w-5 h-5 text-xs" onClick={()=>setF({...f,images:f.images.filter(x=>x!==u)})}>×</button></span>)}</div>
   <input type="file" accept="image/*" multiple onChange={e=>setFiles([...e.target.files])}/>
   <label className="flex gap-2"><input type="checkbox" checked={!!f.featured} onChange={set('featured')}/>Featured</label>
   <label className="flex gap-2"><input type="checkbox" checked={f.published!==false} onChange={set('published')}/>Published</label>
   {err&&<p className="text-red-600 text-sm">{err}</p>}<Btn c={'w-full '+pink} disabled={busy}>{busy?'Saving…':'Save product'}</Btn></form></Modal>}
  <div className="mt-4 space-y-2">{list.map(p=><div key={p.id} className="bg-white border rounded-xl p-3 flex items-center gap-3 text-sm flex-wrap">
   <div className="w-12 h-12 bg-blush rounded overflow-hidden">{p.images?.[0]&&<img src={p.images[0]} alt="" className="w-full h-full object-cover"/>}</div>
   <div className="flex-1 min-w-32"><b>{p.name}</b><p>{PKR(price(p))} · stock {p.stock}</p></div>
   <Btn c="border" onClick={()=>patch(p,{featured:!p.featured})}>{p.featured?'★ Featured':'☆ Feature'}</Btn>
   <Btn c="border" onClick={()=>patch(p,{published:!p.published})}>{p.published?'Unpublish':'Publish'}</Btn>
   <Btn c="border" onClick={()=>setF(p)}>Edit</Btn><Btn c="border text-red-600" onClick={()=>del(p)}>Delete</Btn></div>)}
   {!list.length&&<p className="text-gray-500">No products yet. Add your first one.</p>}</div></div>}

function Cats({cats,reload}){
 const [n,setN]=useState('')
 const add=async e=>{e.preventDefault();await sb.from('categories').insert({name:n});setN('');reload()}
 const ren=async c=>{const v=prompt('Rename category',c.name);v&&(await sb.from('categories').update({name:v}).eq('id',c.id),reload())}
 const del=async c=>{confirm(`Delete "${c.name}"?`)&&(await sb.from('categories').delete().eq('id',c.id),reload())}
 return <div><form onSubmit={add} className="flex gap-2 mb-3"><input required value={n} onChange={e=>setN(e.target.value)} placeholder="New category" className="border rounded-full px-4 flex-1"/><Btn c={pink}>Add</Btn></form>
  {cats.map(c=><div key={c.id} className="bg-white border rounded-xl p-3 mb-2 flex justify-between"><b>{c.name}</b><span><Btn onClick={()=>ren(c)}>Rename</Btn><Btn c="text-red-600" onClick={()=>del(c)}>Delete</Btn></span></div>)}</div>}

function Admin(){
 const [s,setS]=useState(null),[ok,setOk]=useState(null),[tab,setTab]=useState('Orders'),[cats,setC]=useState([]),[em,setEm]=useState(''),[pw,setPw]=useState(''),[err,setE]=useState('')
 useEffect(()=>{sb.auth.getSession().then(r=>setS(r.data.session));const {data}=sb.auth.onAuthStateChange((_,x)=>setS(x));return()=>data.subscription.unsubscribe()},[])
 const reload=()=>sb.from('categories').select('*').order('name').then(r=>setC(r.data||[]))
 useEffect(()=>{if(s){sb.rpc('is_admin').then(r=>setOk(!!r.data));reload()}else setOk(null)},[s])
 const login=async e=>{e.preventDefault();const {error}=await sb.auth.signInWithPassword({email:em,password:pw});setE(error?.message||'')}
 if(!s)return <div className="min-h-screen grid place-items-center bg-black"><form onSubmit={login} className="bg-white rounded-3xl p-6 w-80 space-y-3"><Logo c="text-2xl block text-center"/><p className="text-center text-sm text-gray-500">Admin sign in</p>
  <input required type="email" placeholder="Email" value={em} onChange={e=>setEm(e.target.value)} className="w-full border rounded-xl px-3 py-2"/>
  <input required type="password" placeholder="Password" value={pw} onChange={e=>setPw(e.target.value)} className="w-full border rounded-xl px-3 py-2"/>
  {err&&<p className="text-red-600 text-sm">{err}</p>}<Btn c={'w-full '+pink}>Sign in</Btn></form></div>
 if(ok===false)return <div className="min-h-screen grid place-items-center text-center p-6"><div><p className="mb-3">This account is not authorized as an admin.</p><Btn c={pink} onClick={()=>sb.auth.signOut()}>Sign out</Btn></div></div>
 if(!ok)return <p className="p-6">Loading…</p>
 return <div className="min-h-screen bg-pink-50/50 font-sans"><header className="bg-black text-white px-4 py-3 flex items-center justify-between"><Logo c="text-lg"/><Btn c="border border-white/40" onClick={()=>sb.auth.signOut()}>Sign out</Btn></header>
  <div className="max-w-4xl mx-auto p-4"><div className="flex gap-2 mb-4">{['Orders','Products','Categories'].map(t=><Btn key={t} onClick={()=>setTab(t)} c={tab===t?'bg-black text-white':'bg-white border'}>{t}</Btn>)}</div>
   {tab==='Orders'&&<Orders/>}{tab==='Products'&&<Products cats={cats}/>}{tab==='Categories'&&<Cats cats={cats} reload={reload}/>}</div></div>}

export default function App(){return location.pathname.startsWith('/admin')?<Admin/>:<Store/>}
