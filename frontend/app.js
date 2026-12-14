const money = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n||0));
const $ = s => document.querySelector(s);
const API_BASE = String(window.API_BASE || '').replace(/\/$/, '');
const DEMO_KEY = 'childfree-travel-budget-demo-v1';

function readDemo(){
  try{return JSON.parse(localStorage.getItem(DEMO_KEY)) || {trips:[],categories:[],transactions:[],users:[],next:{trips:1,categories:1,transactions:1}}}
  catch{return {trips:[],categories:[],transactions:[],users:[],next:{trips:1,categories:1,transactions:1}}}
}
function writeDemo(data){localStorage.setItem(DEMO_KEY,JSON.stringify(data));}
function demoApi(path, options={}){
  const method=(options.method||'GET').toUpperCase();
  const data=readDemo();
  const payload=options.body?JSON.parse(options.body):{};
  const parts=path.split('/').filter(Boolean);
  const entity=parts[0], id=parts[1]===undefined?null:Number(parts[1]);
  if(path==='/dashboard' && method==='GET'){
    const total_budget=data.trips.reduce((a,x)=>a+Number(x.total_budget),0);
    const total_expenses=data.transactions.reduce((a,x)=>a+Number(x.amount),0);
    return {total_budget,total_expenses,remaining_budget:total_budget-total_expenses,budget_used_percent:total_budget?Math.round(total_expenses/total_budget*100):0};
  }
  if(['trips','categories','transactions'].includes(entity)){
    const rows=data[entity];
    if(method==='GET' && id===null)return rows;
    if(method==='POST'){
      const idKey=entity==='trips'?'trip_id':entity==='categories'?'category_id':'transaction_id';
      const record={...payload,[idKey]:data.next[entity]++};
      rows.push(record);writeDemo(data);return record;
    }
    if(method==='DELETE' && id!==null){
      const index=rows.findIndex(x=>Number(x[entity==='trips'?'trip_id':entity==='categories'?'category_id':'transaction_id'])===id);
      if(index<0)throw new Error('Data tidak ditemukan');
      rows.splice(index,1);writeDemo(data);return {message:'Data dihapus'};
    }
  }
  if(path==='/register' && method==='POST'){
    if(data.users.some(u=>u.email===payload.email))throw new Error('Email sudah terdaftar');
    data.users.push(payload);writeDemo(data);return {message:'Registrasi berhasil'};
  }
  if(path==='/login' && method==='POST'){
    const user=data.users.find(u=>u.email===payload.email&&u.password===payload.password);
    if(!user)throw new Error('Email atau password tidak sesuai');
    return {user:{full_name:user.full_name,email:user.email}};
  }
  throw new Error('Endpoint demo tidak tersedia');
}
async function api(url, options={}){
  if(!API_BASE)return demoApi(url,options);
  const res=await fetch(`${API_BASE}${url}`,{headers:{'Content-Type':'application/json'},...options});
  const body=await res.json().catch(()=>({error:`Server mengembalikan respons tidak valid (${res.status})`}));
  if(!res.ok)throw new Error(body.error||'Request gagal');
  return body;
}
function toast(msg){const t=$('#toast');t.textContent=msg;t.style.display='block';setTimeout(()=>t.style.display='none',2600)}
function showPage(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('hidden',p.id!==id));document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===id));if(id==='dashboard')loadDashboard();if(id==='trips')loadTrips();if(id==='categories')loadCategories();if(id==='transactions')loadTransactions()}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
async function loadDashboard(){
 try{
  const [d,trips,tx,cats]=await Promise.all([api('/dashboard'),api('/trips'),api('/transactions'),api('/categories')]);
  $('#budget').textContent=money(d.total_budget);$('#expenses').textContent=money(d.total_expenses);$('#remaining').textContent=money(d.remaining_budget);
  $('#percent').textContent=`${d.budget_used_percent}% of budget used`;$('#progress').style.width=Math.min(d.budget_used_percent,100)+'%';
  $('#trip-preview').innerHTML=trips.map(t=>`<div class="preview-item"><span><b>${t.trip_name}</b><br><small class="muted">${t.destination} · ${t.start_date} – ${t.end_date}</small></span><b>${money(t.total_budget)}</b></div>`).join('')||'<div class="empty">No trips yet.</div>';
  $('#transaction-preview').innerHTML=tx.slice(-5).reverse().map(t=>{let c=cats.find(x=>x.category_id===Number(t.category_id));return `<div class="preview-item"><span><b>${t.description}</b><br><small class="muted">${c?.category_name||'Category'} · ${t.transaction_date}</small></span><b>${money(t.amount)}</b></div>`}).join('')||'<div class="empty">No transactions yet.</div>';
 }catch(e){toast(e.message)}
}
function formObject(form){return Object.fromEntries(new FormData(form).entries())}
function card(title,sub,actions){return `<article class="list-card"><h2>${title}</h2><p>${sub}</p><div class="actions">${actions}</div></article>`}
async function loadTrips(){
 try{const items=await api('/trips');$('#trips-list').innerHTML=items.map(t=>card(t.trip_name,`${t.destination} · ${t.start_date} – ${t.end_date}<br>Budget: ${money(t.total_budget)}`,`<button class="danger" onclick="removeItem('trips',${t.trip_id})">Delete</button>`)).join('')||'<div class="empty">No trips found.</div>'}
 catch(e){toast(e.message)}
}
async function loadCategories(){
 try{const items=await api('/categories');$('#categories-list').innerHTML=items.map(c=>card(c.category_name,c.description,`<button class="danger" onclick="removeItem('categories',${c.category_id})">Delete</button>`)).join('')||'<div class="empty">No categories found.</div>'}
 catch(e){toast(e.message)}
}
async function loadTransactions(){
 try{
  const [items,trips,cats]=await Promise.all([api('/transactions'),api('/trips'),api('/categories')]);
  $('#trip-select').innerHTML=trips.map(t=>`<option value="${t.trip_id}">${t.trip_name}</option>`).join('');
  $('#category-select').innerHTML=cats.map(c=>`<option value="${c.category_id}">${c.category_name}</option>`).join('');
  $('#transactions-list').innerHTML=items.slice().reverse().map(t=>{let trip=trips.find(x=>x.trip_id===Number(t.trip_id));let cat=cats.find(x=>x.category_id===Number(t.category_id));return card(t.description,`${trip?.trip_name||'Trip'} · ${cat?.category_name||'Category'} · ${t.transaction_date}<br>${money(t.amount)}`,`<button class="danger" onclick="removeItem('transactions',${t.transaction_id})">Delete</button>`)}).join('')||'<div class="empty">No transactions found.</div>';
 }catch(e){toast(e.message)}
}
async function removeItem(entity,id){if(!confirm('Hapus data ini?'))return;try{await api(`/${entity}/${id}`,{method:'DELETE'});toast('Data dihapus');if(entity==='trips')loadTrips();if(entity==='categories')loadCategories();if(entity==='transactions')loadTransactions();loadDashboard()}catch(e){toast(e.message)}}
window.removeItem=removeItem;
$('#trip-form').addEventListener('submit',async e=>{e.preventDefault();let x=formObject(e.target);x.total_budget=Number(x.total_budget);try{await api('/trips',{method:'POST',body:JSON.stringify(x)});e.target.reset();toast('Trip berhasil ditambahkan');loadTrips();loadDashboard()}catch(err){toast(err.message)}});
$('#category-form').addEventListener('submit',async e=>{e.preventDefault();try{await api('/categories',{method:'POST',body:JSON.stringify(formObject(e.target))});e.target.reset();toast('Category berhasil ditambahkan');loadCategories()}catch(err){toast(err.message)}});
$('#transaction-form').addEventListener('submit',async e=>{e.preventDefault();let x=formObject(e.target);x.trip_id=Number(x.trip_id);x.category_id=Number(x.category_id);x.amount=Number(x.amount);try{await api('/transactions',{method:'POST',body:JSON.stringify(x)});e.target.reset();toast('Transaction berhasil ditambahkan');loadTransactions();loadDashboard()}catch(err){toast(err.message)}});
$('#login-tab').onclick=()=>{$('#login-form').classList.remove('hidden');$('#register-form').classList.add('hidden');$('#login-tab').classList.add('active');$('#register-tab').classList.remove('active')};
$('#register-tab').onclick=()=>{$('#register-form').classList.remove('hidden');$('#login-form').classList.add('hidden');$('#register-tab').classList.add('active');$('#login-tab').classList.remove('active')};
$('#login-form').addEventListener('submit',async e=>{e.preventDefault();try{let r=await api('/login',{method:'POST',body:JSON.stringify(formObject(e.target))});$('#auth-message').textContent=`Welcome, ${r.user.full_name}!`;toast('Login berhasil')}catch(err){$('#auth-message').textContent=err.message}});
$('#register-form').addEventListener('submit',async e=>{e.preventDefault();try{let r=await api('/register',{method:'POST',body:JSON.stringify(formObject(e.target))});$('#auth-message').textContent=r.message;toast('Registrasi berhasil')}catch(err){$('#auth-message').textContent=err.message}});
if(!API_BASE){const note=document.createElement('div');note.className='demo-notice';note.textContent='Demo mode: data disimpan di browser ini (localStorage), belum tersambung ke backend Flask.';document.querySelector('main').prepend(note)}
loadDashboard();
