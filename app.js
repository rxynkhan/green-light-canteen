const KEY='greenlight.v1';
const seed=[
{id:'biryani',name:'Chicken Biryani',desc:'Fragrant rice, tender chicken & cooling raita.',price:220,cat:'Meals',icon:'🍛',stock:30,tint:'#f0e9db',tag:'Campus favourite'},
{id:'burger',name:'Crispy Chicken Burger',desc:'Golden chicken, fresh lettuce & house sauce.',price:280,cat:'Fast food',icon:'🍔',stock:20,tint:'#e8eddc',tag:'Freshly made'},
{id:'roll',name:'Chicken Paratha Roll',desc:'Grilled chicken wrapped in a flaky paratha.',price:180,cat:'Fast food',icon:'🌯',stock:25,tint:'#f1e5d9',tag:'Quick bite'},
{id:'sandwich',name:'Club Sandwich',desc:'Chicken, egg & crisp veggies on toasted bread.',price:250,cat:'Fast food',icon:'🥪',stock:16,tint:'#e7ebe0',tag:'Made to order'},
{id:'fries',name:'Classic Fries',desc:'Crispy golden fries with a pinch of sea salt.',price:120,cat:'Snacks',icon:'🍟',stock:25,tint:'#f5e9d8',tag:'Vegetarian'},
{id:'chai',name:'Doodh Patti Chai',desc:'A strong, comforting cup for your next class.',price:60,cat:'Drinks',icon:'☕',stock:50,tint:'#e8e3dd',tag:'Break-time essential'},
{id:'lemon',name:'Fresh Lemonade',desc:'Fresh lemon, chilled water & a little sweetness.',price:100,cat:'Drinks',icon:'🍋',stock:30,tint:'#edf0d9',tag:'Refreshing'},
{id:'shake',name:'Chocolate Shake',desc:'Chilled milk blended with chocolate goodness.',price:200,cat:'Drinks',icon:'🥤',stock:12,tint:'#e9e0d8',tag:'Something sweet'}];
let state;try{state=JSON.parse(localStorage.getItem(KEY))}catch{}if(!state||!Array.isArray(state.menu)||!Array.isArray(state.orders))state={menu:structuredClone(seed),orders:[]};
let cart={},view='menu',category='All items',search='',staffTab='queue',trayOpen=false;
const $=s=>document.querySelector(s),esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=n=>'Rs '+n.toLocaleString('en-PK');
const checkoutUnavailable = 'Checkout could not load. Refresh the page and try again.';
let checkoutEngine;
let checkoutMessage = 'Loading checkout…';
Promise.resolve()
    .then(() => createCanteenModule())
    .then(module => {
        if (typeof module._checkout_add_line !== 'function') {
            throw new Error('Missing C++ checkout function');
        }
        checkoutEngine = module;
        checkoutMessage = '';
    })
    .catch(() => {
        checkoutMessage = checkoutUnavailable;
    })
    .finally(updateCheckoutAvailability);

function updateCheckoutAvailability() {
    const form = $('#checkout');
    if (!form) return;
    form.querySelector('button').disabled = !checkoutEngine;
    const status = form.querySelector('#checkoutStatus');
    status.textContent = checkoutMessage;
    status.hidden = !checkoutMessage;
}

function persist(next=state){try{localStorage.setItem(KEY,JSON.stringify(next));state=next;return true}catch{toast('Storage is unavailable. Changes could not be saved.');return false}}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3000)}
function setView(v){view=v;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));render();window.scrollTo(0,0)}
function render(){const titles={menu:'Explore menu',orders:'My orders',staff:'Staff dashboard'};$('#breadcrumb').innerHTML='Canteen / <b>'+titles[view]+'</b>';$('#orderCount').textContent=state.orders.filter(o=>!['Collected','Cancelled'].includes(o.status)).length;$('#cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);if(view==='menu')renderMenu();else if(view==='orders')renderOrders();else renderStaff();if(trayOpen)renderTray()}
function renderMenu(){$('#main').innerHTML=`<div class="eyebrow">YOUR NEXT BREAK STARTS HERE</div><h1>Good food. Zero queue.</h1><p class="sub">A little hungry? Find your favourite and we’ll take it from here.</p><section class="hero"><div><div class="eyebrow">FRESH FROM THE CAMPUS KITCHEN</div><h2>Less waiting.<br>More lunch break.</h2><p>Pick your food. Place your order.<br>Collect when it’s ready.</p></div><div class="hero-art" aria-hidden="true"><div class="plate">🍛</div><span class="hero-tag">Made fresh, for you</span></div></section><div class="section-head"><div><h2>What’s on the menu?</h2><small>Fresh picks for every kind of craving</small></div><input class="search" id="search" type="search" placeholder="Search your favourites…" aria-label="Search menu" value="${esc(search)}"></div><div class="filters">${['All items','Meals','Fast food','Snacks','Drinks'].map(c=>`<button data-category="${c}" class="${category===c?'selected':''}">${c}</button>`).join('')}</div><div class="grid" id="foodGrid"></div>`;renderGrid();$('#search').addEventListener('input',e=>{search=e.target.value;renderGrid()})}
function renderGrid(){const items=state.menu.filter(i=>(category==='All items'||i.cat===category)&&(i.name+' '+i.desc).toLowerCase().includes(search.toLowerCase()));$('#foodGrid').innerHTML=items.length?items.map(i=>`<article class="food-card"><div class="food-art" style="--tint:${i.tint||'#e9eddf'}"><span class="tag">${i.stock?esc(i.tag||i.cat):'Sold out'}</span><span class="food" aria-hidden="true">${esc(i.icon)}</span></div><div class="food-info"><h3>${esc(i.name)}</h3><p>${esc(i.desc)}</p><div class="food-bottom"><span class="price"><small>PKR</small> ${i.price}</span><button class="add" data-add="${i.id}" aria-label="Add ${esc(i.name)}" ${i.stock<1?'disabled':''}>+</button></div><div class="stock">${i.stock>0?i.stock+' portions available':'Back soon'}</div></div></article>`).join(''):'<div class="empty"><h3>No items found</h3><p>Try another search or category.</p></div>'}
function add(id){const i=state.menu.find(x=>x.id===id);if(!i||i.stock<=(cart[id]||0))return toast('No more portions available.');cart[id]=(cart[id]||0)+1;$('#cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);if(trayOpen)renderTray();toast(i.name+' added to your tray')}
function renderTray(){const el=$('#tray');el.classList.toggle('visible',trayOpen);if(!trayOpen)return;const items=Object.entries(cart).map(([id,q])=>({...state.menu.find(i=>i.id===id),q})).filter(i=>i.id);el.innerHTML=`<div class="tray-head"><h2>Your tray</h2><button class="close" id="closeTray" aria-label="Close tray">×</button></div>${items.length?items.map(i=>`<div class="cart-line"><span class="cart-icon">${esc(i.icon)}</span><div class="cart-detail"><strong>${esc(i.name)}</strong><small>${money(i.price)}</small><div class="qty"><button data-qty="${i.id}" data-delta="-1" aria-label="Remove one ${esc(i.name)}">−</button>${i.q}<button data-qty="${i.id}" data-delta="1" aria-label="Add one ${esc(i.name)}">+</button></div></div><strong>${money(i.price*i.q)}</strong></div>`).join('')+`<div class="total"><span>Total</span><span>${money(items.reduce((s,i)=>s+i.price*i.q,0))}</span></div><form id="checkout"><label>Your name<input name="name" autocomplete="name" required minlength="2" maxlength="60" placeholder="e.g. Rayyan Khan"></label><label>Student ID<input name="student" required maxlength="30" placeholder="e.g. CS-2026-001"></label><label>Pickup<select name="pickup"><option>As soon as ready</option><option>In 15 minutes</option><option>In 30 minutes</option><option>In 45 minutes</option></select></label><label>Order note (optional)<input name="note" maxlength="150" placeholder="e.g. No spicy sauce"></label><button class="primary wide">Place order · ${money(items.reduce((s,i)=>s+i.price*i.q,0))}</button><p id="checkoutStatus" class="note" role="status"></p><p class="note">Pay at the counter when you collect your order. This is a local project demo.</p></form>`:'<div class="empty"><div class="symbol">🍽️</div><h3>Your tray is waiting</h3><p>Add something delicious from the menu.</p></div>'}`;$('#closeTray').onclick=()=>{trayOpen=false;renderTray()};if($('#checkout'))$('#checkout').onsubmit=checkout;updateCheckoutAvailability()}
function checkout(e) {
    e.preventDefault();
    if (!checkoutEngine) return toast(checkoutMessage);

    const form = new FormData(e.target);
    const name = form.get('name').trim();
    const student = form.get('student').trim();
    if (name.length < 2 || !student) {
        return toast('Please enter your name and student ID.');
    }

    // Read the latest saved menu in case another tab updated stock.
    let saved;
    try {
        saved = JSON.parse(localStorage.getItem(KEY));
    } catch {
        return toast('Storage is unavailable. The order could not be saved.');
    }
    const next = Array.isArray(saved?.menu) && Array.isArray(saved?.orders)
        ? saved : structuredClone(state);
    const items = [];
    let total = 0;

    for (const [id, q] of Object.entries(cart)) {
        const item = next.menu.find(entry => entry.id === id);
        if (!item) return toast('Stock changed. Please update your tray.');
        try {
            total = checkoutEngine._checkout_add_line(total, item.price, q, item.stock);
        } catch {
            checkoutEngine = undefined;
            checkoutMessage = checkoutUnavailable;
            updateCheckoutAvailability();
            return toast(checkoutMessage);
        }
        if (total === -1) return toast('Stock changed. Please update your tray.');
        if (!Number.isFinite(total) || total < 0) {
            return toast('A tray item has invalid details. Please update your tray.');
        }
        items.push({id, name: item.name, price: item.price, q});
    }
    if (!items.length) return;

    // Apply stock changes only after C++ has approved the entire order.
    for (const {id, q} of items) {
        next.menu.find(item => item.id === id).stock -= q;
    }
    const order = {
        id: crypto.randomUUID(),
        token: 'GL-' + String(next.orders.length + 1).padStart(3, '0'),
        name,
        student,
        pickup: form.get('pickup'),
        note: form.get('note').trim(),
        items,
        total,
        status: 'Placed',
        date: new Date().toISOString()
    };
    next.orders.unshift(order);
    if (!persist(next)) return;

    cart = {};
    trayOpen = false;
    $('#tray').classList.remove('visible');
    setView('orders');
    toast('Order ' + order.token + ' placed. Pay at pickup.');
}
const stages=['Placed','Preparing','Ready','Collected'];
function orderCard(o,staff=false){return `<article class="order-card"><div class="order-top"><div><h3>${esc(o.token)} <small>· ${esc(o.name)}</small></h3><small>${new Date(o.date).toLocaleString('en-PK',{dateStyle:'medium',timeStyle:'short'})} · ${esc(o.student)}</small></div><span class="badge ${o.status}">${o.status}</span></div><div class="order-items">${o.items.map(i=>`${i.q} × ${esc(i.name)}`).join(' &nbsp; · &nbsp; ')}</div>${o.status!=='Cancelled'?`<div class="steps" aria-label="${o.status}">${stages.map((s,k)=>`<span class="step ${k<=stages.indexOf(o.status)?'done':''}"></span>`).join('')}</div>`:''}${o.note?`<p class="note">Note: ${esc(o.note)}</p>`:''}<div class="order-end"><div><strong>${money(o.total)}</strong><br><small>${o.status==='Collected'?'Paid at pickup':o.status==='Cancelled'?'No payment due':'Pay at pickup'} · ${esc(o.pickup)}</small></div>${staff&&!['Collected','Cancelled'].includes(o.status)?`<button class="primary" data-progress="${o.id}">${{Placed:'Start preparing',Preparing:'Mark ready',Ready:'Collect & record payment'}[o.status]}</button>`:''}${o.status==='Placed'?`<button class="secondary" data-cancel="${o.id}">Cancel order</button>`:''}</div></article>`}
function renderOrders(){$('#main').innerHTML=`<div class="eyebrow">FROM KITCHEN TO COUNTER</div><h1>Your orders</h1><p class="sub">Track your food and show your order number at pickup.</p><div class="notice">Demo: orders are stored on this browser. Use the staff dashboard to update their status.</div>${state.orders.length?state.orders.map(o=>orderCard(o)).join(''):'<div class="empty" style="margin-top:24px"><div class="symbol">🍽️</div><h3>Your first order is one break away.</h3><p>Choose something from the menu to get started.</p><button class="primary" data-view="menu">Explore menu</button></div>'}`}
function renderStaff(){const active=state.orders.filter(o=>!['Collected','Cancelled'].includes(o.status)),collected=state.orders.filter(o=>o.status==='Collected');$('#main').innerHTML=`<div class="section-head"><div><div class="eyebrow">THE KITCHEN, AT A GLANCE</div><h1>Staff dashboard</h1><p class="sub">Manage orders, keep the menu fresh, and track sales.</p></div><button class="secondary" id="export">Export orders CSV</button></div><div class="notice">Demonstration controls · No staff authentication. All data stays on this browser.</div><div class="stats"><div class="stat"><small>Active orders</small><b>${active.length}</b></div><div class="stat"><small>Ready for pickup</small><b>${active.filter(o=>o.status==='Ready').length}</b></div><div class="stat"><small>Collected sales</small><b>${money(collected.reduce((s,o)=>s+o.total,0))}</b></div><div class="stat"><small>Available items</small><b>${state.menu.filter(i=>i.stock>0).length} / ${state.menu.length}</b></div></div><div class="staff-tabs"><button class="${staffTab==='queue'?'primary':'secondary'}" data-tab="queue">Order queue</button><button class="${staffTab==='menu'?'primary':'secondary'}" data-tab="menu">Manage menu</button><button class="${staffTab==='history'?'primary':'secondary'}" data-tab="history">History</button></div>${staffTab==='menu'?`<div class="section-head" style="margin:18px 0"><h2>Menu & stock</h2><button class="primary" id="addItem">Add item</button></div><div class="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>${state.menu.map(i=>`<tr><td>${esc(i.icon)} ${esc(i.name)}</td><td>${esc(i.cat)}</td><td>${money(i.price)}</td><td>${i.stock}</td><td><button data-edit="${i.id}">Edit</button><button data-stock="${i.id}">${i.stock?'Mark sold out':'Restock +10'}</button></td></tr>`).join('')}</tbody></table></div>`:(staffTab==='queue'?active:state.orders.filter(o=>['Collected','Cancelled'].includes(o.status))).map(o=>orderCard(o,true)).join('')||'<div class="empty"><div class="symbol">✓</div><h3>All clear here.</h3><p>Orders will appear here as they come in.</p></div>'}`;$('#export').onclick=exportOrders;if($('#addItem'))$('#addItem').onclick=()=>editItem()}
function editItem(id){const i=state.menu.find(x=>x.id===id)||{id:'',name:'',desc:'',price:100,stock:10,cat:'Meals',icon:'🍛'};$('#editTitle').textContent=id?'Edit menu item':'Add menu item';for(const key of ['id','name','desc','price','stock','cat','icon'])$('#editForm').elements[key].value=i[key];$('#editDialog').showModal()}
$('#editForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),id=f.get('id')||crypto.randomUUID(),price=Number(f.get('price')),stock=Number(f.get('stock'));if(!Number.isInteger(stock)||!Number.isFinite(price)||price<1||stock<0||!f.get('name').trim()||!f.get('desc').trim())return toast('Enter valid item details.');const next=structuredClone(state),idx=next.menu.findIndex(i=>i.id===id),item={...(next.menu[idx]||{}),id,name:f.get('name').trim(),desc:f.get('desc').trim(),price,stock,cat:f.get('cat'),icon:f.get('icon')};if(idx>=0)next.menu[idx]=item;else next.menu.push(item);if(persist(next)){$('#editDialog').close();render();toast('Menu updated')}};
$('#closeEdit').onclick=()=>$('#editDialog').close();
function exportOrders(){const rows=[['Order','Date','Student name','Student ID','Status','Pickup','Items','Total PKR'],...state.orders.map(o=>[o.token,o.date,o.name,o.student,o.status,o.pickup,o.items.map(i=>i.q+' x '+i.name).join('; '),o.total])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/^[=+@\-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='green-light-orders.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.view)setView(d.view);if(d.category){category=d.category;renderMenu()}if(d.add)add(d.add);if(d.qty){if(+d.delta>0)return add(d.qty);if(--cart[d.qty]<=0)delete cart[d.qty];render()}if(d.tab){staffTab=d.tab;renderStaff()}if(d.edit)editItem(d.edit);if(d.stock){const next=structuredClone(state),i=next.menu.find(i=>i.id===d.stock);i.stock=i.stock?0:10;if(persist(next))render()}if(d.progress){const next=structuredClone(state),o=next.orders.find(o=>o.id===d.progress);if(!o||!stages.includes(o.status)||o.status==='Collected')return;o.status=stages[stages.indexOf(o.status)+1];if(persist(next)){render();toast(o.token+' is '+o.status.toLowerCase())}}if(d.cancel){const next=structuredClone(state),o=next.orders.find(o=>o.id===d.cancel);if(o.status!=='Placed')return;o.status='Cancelled';o.items.forEach(item=>{const i=next.menu.find(i=>i.id===item.id);if(i)i.stock+=item.q});if(persist(next)){render();toast('Order cancelled. Stock restored.')}}});
$('#cartToggle').onclick=()=>{trayOpen=!trayOpen;renderTray()};document.addEventListener('keydown',e=>{if(e.key==='Escape'){trayOpen=false;renderTray()}});window.addEventListener('storage',e=>{if(e.key===KEY){try{const next=JSON.parse(e.newValue);if(next?.menu&&next?.orders){state=next;render()}}catch{}}});render();
