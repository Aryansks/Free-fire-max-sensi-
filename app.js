
// App JS for FF Sensi Store (front-end only, localStorage based)
const DATA = {
  companies: {
    "Samsung": ["Galaxy S22","Galaxy S21","Galaxy A53","Galaxy M33"],
    "Xiaomi": ["Redmi Note 12","Redmi 11","Mi 11 Lite","POCO X5"],
    "OnePlus": ["OnePlus 9","OnePlus Nord 2","OnePlus 11"],
    "Realme": ["Realme 11","Realme 10 Pro","Realme Narzo 50"],
    "OPPO": ["OPPO Reno8","OPPO A57","OPPO F21"],
    "Vivo": ["Vivo V27","Vivo Y22","Vivo X80"],
    "iPhone": ["iPhone 13","iPhone 12","iPhone SE (2022)"],
    "Infinix": ["Hot 30","Note 12"]
  },
  sensiPresets: {
    default: { overall: "90 / 90", ADS: "180", note: "Good general preset" },
    "Galaxy S22": { overall:"88 / 92", ADS:"175", note:"Samsung AMOLED balance" },
    "Redmi Note 12": { overall:"92 / 92", ADS:"185" },
    "POCO X5": { overall:"94 / 95", ADS:"190" },
    "iPhone 13": { overall:"85 / 85", ADS:"165" },
    "OnePlus 11": { overall:"90 / 93", ADS:"180" }
  }
};

// localStorage helpers
const lsGet = (k, fallback) => { try{ const v = localStorage.getItem(k); return v?JSON.parse(v):fallback; }catch(e){return fallback} };
const lsSet = (k,v) => localStorage.setItem(k, JSON.stringify(v));

if(!lsGet('ff_users', null)) lsSet('ff_users', {});
if(!lsGet('ff_requests', null)) lsSet('ff_requests', []);
if(!lsGet('ff_cart', null)) lsSet('ff_cart', []);

// refs
const loginView = document.getElementById('loginView');
const homeView = document.getElementById('homeView');
const devView = document.getElementById('devView');
const welcomeText = document.getElementById('welcomeText');
const currentUserLabel = document.getElementById('currentUserLabel');
const openSensiBtn = document.getElementById('openSensi');
const postSensiArea = document.getElementById('postSensiArea');
const companyListEl = document.getElementById('companyList');
const modelsArea = document.getElementById('modelsArea');
const modelsList = document.getElementById('modelsList');
const modelSearch = document.getElementById('modelSearch');
const openCartBtn = document.getElementById('openCartBtn');
const cartContent = document.getElementById('cartContent');
const cartBadge = document.getElementById('cartBadge');
const myRequestsEl = document.getElementById('myRequests');
const userRequestsArea = document.getElementById('userRequestsArea');
const sensiResultArea = document.getElementById('sensiResultArea');
const sensiValuesEl = document.getElementById('sensiValues');
const devRequestsEl = document.getElementById('devRequests');
const modalRoot = document.getElementById('modalRoot');

let currentUser = null;
let selectedCompany = null;

// auth
document.getElementById('loginBtn').addEventListener('click', ()=>{
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value.trim();
  if(!u||!p){ alert('Enter username and password'); return; }
  if(u==='FF999' && p==='FF999'){ currentUser = { username:'FF999', role:'dev' }; showDev(); return; }
  const users = lsGet('ff_users', {});
  if(!users[u]){ users[u] = { pass:p, approved:false, approvedSensi:null }; lsSet('ff_users', users); }
  else if(users[u].pass !== p){ alert('Wrong password'); return; }
  currentUser = { username:u, role:'user' };
  showHome();
});

document.getElementById('guestBtn').addEventListener('click', ()=>{
  currentUser = { username:'Guest_' + Math.floor(Math.random()*10000), role:'user' };
  const users = lsGet('ff_users', {});
  users[currentUser.username] = { pass:'', approved:false, approvedSensi:null };
  lsSet('ff_users', users);
  showHome();
});

function showLogin(){ loginView.classList.remove('hidden'); homeView.classList.add('hidden'); devView.classList.add('hidden'); currentUserLabel.textContent='Not logged'; }
function showHome(){
  loginView.classList.add('hidden'); devView.classList.add('hidden'); homeView.classList.remove('hidden');
  currentUserLabel.textContent = currentUser.username;
  welcomeText.textContent = 'Logged in as ' + currentUser.username + (currentUser.role==='dev'?' (Developer)':' (PRO PLAYER)');
  postSensiArea.classList.add('hidden'); modelsArea.classList.add('hidden');
  userRequestsArea.classList.remove('hidden');
  renderCart(); renderUserRequests(); renderSensiIfApproved();
}
function showDev(){ loginView.classList.add('hidden'); homeView.classList.add('hidden'); devView.classList.remove('hidden'); currentUserLabel.textContent = currentUser.username + ' (DEV)'; renderDevRequests(); }

openSensiBtn.addEventListener('click', ()=>{ postSensiArea.classList.remove('hidden'); renderCompanies(); });

function renderCompanies(){
  companyListEl.innerHTML = '';
  Object.keys(DATA.companies).forEach(comp => {
    const el = document.createElement('div'); el.className='company'; el.textContent = comp;
    el.addEventListener('click', ()=>{ document.querySelectorAll('.company').forEach(c=>c.classList.remove('active')); el.classList.add('active'); selectedCompany = comp; renderModels(comp); });
    companyListEl.appendChild(el);
  });
}

function renderModels(company){
  modelsArea.classList.remove('hidden'); modelSearch.value='';
  const models = DATA.companies[company]||[];
  modelsList.innerHTML='';
  models.forEach(m => {
    const row = document.createElement('div'); row.className='model-item';
    row.innerHTML = `<div><strong>${m}</strong><div class="muted">${company}</div></div>
      <div style="display:flex;gap:8px">
        <button class="btn ghost" data-model="${m}" data-company="${company}">Add to Cart</button>
        <button class="btn primary" data-model="${m}" data-company="${company}">Purchase Now</button>
      </div>`;
    modelsList.appendChild(row);
  });
  modelsList.querySelectorAll('button').forEach(b=>{
    b.addEventListener('click', ()=>{
      const model = b.getAttribute('data-model'); const company = b.getAttribute('data-company');
      if(b.textContent.includes('Add')) addToCart({company, model}); else purchaseNow({company, model});
    });
  });
}

modelSearch.addEventListener('input', ()=>{
  const q = modelSearch.value.trim().toLowerCase();
  Array.from(modelsList.children).forEach(n=>{ n.style.display = n.textContent.toLowerCase().includes(q)?'flex':'none'; });
});
document.getElementById('clearSearch').addEventListener('click', ()=>{ modelSearch.value=''; modelSearch.dispatchEvent(new Event('input')); });

// cart
function getCart(){ return lsGet('ff_cart', []); }
function setCart(v){ lsSet('ff_cart', v); }
function addToCart(item){ const cart = getCart(); cart.push(item); setCart(cart); renderCart(); alert(item.model + ' added to cart'); }
function renderCart(){ const cart = getCart(); cartContent.innerHTML=''; if(!cart.length){ cartContent.innerHTML = '<p class="muted">Cart is empty.</p>'; cartBadge.classList.add('hidden'); return; } cartBadge.classList.remove('hidden'); cartBadge.textContent = cart.length;
  const list = document.createElement('div'); list.className='cart-list'; cart.forEach((it,idx)=>{ const r = document.createElement('div'); r.className='req-card'; r.innerHTML = `<div><strong>${it.model}</strong><div class="muted">${it.company}</div></div><div><button class="btn ghost" data-idx="${idx}">Remove</button></div>`; list.appendChild(r); });
  const cont = document.createElement('div'); cont.style.marginTop='12px'; cont.innerHTML = `<button id="continueBtn" class="btn primary">Continue</button>`;
  cartContent.appendChild(list); cartContent.appendChild(cont);
  list.querySelectorAll('button').forEach(b=>{ b.addEventListener('click', ()=>{ const idx = +b.getAttribute('data-idx'); const cart = getCart(); cart.splice(idx,1); setCart(cart); renderCart(); }); });
  document.getElementById('continueBtn').addEventListener('click', ()=>{ const cart = getCart(); if(cart.length) purchaseNow(cart[0]); });
}

document.getElementById('openCartBtn').addEventListener('click', ()=>{ document.querySelector('.panel-right').scrollIntoView({behavior:'smooth'}); });

// purchase flow
function purchaseNow(item){ showPurchaseModal(item); }
function showPurchaseModal(item){
  modalRoot.innerHTML=''; modalRoot.classList.remove('hidden');
  const node = document.createElement('div'); node.className='modal'; node.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3>Purchase ${item.model}</h3><button id="closeModal" class="btn ghost">Close</button>
      </div>
      <p class="muted">Fill details to send request to developer. After acceptance you'll see the sensitivity on your Home.</p>
      <label>First name</label><input id="pfname" type="text">
      <label>Last name</label><input id="plname" type="text">
      <label>In-game UID</label><input id="puid" type="text">
      <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end"><button id="sendReq" class="btn primary">Send Request</button></div>
    </div>`;
  modalRoot.appendChild(node);
  document.getElementById('closeModal').addEventListener('click', ()=>{ modalRoot.classList.add('hidden'); modalRoot.innerHTML=''; });
  document.getElementById('sendReq').addEventListener('click', ()=>{
    const fn = document.getElementById('pfname').value.trim();
    const ln = document.getElementById('plname').value.trim();
    const uid = document.getElementById('puid').value.trim();
    if(!fn||!ln||!uid){ alert('Fill all fields'); return; }
    const reqs = lsGet('ff_requests', []);
    const id = 'R'+Date.now();
    const req = { id, user: currentUser.username, firstName:fn, lastName:ln, uid, company:item.company, model:item.model, status:'pending', createdAt:new Date().toISOString() };
    reqs.push(req); lsSet('ff_requests', reqs);
    let cart = getCart(); const idx = cart.findIndex(c=>c.model===item.model && c.company===item.company); if(idx>=0){ cart.splice(idx,1); setCart(cart); }
    alert('Request sent to developer.');
    modalRoot.classList.add('hidden'); modalRoot.innerHTML='';
    renderCart(); renderUserRequests(); if(currentUser.role==='dev') renderDevRequests();
  });
}

// user requests
function renderUserRequests(){
  if(!currentUser) return;
  const reqs = lsGet('ff_requests', []); const mine = reqs.filter(r=>r.user===currentUser.username);
  myRequestsEl.innerHTML=''; if(!mine.length) myRequestsEl.innerHTML = '<p class="muted">No requests yet.</p>';
  mine.forEach(r => { const d = document.createElement('div'); d.className='req-card'; d.innerHTML = `<div><strong>${r.model}</strong><div class="muted">Status: ${r.status}</div><div class="tiny muted">UID: ${r.uid} • ${new Date(r.createdAt).toLocaleString()}</div></div>`; myRequestsEl.appendChild(d); });
  userRequestsArea.style.display = (currentUser && currentUser.role==='user')?'block':'none';
}

function renderSensiIfApproved(){
  const users = lsGet('ff_users', {}); const u = users[currentUser.username]; if(u && u.approved && u.approvedSensi){ sensiResultArea.classList.remove('hidden'); sensiValuesEl.innerHTML=''; const s = u.approvedSensi; Object.keys(s).forEach(k=>{ const p = document.createElement('div'); p.innerHTML = `<strong>${k}:</strong> <span class="muted">${s[k]}</span>`; sensiValuesEl.appendChild(p); }); } else sensiResultArea.classList.add('hidden');
}

// developer
function renderDevRequests(){
  const reqs = lsGet('ff_requests', []); devRequestsEl.innerHTML=''; if(!reqs.length) devRequestsEl.innerHTML = '<p class="muted">No requests.</p>';
  reqs.slice().reverse().forEach(r=>{
    const el = document.createElement('div'); el.className='req-card'; el.innerHTML = `<div><strong>${r.model}</strong><div class="muted">User: ${r.user} • UID: ${r.uid}</div><div class="tiny muted">${r.firstName} ${r.lastName} • ${new Date(r.createdAt).toLocaleString()}</div><div class="muted">Status: <strong>${r.status}</strong></div></div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn primary accept" data-id="${r.id}">Accept</button><button class="btn ghost reject" data-id="${r.id}">Reject</button></div>`;
    devRequestsEl.appendChild(el);
  });
  devRequestsEl.querySelectorAll('.accept').forEach(b=>{ b.addEventListener('click', ()=>{ handleAcceptRequest(b.getAttribute('data-id')); }); });
  devRequestsEl.querySelectorAll('.reject').forEach(b=>{ b.addEventListener('click', ()=>{ handleRejectRequest(b.getAttribute('data-id')); }); });
}

function handleAcceptRequest(id){
  const reqs = lsGet('ff_requests', []); const r = reqs.find(x=>x.id===id); if(!r) return alert('Request not found'); r.status='accepted'; lsSet('ff_requests', reqs);
  const users = lsGet('ff_users', {}); const u = users[r.user] || { pass:'', approved:false, approvedSensi:null };
  const preset = DATA.sensiPresets[r.model] || DATA.sensiPresets['default'];
  u.approved = true; u.approvedSensi = { Model: r.model, Company: r.company, ...preset };
  users[r.user] = u; lsSet('ff_users', users);
  alert('Request accepted and sensitivity assigned for ' + r.user);
  renderDevRequests();
}

function handleRejectRequest(id){
  const reqs = lsGet('ff_requests', []); const r = reqs.find(x=>x.id===id); if(!r) return alert('Request not found'); r.status='rejected'; lsSet('ff_requests', reqs); alert('Request rejected'); renderDevRequests();
}

// init
function init(){
  showLogin();
  window.addEventListener('keydown', (e)=>{ if(e.ctrlKey && e.shiftKey && e.key.toLowerCase()==='d'){ const code = prompt('Developer code:'); if(!code) return; const pass = prompt('Password:'); if(code==='FF999' && pass==='FF999'){ currentUser = { username:'FF999', role:'dev' }; showDev(); } else alert('Invalid developer credentials'); } });
  document.getElementById('openSensi').addEventListener('click', ()=>{});
}

init();

// reactive storage updates
window.addEventListener('storage', ()=>{ if(currentUser && currentUser.role==='dev') renderDevRequests(); if(currentUser && currentUser.role==='user'){ renderUserRequests(); renderSensiIfApproved(); renderCart(); } });
