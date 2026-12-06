import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

const instruments = [
  { id:'2330', name:'台積電', type:'stock', sector:'半導體', price:1485, change:1.18, score:82, label:'research', observation:'營收趨勢穩健，均線偏多', risk:'估值與產業集中風險', fundamentals:['營收年增率 +12.4%','EPS 45.2','毛利率 56.1%','近四季獲利為正'], technical:['SMA 5 高於 SMA 20','KD 中性偏強','MACD 柱體翻正','量能接近 5 日均量'], holding:{shares:300,cost:1520,pnl:-10500,pct:-2.3}},
  { id:'2317', name:'鴻海', type:'stock', sector:'電子製造', price:226, change:-0.42, score:64, label:'caution', observation:'現金流穩定，短線動能轉弱', risk:'技術指標走弱，留意波動', fundamentals:['營收年增率 +8.1%','EPS 13.6','毛利率 6.2%','現金流維持正值'], technical:['SMA 5 接近 SMA 20','KD 高檔回落','MACD 柱體收斂','量能低於 5 日均量'], holding:{shares:1000,cost:232,pnl:-6000,pct:-2.6}},
  { id:'2454', name:'聯發科', type:'stock', sector:'IC 設計', price:1380, change:0.73, score:47, label:'avoid', observation:'獲利仍佳，短線波動增加', risk:'短期波動高於個人設定', fundamentals:['營收年增率 +5.7%','EPS 66.8','毛利率 49.3%','季度營收略有波動'], technical:['SMA 5 低於 SMA 20','KD 交叉向下','MACD 柱體轉弱','量能放大'], holding:{shares:0,cost:0,pnl:0,pct:0}},
  { id:'0050', name:'元大台灣50', type:'etf', sector:'市值型 ETF', price:71.25, change:0.82, score:79, label:'research', observation:'分散大型權值股，費用適中', risk:'台股與大型電子股集中', fundamentals:['追蹤指數：臺灣 50','總費用率 0.36%','規模 3,200 億','流動性：高'], technical:['SMA 5 高於 SMA 20','KD 中性偏強','MACD 柱體翻正','量能接近 5 日均量'], holding:{shares:4000,cost:74.8,pnl:-14200,pct:-4.7}},
  { id:'00878', name:'國泰永續高股息', type:'etf', sector:'高股息 ETF', price:23.18, change:0.35, score:61, label:'caution', observation:'配息紀錄可參考，不代表總報酬', risk:'成分股與配息可能變動', fundamentals:['追蹤指數：MSCI 臺灣 ESG 永續高股息','總費用率 0.47%','規模 3,700 億','歷史配息非未來保證'], technical:['SMA 5 接近 SMA 20','KD 中性','MACD 柱體持平','量能接近 5 日均量'], holding:{shares:0,cost:0,pnl:0,pct:0}},
  { id:'006208', name:'富邦台50', type:'etf', sector:'市值型 ETF', price:164.2, change:0.66, score:45, label:'avoid', observation:'追蹤大型權值股，與 0050 重疊', risk:'與現有部位可能高度重疊', fundamentals:['追蹤指數：臺灣 50','總費用率 0.23%','規模 1,600 億','與市值型 ETF 成分重疊'], technical:['SMA 5 接近 SMA 20','KD 高檔','MACD 柱體收斂','量能略低於均量'], holding:{shares:0,cost:0,pnl:0,pct:0}}
];
const labels = { research:'可進一步研究', caution:'需留意風險', avoid:'不建議納入' };
const state = { kind:'stock', label:'all', query:'', selected:null, user:null, auth:null, authApi:null, db:null, firestore:null };
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => [...root.querySelectorAll(sel)];
const fmt = n => new Intl.NumberFormat('zh-TW').format(n);
let toastTimer;
function toast(message){ const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2600); }
function scoreColor(label){ return label==='research'?'#4ba18f':label==='caution'?'#d4a24e':'#bd7470'; }
function renderRows(){
  const rows=instruments.filter(x=>x.type===state.kind&&(!state.query||(x.id+x.name+x.sector).toLowerCase().includes(state.query.toLowerCase()))&&(state.label==='all'||x.label===state.label)).sort((a,b)=>b.score-a.score);
  $('#researchRows').innerHTML=rows.length?rows.map(x=>`<tr data-id="${x.id}">
    <td><div class="asset-cell"><span class="asset-logo">${x.type==='etf'?'ETF':'TW'}</span><span class="asset-name"><strong>${x.name}</strong><small>${x.id} · ${x.sector}</small></span></div></td>
    <td><span class="price-cell"><strong>${x.price.toLocaleString('zh-TW',{minimumFractionDigits:x.price%1?2:0,maximumFractionDigits:2})}</strong><small class="${x.change>=0?'positive':'negative'}">${x.change>=0?'+':''}${x.change}% 示範漲跌</small></span></td>
    <td><span class="label-pill label-${x.label}">${labels[x.label]}</span><span class="score-wrap"><span class="score-track"><span class="score-fill" style="display:block;width:${x.score}%;background:${scoreColor(x.label)}"></span></span><small>${x.score} 分</small></span></td>
    <td><span class="observation">${x.observation}</span></td><td><span class="risk-note">${x.risk}</span></td><td><span class="row-arrow">›</span></td>
  </tr>`).join(''):`<tr><td colspan="6" class="empty-state">沒有符合條件的示範標的，試試其他關鍵字。</td></tr>`;
  $('#resultCount').textContent=`顯示 ${rows.length} 筆示範資料`;
  $$('#researchRows tr[data-id]').forEach(row=>row.addEventListener('click',()=>openDetails(row.dataset.id)));
}
function renderHoldings(){
  const holdings=instruments.filter(x=>x.holding.shares>0);
  $('#holdingsList').innerHTML=holdings.map(x=>`<div class="holding-row"><div class="holding-asset"><span class="asset-logo">${x.type==='etf'?'ETF':'TW'}</span><span><strong>${x.name}</strong><small>${fmt(x.holding.shares)} 股 · 成本 ${x.holding.cost}</small></span></div><div class="holding-value"><strong>NT$ ${fmt(x.price*x.holding.shares)}</strong><small>示範市值</small></div><div class="holding-pnl"><strong class="${x.holding.pnl<0?'negative':'positive'}">${x.holding.pnl<0?'−':'+'}$${fmt(Math.abs(x.holding.pnl))}</strong><small class="${x.holding.pnl<0?'negative':'positive'}">${x.holding.pct}%</small></div></div>`).join('');
}
function openModal(id){const el=document.getElementById(id);el.classList.add('open');el.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';const first=el.querySelector('button,select,input');first?.focus();}
function closeModal(el){el.classList.remove('open');el.setAttribute('aria-hidden','true');document.body.style.overflow='';}
function openDetails(id){
  const x=instruments.find(item=>item.id===id); if(!x)return; state.selected=x;
  $('#detailEyebrow').textContent=x.type==='etf'?'ETF OVERVIEW':'STOCK OVERVIEW';
  $('#detailTitle').textContent=`${x.name}　${x.id}`;
  $('#detailSubtitle').textContent=`${x.sector} · 示範資料 · 非即時行情`;
  $('#detailContent').innerHTML=`<div class="detail-price-row"><div class="detail-price">NT$ ${x.price.toLocaleString('zh-TW',{minimumFractionDigits:x.price%1?2:0,maximumFractionDigits:2})}<small>示範價格 · 資料時間 12/04 收盤</small></div><div class="detail-badge"><span class="label-pill label-${x.label}">${labels[x.label]}</span><div class="score-wrap"><span class="score-track"><span class="score-fill" style="display:block;width:${x.score}%;background:${scoreColor(x.label)}"></span></span><small>${x.score} 分</small></div></div></div>
  <div class="detail-grid">${x.fundamentals.slice(0,4).map((f,i)=>`<div class="detail-metric"><small>${x.type==='etf'?'ETF 資料':'基本面摘要'} ${i+1}</small><strong>${f}</strong></div>`).join('')}</div>
  <div class="detail-section-title">示意走勢 · 非即時資料</div><div class="mini-chart"><svg viewBox="0 0 620 105" preserveAspectRatio="none" aria-label="示意價格走勢圖"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#76b5a8" stop-opacity=".25"/><stop offset="1" stop-color="#76b5a8" stop-opacity="0"/></linearGradient></defs><path d="M0 75 C35 70 44 82 75 66 S120 72 152 57 S198 63 224 42 S270 55 300 46 S345 58 374 37 S420 52 452 30 S496 45 522 22 S575 39 620 13 L620 105 L0 105Z" fill="url(#chartFill)"/><path d="M0 75 C35 70 44 82 75 66 S120 72 152 57 S198 63 224 42 S270 55 300 46 S345 58 374 37 S420 52 452 30 S496 45 522 22 S575 39 620 13" fill="none" stroke="#458e80" stroke-width="2.4"/></svg></div><div class="chart-label"><span>近 1 個月</span><span>圖表為介面示意</span></div>
  <div class="detail-section-title">分析依據</div><div class="factor-list">${x.technical.map(t=>`<div class="factor-item"><span class="factor-check">✓</span><span>${t}</span></div>`).join('')}<div class="factor-item"><span class="factor-risk">!</span><span>主要風險：${x.risk}。以上為示範內容，不代表即時分析。</span></div></div>`;
  $('#addWatchlist').onclick=()=>{const list=JSON.parse(localStorage.getItem('hengjian-watchlist')||'[]');if(!list.includes(x.id)){list.push(x.id);localStorage.setItem('hengjian-watchlist',JSON.stringify(list));}toast(`${x.name} 已加入本機示範關注清單`);closeModal($('#detailModal'));};
  openModal('detailModal');
}
function loadProfile(profile={}){
  const form=$('#profileForm');
  Object.entries(profile).forEach(([key,value])=>{const el=form.elements.namedItem(key);if(el&&value!==undefined&&value!==null)el.value=value;});
  const horizon=form.elements.namedItem('horizon').value;
  $('#amountHint').textContent=horizon==='long'?'長期投資填寫每週或每月投入金額。':'短期投資填寫預計投入總額；長期投資填每週或每月金額。';
  if(profile.riskTolerance||profile.horizon){$('#profileSummary').textContent=`${profile.horizon==='long'?'長期':'短期'}投資 · ${profile.riskTolerance||'風險未設定'}`;$('#completeProfile').textContent='已設定 · 編輯條件 →';}
}
async function saveProfile(profile){
  localStorage.setItem('hengjian-profile',JSON.stringify(profile));
  if(state.user&&state.db&&state.firestore){
    try{const {doc,setDoc,serverTimestamp}=state.firestore;await setDoc(doc(state.db,'users',state.user.uid),{profile,updatedAt:serverTimestamp()},{merge:true});toast('投資條件已安全同步至個人帳戶');}
    catch(error){console.error('Profile sync failed',error);toast('已保存在此瀏覽器；雲端同步失敗，請確認 Firestore Rules');}
  }else toast('投資條件已保存在此瀏覽器預覽');
  loadProfile(profile);closeModal($('#profileModal'));
}
async function startFirebase(){
  if(!isFirebaseConfigured){$('#authButton').title='尚未設定 Firebase';return;}
  try{
    const [appMod,authMod,firestoreMod]=await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app=appMod.initializeApp(firebaseConfig);state.auth=authMod.getAuth(app);state.authApi=authMod;state.db=firestoreMod.getFirestore(app);state.firestore=firestoreMod;
    authMod.onAuthStateChanged(state.auth,async user=>{
      state.user=user;
      if(user){$('#userLabel').textContent=user.displayName||user.email||'已登入';$('#avatar').textContent=(user.displayName||user.email||'用')[0];$('#authButton').title='登出';$('#authButton').setAttribute('aria-label','登出');
        try{const snap=await firestoreMod.getDoc(firestoreMod.doc(state.db,'users',user.uid));if(snap.exists()&&snap.data().profile)loadProfile(snap.data().profile);}catch(e){console.warn('Profile read failed',e);}
      }else{$('#userLabel').textContent='訪客預覽';$('#avatar').textContent='訪';$('#authButton').title='Google 登入';$('#authButton').setAttribute('aria-label','Google 登入');}
    });
  }catch(error){console.error('Firebase init failed',error);toast('Firebase 初始化失敗，請檢查設定檔與網路連線');}
}
$('#profileForm').addEventListener('submit',async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);const profile=Object.fromEntries(f.entries());
  if(!profile.ageBand||!profile.horizon||!profile.holdingPeriod||!profile.riskTolerance){toast('請先完成必要的投資條件');return;}
  await saveProfile(profile);
});
$$('[data-close]').forEach(btn=>btn.addEventListener('click',()=>closeModal(btn.closest('.modal-backdrop'))));
$$('.modal-backdrop').forEach(backdrop=>backdrop.addEventListener('click',e=>{if(e.target===backdrop)closeModal(backdrop);}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal-backdrop.open').forEach(closeModal);if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('#searchInput').focus();}});
$('#profileButton').addEventListener('click',()=>openModal('profileModal'));
$('#editProfileTop').addEventListener('click',()=>openModal('profileModal'));
$('#completeProfile').addEventListener('click',()=>openModal('profileModal'));
$('#searchInput').addEventListener('input',e=>{state.query=e.target.value.trim();renderRows();});
$('#labelFilter').addEventListener('change',e=>{state.label=e.target.value;renderRows();});
$$('.segment').forEach(btn=>btn.addEventListener('click',()=>{$$('.segment').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-selected',String(b===btn));});state.kind=btn.dataset.kind;renderRows();}));
$('#allListButton').addEventListener('click',()=>document.querySelector('#screener').scrollIntoView({behavior:'smooth'}));
$('#manageHoldings').addEventListener('click',()=>toast('持倉管理將連接個人 Firestore 資料；目前展示示範持倉'));
$('#riskDetails').addEventListener('click',()=>toast('集中度與風險訊號為示範內容，正式版由可追溯規則計算'));
$('#filterButton').addEventListener('click',()=>{$('#labelFilter').focus();toast('可使用「所有分類」選單篩選建議分類');});
$('#noticeClose').addEventListener('click',()=>$('.notice-banner').remove());
$('#menuButton').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
$$('.nav-link[data-view]').forEach(link=>link.addEventListener('click',()=>{$$('.nav-link').forEach(x=>x.classList.remove('active'));link.classList.add('active');$('#breadcrumbTitle').textContent=link.textContent.trim();$('#sidebar').classList.remove('open');}));
$('#authButton').addEventListener('click',async()=>{
  if(!isFirebaseConfigured){toast('Google 登入尚未啟用：請先填入 firebase-config.js 並設定 Auth 網域');return;}
  if(!state.auth){toast('Firebase 正在連線，請稍後再試');return;}
  try{if(state.user){await state.authApi.signOut(state.auth);toast('已登出');}else{const {GoogleAuthProvider,signInWithPopup}=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js');await signInWithPopup(state.auth,new GoogleAuthProvider());toast('Google 登入成功');}}
  catch(error){console.error('Authentication failed',error);toast(error.code==='auth/popup-closed-by-user'?'登入視窗已關閉':'登入失敗，請確認 Firebase Authentication 設定');}
});
const saved=JSON.parse(localStorage.getItem('hengjian-profile')||'{}');loadProfile(saved);renderRows();renderHoldings();startFirebase();

