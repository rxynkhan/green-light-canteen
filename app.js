'use strict';
const KEY='greenlight.v2', SESSION='greenlight.session.v2', OLD='greenlight.v1';
const page=document.body.dataset.page, app=document.getElementById('app'), modal=document.getElementById('modal');
const $=(s,p=document)=>p.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number.isFinite(n)?'Rs. '+n.toLocaleString('en-PK',{maximumFractionDigits:2}):'—';
const CATS=['Meals','Fast food','Snacks','Drinks'], STAGES=['Placed','Preparing','Ready','Collected'];
const seeds=[
['biryani','Chicken Biryani','Rice, chicken and raita',220,'Meals',30],
['burger','Crispy Chicken Burger','Chicken fillet, lettuce and sauce',280,'Fast food',20],
['roll','Chicken Paratha Roll','Grilled chicken in a paratha',180,'Fast food',25],
['sandwich','Club Sandwich','Chicken, egg and fresh vegetables',250,'Fast food',16],
['fries','Classic Fries','Crispy salted potato fries',120,'Snacks',25],
['chai','Doodh Patti Chai','Milk tea',60,'Drinks',50],
['lemon','Fresh Lemonade','Chilled lemon and mint',100,'Drinks',30],
['shake','Chocolate Shake','Chocolate and chilled milk',200,'Drinks',12],
['samosa','Chicken Samosa','Crisp pastry with chicken filling',70,'Snacks',30],
['pakora','Mixed Pakoras','Vegetable fritters',100,'Snacks',25],
['noodles','Chicken Chow Mein','Stir-fried noodles and chicken',240,'Meals',20],
['chaat','Chana Chaat','Chickpeas, vegetables and chutney',140,'Meals',25]
].map(([id,name,desc,price,cat,stock],photo)=>({id,name,desc,price,cat,stock,photo,enabled:true}));
const photos=Object.fromEntries(seeds.map(i=>[i.id,i.photo]));
let state, user=null, engine=null, engineFailed=false, view=page==='staff'?'overview':'menu', cat='All', search='', sort='default', orderFilter='All', cart={}, authRole='student', authMode='login', authMethod='username';
let toastTimer;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3500)}
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function fresh(){
  const old=read(OLD), menu=Array.isArray(old?.menu)?old.menu.map(i=>({...i,photo:photos[i.id]??null,enabled:true})):structuredClone(seeds); if(Array.isArray(old?.menu))for(const i of seeds)if(!menu.some(a=>a.id===i.id))menu.push(structuredClone(i));
  return {users:[],menu,orders:Array.isArray(old?.orders)?old.orders.map(o=>({...o,ownerId:null})):[],open:true,favourites:{},nextOrder:1+Math.max(0,...(old?.orders||[]).map(o=>Number(String(o.token).split('-').pop())||0))};
}
function load(){const stored=read(KEY);if(stored&&Array.isArray(stored.users)&&Array.isArray(stored.menu)&&Array.isArray(stored.orders))return stored;const next=fresh();localStorage.setItem(KEY,JSON.stringify(next));return next}
function save(next){try{localStorage.setItem(KEY,JSON.stringify(next));state=next;return true}catch{toast('Could not save changes. Browser storage may be full or disabled.');return false}}
function latest(){return read(KEY)||structuredClone(state)}
function session(){try{return JSON.parse(sessionStorage.getItem(SESSION))}catch{return null}}
function role(){const s=session();return state.users.find(a=>a.id===s?.id&&a.role===s?.role)||null}
function guard(required){state=latest();user=role();if(user?.role===required)return true;location.replace('index.html');return false}
function logout(){sessionStorage.removeItem(SESSION);location.href='index.html'}
function go(portal){location.replace(portal==='staff'?'staff.html':'student.html')}
function uid(){return crypto.randomUUID()}
function currentUser(){return state.users.find(a=>a.id===user?.id)}
const validUser=v=>/^(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9]{4,24}$/.test(v);
const validName=v=>/^[A-Za-z]+(?: +[A-Za-z]+)*$/.test(v)&&v.length>=2&&v.length<=60;
const validID=v=>/^IU[0-9]{2}-[0-9]{4}-[0-9]{4}$/.test(v);
const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
function hex(bytes){return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:120000},key,256)))}
async function newHash(password){const salt=hex(crypto.getRandomValues(new Uint8Array(16)));return {salt,hash:await passwordHash(password,salt)}}
function passwordValid(p){return p.length>=8&&p.length<=128}
function logo(){return '<div class="logo" aria-label="Green Light Campus Canteen"><span class="mark" aria-hidden="true"><i></i><i></i><i></i></span><span class="wordmark">greenlight<span>.</span><small>CAMPUS CANTEEN</small></span></div>'}
function field(label,name,opts={}){const {type='text',placeholder='',value='',extra='',hint=''}=opts;return `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${extra}>${hint?'<small>'+hint+'</small>':''}</label>`}
function pass(label,name='password',autocomplete='current-password'){return `<label class="field">${label}<span class="passwrap"><input type="password" name="${name}" autocomplete="${autocomplete}" required maxlength="128"><button type="button" data-action="toggle-pass">Show</button></span></label>`}
function err(form,msg,fieldName){const el=$('.error',form);if(el)el.textContent=msg;for(const e of form.querySelectorAll('[aria-invalid]'))e.removeAttribute('aria-invalid');if(fieldName&&form.elements[fieldName]){form.elements[fieldName].setAttribute('aria-invalid','true');form.elements[fieldName].focus()}}
function auth(){
  const hasStaff=state.users.some(a=>a.role==='staff');
  if(authRole==='staff'&&!hasStaff)authMode='setup';
  if(authRole==='staff'&&hasStaff&&authMode==='setup')authMode='login';
  const register=authMode==='register', setup=authMode==='setup', create=register||setup;
  if(create&&authRole==='student'&&!register)authMode='register';
  const title=register?'Create your account':setup?'Set up staff access':'Sign in';
  app.innerHTML=`<div class="auth"><aside class="auth-art">${logo()}<div class="auth-copy"><div class="auth-photo" role="img" aria-label="A campus lunch tray with biryani, tea and a paratha roll"></div><div class="auth-identity"><span>Iqra University</span><span>Campus Canteen</span></div></div></aside><section class="auth-main"><div class="auth-card"><h1>${title}</h1><p class="muted">${setup?'Create the first staff account for this browser.':register?'Register with your Iqra University ID.':'Choose your portal to continue.'}</p><div class="seg" aria-label="Account type"><button class="${authRole==='student'?'active':''}" data-action="auth-role" data-value="student">Student</button><button class="${authRole==='staff'?'active':''}" data-action="auth-role" data-value="staff">Staff</button></div><form id="authForm" class="form" novalidate>${create?field('Full name','displayName',{placeholder:'e.g. Rayyan Khan',extra:'required autocomplete="name" maxlength="60"',hint:'Letters and spaces only.'})+field('Username','username',{placeholder:'e.g. rayyan26',extra:'required autocomplete="username" maxlength="24"',hint:'4–24 characters; letters and numbers required.'})+(register?field('University ID','universityId',{placeholder:'IU09-0326-0449',extra:'required maxlength="14"'}):'')+pass('Password','password','new-password')+pass('Confirm password','confirm','new-password')+ '<small>Use at least 8 characters. Do not reuse a real account password.</small>':`<div class="seg" ${authRole==='staff'?'hidden':''}><button type="button" data-action="auth-method" data-value="username" class="${authMethod==='username'?'active':''}">Username</button><button type="button" data-action="auth-method" data-value="id" class="${authMethod==='id'?'active':''}">University ID</button></div>${field(authMethod==='id'&&authRole==='student'?'University ID':'Username','identifier',{placeholder:authMethod==='id'&&authRole==='student'?'IU09-0326-0449':'Your username',extra:'required autocomplete="username" maxlength="60"'})}${pass('Password')}` }<p class="error" role="alert"></p><button class="primary full" type="submit">${create?'Create '+(setup?'staff account':'account'):'Sign in'}</button></form>${authRole==='student'?`<p class="bottom">${register?'Already registered?':'New student?'} <button data-action="auth-mode" class="linkbutton">${register?'Sign in':'Create account'}</button></p>`:''}<p class="local-note">Accounts and orders are stored in this browser only. Do not enter sensitive or official credentials.</p></div></section></div>`;
  $('#authForm').onsubmit=authSubmit;
}
async function authSubmit(e){
 e.preventDefault();const form=e.target,f=new FormData(form),btn=$('button[type=submit]',form);err(form,'');btn.disabled=true;
 try{
  state=latest();if(authMode==='register'||authMode==='setup'){
   const displayName=String(f.get('displayName')).trim().replace(/ +/g,' '),username=String(f.get('username')).trim(),universityId=String(f.get('universityId')||'').trim().toUpperCase(),password=String(f.get('password')||''),isStaff=authMode==='setup';
   if(!validName(displayName))return err(form,'Enter a valid name using letters and spaces.','displayName');
   if(!validUser(username))return err(form,'Username must be 4–24 letters and numbers, with at least one of each.','username');
   if(!isStaff&&!validID(universityId))return err(form,'Enter an ID in this format: IU09-0326-0449.','universityId');
   if(!passwordValid(password))return err(form,'Password must be 8–128 characters.','password');
   if(password!==f.get('confirm'))return err(form,'Passwords do not match.','confirm');
   const credentials=await newHash(password);const next=latest();
   if(next.users.some(a=>same(a.username,username)))return err(form,'This username is already taken.','username');
   if(!isStaff&&next.users.some(a=>a.universityId===universityId))return err(form,'This University ID is already registered.','universityId');
   if(isStaff&&next.users.some(a=>a.role==='staff'))return err(form,'A staff account is already configured. Sign in instead.');
   const account={id:uid(),role:isStaff?'staff':'student',displayName,username,universityId:isStaff?null:universityId,...credentials,created:new Date().toISOString()};
   next.users.push(account);if(!save(next))return;sessionStorage.setItem(SESSION,JSON.stringify({id:account.id,role:account.role}));go(account.role);
  }else{
   const identifier=String(f.get('identifier')||'').trim(),password=String(f.get('password')||'');
   if(!identifier||!password)return err(form,'Enter your login details.');
   const account=state.users.find(a=>a.role===authRole&&(authRole==='student'&&authMethod==='id'?same(a.universityId,identifier):same(a.username,identifier)));
   if(!account||await passwordHash(password,account.salt)!==account.hash)return err(form,'Incorrect login details.');
   sessionStorage.setItem(SESSION,JSON.stringify({id:account.id,role:account.role}));go(account.role);
  }
 }catch(error){console.error(error);err(form,'Could not complete this request. Use a secure browser session and try again.')}finally{btn.disabled=false}
}
function cpp(total,price,qty,stock){if(!engine)return NaN;return engine._checkout_add_line(total,price,qty,stock)}
function sumCpp(values){if(!engine)return NaN;let t=0;for(const n of values){if(n===0)continue;t=cpp(t,n,1,1);if(t<0)return NaN}return t}
function cartTotal(lines){if(!engine)return NaN;let total=0;for(const {item,q} of lines){total=cpp(total,item.price,q,item.stock);if(total<0)return NaN}return total}
function cartLines(){return Object.entries(cart).map(([id,q])=>({item:state.menu.find(i=>i.id===id&&i.enabled),q})).filter(x=>x.item)}
function cartCount(){return Object.values(cart).reduce((a,b)=>a+b,0)}
const studentNav=[['menu','Menu','▤'],['orders','My orders','▧'],['favourites','Favourites','♡'],['profile','My account','◎']];
const staffNav=[['overview','Overview','▥'],['queue','Order queue','▧'],['menu','Menu & stock','▤'],['history','Order history','◷'],['students','Students','◎'],['settings','Settings','⚙']];
function labelView(){return (page==='staff'?staffNav:studentNav).find(a=>a[0]===view)?.[1]||'Dashboard'}
function ownOrders(){return state.orders.filter(o=>o.ownerId===user.id)}
function liveOrders(){return state.orders.filter(o=>!['Collected','Cancelled'].includes(o.status))}
function activeOrders(orders){return orders.filter(o=>!['Collected','Cancelled'].includes(o.status))}
function favouriteIDs(){return state.favourites?.[user.id]||[]}
function initials(name){return name.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase()}
function layout(){
 const rules=page==='staff'?staffNav:studentNav, count=page==='staff'?liveOrders().length:activeOrders(ownOrders()).length;
 const navigation=rules.map(([id,label,icon])=>`<button class="${view===id?'active':''}" ${view===id?'aria-current="page"':''} data-action="nav" data-value="${id}">${page==='staff'?'<span class="navicon n-'+id+'" aria-hidden="true">'+icon+'</span>':''}<span>${label}</span>${['queue','orders'].includes(id)&&count?`<span class="count">${count}</span>`:''}</button>`).join('');
 const status=`<span class="status-dot ${state.open?'':'closed'}">${state.open?'Canteen open':'Canteen closed'}</span>`;
 const profile=`<button class="profile-button" data-action="nav" data-value="${page==='staff'?'settings':'profile'}" aria-label="My account"><span class="avatar">${esc(initials(user.displayName))}</span><span>${esc(user.displayName)}</span></button>`;
 if(page==='student'){
   app.innerHTML=`<div class="student-shell"><header class="student-topbar"><div class="student-topbar-inner">${logo()}<nav class="student-navigation" aria-label="Student navigation">${navigation}</nav><div class="student-actions"><button class="cart-nav" data-action="show-cart"><span class="cart-symbol" aria-hidden="true"></span> Cart <span class="cart-count">${cartCount()}</span></button>${profile}<button class="signout-nav" data-action="logout">Sign out</button></div></div></header><main class="content student-content" id="main"></main><footer class="footer student-footer"><span>greenlight.</span><span>Iqra University · Smart Campus Canteen</span>${status}</footer></div>`;
 }else{
   app.innerHTML=`<div class="shell"><aside class="sidebar" id="sidebar">${logo()}<p class="role">Staff workspace</p><nav class="navigation" aria-label="Staff navigation">${navigation}</nav><div class="sidebottom"><div class="staff-side-status">${status}</div><button data-action="logout">Sign out <span aria-hidden="true">↗</span></button><p>Iqra University</p></div></aside><div class="mobile-overlay" data-action="close-nav"></div><div class="workspace"><header class="topbar"><button class="hamburger" data-action="open-nav" aria-label="Open navigation">☰</button><div class="crumb">Staff / <strong>${esc(labelView())}</strong></div><div class="topactions"><span class="header-date">${esc(new Date().toLocaleDateString('en-PK',{day:'numeric',month:'short',year:'numeric'}))}</span>${profile}</div></header><main class="content" id="main"></main><footer class="footer">Green Light · Staff workspace</footer></div></div>`;
 }
}
function head(title,desc='',action=''){return `<div class="pagehead"><div><h1>${title}</h1>${desc?'<p>'+desc+'</p>':''}</div>${action}</div>`}
function empty(title,desc='',action=''){return `<div class="empty"><h3>${title}</h3>${desc?'<p>'+desc+'</p>':''}${action}</div>`}
function nav(next){if(!(page==='staff'?staffNav:studentNav).some(a=>a[0]===next))return;view=next;orderFilter='All';if(page==='student'&&['menu','favourites'].includes(next)){cat='All';search='';sort='default'}render();window.scrollTo(0,0)}
function render(){
 if(!guard(page))return;
 if(page==='student'){for(const id of Object.keys(cart)){const i=state.menu.find(x=>x.id===id&&x.enabled);if(!i||i.stock===0)delete cart[id];else cart[id]=Math.min(cart[id],i.stock)}}
 layout();const main=$('#main');
 if(page==='student'){if(view==='menu'||view==='favourites')studentMenu(main);else if(view==='orders')studentOrders(main);else profile(main)}
 else{if(view==='overview')overview(main);else if(view==='queue'||view==='history')staffOrders(main);else if(view==='menu')staffMenu(main);else if(view==='students')students(main);else settings(main)}
}
function studentMenu(main){
 const isFav=view==='favourites';
 main.innerHTML=(isFav?head('Favourites','Your saved food and drinks.'):`<section class="menu-feature"><div class="feature-copy"><div class="feature-location"><span class="feature-dot"></span> Iqra University · Canteen</div><h1>Campus menu<span>.</span></h1><p>Hi, ${esc(user.displayName.split(' ')[0])}. Browse the menu and choose a pickup time.</p><div class="feature-bottom"><span class="feature-status ${state.open?'':'closed'}">${state.open?'Open for orders':'Currently closed'}</span><span>Pay at pickup</span></div></div><div class="feature-photo" role="img" aria-label="Lunch at the campus canteen"></div></section><div class="menu-heading"><h2>What’s on the menu</h2><span>${state.menu.filter(i=>i.enabled).length} items available to browse</span></div>`)+(!state.open?'<div class="notice">The canteen is currently closed. You can browse the menu, but orders are paused.</div>':'')+`<div class="menu-layout"><section><div class="toolbar"><input class="search" id="search" type="search" value="${esc(search)}" placeholder="Search food and drinks" aria-label="Search food and drinks"><select class="filter" id="sort" aria-label="Sort menu"><option value="default">Recommended</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div><div class="categories" aria-label="Food categories">${['All',...CATS].map(c=>`<button data-action="category" data-value="${c}" class="${cat===c?'active':''}">${c}</button>`).join('')}</div><div class="food-grid" id="foodGrid"></div></section><aside id="cart" class="cart"></aside></div>`;
 $('#sort').value=sort;$('#search').oninput=e=>{search=e.target.value;renderGrid()};$('#sort').onchange=e=>{sort=e.target.value;renderGrid()};renderGrid();renderCart();
}
function renderGrid(){
 const favs=favouriteIDs();let items=state.menu.filter(i=>i.enabled&&(view!=='favourites'||favs.includes(i.id))&&(cat==='All'||i.cat===cat)&&`${i.name} ${i.desc}`.toLowerCase().includes(search.toLowerCase()));
 if(sort!=='default')items.sort((a,b)=>sort==='low'?a.price-b.price:b.price-a.price);
 $('#foodGrid').innerHTML=items.length?items.map(i=>{const p=Number.isInteger(i.photo)?i.photo:null,pos=p===null?'':`${(p%4)*100/3}% ${5.5556+Math.floor(p/4)*44.4444}%`;return `<article class="food-card"><div class="food-image" data-photo="${p??''}" style="--pos:${pos}" role="img" aria-label="${esc(i.name)}"></div><div class="food-body"><div class="food-meta"><span>${esc(i.cat)}</span><button class="fav ${favs.includes(i.id)?'on':''}" data-action="fav" data-id="${esc(i.id)}" aria-label="${favs.includes(i.id)?'Remove from':'Add to'} favourites">${favs.includes(i.id)?'♥':'♡'}</button></div><h3>${esc(i.name)}</h3><p class="food-desc">${esc(i.desc)}</p><div class="food-meta"><span class="${i.stock===0?'badge out':''}">${i.stock?i.stock+' available':'Sold out'}</span></div><div class="food-bottom"><span class="price">${money(i.price)}</span><button class="primary small" data-action="add" data-id="${esc(i.id)}" ${!state.open||i.stock<=(cart[i.id]||0)||!engine?'disabled':''}>Add +</button></div></div></article>`}).join(''):empty('No items found','Try another search or category.');
}
function renderCart(){
 const el=$('#cart');if(!el)return;const lines=cartLines(),total=cartTotal(lines);
 el.innerHTML=`<div class="cart-heading"><h2>Your order</h2><span>${cartCount()} ${cartCount()===1?'item':'items'}</span></div>${lines.length?lines.map(({item:i,q})=>`<div class="cart-line"><div><p>${esc(i.name)}</p><div class="qty"><button data-action="qty" data-id="${esc(i.id)}" data-value="-1" aria-label="Remove one ${esc(i.name)}">−</button><span>${q}</span><button data-action="add" data-id="${esc(i.id)}" aria-label="Add one ${esc(i.name)}" ${q>=i.stock||!state.open?'disabled':''}>+</button></div></div><strong>${money(cpp(0,i.price,q,i.stock))}</strong></div>`).join('')+`<div class="cart-total"><span>Total</span><span>${money(total)}</span></div><button class="primary full" data-action="checkout" ${!engine||!state.open?'disabled':''}>Checkout</button><p class="fine">Pay at the counter when you collect.</p>` :empty('Your cart is empty','Add items from the menu to start your order.')}${!engine?`<p class="fine">${engineFailed?'C++ checkout could not load. Refresh to retry.':'Loading checkout…'}</p>`:''}`;
}
function updateCart(){if(view==='menu'||view==='favourites'){renderGrid();renderCart();const b=$('[data-action="show-cart"]');if(b){const count=$('.cart-count',b);if(count)count.textContent=cartCount();else b.textContent='Cart ('+cartCount()+')'}}}
function add(id){if(!guard('student')||!state.open||!engine)return;const i=state.menu.find(x=>x.id===id&&x.enabled);if(!i)return;const q=(cart[id]||0)+1;if(cpp(0,i.price,q,i.stock)<0)return toast('Not enough stock.');cart[id]=q;updateCart()}
function openCheckout(){
 if(!guard('student')||!engine||!state.open||!cartLines().length)return;
 modal.innerHTML=`<h2>Complete your order</h2><form class="form" id="checkoutForm"><p class="muted">${esc(user.displayName)} · ${esc(user.universityId)}</p><label class="field">Pickup time<select name="pickup"><option>As soon as ready</option><option>In 15 minutes</option><option>In 30 minutes</option><option>In 45 minutes</option></select></label><label class="field">Order note (optional)<textarea maxlength="150" name="note" placeholder="Dietary or preparation requests"></textarea></label><div class="cart-total">Total <span>${money(cartTotal(cartLines()))}</span></div><p class="error" role="alert"></p><div class="modal-actions"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button class="primary">Place order</button></div><p class="fine">No online payment. Pay at pickup.</p></form>`;modal.showModal();$('#checkoutForm').onsubmit=checkout;
}
function checkout(e){
 e.preventDefault();if(!guard('student')||!engine)return;const f=new FormData(e.target),next=latest();if(!next.open)return err(e.target,'The canteen is closed.');const items=[];let total=0;
 for(const [id,q] of Object.entries(cart)){const i=next.menu.find(a=>a.id===id&&a.enabled);if(!i)return err(e.target,'An item is no longer available. Close checkout and update your cart.');total=cpp(total,i.price,q,i.stock);if(total<0||!Number.isFinite(total))return err(e.target,'Stock or item details changed. Update your cart.');items.push({id,name:i.name,price:i.price,q})}
 if(!items.length)return err(e.target,'Your cart is empty.');
 for(const i of items)next.menu.find(a=>a.id===i.id).stock-=i.q;
 const serial=Math.max(next.nextOrder||1,1+Math.max(0,...next.orders.map(o=>Number(String(o.token).split('-').pop())||0)));
 const o={id:uid(),ownerId:user.id,token:'GL-'+String(serial).padStart(4,'0'),name:user.displayName,student:user.universityId,items,total,status:'Placed',date:new Date().toISOString(),pickup:String(f.get('pickup')),note:String(f.get('note')).trim().slice(0,150)};
 next.orders.unshift(o);next.nextOrder=serial+1;if(save(next)){cart={};modal.close();nav('orders');toast('Order '+o.token+' placed.')}
}
function dateFmt(v){return new Date(v).toLocaleString('en-PK',{dateStyle:'medium',timeStyle:'short'})}
function badge(s){return `<span class="badge ${esc(s.toLowerCase())}">${esc(s)}</span>`}
function orderCard(o,staff=false){
 const canCancel=o.status==='Placed',canAdvance=staff&&STAGES.includes(o.status)&&o.status!=='Collected';
 return `<article class="order"><div class="ordertop"><div><h3>${esc(o.token)}${staff?' · '+esc(o.name):''}</h3><p class="meta">${esc(dateFmt(o.date))}${staff?' · '+esc(o.student):''} · ${esc(o.pickup)}</p></div>${badge(o.status)}</div><p class="items">${o.items.map(i=>`${i.q} × ${esc(i.name)}`).join(' · ')}</p>${o.note?'<p class="meta">Note: '+esc(o.note)+'</p>':''}${o.status!=='Cancelled'?'<div class="progress">'+STAGES.map((s,k)=>`<span class="${k<=STAGES.indexOf(o.status)?'done':''}">${s}</span>`).join('')+'</div>':''}<div class="orderbottom"><div><strong>${money(o.total)}</strong><p class="meta">${o.status==='Collected'?'Paid at pickup':o.status==='Cancelled'?'No payment due':'Pay at pickup'}</p></div><div class="actions">${canAdvance?`<button class="primary small" data-action="advance" data-id="${esc(o.id)}">${{Placed:'Start preparing',Preparing:'Mark ready',Ready:'Collect & record payment'}[o.status]}</button>`:''}${canCancel?`<button class="secondary small" data-action="cancel" data-id="${esc(o.id)}">Cancel order</button>`:''}${!staff?`<button class="secondary small" data-action="receipt" data-id="${esc(o.id)}">Receipt</button><button class="secondary small" data-action="reorder" data-id="${esc(o.id)}">Reorder</button>`:''}</div></div></article>`;
}
function orderFilters(){return `<div class="categories">${['All',...STAGES,'Cancelled'].map(s=>`<button class="${orderFilter===s?'active':''}" data-action="order-filter" data-value="${s}">${s}</button>`).join('')}</div>`}
function studentOrders(main){const orders=ownOrders().filter(o=>orderFilter==='All'||o.status===orderFilter);main.innerHTML=head('My orders','Track pickup status and view past purchases.')+orderFilters()+`<div class="orders">${orders.length?orders.map(o=>orderCard(o)).join(''):empty('No orders here','Your orders will appear here when you place them.','<button class="primary" data-action="nav" data-value="menu">Browse menu</button>')}</div>`}
function updateOrder(id,advance){
 const required=advance?'staff':page;if(!guard(required))return;const next=latest(),o=next.orders.find(a=>a.id===id);if(!o||(page==='student'&&o.ownerId!==user.id))return;
 if(advance){if(!STAGES.includes(o.status)||o.status==='Collected')return;o.status=STAGES[STAGES.indexOf(o.status)+1];if(o.status==='Collected')o.paidAt=new Date().toISOString()}
 else{if(o.status!=='Placed')return;if(!confirm('Cancel '+o.token+'?'))return;o.status='Cancelled';for(const line of o.items){const i=next.menu.find(a=>a.id===line.id);if(i)i.stock+=line.q}}
 if(save(next)){render();toast(o.token+' · '+o.status)}
}
function download(name,content,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function receipt(id){if(!guard('student'))return;const o=ownOrders().find(a=>a.id===id);if(!o)return;download(o.token+'-receipt.txt',['GREEN LIGHT · Order receipt',o.token,dateFmt(o.date),o.name+' · '+o.student,...o.items.map(i=>i.q+' x '+i.name+' @ '+money(i.price)),'Total: '+money(o.total),'Status: '+o.status,'Payment: '+(o.status==='Collected'?'Paid at pickup':o.status==='Cancelled'?'No payment due':'Pay at pickup')].join('\n'))}
function profile(main){main.innerHTML=head('My account','Manage your account details.')+`<div class="panel profile-panel"><h2>Personal information</h2><form class="form" id="profileForm">${field('Display name','displayName',{value:user.displayName,extra:'required maxlength="60"'})}${field('Username','username',{value:user.username,extra:'readonly'})}${field('University ID','universityId',{value:user.universityId,extra:'readonly'})}<p class="error" role="alert"></p><button class="primary">Save changes</button></form></div>`;$('#profileForm').onsubmit=e=>{e.preventDefault();if(!guard('student'))return;const n=String(new FormData(e.target).get('displayName')).trim().replace(/ +/g,' ');if(!validName(n))return err(e.target,'Use letters and spaces only.','displayName');const next=latest();next.users.find(a=>a.id===user.id).displayName=n;if(save(next)){render();toast('Profile updated.')}}}
function localDay(v){const d=new Date(v);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function statsCard(label,value){return `<div class="stat"><p class="label">${label}</p><div class="value">${value}</div></div>`}
function overview(main){
 const today=localDay(new Date()),todayOrders=state.orders.filter(o=>localDay(o.date)===today),paid=state.orders.filter(o=>o.status==='Collected'),todayPaid=paid.filter(o=>localDay(o.paidAt||o.date)===today),low=state.menu.filter(i=>i.enabled&&i.stock<=5),live=liveOrders();
 const days=Array.from({length:7},(_,k)=>{const d=new Date();d.setDate(d.getDate()-6+k);return {label:d.toLocaleDateString('en-PK',{weekday:'short'}),total:sumCpp(paid.filter(o=>localDay(o.paidAt||o.date)===localDay(d)).map(o=>o.total))}});
 const max=Math.max(1,...days.map(d=>Number.isFinite(d.total)?d.total:0));
 main.innerHTML=head('Overview','Canteen operations and sales',`<button class="secondary" data-action="export">Export orders</button>`)+`<div class="stats">${statsCard('Orders placed today',todayOrders.length)}${statsCard('Collected sales today',money(sumCpp(todayPaid.map(o=>o.total))))}${statsCard('Active orders',live.length)}${statsCard('Low-stock items',low.length)}</div><div class="twocol"><section class="panel"><h2>Collected sales · last 7 days</h2><div class="chart" aria-label="Daily collected sales">${days.map(d=>`<div class="chart-item"><div class="chart-track"><div class="bar" style="height:${Number.isFinite(d.total)?d.total/max*100:0}%" title="${money(d.total)}"></div></div><small>${d.label}<br>${Number.isFinite(d.total)?d.total.toLocaleString('en-PK'):'—'}</small></div>`).join('')}</div><p class="fine">PKR · Payments recorded at collection</p></section><section class="panel"><h2>Inventory alerts</h2>${low.length?low.map(i=>`<div class="list-row"><span>${esc(i.name)}</span><span class="badge ${i.stock===0?'out':'low'}">${i.stock} left</span></div>`).join(''):'<p class="muted">All active items have sufficient stock.</p>'}<button class="secondary small" style="margin-top:14px" data-action="nav" data-value="menu">Manage inventory</button></section></div><div class="sectionhead"><h2>Active orders</h2><button class="secondary small" data-action="nav" data-value="queue">View queue</button></div><div class="orders">${live.length?live.slice(0,5).map(o=>orderCard(o,true)).join(''):empty('No active orders','New orders will appear here.')}</div>`;
}
function staffOrders(main){let orders=view==='queue'?liveOrders():state.orders.filter(o=>['Collected','Cancelled'].includes(o.status));orders=orders.filter(o=>orderFilter==='All'||o.status===orderFilter);main.innerHTML=head(view==='queue'?'Order queue':'Order history',view==='queue'?'Prepare and collect incoming orders.':'Review completed and cancelled orders.',`<button class="secondary" data-action="export">Export CSV</button>`)+orderFilters()+`<div class="orders">${orders.length?orders.map(o=>orderCard(o,true)).join(''):empty('No orders here','Orders matching this status will appear here.')}</div>`}
function staffMenu(main){main.innerHTML=head('Menu & stock','Set prices, availability and inventory quantities.','<button class="primary" data-action="edit">Add menu item</button>')+`<div class="tablewrap"><table class="data"><thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Stock</th><th>Availability</th><th>Actions</th></tr></thead><tbody>${state.menu.map(i=>`<tr><td>${esc(i.name)}</td><td>${esc(i.cat)}</td><td>${money(i.price)}</td><td>${i.stock} ${i.stock<=5?'<span class="badge low">Low</span>':''}</td><td>${badge(!i.enabled?'Hidden':i.stock?'Open':'Out')}</td><td><div class="actions"><button class="secondary small" data-action="edit" data-id="${esc(i.id)}">Edit</button><button class="secondary small" data-action="toggle-item" data-id="${esc(i.id)}">${i.enabled?'Hide':'Publish'}</button><button class="danger small" data-action="delete-item" data-id="${esc(i.id)}">Delete</button></div></td></tr>`).join('')}</tbody></table></div>`}
function editMenu(id){if(!guard('staff'))return;const i=state.menu.find(a=>a.id===id)||{name:'',desc:'',price:'',stock:'',cat:CATS[0]};
 modal.innerHTML=`<h2>${id?'Edit menu item':'Add menu item'}</h2><form class="form" id="editForm">${field('Item name','name',{value:i.name,extra:'required maxlength="60"'})}${field('Description','desc',{value:i.desc,extra:'required maxlength="120"'})}<div class="form-row">${field('Price (PKR)','price',{value:i.price,type:'number',extra:'required min="1" max="10000" step="1"'})}${field('Stock quantity','stock',{value:i.stock,type:'number',extra:'required min="0" max="9999" step="1"'})}</div><label class="field">Category<select name="cat">${CATS.map(c=>`<option ${c===i.cat?'selected':''}>${c}</option>`).join('')}</select></label><p class="error" role="alert"></p><div class="modal-actions"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button class="primary">Save item</button></div></form>`;modal.showModal();
 $('#editForm').onsubmit=e=>{e.preventDefault();if(!guard('staff'))return;const f=new FormData(e.target),name=String(f.get('name')).trim(),desc=String(f.get('desc')).trim(),price=Number(f.get('price')),stock=Number(f.get('stock')),cat=String(f.get('cat'));if(!engine)return err(e.target,'C++ engine is unavailable. Refresh to retry.');if(!name||!desc||!Number.isInteger(price)||price>10000||!Number.isInteger(stock)||stock<0||stock>9999||cpp(0,price,1,Math.max(1,stock))<0||!CATS.includes(cat))return err(e.target,'Enter valid item details and whole-number price and stock.');const next=latest(),existing=next.menu.find(a=>a.id===id);if(id&&!existing)return err(e.target,'This item no longer exists.');if(existing)Object.assign(existing,{name,desc,price,stock,cat});else next.menu.push({id:uid(),name,desc,price,stock,cat,enabled:true,photo:null});if(save(next)){modal.close();render();toast('Menu updated.')}};
}
function students(main){const list=state.users.filter(a=>a.role==='student');main.innerHTML=head('Students','Registered student accounts on this browser.')+(list.length?`<div class="tablewrap"><table class="data"><thead><tr><th>Name</th><th>Username</th><th>University ID</th><th>Orders</th><th>Joined</th></tr></thead><tbody>${list.map(a=>`<tr><td>${esc(a.displayName)}</td><td>${esc(a.username)}</td><td>${esc(a.universityId)}</td><td>${state.orders.filter(o=>o.ownerId===a.id).length}</td><td>${esc(new Date(a.created).toLocaleDateString('en-PK'))}</td></tr>`).join('')}</tbody></table></div>`:empty('No registered students','Students will appear here after registration.'))}
function settings(main){main.innerHTML=head('Settings','Manage canteen availability and staff access.')+`<section class="panel profile-panel"><h2>Canteen availability</h2><div class="list-row"><span>Accept new orders</span><button class="${state.open?'danger':'primary'}" data-action="toggle-open">${state.open?'Close canteen':'Open canteen'}</button></div><p class="fine">Existing orders can still be prepared and collected.</p></section><section class="panel profile-panel" style="margin-top:18px"><h2>Staff account</h2><p>${esc(user.displayName)} · ${esc(user.username)}</p><p class="fine">Staff credentials and account records are stored only in this browser. Frontend access controls are not production security.</p></section>`}
function exportOrders(){if(!guard('staff'))return;const rows=[['Order','Date','Name','Student ID','Status','Pickup','Items','Total PKR'],...state.orders.map(o=>[o.token,o.date,o.name,o.student,o.status,o.pickup,o.items.map(i=>i.q+' x '+i.name).join('; '),o.total])];const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+@\-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');download('green-light-orders.csv','\ufeff'+csv,'text/csv;charset=utf-8')}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;const {action,value,id}=b.dataset;
 if(action==='toggle-pass'){const input=b.previousElementSibling;input.type=input.type==='password'?'text':'password';b.textContent=input.type==='password'?'Show':'Hide';return}
 if(page==='login'){if(action==='auth-role'){authRole=value;authMode='login';authMethod='username';auth()}else if(action==='auth-mode'){authMode=authMode==='register'?'login':'register';auth()}else if(action==='auth-method'){authMethod=value;auth()}return}
 if(!guard(page))return;
 switch(action){
 case 'open-nav':$('#sidebar').classList.add('visible');break;case 'close-nav':$('#sidebar').classList.remove('visible');break;case 'logout':logout();break;case 'nav':nav(value);break;
 case 'show-cart':if(page==='student'){if(!['menu','favourites'].includes(view))nav('menu');$('#cart')?.scrollIntoView({behavior:'smooth',block:'start'})}break;
 case 'category':if(page==='student'){cat=value;document.querySelectorAll('[data-action=category]').forEach(x=>x.classList.toggle('active',x.dataset.value===cat));renderGrid()}break;
 case 'fav':if(page==='student'){const next=latest();next.favourites??={};const list=next.favourites[user.id]||[];next.favourites[user.id]=list.includes(id)?list.filter(x=>x!==id):[...list,id];if(save(next))renderGrid()}break;
 case 'add':add(id);break;case 'qty':if(page==='student'){if((cart[id]||0)<=1)delete cart[id];else cart[id]--;updateCart()}break;case 'checkout':openCheckout();break;
 case 'close-modal':modal?.close();break;case 'order-filter':orderFilter=value;render();break;case 'advance':if(page==='staff')updateOrder(id,true);break;case 'cancel':updateOrder(id,false);break;case 'receipt':receipt(id);break;
 case 'reorder':if(page==='student'){const o=ownOrders().find(x=>x.id===id);if(o&&state.open&&engine){for(const line of o.items){const i=state.menu.find(a=>a.id===line.id&&a.enabled);if(i){const q=Math.min(i.stock,(cart[i.id]||0)+line.q);if(q>0&&cpp(0,i.price,q,i.stock)>=0)cart[i.id]=q}}nav('menu');toast('Available items added to your cart.')}}break;
 case 'edit':editMenu(id);break;case 'toggle-item':case 'delete-item':if(page==='staff'){const next=latest(),i=next.menu.find(a=>a.id===id);if(!i)break;if(action==='delete-item'){if(liveOrders().some(o=>o.items.some(l=>l.id===id)))return toast('Complete active orders before deleting this item.');if(!confirm('Delete '+i.name+'?'))break;next.menu=next.menu.filter(a=>a.id!==id)}else i.enabled=!i.enabled;if(save(next)){render();toast('Menu updated.')}}break;
 case 'toggle-open':if(page==='staff'){const next=latest();next.open=!next.open;if(save(next)){render();toast(next.open?'Canteen opened.':'Canteen closed.')}}break;case 'export':exportOrders();break;
 }
});
window.addEventListener('storage',e=>{if(e.key===KEY){const before=user?.role==='student'?ownOrders().filter(o=>o.status==='Ready').length:0;state=latest();if(page==='login')auth();else{if(modal?.open)modal.close();render();if(user?.role==='student'&&ownOrders().filter(o=>o.status==='Ready').length>before)toast('An order is ready for pickup.')}}});
try{state=load();user=role();if(page==='login'){if(user)go(user.role);else auth()}else render()}catch(error){console.error(error);app.innerHTML='<main class="content"><h1>Storage unavailable</h1><p>Enable browser storage and reload Green Light.</p></main>'}
createCanteenModule().then(m=>{if(typeof m._checkout_add_line!=='function')throw Error('Missing C++ export');engine=m;if(page!=='login'&&user)render()}).catch(error=>{engineFailed=true;console.error(error);if(page!=='login'&&user)render()});
const photoProbe=new Image();photoProbe.onload=()=>document.body.classList.add('has-photos');photoProbe.src='food-sheet.webp';
