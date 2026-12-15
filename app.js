import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

const demoInstruments = [
  { id:'2330', name:'台積電', type:'stock', sector:'半導體', price:null, change:null, score:82, label:'research', observation:'營收趨勢穩健，均線偏多', risk:'估值與產業集中風險', fundamentals:['營收年增率 +12.4%','EPS 45.2','毛利率 56.1%','近四季獲利為正'], technical:['SMA 5 高於 SMA 20','KD 中性偏強','MACD 柱體翻正','量能接近 5 日均量'], holding:{shares:300,cost:1520,pnl:-10500,pct:-2.3}},
  { id:'2317', name:'鴻海', type:'stock', sector:'電子製造', price:null, change:null, score:64, label:'caution', observation:'現金流穩定，短線動能轉弱', risk:'技術指標走弱，留意波動', fundamentals:['營收年增率 +8.1%','EPS 13.6','毛利率 6.2%','現金流維持正值'], technical:['SMA 5 接近 SMA 20','KD 高檔回落','MACD 柱體收斂','量能低於 5 日均量'], holding:{shares:1000,cost:232,pnl:-6000,pct:-2.6}},
  { id:'2454', name:'聯發科', type:'stock', sector:'IC 設計', price:null, change:null, score:47, label:'avoid', observation:'獲利仍佳，短線波動增加', risk:'短期波動高於個人設定', fundamentals:['營收年增率 +5.7%','EPS 66.8','毛利率 49.3%','季度營收略有波動'], technical:['SMA 5 低於 SMA 20','KD 交叉向下','MACD 柱體轉弱','量能放大'], holding:{shares:0,cost:0,pnl:0,pct:0}},
  { id:'0050', name:'元大台灣50', type:'etf', sector:'市值型 ETF', price:null, change:null, score:79, label:'research', observation:'分散大型權值股，費用適中', risk:'台股與大型電子股集中', fundamentals:['追蹤指數：臺灣 50','總費用率 0.36%','規模 3,200 億','流動性：高'], technical:['SMA 5 高於 SMA 20','KD 中性偏強','MACD 柱體翻正','量能接近 5 日均量'], holding:{shares:4000,cost:74.8,pnl:-14200,pct:-4.7}},
  { id:'00878', name:'國泰永續高股息', type:'etf', sector:'高股息 ETF', price:null, change:null, score:61, label:'caution', observation:'配息紀錄可參考，不代表總報酬', risk:'成分股與配息可能變動', fundamentals:['追蹤指數：MSCI 臺灣 ESG 永續高股息','總費用率 0.47%','規模 3,700 億','歷史配息非未來保證'], technical:['SMA 5 接近 SMA 20','KD 中性','MACD 柱體持平','量能接近 5 日均量'], holding:{shares:0,cost:0,pnl:0,pct:0}},
  { id:'006208', name:'富邦台50', type:'etf', sector:'市值型 ETF', price:null, change:null, score:45, label:'avoid', observation:'追蹤大型權值股，與 0050 重疊', risk:'與現有部位可能高度重疊', fundamentals:['追蹤指數：臺灣 50','總費用率 0.23%','規模 1,600 億','與市值型 ETF 成分重疊'], technical:['SMA 5 接近 SMA 20','KD 高檔','MACD 柱體收斂','量能略低於均量'], holding:{shares:0,cost:0,pnl:0,pct:0}}
];
const labels = { research:'可進一步研究', caution:'需留意風險', avoid:'不建議納入' };
let instruments = [...demoInstruments];
const state = { category:'comprehensive', industry:'all_stocks', label:'all', query:'', techSignals:new Set(), selected:null, user:null, auth:null, authApi:null, db:null, firestore:null, profile:null, userHoldings:null, watchlist:new Set(), simulationQueue:[], simulationQueueUid:null, analysisQueueOpen:false, riskScenario:[], riskScenarioHistory:[], riskScenarioHistoryLoaded:false, riskScenarioHistoryError:null, portfolioCandidateQuery:'', portfolioCandidateLimit:12, newsItems:[], newsCategory:'all', newsQuery:'', newsCompanyQuery:'', newsIndustry:'all', newsMeta:null, newsLoaded:false, newsRefreshing:false, newsFetchedAt:0, rowLimit:100, marketQuotes:{}, marketFundamentals:{}, marketTechnical:{}, marketIndices:null, marketFundamentalsMeta:null, marketTechnicalMeta:null, marketSnapshot:null, marketTimer:null, marketAnalysisTimer:null, marketRefreshing:false, marketAnalysisRefreshing:false, marketAnalysisLoaded:false, marketAnalysisFetchedAt:0, selectedMarketIndex:'taiex', indexChartRange:30, openIndexCharts:new Set(['kline']), onboardingRequired:false, onboardingStage:null, profileCheckedUid:null, authListenerStarted:false };
const stockIndustries=[
  {id:'technology',name:'科技電子',hint:'半導體、電子零組件、資通訊',keywords:['科技電子']},
  {id:'finance',name:'金融保險',hint:'銀行、金控、證券、保險',keywords:['金融','銀行','金控','證券','保險']},
  {id:'transport',name:'航運運輸',hint:'貨櫃、散裝、航空、陸運',keywords:['航運運輸']},
  {id:'healthcare',name:'生技醫療',hint:'製藥、生技、醫療器材',keywords:['生技','醫療','製藥']},
  {id:'industry',name:'傳統製造與原物料',hint:'鋼鐵、塑化、紡織、機械',keywords:['傳統製造與原物料']},
  {id:'consumer',name:'民生消費與服務',hint:'食品、零售、觀光、餐飲',keywords:['民生消費與服務']},
  {id:'property',name:'建設與資產',hint:'營建、建材、不動產',keywords:['建設與資產']},
  {id:'energy',name:'能源與公用事業',hint:'綠能、電力、天然氣',keywords:['能源與公用事業']},
  {id:'other',name:'其他產業',hint:'其餘上市櫃產業',keywords:['其他產業']}
];
const etfIndustries=[
  {id:'all',name:'全部 ETF',hint:'瀏覽目前納入的 ETF'},
  {id:'etf_market',name:'市值型',hint:'追蹤大型市場或市值指數'},
  {id:'etf_dividend',name:'高股息型',hint:'以股利策略為主的 ETF'},
  {id:'etf_bond',name:'債券型',hint:'政府債與公司債 ETF'},
  {id:'etf_theme',name:'產業／主題型',hint:'聚焦產業或投資主題'}
];
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => [...root.querySelectorAll(sel)];
const fmt = n => new Intl.NumberFormat('zh-TW').format(n);
const escapeHtml = value => String(value??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'",'&#39;');
let toastTimer;
let holdingRowSequence=0;
function toast(message){ const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2600); }
function setAppReady(ready){
  document.body.classList.toggle('app-ready',ready);
  if(ready&&!state.marketTimer){refreshMarketQuotes();state.marketTimer=setInterval(refreshMarketQuotes,5*60*1000);}
  if(ready&&!state.marketAnalysisTimer){refreshMarketAnalysis();state.marketAnalysisTimer=setInterval(refreshMarketAnalysis,6*60*60*1000);}
  if(!ready&&state.marketTimer){clearInterval(state.marketTimer);state.marketTimer=null;}
  if(!ready&&state.marketAnalysisTimer){clearInterval(state.marketAnalysisTimer);state.marketAnalysisTimer=null;}
}
function setGateMode(mode,message){
  const titles={pending:'正在確認登入狀態',signedout:'登入後開始',loading:'正在載入個人設定',onboarding:'完成投資設定',error:'暫時無法開啟工作區',setupError:'登入服務尚未就緒'};
  $('#gateTitle').textContent=titles[mode]||'登入後開始';
  $('#gateMessage').textContent=message||'';
  $('#gateLoginButton').hidden=mode!=='signedout';
  $('#gateLoginButton').disabled=!state.auth||mode!=='signedout';
  $('#gateRetryButton').hidden=!['error','setupError'].includes(mode);
  $('#gateRetryButton').textContent=mode==='error'?'重新載入個人資料':'重新連線';
}
function scoreColor(label){ return label==='research'?'#4ba18f':label==='caution'?'#d4a24e':'#bd7470'; }
function formatPrice(value){return Number(value).toLocaleString('zh-TW',{minimumFractionDigits:Number.isInteger(Number(value))?0:2,maximumFractionDigits:2});}
function hasNumericValue(value){return value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value));}
function formatQuoteTime(value){return value||'時間未提供';}
function googleAccountName(user){const googleProfile=user?.providerData?.find(profile=>profile.providerId==='google.com');return user?.displayName||googleProfile?.displayName||user?.email?.split('@')[0]||'投資人';}
function renderAccountAvatar(user){const host=$('#accountAvatar');host.replaceChildren();if(user?.photoURL){const image=document.createElement('img');image.src=user.photoURL;image.alt='';host.append(image);}else host.textContent=user?googleAccountName(user).trim().slice(0,1)||'衡':'衡';}
function renderLocalDate(){const date=$('#localDateLabel');if(date)date.textContent=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date());}
function renderIndexQuote(elementId,timeId,quote){
  const value=$(elementId),time=timeId?$(timeId):null;if(!value)return;
  if(!quote||!hasNumericValue(quote.price)){value.innerHTML='— <b class="muted">—</b>';if(time)time.textContent='尚未取得公開行情';return;}
  const change=Number(quote.changePercent),klass=change>=0?'positive':'negative',prefix=change>0?'+':'';
  value.innerHTML=`${formatPrice(quote.price)} <b class="${klass}">${prefix}${change.toFixed(2)}%</b>`;if(time)time.textContent=`行情時間 ${formatQuoteTime(quote.quoteTime)}${quote.stale?' · 前次資料':''}`;
}
function indexQuoteIsFresh(quote){
  const snapshotTime=state.marketSnapshot?.updatedAt?new Date(state.marketSnapshot.updatedAt):null;
  return Boolean(quote&&!quote.stale&&quote.quoteTime?.startsWith(getTaipeiDateLabel())&&snapshotTime&&!Number.isNaN(snapshotTime.valueOf())&&Date.now()-snapshotTime.valueOf()<=15*60*1000);
}
function indexVolumeFromQuotes(key,date){
  const exchange=key==='otc'?'TPEX':'TWSE';let volume=0,count=0;
  for(const item of instruments){if(item.exchange!==exchange)continue;const quote=state.marketQuotes[item.id];if(!quote||quote.stale||!quote.quoteTime?.startsWith(date)||!hasNumericValue(quote.volume))continue;volume+=Number(quote.volume)*1000;count++;}
  return count>100?volume:null;
}
function indexBarsForChart(key){
  const bars=(state.marketIndices?.indices?.[key]?.series||[]).map(bar=>({...bar}));
  const quote=state.marketSnapshot?.indices?.[key];
  if(indexQuoteIsFresh(quote)){
    const date=quote.quoteTime.slice(0,10),bar={date,open:Number(quote.open)||Number(quote.price),high:Number(quote.high)||Number(quote.price),low:Number(quote.low)||Number(quote.price),close:Number(quote.price),volume:indexVolumeFromQuotes(key,date)};
    const at=bars.findIndex(item=>item.date===date);if(at>=0)bars[at]=bar;else bars.push(bar);bars.sort((a,b)=>a.date.localeCompare(b.date));
  }
  return bars;
}
function renderIndexSparkline(key){
  const host=$(`#${key==='otc'?'otc':'taiex'}Sparkline`),label=$(`#${key==='otc'?'otc':'taiex'}CardChange`);if(!host)return;
  const bars=indexBarsForChart(key).filter(bar=>Number.isFinite(Number(bar.close))).slice(-22),values=bars.map(bar=>Number(bar.close));const quote=state.marketSnapshot?.indices?.[key];
  if(values.length<2&&hasNumericValue(quote?.price)&&hasNumericValue(quote?.previousClose))values.splice(0,values.length,Number(quote.previousClose),Number(quote.price));
  if(values.length<2){host.replaceChildren();if(label)label.textContent='等待指數走勢資料';return;}
  const low=Math.min(...values),high=Math.max(...values),span=high-low||1,width=180,height=52,left=2,right=2,top=3,bottom=3,plotH=height-top-bottom,plotW=width-left-right;
  const points=values.map((value,index)=>`${(left+index*plotW/(values.length-1)).toFixed(2)},${(top+(high-value)*plotH/span).toFixed(2)}`),area=`M ${left},${top+plotH} L ${points.join(' L ')} L ${width-right},${top+plotH} Z`,path=`M ${points.join(' L ')}`,isDown=values.at(-1)<values[0];
  host.classList.toggle('negative',isDown);host.innerHTML=`<path class="spark-area" d="${area}" fill="${isDown?'#25836e':'#c44743'}"></path><path class="spark-line" d="${path}"></path>`;
  if(label){label.textContent='近期走勢';label.classList.remove('negative','positive');}
}
function indexEma(values,period){if(!values.length)return[];const alpha=2/(period+1),output=[values[0]];for(let i=1;i<values.length;i++)output.push(values[i]*alpha+output[i-1]*(1-alpha));return output;}
function indexIndicators(bars){
  const closes=bars.map(bar=>Number(bar.close)),fast=indexEma(closes,12),slow=indexEma(closes,26),macd=closes.map((_,i)=>fast[i]-slow[i]),signal=indexEma(macd,9);let k=50,d=50;const kd=[];
  bars.forEach((bar,i)=>{if(i>=8){const window=bars.slice(i-8,i+1),high=Math.max(...window.map(item=>Number(item.high)||Number(item.close))),low=Math.min(...window.map(item=>Number(item.low)||Number(item.close))),rsv=high===low?50:(Number(bar.close)-low)/(high-low)*100;k=(2*k+rsv)/3;d=(2*d+k)/3;kd.push({k,d});}else kd.push(null);});
  return bars.map((bar,i)=>({bar,macd:macd[i],signal:signal[i],histogram:macd[i]-signal[i],kd:kd[i]}));
}
function indexEmptyChart(message){return `<div class="index-chart-empty">${escapeHtml(message)}</div>`;}
function chartDate(value){return String(value||'').slice(5).replace('-','/');}
function chartNumber(value,digits=0){return Number(value).toLocaleString('zh-TW',{minimumFractionDigits:digits,maximumFractionDigits:digits});}
function chartPolyline(points){return points.map((point,index)=>`${index?'L':'M'} ${point[0].toFixed(2)} ${point[1].toFixed(2)}`).join(' ');}
function chartAxisCaption(vertical){return `<div class="chart-axis-caption"><span><strong>縱軸</strong>${escapeHtml(vertical)}</span><span><strong>橫軸</strong>交易日期</span></div>`;}
function renderIndexKline(bars,priceAxisLabel='指數點數',graphDescription='近期指數日 K 線圖'){
  if(bars.length<2)return indexEmptyChart('指數日線資料載入中；稍後再開啟圖表。');
  const width=800,height=280,left=62,right=14,top=17,bottom=32,plotW=width-left-right,plotH=height-top-bottom;
  const min=Math.min(...bars.map(bar=>Number(bar.low)||Number(bar.close))),max=Math.max(...bars.map(bar=>Number(bar.high)||Number(bar.close))),span=max-min||1;
  const y=value=>top+(max-value)/span*plotH,step=plotW/bars.length,bodyW=Math.max(2,Math.min(9,step*.58));
  const grids=Array.from({length:5},(_,i)=>{const value=max-span*i/4,yy=top+plotH*i/4;return `<line class="chart-grid" x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}"/><text x="${left-8}" y="${yy+3}" text-anchor="end">${chartNumber(value,0)}</text>`;}).join('');
  const candles=bars.map((bar,i)=>{const center=left+step*(i+.5),open=Number(bar.open)||Number(bar.close),close=Number(bar.close),high=Number(bar.high)||Math.max(open,close),low=Number(bar.low)||Math.min(open,close),klass=close>=open?'candle-up':'candle-down',yOpen=y(open),yClose=y(close),rectY=Math.min(yOpen,yClose),rectH=Math.max(1,Math.abs(yOpen-yClose));return `<g class="${klass}"><title>${escapeHtml(bar.date)} 開 ${chartNumber(open,2)} 高 ${chartNumber(high,2)} 低 ${chartNumber(low,2)} 收 ${chartNumber(close,2)}</title><line class="candle-wick" x1="${center}" y1="${y(high)}" x2="${center}" y2="${y(low)}"/><rect x="${center-bodyW/2}" y="${rectY}" width="${bodyW}" height="${rectH}" rx=".6"/></g>`;}).join('');
  const xlabels=[0,Math.floor((bars.length-1)/2),bars.length-1].map(i=>`<text x="${left+step*(i+.5)}" y="${height-7}" text-anchor="middle">${chartDate(bars[i].date)}</text>`).join('');
  return `${chartAxisCaption(priceAxisLabel)}<svg class="index-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(graphDescription)}，縱軸是${escapeHtml(priceAxisLabel)}，橫軸是交易日期">${grids}${candles}<line class="chart-axis" x1="${left}" y1="${top+plotH}" x2="${width-right}" y2="${top+plotH}"/>${xlabels}</svg>`;
}
function renderIndexVolume(bars,axisLabel='成交股數（刻度以萬／億股顯示）',graphDescription='市場成交量圖'){
  const values=bars.map(bar=>hasNumericValue(bar.volume)?Number(bar.volume):null),valid=values.filter(Number.isFinite);if(!valid.length)return indexEmptyChart('目前沒有足夠的市場成交量資料。VOL 為該市場公開標的的成交股數加總。');
  const width=800,height=205,left=62,right=14,top=15,bottom=30,plotW=width-left-right,plotH=height-top-bottom,step=plotW/bars.length,max=Math.max(...valid)||1,barW=Math.max(2,Math.min(9,step*.62));
  const grids=Array.from({length:4},(_,i)=>{const value=max*(1-i/3),yy=top+plotH*i/3;return `<line class="chart-grid" x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}"/><text x="${left-8}" y="${yy+3}" text-anchor="end">${formatIndexVolume(value)}</text>`;}).join('');
  const columns=bars.map((bar,i)=>{if(!Number.isFinite(values[i]))return'';const h=Math.max(1,values[i]/max*plotH),x=left+step*(i+.5)-barW/2,up=Number(bar.close)>=Number(bar.open);return `<rect class="${up?'vol-up':'vol-down'}" x="${x}" y="${top+plotH-h}" width="${barW}" height="${h}"><title>${escapeHtml(bar.date)} ${formatIndexVolume(values[i])}</title></rect>`;}).join('');
  const xlabels=[0,Math.floor((bars.length-1)/2),bars.length-1].map(i=>`<text x="${left+step*(i+.5)}" y="${height-7}" text-anchor="middle">${chartDate(bars[i].date)}</text>`).join('');
  return `${chartAxisCaption(axisLabel)}<svg class="index-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(graphDescription)}，縱軸是${escapeHtml(axisLabel)}，橫軸是交易日期">${grids}${columns}<line class="chart-axis" x1="${left}" y1="${top+plotH}" x2="${width-right}" y2="${top+plotH}"/>${xlabels}</svg>`;
}
function formatIndexVolume(value){const n=Number(value);if(!Number.isFinite(n))return'—';if(n>=1e8)return`${(n/1e8).toFixed(1)}億`;if(n>=1e4)return`${(n/1e4).toFixed(0)}萬`;return`${Math.round(n)}`;}
function renderIndexMacd(rows){
  const visible=rows.filter(row=>Number.isFinite(row.macd)&&Number.isFinite(row.signal));if(visible.length<2)return indexEmptyChart('MACD 至少需要 35 個交易日，等待歷史資料累積。');
  const width=800,height=205,left=62,right=14,top=15,bottom=30,plotW=width-left-right,plotH=height-top-bottom,step=plotW/visible.length,all=visible.flatMap(row=>[row.macd,row.signal,row.histogram,0]),min=Math.min(...all),max=Math.max(...all),span=max-min||1,y=value=>top+(max-value)/span*plotH,barW=Math.max(2,Math.min(9,step*.56),1);
  const grids=Array.from({length:4},(_,i)=>{const value=max-span*i/3,yy=top+plotH*i/3;return `<line class="chart-grid" x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}"/><text x="${left-8}" y="${yy+3}" text-anchor="end">${chartNumber(value,2)}</text>`;}).join('');
  const zero=y(0),hist=visible.map((row,i)=>{const x=left+step*(i+.5)-barW/2,hy=y(row.histogram);return `<rect class="${row.histogram>=0?'macd-positive':'macd-negative'}" x="${x}" y="${Math.min(zero,hy)}" width="${barW}" height="${Math.max(1,Math.abs(zero-hy))}"/>`;}).join('');
  const linePoints=visible.map((row,i)=>[left+step*(i+.5),y(row.macd)]),signalPoints=visible.map((row,i)=>[left+step*(i+.5),y(row.signal)]),xlabels=[0,Math.floor((visible.length-1)/2),visible.length-1].map(i=>`<text x="${left+step*(i+.5)}" y="${height-7}" text-anchor="middle">${chartDate(visible[i].bar.date)}</text>`).join('');
  return `${chartAxisCaption('MACD 指標值')}<div class="index-chart-legend"><span><i style="background:#557c94"></i>DIF</span><span class="legend-signal"><i></i>訊號線</span><span><i style="background:#c44743"></i>柱體</span></div><svg class="index-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="MACD 指標圖，縱軸是 MACD 指標值，橫軸是交易日期">${grids}${hist}<line class="chart-axis" x1="${left}" y1="${zero}" x2="${width-right}" y2="${zero}"/><path class="macd-line" d="${chartPolyline(linePoints)}"/><path class="signal-line" d="${chartPolyline(signalPoints)}"/>${xlabels}</svg>`;
}
function renderIndexKd(rows){
  const visible=rows.filter(row=>row.kd);if(visible.length<2)return indexEmptyChart('KD 至少需要 9 個交易日，等待歷史資料累積。');
  const width=800,height=205,left=62,right=14,top=15,bottom=30,plotW=width-left-right,plotH=height-top-bottom,step=plotW/visible.length,y=value=>top+(100-value)/100*plotH;
  const grids=[0,20,50,80,100].map(value=>`<line class="${value===20||value===80?'threshold-line':'chart-grid'}" x1="${left}" y1="${y(value)}" x2="${width-right}" y2="${y(value)}"/><text x="${left-8}" y="${y(value)+3}" text-anchor="end">${value}</text>`).join('');
  const kPoints=visible.map((row,i)=>[left+step*(i+.5),y(row.kd.k)]),dPoints=visible.map((row,i)=>[left+step*(i+.5),y(row.kd.d)]),xlabels=[0,Math.floor((visible.length-1)/2),visible.length-1].map(i=>`<text x="${left+step*(i+.5)}" y="${height-7}" text-anchor="middle">${chartDate(visible[i].bar.date)}</text>`).join('');
  return `${chartAxisCaption('K／D 指標值（0–100）')}<div class="index-chart-legend"><span><i style="background:#3d8791"></i>K</span><span class="legend-signal"><i style="background:#bd8052"></i>D</span></div><svg class="index-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="KD 指標圖，縱軸是 0 到 100 的 K 和 D 值，橫軸是交易日期">${grids}<path class="kd-line" d="${chartPolyline(kPoints)}"/><path class="kd-signal" d="${chartPolyline(dPoints)}"/>${xlabels}</svg>`;
}
function marketBreadthSnapshot(){
  if(!state.marketSnapshot?.updatedAt)return null;const updated=new Date(state.marketSnapshot.updatedAt);
  if(Number.isNaN(updated.valueOf())||Date.now()-updated.valueOf()>15*60*1000)return null;
  const today=getTaipeiDateLabel(),counts={up:0,down:0,flat:0};
  for(const item of instruments){if(item.type!=='stock')continue;const quote=state.marketQuotes[item.id];if(!quote||quote.stale||!quote.quoteTime?.startsWith(today)||!hasNumericValue(quote.changePercent))continue;const change=Number(quote.changePercent);if(change>0)counts.up++;else if(change<0)counts.down++;else counts.flat++;}
  const total=counts.up+counts.down+counts.flat;return total>=100?{...counts,total}:null;
}
function marketIndexSignal(key){
  const bars=indexBarsForChart(key),rows=indexIndicators(bars),latest=bars.at(-1),indicator=rows.at(-1);
  if(!latest||bars.length<35||!indicator)return null;
  const average=bars.slice(-20).reduce((sum,bar)=>sum+Number(bar.close),0)/20,quote=state.marketSnapshot?.indices?.[key];
  const liveChange=indexQuoteIsFresh(quote)&&hasNumericValue(quote.changePercent)?Number(quote.changePercent):bars.length>1?(Number(latest.close)-Number(bars.at(-2).close))/Number(bars.at(-2).close)*100:null;
  const mediumBars=bars.slice(-60),mediumAverage=mediumBars.reduce((sum,bar)=>sum+Number(bar.close),0)/mediumBars.length,priorClose=bars.at(-61)?Number(bars.at(-61).close):null;
  const dailyBars=(state.marketIndices?.indices?.[key]?.series||[]).filter(bar=>hasNumericValue(bar.close));
  const dailyReturns=dailyBars.slice(1).map((bar,index)=>{const previous=Number(dailyBars[index].close);return previous>0?(Number(bar.close)-previous)/previous*100:null;}).filter(Number.isFinite);
  const recentReturns=dailyReturns.slice(-20),previousReturns=dailyReturns.slice(-40,-20),stddev=values=>{if(values.length<2)return null;const mean=values.reduce((sum,value)=>sum+value,0)/values.length;return Math.sqrt(values.reduce((sum,value)=>sum+(value-mean)**2,0)/(values.length-1));};
  const recentVolatility=recentReturns.length===20?stddev(recentReturns):null,previousVolatility=previousReturns.length===20?stddev(previousReturns):null;
  const downMoves=recentReturns.filter(value=>value<0).map(Math.abs),upMoves=recentReturns.filter(value=>value>0);
  const riskStats={date:dailyBars.at(-1)?.date||null,volatility20:recentVolatility,previousVolatility20:previousVolatility,volatilityRatio:recentVolatility!==null&&previousVolatility>0?recentVolatility/previousVolatility:null,downDays20:downMoves.length,upDays20:upMoves.length,averageDownMove20:downMoves.length?downMoves.reduce((sum,value)=>sum+value,0)/downMoves.length:null,averageUpMove20:upMoves.length?upMoves.reduce((sum,value)=>sum+value,0)/upMoves.length:null};
  return {aboveAverage:Number(latest.close)>=average,macdPositive:indicator.histogram>=0,kd:indicator.kd,liveChange,isLive:indexQuoteIsFresh(quote),mediumTrend:priorClose?{aboveAverage:Number(latest.close)>=mediumAverage,shortAboveMedium:average>=mediumAverage,changePercent:(Number(latest.close)-priorClose)/priorClose*100}:null,riskStats,bars};
}
function marketEtfActivityContext(){
  const byDate=new Map();
  for(const item of instruments){
    const bars=state.marketTechnical[item.id]?.series||[];
    for(const bar of bars){
      if(!bar.date||!hasNumericValue(bar.close)||!hasNumericValue(bar.volume)||Number(bar.close)<=0||Number(bar.volume)<0)continue;
      const row=byDate.get(bar.date)||{value:0,etfValue:0,count:0,etfCount:0};
      const tradedValue=Number(bar.close)*Number(bar.volume);row.value+=tradedValue;row.count++;
      if(item.type==='etf'){row.etfValue+=tradedValue;row.etfCount++;}
      byDate.set(bar.date,row);
    }
  }
  const records=[...byDate.entries()].map(([date,row])=>({date,...row,share:row.value>0?row.etfValue/row.value:null})).filter(row=>row.count>=100&&row.etfCount>=10&&row.share!==null).sort((a,b)=>a.date.localeCompare(b.date));
  const latest=records.at(-1);if(!latest)return null;
  const baselineRows=records.slice(-21,-1),baseline=baselineRows.length>=10?baselineRows.reduce((sum,row)=>sum+row.share,0)/baselineRows.length:null;
  const direction=baseline===null?'參照期間尚不足':latest.share>=baseline*1.25?'高於近 20 日均值':latest.share<=baseline*.8?'低於近 20 日均值':'接近近 20 日均值';
  return {date:latest.date,share:latest.share,baseline,direction,count:latest.count,etfCount:latest.etfCount,observation:`ETF 成交值占可計算市場成交值 ${(latest.share*100).toFixed(1)}%（${direction}${baseline===null?'':` ${(baseline*100).toFixed(1)}%`}）`};
}
function marketDownsideStress(taiex=marketIndexSignal('taiex'),otc=marketIndexSignal('otc')){
  const stressed=signal=>{const stats=signal?.riskStats;return Boolean(signal&&!signal.aboveAverage&&hasNumericValue(stats?.volatilityRatio)&&Number(stats.volatilityRatio)>=1.2&&hasNumericValue(stats?.averageDownMove20)&&hasNumericValue(stats?.averageUpMove20)&&Number(stats.averageDownMove20)>Number(stats.averageUpMove20));};
  return stressed(taiex)&&stressed(otc);
}
function marketRiskOverlay(){
  const taiex=marketIndexSignal('taiex'),otc=marketIndexSignal('otc');
  if(!marketDownsideStress(taiex,otc))return {points:0,reason:null};
  return {points:5,reason:'加權與櫃買都低於 20 日均線，且兩市場近 20 日波動較前 20 日擴大至少 20%、下跌日平均跌幅也較大；因此為整體風險背景加 5 分。這是近期狀況調整，不是跌勢預測。'};
}
function marketTrendCommentary(taiex,otc){
  if(!taiex.mediumTrend||!otc.mediumTrend)return'中期趨勢資料累積中';
  const trends=[taiex.mediumTrend,otc.mediumTrend],bullish=trends.every(item=>item.changePercent>=5&&item.aboveAverage&&item.shortAboveMedium),bearish=trends.every(item=>item.changePercent<=-5&&!item.aboveAverage&&!item.shortAboveMedium);
  if(bullish)return'近 60 個交易日偏多，呈現牛市傾向';
  if(bearish)return'近 60 個交易日偏弱，呈現熊市傾向';
  return'近 60 個交易日多空整理或指數走勢分歧';
}
function detectMTop(bars){
  const sample=bars.slice(-90);if(sample.length<35)return null;
  const highAt=i=>Number(sample[i].high)||Number(sample[i].close),lowAt=i=>Number(sample[i].low)||Number(sample[i].close),peaks=[];
  for(let i=2;i<sample.length-2;i++){const value=highAt(i);if(value>=Math.max(...sample.slice(i-2,i).map((bar,j)=>Number(bar.high)||Number(bar.close)))&&value>Math.max(...sample.slice(i+1,i+3).map(bar=>Number(bar.high)||Number(bar.close))))peaks.push({index:i,value});}
  let candidate=null;
  for(let right=0;right<peaks.length;right++)for(let left=right-1;left>=0;left--){const a=peaks[left],b=peaks[right],gap=b.index-a.index;if(gap<5)continue;if(gap>35)break;if(b.index<sample.length-25)continue;
    const similarity=Math.abs(a.value-b.value)/Math.max(a.value,b.value);if(similarity>.03)continue;
    const valley=Math.min(...sample.slice(a.index+1,b.index).map((_,i)=>lowAt(a.index+1+i))),neckline=valley,depth=(Math.min(a.value,b.value)-neckline)/Math.min(a.value,b.value);if(depth<.04)continue;
    const earlier=sample[Math.max(0,a.index-10)],priorClose=Number(earlier.close);if(priorClose&&a.value/priorClose<1.03)continue;
    candidate={neckline,broken:Number(sample.at(-1).close)<neckline*.99};
  }
  return candidate;
}
function renderMarketCommentary(){
  const host=$('#marketCommentary'),taiex=marketIndexSignal('taiex'),otc=marketIndexSignal('otc'),breadth=marketBreadthSnapshot();
  if(!taiex||!otc){host.className='market-commentary is-muted';host.innerHTML='<div class="market-commentary-top"><span class="market-commentary-label">市場觀察</span><strong>指數資料仍在載入</strong></div><p>等候兩個指數的日線與技術指標資料，再整理目前盤勢。</p>';return;}
  const alignedBullish=taiex.aboveAverage&&taiex.macdPositive&&otc.aboveAverage&&otc.macdPositive,alignedBearish=!taiex.aboveAverage&&!taiex.macdPositive&&!otc.aboveAverage&&!otc.macdPositive;
  const fallingBreadth=Boolean(breadth&&breadth.down/breadth.total>=.6),downsideStress=marketDownsideStress(taiex,otc);
  const level=alignedBearish||fallingBreadth||downsideStress?'weak':alignedBullish?'strong':'mixed';
  const kdHigh=[taiex,otc].some(signal=>Number(signal.kd?.k)>=80),label=level==='strong'?(kdHigh?'趨勢偏強，KD 接近高檔':'趨勢訊號偏強'):level==='weak'?'風險訊號偏多':'多空訊號分歧';
  const dailyText=(name,signal)=>name+(signal.aboveAverage?'在':'低於')+' 20 日均線，MACD 柱體'+(signal.macdPositive?'為正':'為負');
  const changeText=(name,signal)=>signal.liveChange===null?name+'漲跌資料不足':(signal.isLive?'盤中':'最新日線')+' '+name+(signal.liveChange>=0?'上漲':'下跌')+' '+Math.abs(signal.liveChange).toFixed(2)+'%';
  const kdText='KD：加權 K '+Number(taiex.kd?.k||0).toFixed(1)+' / D '+Number(taiex.kd?.d||0).toFixed(1)+'；櫃買 K '+Number(otc.kd?.k||0).toFixed(1)+' / D '+Number(otc.kd?.d||0).toFixed(1);
  const trendText='趨勢觀察：'+marketTrendCommentary(taiex,otc),taiexMTop=detectMTop(taiex.bars),otcMTop=detectMTop(otc.bars),mTop=taiexMTop||otcMTop,patternIndex=taiexMTop?'加權指數':'櫃買指數',patternText=mTop?(mTop.broken?`型態觀察：${patternIndex}近期出現疑似 M 頭，且收盤跌破頸線，仍需後續確認。`:`型態觀察：${patternIndex}近期出現疑似 M 頭，但尚未確認跌破頸線。`):'型態觀察：近 90 個交易日未偵測到明確 M 頭結構；不代表沒有其他型態。';
  const riskText=(name,signal)=>{const stats=signal.riskStats;if(!stats)return name+'波動資料不足';const parts=[];if(hasNumericValue(stats.volatility20))parts.push(`近 20 日波動 ${Number(stats.volatility20).toFixed(2)}%${hasNumericValue(stats.volatilityRatio)?`，較前 20 日${Number(stats.volatilityRatio)>=1.2?'擴大':Number(stats.volatilityRatio)<=.8?'收斂':'變化不大'}（${Number(stats.previousVolatility20).toFixed(2)}%）`:''}`);if(Number(stats.downDays20)>0&&Number(stats.upDays20)>0&&hasNumericValue(stats.averageDownMove20)&&hasNumericValue(stats.averageUpMove20))parts.push(`下跌日均跌 ${Number(stats.averageDownMove20).toFixed(2)}%、上漲日均漲 ${Number(stats.averageUpMove20).toFixed(2)}%`);return parts.length?`${name}${parts.join('；')}`:`${name}近 20 日漲跌樣本不足`;};
  const etfActivity=marketEtfActivityContext();
  const observations=[trendText,patternText,dailyText('加權',taiex),dailyText('櫃買',otc),changeText('加權',taiex),changeText('櫃買',otc),kdText,riskText('加權',taiex),riskText('櫃買',otc)];
  if(etfActivity)observations.push(`${etfActivity.observation} · 資料日 ${etfActivity.date}`);
  if(breadth)observations.push('盤中個股上漲 '+breadth.up+' 檔、下跌 '+breadth.down+' 檔');
  const advice=downsideStress?'兩個指數都在 20 日均線下方，近期波動升高且下跌日平均跌幅較大；可先確認持倉集中度與可承受跌幅，避免只因短線下跌就急著加碼。':level==='weak'?'可先把風險控管放前面，檢查持股集中度與可承受跌幅；不要只因短線下跌就急著加碼。':level==='strong'?(kdHigh?'趨勢雖偏強，但 KD 已接近高檔；可按原計畫分批觀察，避免追高或把資金集中在少數標的。':'若符合自己的投資條件，可按原計畫分批觀察；仍避免追高或把資金集中在少數標的。'):'目前方向還不一致，可控制單次投入金額、分批觀察，等指數與成交量方向更明朗後再調整。';
  const caveat=(breadth?'依指數日線、盤中漲跌與漲跌家數整理。':'盤中漲跌家數暫不可用，依指數日線指標整理。')+'ETF 比例以成交股數乘收盤價估算活動度，非官方週轉率；樣本涵蓋度受個股日線資料影響。ETF 活躍度、成交量與波動的研究結果是歷史關聯，不代表因果或漲跌方向。牛熊傾向及 M 頭均為簡易篩查，不是正式定論；僅供市場觀察。';
  host.className='market-commentary market-commentary-'+level;
  host.innerHTML='<div class="market-commentary-top"><span class="market-commentary-label">市場觀察</span><strong>'+label+'</strong></div><p>'+observations.map(escapeHtml).join('；')+'。</p><div class="market-commentary-guidance"><small>可以怎麼觀察</small><span>'+escapeHtml(advice)+'</span></div><small class="market-commentary-note">'+escapeHtml(caveat)+'</small>';
}
function renderMarketIndexModal(){
  renderMarketCommentary();
  const key=state.selectedMarketIndex,index=state.marketIndices?.indices?.[key],quote=state.marketSnapshot?.indices?.[key],fresh=indexQuoteIsFresh(quote),bars=indexBarsForChart(key),range=state.indexChartRange;
  $$('#marketIndexModal [data-index-market]').forEach(button=>{const active=button.dataset.indexMarket===key;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));});
  const name=index?.name||(key==='otc'?'櫃買指數':'加權指數');$('#marketIndexModalTitle').textContent=`${name}｜近期市場狀況`;
  const current=hasNumericValue(quote?.price)?Number(quote.price):bars.at(-1)?.close,change=hasNumericValue(quote?.change)?Number(quote.change):null,changePercent=hasNumericValue(quote?.changePercent)?Number(quote.changePercent):null,changeClass=change===null?'':change>=0?'positive':'negative',quoteTime=quote?.quoteTime?formatQuoteTime(quote.quoteTime):'等待行情';
  const changeLabel=change===null?'尚無漲跌資料':`${change>=0?'+':''}${formatPrice(change)} 點${changePercent===null?'':`（${changePercent>=0?'+':''}${changePercent.toFixed(2)}%）`}`;
  const open=hasNumericValue(quote?.open)?Number(quote.open):null,high=hasNumericValue(quote?.high)?Number(quote.high):null,low=hasNumericValue(quote?.low)?Number(quote.low):null;
  $('#marketIndexModalIntro').textContent=`${name}盤中行情約每 5 分鐘更新；日線資料截至 ${bars.at(-1)?.date||'等待載入'}。`;
  $('#indexMarketOverview').innerHTML=`<div class="index-overview-metric"><small>最新指數</small><strong>${hasNumericValue(current)?formatPrice(current):'等待行情'}</strong><span class="${changeClass}">${escapeHtml(changeLabel)}</span></div><div class="index-overview-metric"><small>今日開盤</small><strong>${open===null?'—':formatPrice(open)}</strong><span>盤中參考</span></div><div class="index-overview-metric"><small>今日高 / 低</small><strong>${high===null||low===null?'—':`${formatPrice(high)} / ${formatPrice(low)}`}</strong><span>盤中區間</span></div><div class="index-overview-metric"><small>行情更新</small><strong>${escapeHtml(quoteTime.slice(11,16)||'—')}</strong><span>${fresh?'盤中快取':'前次或收盤行情'}</span></div>`;
  const selected=bars.slice(-range),rows=indexIndicators(bars).slice(-range),renderers={kline:()=>renderIndexKline(selected),vol:()=>renderIndexVolume(selected),macd:()=>renderIndexMacd(rows),kd:()=>renderIndexKd(rows)};
  for(const [chart,render] of Object.entries(renderers)){const section=$(`[data-chart-section="${chart}"]`),toggle=$(`[data-index-chart="${chart}"]`),host=$(`#indexChart${chart==='kline'?'Kline':chart==='vol'?'Vol':chart==='macd'?'Macd':'Kd'}`),isOpen=state.openIndexCharts.has(chart);section.classList.toggle('is-open',isOpen);toggle.setAttribute('aria-expanded',String(isOpen));toggle.querySelector('b').textContent=isOpen?'−':'＋';host.hidden=!isOpen;if(isOpen)host.innerHTML=render();}
  const volNote=selected.some(bar=>hasNumericValue(bar.volume))?'VOL 為該市場上市櫃股票與 ETF 成交股數加總。':'VOL 等待市場日成交量資料。';
  $('#indexChartSource').textContent=`盤中指數行情約每 5 分鐘更新（TWSE MIS）；K 線與技術指標依交易所日資料計算，最近日線 ${bars.at(-1)?.date||'尚無資料'}。${volNote}研究參考，不構成投資建議。`;
}
function openMarketIndex(key){state.selectedMarketIndex=key;openModal('marketIndexModal');renderMarketIndexModal();}
function renderPortfolioSummary(){
  const holdings=Array.isArray(state.userHoldings)?state.userHoldings:[];
  const priced=holdings.map(h=>({holding:h,quote:state.marketQuotes[h.symbol]})).filter(x=>hasNumericValue(x.quote?.price));
  const value=priced.reduce((sum,x)=>sum+Number(x.quote.price)*Number(x.holding.quantity||0),0);
  const costed=priced.filter(x=>hasNumericValue(x.holding.averageCost)&&Number(x.holding.averageCost)>=0);
  const pnl=costed.reduce((sum,x)=>sum+(Number(x.quote.price)-Number(x.holding.averageCost))*Number(x.holding.quantity||0),0);
  const cost=costed.reduce((sum,x)=>sum+Number(x.holding.averageCost)*Number(x.holding.quantity||0),0);
  $('#portfolioValue').textContent=priced.length?`NT$ ${fmt(Math.round(value))}`:'—';
  $('#portfolioValueNote').textContent=holdings.length?`已取得 ${priced.length}/${holdings.length} 檔持倉行情`:'新增持倉後即可追蹤市值與漲跌';
  $('#portfolioCount').textContent=`${holdings.length} 檔標的`;
  $('#portfolioEmptyState').hidden=holdings.length>0;$('#portfolioMetrics').hidden=holdings.length===0;
  $('#managePortfolioTop').innerHTML=holdings.length?'管理持倉 <span>→</span>':'新增持倉 <span>＋</span>';
  $('#analyzePortfolioButton').hidden=!holdings.length;
  $('#portfolioPnl').classList.remove('loss','positive','negative');$('#portfolioPnlPercent').classList.remove('loss-text','positive','negative');
  if(costed.length){
    $('#portfolioPnl').textContent=`${pnl<0?'−':'+'}NT$ ${fmt(Math.round(Math.abs(pnl)))}`;$('#portfolioPnl').classList.add(pnl<0?'negative':'positive');
    $('#portfolioPnlPercent').textContent=`${cost?`${pnl<0?'−':'+'}${Math.abs(pnl/cost*100).toFixed(2)}%`:'—'}`;$('#portfolioPnlPercent').classList.add(pnl<0?'negative':'positive');
  }else{$('#portfolioPnl').textContent='—';$('#portfolioPnlPercent').textContent='成本資料未設定';}
  if($('#portfolioAnalysisModal').classList.contains('open'))renderPortfolioAnalysis();
}
function renderPortfolioAnalysis(){
  const host=$('#portfolioAnalysisContent'),holdings=Array.isArray(state.userHoldings)?state.userHoldings:[];
  if(!holdings.length){host.innerHTML='<div class="portfolio-analysis-empty">目前沒有持倉可供分析。請先新增持倉與成本均價。</div>';return;}
  const marketStress=marketDownsideStress();
  const rows=holdings.map(holding=>{
    const symbol=String(holding.symbol||'').toUpperCase(),instrument=instruments.find(item=>item.id===symbol),quote=state.marketQuotes[symbol];
    const shares=Number(holding.quantity||0),price=hasNumericValue(quote?.price)&&Number(quote.price)>0?Number(quote.price):null;
    const cost=hasNumericValue(holding.averageCost)&&Number(holding.averageCost)>0?Number(holding.averageCost):null;
    const value=price===null?null:price*shares,pnl=value===null||cost===null?null:(price-cost)*shares,pnlPercent=pnl===null||cost===null?null:(price-cost)/cost*100;
    return {holding,symbol,instrument,quote,shares,price,cost,value,pnl,pnlPercent,weight:null,score:null,action:'資料不足',actionType:'unknown',reasons:[]};
  });
  const totalValue=rows.reduce((sum,row)=>sum+(row.value||0),0),pricedCount=rows.filter(row=>row.value!==null).length;
  for(const row of rows){
    row.weight=totalValue>0&&row.value!==null?row.value/totalValue:null;
    const baseScore=hasNumericValue(row.instrument?.score)?Number(row.instrument.score):null;
    if(row.price!==null&&row.shares>0&&baseScore!==null){
      let score=baseScore;
      if(row.weight!==null){if(row.weight>=.4)score-=12;else if(row.weight>=.25)score-=6;}
      row.score=Math.max(0,Math.min(100,Math.round(score)));
      if(row.quote?.stale||row.instrument?.quoteStale){row.action='行情較舊，暫不判斷';row.actionType='unknown';row.reasons.push('目前使用的價格不是新鮮行情，暫不依此提出加碼或減碼方向。');}
      else if(row.score<45){row.action='可評估減碼';row.actionType='reduce';row.reasons.push(`持倉評分 ${row.score} 分，低於 45 分檢視門檻；請重新確認投資理由與可承受風險。`);}
      else if(row.score>=75&&(row.weight===null||row.weight<.25)&&!marketStress){row.action='可考慮分批加碼';row.actionType='add';row.reasons.push(`持倉評分 ${row.score} 分且部位占比低於 25%；若投資理由仍成立、資金符合計畫，可研究分批加碼。`);}
      else if(row.score>=75&&(row.weight===null||row.weight<.25)&&marketStress){row.action='續抱觀察';row.actionType='hold';row.reasons.push('個股條件達到研究門檻，但大盤近期同時出現下行、波動擴大與跌幅不對稱，暫不單憑個股分數提示加碼。');}
      else{row.action='續抱觀察';row.actionType='hold';row.reasons.push(`持倉評分 ${row.score} 分，目前未達加碼或減碼檢視條件；可持續觀察基本面、趨勢與部位風險。`);}
    }
    if(row.price!==null&&row.cost!==null){
      const pnlText=`成本均價 NT$ ${formatPrice(row.cost)}，目前 NT$ ${formatPrice(row.price)}，${row.pnl<0?'未實現損失':'未實現損益'} ${row.pnl<0?'−':'+'}NT$ ${fmt(Math.round(Math.abs(row.pnl)))}（${row.pnlPercent<0?'−':'+'}${Math.abs(row.pnlPercent).toFixed(2)}%）`;
      row.reasons.push(`${pnlText}。成本與帳面損益獨立呈現，不直接推高或拉低投資評分。`);
    }else if(row.cost===null)row.reasons.push('尚未提供有效成本均價，無法計算帳面損益；目前評分仍依個人化分析與部位占比整理。');
    if(row.weight!==null)row.reasons.push(`目前約占可計算持倉市值 ${(row.weight*100).toFixed(1)}%。${row.weight>=.4?'單一標的占比偏高，組合較容易受它的波動影響。':row.weight>=.25?'部位占比不低，新增前宜檢查集中度。':'目前部位集中度相對有限。'}`);
    if(row.instrument?.observation)row.reasons.push(row.instrument.observation);
    if(row.instrument?.risk&&row.instrument.risk!=='仍需留意產業、市場與個別公司風險')row.reasons.push(`需留意：${row.instrument.risk}`);
    if(row.quote?.stale||row.instrument?.quoteStale)row.reasons.push('目前使用前次行情，請留意價格可能已變動。');
    if(row.score===null)row.reasons.push(row.price===null?'尚無可用行情，等待公開行情更新。':'基本面或技術資料尚未完整，暫不提供持倉評分。');
  }
  const costed=rows.filter(row=>row.pnl!==null),totalCost=costed.reduce((sum,row)=>sum+row.cost*row.shares,0),coveredValue=costed.reduce((sum,row)=>sum+row.value,0),totalPnl=coveredValue-totalCost,totalPnlPct=totalCost>0?totalPnl/totalCost*100:null;
  const addCount=rows.filter(row=>row.actionType==='add').length,reduceCount=rows.filter(row=>row.actionType==='reduce').length,unknownCount=rows.filter(row=>row.actionType==='unknown').length;
  const actionOrder={reduce:0,unknown:1,hold:2,add:3},ordered=[...rows].sort((a,b)=>(actionOrder[a.actionType]??1)-(actionOrder[b.actionType]??1)||(a.score??101)-(b.score??101));
  host.innerHTML=`<div class="portfolio-analysis-note">這是實際持倉檢視：評分依個人投資期間、財報獲利與營收趨勢、日線技術訊號及單一標的占比整理。成本均價與帳面損益另外列出，不會因為套牢或獲利直接改變評分；本益比、淨值比與殖利率供查看，沒有合適的歷史或同業基準時不直接加減分。${marketStress?'大盤風險條件目前成立，因此個股雖達加碼門檻，也會先列為續抱觀察。':''}目前沒有完整一致的內部人質押、衍生性商品使用及實際庫藏股執行資料，這些不納入評分；庫藏股公告不直接視為利多。分數愈高代表目前可見的條件相對合適；建議是檢視提示，不是自動下單指令。</div>
    <div class="portfolio-analysis-summary"><div><small>持倉市值</small><strong>${totalValue>0?`NT$ ${fmt(Math.round(totalValue))}`:'行情不足'}</strong><span>${pricedCount}/${rows.length} 檔有行情</span></div><div><small>已知成本損益</small><strong class="${totalPnl<0?'negative':totalPnl>0?'positive':'muted'}">${costed.length?`${totalPnl<0?'−':'+'}NT$ ${fmt(Math.round(Math.abs(totalPnl)))}`:'成本資料不足'}</strong><span>${totalPnlPct===null?'需填成本均價':`${totalPnlPct<0?'−':'+'}${Math.abs(totalPnlPct).toFixed(2)}% · ${costed.length}/${rows.length} 檔已計入`}</span></div><div><small>持倉內調整</small><strong>${addCount} 檔可研究加碼 · ${reduceCount} 檔留意減碼</strong><span>${unknownCount?`${unknownCount} 檔資料不足`:'另有全市場候選'}</span></div></div>
    <div class="portfolio-analysis-list">${ordered.map(row=>`<article class="portfolio-analysis-card"><div class="portfolio-analysis-card-head"><div><span class="portfolio-analysis-symbol">${escapeHtml(row.symbol)} · ${row.instrument?.type==='etf'?'ETF':'TW'}</span><h3>${escapeHtml(row.instrument?.name||row.holding.name||row.symbol)}</h3></div><span class="holding-action holding-action-${row.actionType}">${row.action}</span></div><div class="portfolio-analysis-metrics"><span><small>持有股數</small><strong>${fmt(row.shares)} 股</strong></span><span><small>成本均價</small><strong>${row.cost===null?'未提供':`NT$ ${formatPrice(row.cost)}`}</strong></span><span><small>目前市價</small><strong>${row.price===null?'—':`NT$ ${formatPrice(row.price)}`}</strong></span><span><small>未實現損益</small><strong class="${row.pnl===null?'muted':row.pnl<0?'negative':'positive'}">${row.pnl===null?'—':`${row.pnl<0?'−':'+'}NT$ ${fmt(Math.round(Math.abs(row.pnl)))} · ${row.pnlPercent<0?'−':'+'}${Math.abs(row.pnlPercent).toFixed(2)}%`}</strong></span><span><small>部位占比</small><strong>${row.weight===null?'—':`${(row.weight*100).toFixed(1)}%`}</strong></span></div><div class="holding-score-line"><span>持倉評分</span><strong>${row.score===null?'—':`${row.score} / 100`}</strong><span class="holding-score-track"><i style="width:${row.score??0}%"></i></span></div><ul>${row.reasons.slice(0,4).map(reason=>`<li>${escapeHtml(reason)}</li>`).join('')}</ul></article>`).join('')}</div>
    <section class="portfolio-market-opportunities" aria-labelledby="portfolioMarketTitle"><div class="portfolio-market-heading"><div><div class="eyebrow">MARKET-WIDE SCAN</div><h3 id="portfolioMarketTitle">全市場未持有標的</h3><p>從全部上市櫃個股與 ETF 中篩選加碼研究候選，並參考你目前的產業集中度。</p></div><label class="portfolio-market-search"><span class="sr-only">搜尋全市場未持有股票或 ETF</span><input id="portfolioCandidateSearch" type="search" value="${escapeHtml(state.portfolioCandidateQuery)}" placeholder="搜尋市場標的名稱或代碼"></label></div><div class="portfolio-candidate-status" id="portfolioCandidateStatus" aria-live="polite"></div><div class="portfolio-candidate-list" id="portfolioCandidateList"></div><button class="button button-outline portfolio-candidate-more" id="portfolioCandidateMore" type="button" hidden>顯示更多候選</button></section>
    <p class="portfolio-analysis-method">評分會隨投資期間調整權重：長期投資基本面 55%、技術面 45%；短期投資基本面 35%、技術面 65%，再依單一標的市值占比調整。基本面合併看淨利與 EPS，並參考月營收及年度累計營收方向，避免把高度相關的淨利與 EPS 當成兩份獨立證據。估值倍數需要歷史區間、獲利展望及可比同業脈絡；目前沒有一致的比較基準，因此只展示數值，不用固定本益比門檻加減分。成本均價與未實現損益只作為報酬資訊，不直接決定加碼或減碼。低於 45 分列為減碼檢視；達 75 分以上且占比低於 25% 才列為分批加碼研究；符合大盤壓力條件時會暫緩加碼提示。全市場候選依個人化分數及產業集中度排序。資料不足或行情較舊時不提供方向；系統尚未納入完整資產負債表、現金流量、宏觀經濟、公司同業比較、資產間連動及 ETF 成分重疊，因此分數與產業分散判斷都有資料限制。</p>`;
  const search=$('#portfolioCandidateSearch');search.addEventListener('input',event=>{state.portfolioCandidateQuery=event.target.value;state.portfolioCandidateLimit=12;renderPortfolioMarketCandidates();});
  $('#portfolioCandidateMore').addEventListener('click',()=>{state.portfolioCandidateLimit+=12;renderPortfolioMarketCandidates();});
  $('#portfolioCandidateList').addEventListener('click',event=>{const button=event.target.closest('[data-market-candidate-details]');if(!button)return;const symbol=button.dataset.marketCandidateDetails;closeModal($('#portfolioAnalysisModal'));openDetails(symbol);});
  renderPortfolioMarketCandidates();
}
function portfolioSectorKey(instrument){return instrument.type==='etf'?`ETF · ${instrument.sector}`:instrument.sector;}
function renderPortfolioMarketCandidates(){
  const list=$('#portfolioCandidateList');if(!list)return;
  const marketStress=marketDownsideStress();
  const heldSymbols=new Set((state.userHoldings||[]).map(holding=>String(holding.symbol||'').toUpperCase())),sectorValues=new Map();let knownPortfolioValue=0,pricedHoldingCount=0;
  for(const holding of state.userHoldings||[]){const instrument=instruments.find(item=>item.id===String(holding.symbol||'').toUpperCase()),quote=state.marketQuotes[holding.symbol],quantity=Number(holding.quantity||0),price=hasNumericValue(quote?.price)?Number(quote.price):null;if(price===null||!instrument||quantity<=0)continue;const value=price*quantity,key=portfolioSectorKey(instrument);knownPortfolioValue+=value;pricedHoldingCount++;sectorValues.set(key,(sectorValues.get(key)||0)+value);}
  const tolerance=state.profile?.riskTolerance,researchThreshold=tolerance==='保守'?75:tolerance==='積極'?58:65;
  const candidates=instruments.filter(item=>!heldSymbols.has(item.id)).map(item=>{
    const sectorValue=sectorValues.get(portfolioSectorKey(item))||0,sectorWeight=knownPortfolioValue>0?sectorValue/knownPortfolioValue:0,penalty=sectorWeight>=.4?12:sectorWeight>=.25?6:0,hasAnalysis=hasNumericValue(item.score),score=hasAnalysis?Math.max(0,Math.round(Number(item.score)-penalty)):null;
    const eligible=hasAnalysis&&item.label==='research'&&score>=researchThreshold;
    return {item,score,sectorWeight,sectorPenalty:penalty,hasAnalysis,eligible:eligible&&!marketStress,marketPaused:eligible&&marketStress};
  }).sort((a,b)=>(b.score??-1)-(a.score??-1)||a.item.name.localeCompare(b.item.name,'zh-TW'));
  const query=state.portfolioCandidateQuery.trim().toLocaleLowerCase('zh-TW'),eligible=candidates.filter(candidate=>candidate.eligible),paused=candidates.filter(candidate=>candidate.marketPaused),pool=query?candidates.filter(({item})=>`${item.id} ${item.name} ${item.sector}`.toLocaleLowerCase('zh-TW').includes(query)):eligible.length?eligible:marketStress?paused:eligible,visible=pool.slice(0,state.portfolioCandidateLimit);
  $('#portfolioCandidateStatus').textContent=query?`全市場搜尋：找到 ${pool.length} 檔未持有標的；其中 ${pool.filter(candidate=>candidate.hasAnalysis).length} 檔已有完整評分。`: `已掃描 ${instruments.length} 檔市場標的；${marketStress?`大盤壓力條件成立，${paused.length} 檔個股評分達門檻的標的暫列觀察、不提示加碼。`:`${eligible.length} 檔未持有標的符合個人化研究條件。`}其餘名錄可搜尋查看；資料不完整時不提供加碼評分。持倉產業集中度參考 ${pricedHoldingCount}/${(state.userHoldings||[]).length} 檔行情。`;
  list.innerHTML=visible.length?visible.map(({item,score,sectorWeight,eligible:recommended,hasAnalysis,marketPaused})=>{
    const quote=state.marketQuotes[item.id],price=hasNumericValue(quote?.price)?`NT$ ${formatPrice(quote.price)}`:'行情尚未提供',label=!hasAnalysis?'資料不足，暫不評分':marketPaused?'市場波動偏高，暫緩加碼':recommended?'可研究加碼':item.label==='research'&&sectorWeight>=.25?'需留意產業集中度':labels[item.label]||'資料待補',reason=[item.observation||'目前尚未取得足夠的財報、估值或技術資料。',marketPaused?'個股評分達研究門檻，但大盤風險條件成立，先列入觀察而不提示加碼。':''].filter(Boolean).join('；'),risk=item.risk||'',sectorNote=sectorWeight>=.25?`現有同類產業占比 ${(sectorWeight*100).toFixed(1)}%，已在候選分數扣 ${sectorWeight>=.4?12:6} 分。`:`可計算部位的同類產業占比 ${(sectorWeight*100).toFixed(1)}%。`;
    return `<article class="portfolio-candidate-card"><div class="portfolio-candidate-top"><div><span class="portfolio-analysis-symbol">${escapeHtml(item.id)} · ${item.type==='etf'?'ETF':'TW'} · ${escapeHtml(item.sector||'產業未分類')}</span><h4>${escapeHtml(item.name)}</h4></div><div class="portfolio-candidate-score">${hasAnalysis?`<strong>${score}</strong><small>/ 100</small>`:'<strong>—</strong><small>未評分</small>'}</div></div><div class="portfolio-candidate-meta"><span>${label}</span><span>${price}${quote?.stale?' · 前次行情':''}</span></div><p>${escapeHtml(reason)}</p><small class="portfolio-candidate-sector">${escapeHtml(sectorNote)}</small>${risk?`<small class="portfolio-candidate-risk">風險：${escapeHtml(risk)}</small>`:''}<button class="text-link" type="button" data-market-candidate-details="${escapeHtml(item.id)}">查看標的資料 <span>→</span></button></article>`;
  }).join(''):query?'<div class="portfolio-analysis-empty">沒有符合的未持有標的，或該標的分析資料尚未載入。</div>':candidates.length?'<div class="portfolio-analysis-empty">目前沒有未持有標的達到個人化研究條件；可搜尋全市場查看其他標的。</div>':'<div class="portfolio-analysis-empty">市場基本面與技術資料仍在載入，請稍後重新開啟分析。</div>';
  $('#portfolioCandidateMore').hidden=pool.length<=state.portfolioCandidateLimit;$('#portfolioCandidateMore').textContent=`顯示更多候選（${Math.min(12,pool.length-state.portfolioCandidateLimit)} 檔）`;
}
function openPortfolioAnalysis(){
  if(!Array.isArray(state.userHoldings)||!state.userHoldings.length){toast('請先新增持倉與成本均價，再進行持倉分析。');openManageHoldings(true);return;}
  state.portfolioCandidateQuery='';state.portfolioCandidateLimit=12;renderPortfolioAnalysis();openModal('portfolioAnalysisModal');
}
function renderRiskScenarioUniverse(){
  $('#riskScenarioInstrumentList').innerHTML=instruments.map(item=>`<option value="${escapeHtml(`${item.name}（${item.id}）`)}" label="${escapeHtml(`${item.id} · ${item.sector}`)}"></option>`).join('');
}
function loadSimulationQueue(uid){
  if(state.simulationQueueUid===uid)return;state.simulationQueueUid=uid;state.simulationQueue=[];
  if(uid){try{const saved=JSON.parse(localStorage.getItem(`stockPlannerSimulationQueue:${uid}`)||'[]');if(Array.isArray(saved)){const unique=new Map();for(const value of saved){const rawSymbol=typeof value==='string'?value:value?.symbol;if(typeof rawSymbol!=='string'||!/^[A-Z0-9.-]{1,12}$/i.test(rawSymbol))continue;const symbol=rawSymbol.toUpperCase(),rawShares=typeof value==='object'&&value?String(value.shares??''):'';const shares=/^\d{1,9}$/.test(rawShares)&&Number(rawShares)>0&&Number(rawShares)<=100000000?rawShares:'';if(!unique.has(symbol))unique.set(symbol,{symbol,shares});}state.simulationQueue=[...unique.values()].slice(0,20);}}catch(error){console.warn('Simulation queue load failed',error);}}
  renderSimulationQueueImport();renderAnalysisSimulationQueue();
}
function saveSimulationQueue(){
  if(!state.simulationQueueUid)return;try{localStorage.setItem(`stockPlannerSimulationQueue:${state.simulationQueueUid}`,JSON.stringify(state.simulationQueue));}catch(error){console.warn('Simulation queue save failed',error);toast('待模擬序列無法保存在此瀏覽器，請確認儲存空間。');}
}
function renderSimulationQueueImport(){
  const panel=$('#simulationQueueImport'),button=$('#importSimulationQueue'),title=$('#simulationQueueImportTitle'),count=$('#simulationQueueHomeCount');if(!panel||!button)return;
  const total=state.simulationQueue.length;panel.hidden=total===0;button.textContent=`加入全部（${total}）`;if(title)title.textContent=`待模擬序列有 ${total} 檔`;
  if(count){count.textContent=total?`（${total}）`:'';count.hidden=total===0;$('#addRiskScenarioItem').setAttribute('aria-label',total?`開始模擬，待模擬序列 ${total} 檔`:'開始模擬');}
  const analysisCount=$('#analysisSimulationQueueCount');if(analysisCount)analysisCount.textContent=String(total);renderAnalysisSimulationQueue();
}
function renderAnalysisSimulationQueue(){
  const panel=$('#analysisSimulationQueue'),rows=$('#analysisSimulationQueueRows'),toggle=$('#analysisSimulationQueueToggle');if(!panel||!rows||!toggle)return;
  panel.hidden=!state.analysisQueueOpen;toggle.setAttribute('aria-expanded',String(state.analysisQueueOpen));
  if(!state.simulationQueue.length){rows.innerHTML='<div class="analysis-queue-empty">目前沒有待模擬標的。到股票清單點「＋待模擬」即可加入。</div>';return;}
  rows.innerHTML=state.simulationQueue.map(entry=>{const item=instruments.find(candidate=>candidate.id===entry.symbol),name=item?.name||entry.symbol,sector=item?.sector||'台股';return `<div class="analysis-queue-row"><div class="analysis-queue-asset"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(entry.symbol)} · ${escapeHtml(sector)}</small></div><label class="analysis-queue-shares"><span>欲購買股數</span><input type="number" min="1" max="100000000" step="1" inputmode="numeric" placeholder="輸入股數" value="${escapeHtml(entry.shares)}" data-queue-shares="${escapeHtml(entry.symbol)}" aria-label="${escapeHtml(name)} 欲購買股數"></label><button class="analysis-queue-remove" type="button" data-queue-remove="${escapeHtml(entry.symbol)}" aria-label="移除 ${escapeHtml(name)}">移除</button></div>`;}).join('');
}
function toggleSimulationQueue(symbol){
  const index=state.simulationQueue.findIndex(entry=>entry.symbol===symbol);
  if(index>=0){state.simulationQueue.splice(index,1);saveSimulationQueue();renderRows();renderSimulationQueueImport();toast(`${instruments.find(item=>item.id===symbol)?.name||symbol} 已從待模擬序列移除。`);return true;}
  if(state.simulationQueue.length>=20){toast('待模擬序列最多可放 20 檔，和單次模擬上限一致。');return false;}
  if(!instruments.some(item=>item.id===symbol)){toast('目前名錄找不到這檔標的，請稍後重新載入。');return false;}
  state.simulationQueue.push({symbol,shares:''});state.analysisQueueOpen=true;saveSimulationQueue();renderRows();renderSimulationQueueImport();toast(`${instruments.find(item=>item.id===symbol)?.name||symbol} 已放入待模擬序列。`);return true;
}
function importSimulationQueue(){
  const queued=[...state.simulationQueue];if(!queued.length){toast('待模擬序列目前沒有標的。');return;}
  const lookup=new Map(instruments.map(item=>[item.id,item])),items=queued.map(entry=>({entry,item:lookup.get(entry.symbol)}));
  if(items.some(({item})=>!item)){toast('部分標的名錄尚未載入，請稍後再試；待模擬序列仍會保留。');return;}
  const existing=new Map(state.riskScenario.map(entry=>[resolveRiskScenarioInstrument(entry.instrument)?.id,entry]).filter(([symbol])=>Boolean(symbol))),toAdd=items.filter(({item})=>!existing.has(item.id)),toUpdate=items.filter(({item,entry})=>existing.has(item.id)&&Boolean(entry.shares));
  if(state.riskScenario.length+toAdd.length>20){toast(`這次還能加入 ${Math.max(0,20-state.riskScenario.length)} 檔；請先移除模擬配置中的標的再加入全部。`);return;}
  const duplicateCount=items.length-toAdd.length;
  const confirmation=`要將待模擬序列中的 ${queued.length} 檔股票／ETF 全部放入目前模擬清單嗎？${duplicateCount?`其中 ${duplicateCount} 檔已在模擬清單，不會重複加入；若序列有填股數，會更新該模擬配置的股數。`:''}\n\n已填寫的股數會一併帶入；未填股數的標的請在此頁補上。加入成功後，待模擬序列會立即清空。`;
  if(!window.confirm(confirmation))return;
  for(const {entry,item} of toUpdate){const existingEntry=existing.get(item.id);if(existingEntry)existingEntry.shares=entry.shares;}
  state.riskScenario.push(...toAdd.map(({entry,item})=>({instrument:`${item.name}（${item.id}）`,shares:entry.shares||''})));
  state.simulationQueue=[];saveSimulationQueue();renderRiskScenarioInputs();renderSimulationQueueImport();renderRows();
  toast(`已加入 ${toAdd.length} 檔；待模擬序列已清空${toAdd.some(({entry})=>!entry.shares)?'，請補填股數':''}。`);
}
function resolveRiskScenarioInstrument(value){
  const input=String(value||'').trim();
  const symbol=input.match(/[（(]([A-Z0-9.-]+)[）)]$/i)?.[1]?.toUpperCase();
  return instruments.find(item=>item.id===(symbol||input.toUpperCase()))||instruments.find(item=>item.name.toLocaleLowerCase('zh-TW')===input.toLocaleLowerCase('zh-TW'))||null;
}
function validateRiskShares(input,errorElement){
  const value=input.value;let message='';
  if(value!==''){
    const shares=Number(value);
    if(shares===0)message='不可填 0 股，請輸入 1 股以上。';
    else if(!Number.isInteger(shares)||shares<1||shares>100000000)message='請輸入 1 至 100,000,000 的整數股數。';
  }
  errorElement.textContent=message;errorElement.hidden=!message;input.setAttribute('aria-invalid',String(Boolean(message)));input.setCustomValidity(message);return !message;
}
function renderRiskScenarioInputs(){
  $('#riskScenarioRows').innerHTML=state.riskScenario.map((entry,index)=>`<div class="risk-scenario-row" data-scenario-index="${index}">
    <label><span>股票或 ETF</span><input type="search" list="riskScenarioInstrumentList" data-scenario-field="instrument" value="${escapeHtml(entry.instrument||'')}" placeholder="搜尋名稱或代號" autocomplete="off"></label>
    <label><span>預計持有股數</span><input type="number" data-scenario-field="shares" value="${escapeHtml(entry.shares||'')}" min="0" max="100000000" step="1" inputmode="numeric" placeholder="例如 1,000" aria-describedby="scenarioRowShareError-${index}"><small class="risk-field-error" id="scenarioRowShareError-${index}" data-share-error role="alert" hidden></small></label>
    <button class="icon-button risk-scenario-remove" type="button" data-remove-scenario="${index}" aria-label="移除標的">×</button>
  </div>`).join('');
  $$('#riskScenarioRows [data-scenario-field]').forEach(input=>input.addEventListener('input',()=>{
    const row=input.closest('[data-scenario-index]'),index=Number(row.dataset.scenarioIndex),field=input.dataset.scenarioField;
    state.riskScenario[index][field]=input.value;if(field==='shares')validateRiskShares(input,row.querySelector('[data-share-error]'));renderRiskScenarioResult();
  }));
  $$('#riskScenarioRows [data-scenario-field="shares"]').forEach(input=>validateRiskShares(input,input.closest('[data-scenario-index]').querySelector('[data-share-error]')));
  $$('#riskScenarioRows [data-remove-scenario]').forEach(button=>button.addEventListener('click',()=>{
    state.riskScenario.splice(Number(button.dataset.removeScenario),1);renderRiskScenarioInputs();renderRiskScenarioResult();
  }));
  renderRiskScenarioResult();
}
function scenarioRiskForInstrument(item){
  const fundamentals=state.marketFundamentals[item.id],technical=state.marketTechnical[item.id];
  let risk=0;const risks=[],strengths=[];
  const addRisk=(points,text)=>{risk+=points;risks.push({points,text});};
  if(item.type==='etf'){
    if(/槓桿|反向|期貨/.test(item.fundType||''))addRisk(20,'這類 ETF 有槓桿、反向或期貨特性，價格波動與追蹤方式較複雜');
    if(item.foreignExposure==='是')addRisk(6,'包含境外資產，還會受到海外市場與匯率影響');
    if(item.trackingIndex&&item.trackingIndex!=='不適用')strengths.push('有明確追蹤指數可供檢視');
  }else{
    const earnings=fundamentals?.earnings;
    const net=hasNumericValue(earnings?.netIncomeThousand)?Number(earnings.netIncomeThousand):null;
    const eps=hasNumericValue(earnings?.eps)?Number(earnings.eps):null;
    if(net!==null||eps!==null){
      if(net!==null&&net<=0||eps!==null&&eps<=0)addRisk(22,'最近季報有虧損或 EPS 未轉正');
      else if(net>0&&eps>0)strengths.push('最近季報累計獲利與 EPS 為正');
    }else addRisk(10,'季報獲利資料不足，評估把握度較低');
    const monthlyRevenueYoY=hasNumericValue(fundamentals?.revenue?.yearOverYearPercent)?Number(fundamentals.revenue.yearOverYearPercent):null;
    const cumulativeRevenueYoY=hasNumericValue(fundamentals?.revenue?.yearToDateYoYPercent)?Number(fundamentals.revenue.yearToDateYoYPercent):null;
    if(monthlyRevenueYoY!==null&&cumulativeRevenueYoY!==null){
      if(monthlyRevenueYoY<0&&cumulativeRevenueYoY<0)addRisk(10,'最新月營收與年度累計營收皆年減');
      else if(monthlyRevenueYoY>=0&&cumulativeRevenueYoY>=0)strengths.push('最新月營收與年度累計營收皆未年減');
      else addRisk(4,'單月與年度累計營收方向不同，需觀察趨勢是否延續');
    }else if(monthlyRevenueYoY!==null||cumulativeRevenueYoY!==null){
      const availableRevenueYoY=monthlyRevenueYoY??cumulativeRevenueYoY,periodName=monthlyRevenueYoY!==null?'最新月營收':'年度累計營收';
      if(availableRevenueYoY<0)addRisk(8,`${periodName}年減，另一期間資料未提供`);
      else strengths.push(`${periodName}沒有年減，但另一期間資料未提供`);
    }else addRisk(6,'缺少營收年增資料');
  }
  if(hasNumericValue(technical?.close)&&hasNumericValue(technical?.sma20)){
    if(Number(technical.close)<Number(technical.sma20))addRisk(12,'收盤價低於 20 日均線');
    else strengths.push('收盤價在 20 日均線之上');
  }else addRisk(6,'日線資料不足以判斷均線趨勢');
  if(technical?.kd){if(technical.kd.k<technical.kd.d)addRisk(5,'KD 的 K 值低於 D 值');}
  else addRisk(4,'KD 日線資料不足');
  if(technical?.macd){if(technical.macd.histogram<0)addRisk(10,'MACD 柱體為負');}
  else addRisk(6,'MACD 日線資料不足');
  if(hasConfirmedVolumeExpansion(technical)&&hasNumericValue(technical.changePercent)){
    if(Number(technical.changePercent)>.1)strengths.push('當日收盤上漲且成交量高於前 5 日及前 20 日均量；量增不保證漲勢延續');
    else if(Number(technical.changePercent)<-.1)addRisk(8,'當日收盤下跌且成交量高於前 5 日及前 20 日均量，留意賣壓與波動');
  }
  const closes=(technical?.series||[]).map(point=>Number(point.close)).filter(Number.isFinite);
  if(closes.length>1){let peak=closes[0],maxDrawdown=0;for(const close of closes){peak=Math.max(peak,close);if(peak>0)maxDrawdown=Math.max(maxDrawdown,(peak-close)/peak*100);}if(maxDrawdown>=25)addRisk(10,`近 ${closes.length} 個交易日最大回落約 ${maxDrawdown.toFixed(0)}%`);else if(maxDrawdown>=15)addRisk(5,`近 ${closes.length} 個交易日曾回落約 ${maxDrawdown.toFixed(0)}%`);}
  return {score:Math.min(100,risk),risks,strengths};
}
function buildRiskScenarioAssessment(){
  if(!state.riskScenario.length)return {error:'請先新增至少一檔股票或 ETF。'};
  const rows=state.riskScenario.map(entry=>({item:resolveRiskScenarioInstrument(entry.instrument),shares:Number(entry.shares),raw:entry}));
  if(rows.some(row=>!row.item||!Number.isInteger(row.shares)||row.shares<1||row.shares>100000000)){
    const invalid=rows.some(row=>row.raw.instrument&&!row.item)?'請從建議清單選取有效的台股或 ETF。':rows.some(row=>String(row.raw.shares??'').trim()!==''&&row.shares===0)?'股數不可填 0 股，請輸入 1 股以上。':'股數請填 1 至 100,000,000 的整數。';
    return {error:invalid};
  }
  const duplicates=rows.map(row=>row.item.id).filter((symbol,index,all)=>all.indexOf(symbol)!==index);
  if(duplicates.length)return {error:`同一標的請合併股數後再評估：${[...new Set(duplicates)].join('、')}`};
  const positions=rows.map(row=>{
    const quote=state.marketQuotes[row.item.id],price=hasNumericValue(quote?.price)?Number(quote.price):null;
    return {...row,quote,price,value:price===null?null:price*row.shares,stale:Boolean(quote?.stale||row.item.quoteStale)};
  });
  const missing=positions.filter(position=>position.value===null);
  if(missing.length)return {error:`目前無法取得 ${missing.map(position=>position.item.name).join('、')} 的可用行情，因此無法按持倉市值估算占比。請稍後再試。`};
  const totalValue=positions.reduce((sum,position)=>sum+position.value,0);
  if(!Number.isFinite(totalValue)||totalValue<=0)return {error:'目前沒有可計算的模擬市值。'};
  const risksByReason=new Map(),strengthsByReason=new Map();let assetRisk=0;
  for(const position of positions){
    const weight=position.value/totalValue,assessment=scenarioRiskForInstrument(position.item);assetRisk+=assessment.score*weight;
    for(const reason of assessment.risks)risksByReason.set(reason.text,(risksByReason.get(reason.text)||0)+reason.points*weight);
    for(const strength of assessment.strengths)strengthsByReason.set(strength,(strengthsByReason.get(strength)||0)+weight);
  }
  const weights=positions.map(position=>({position,weight:position.value/totalValue}));
  const largest=weights.reduce((best,current)=>current.weight>best.weight?current:best,weights[0]);
  const sectorWeights=new Map();
  for(const {position,weight} of weights){const key=position.item.type==='etf'?`ETF · ${position.item.sector}`:position.item.sector;sectorWeights.set(key,(sectorWeights.get(key)||0)+weight);}
  const topSector=[...sectorWeights.entries()].sort((a,b)=>b[1]-a[1])[0];
  const positionConcentration=largest.weight>=.6?100:largest.weight>=.5?90:largest.weight>=.4?75:largest.weight>=.3?60:largest.weight>=.25?45:largest.weight>=.2?30:15;
  const sectorConcentration=topSector[1]>=.8?100:topSector[1]>=.7?90:topSector[1]>=.6?75:topSector[1]>=.5?60:topSector[1]>=.4?40:15;
  const concentrationRisk=Math.max(positionConcentration,sectorConcentration);
  const marketOverlay=marketRiskOverlay();
  const score=Math.min(100,Math.round(assetRisk*.55+concentrationRisk*.45+marketOverlay.points));
  const level=score<25?'low':score<55?'medium':'high';
  const levelText=level==='low'?'相對穩健':level==='medium'?'中等風險':'較高風險';
  const firstReason=largest.weight>=.3?`${largest.position.item.name} 約占模擬市值 ${(largest.weight*100).toFixed(0)}%，單一標的波動會明顯影響整體。`:topSector[1]>=.5?`${topSector[0]} 約占模擬市值 ${(topSector[1]*100).toFixed(0)}%，部位較集中。`:null;
  const riskReasons=[...risksByReason.entries()].sort((a,b)=>b[1]-a[1]).map(([text,weight])=>({text,weight}));
  const reasons=[firstReason,marketOverlay.reason,...riskReasons.slice(0,3).map(item=>item.text)].filter(Boolean).slice(0,4);
  const strengths=[...strengthsByReason.entries()].sort((a,b)=>b[1]-a[1]).slice(0,2).map(([text])=>text);
  const dataIsStale=positions.some(position=>position.stale);
  const plain=level==='low'?'依目前取得的資料，明顯的財報或趨勢警訊較少，模擬配置也沒有特別集中的部位；這不代表不會下跌。':level==='medium'?'這組配置有一些集中度或個別標的訊號需要留意，行情變動可能讓整體損益起伏。':'目前配置的集中度或個別標的警訊偏多，少數標的下跌可能對整體造成較大影響。';
  const explanation=marketOverlay.points?`${plain}另外，近期加權與櫃買指數同時出現下行、波動擴大及跌幅較大的情況，整體風險額外加 5 分；此項只反映最近市場環境。`:plain;
  return {score,level,levelText,plain:explanation,totalValue,dataIsStale,positions:positions.map(position=>({symbol:position.item.id,name:position.item.name,type:position.item.type,sector:position.item.sector,shares:position.shares,price:position.price,value:position.value,quoteTime:position.quote?.quoteTime||'',stale:position.stale})),reasons,strengths};
}
function renderRiskScenarioResult(){
  const result=$('#riskScenarioStatus'),button=$('#runRiskScenarioButton'),assessment=buildRiskScenarioAssessment();
  button.disabled=Boolean(assessment.error);button.textContent='開始模擬';
  result.innerHTML=!state.riskScenario.length?'<div class="risk-scenario-empty">新增標的後會列在這裡；全部加入完成後，再按下方「開始模擬」。</div>':assessment.error?`<div class="risk-scenario-empty risk-scenario-error">${escapeHtml(assessment.error)}</div>`:'<div class="risk-scenario-ready">配置已備妥，可以開始分析。</div>';
}
function renderRiskAssessmentModal(assessment,{createdAt=null,historical=false,fromHistory=false,saveWarning=false}={}){
  const positions=assessment.positions||[],reasons=assessment.reasons||[],strengths=assessment.strengths||[];
  $('#riskScenarioModalTitle').textContent=historical?'歷史模擬評估':'模擬分析結果';
  $('#riskScenarioModalIntro').textContent=createdAt?`試算時間 ${formatRiskHistoryDate(createdAt)}${historical?' · 歷史紀錄':saveWarning?' · 尚未儲存':' · 已儲存至個人帳號'}`:'依目前可取得的行情與分析資料試算。';
  $('#riskAssessmentActionButton').textContent=fromHistory?'返回模擬紀錄':historical?'開始新的模擬':'調整模擬配置';$('#riskAssessmentActionButton').dataset.action=fromHistory?'history':historical?'new':'edit';
  $('#riskAssessmentContent').innerHTML=`<div class="risk-scenario-summary risk-${escapeHtml(assessment.level)}">
    <div class="risk-scenario-score"><small>相對風險分數</small><strong>${Number(assessment.score)}<span> / 100</span></strong><b>${escapeHtml(assessment.levelText||'風險評估')}</b></div>
    <div class="risk-scenario-explanation"><strong>白話說明</strong><p>${escapeHtml(assessment.plain||'')}</p><div class="risk-scenario-total">模擬市值 NT$ ${fmt(Math.round(Number(assessment.totalValue)||0))} · ${positions.length} 檔標的${assessment.dataIsStale?' · 部分使用前次行情':''}</div></div>
  </div>
  <div class="risk-assessment-positions"><h3>模擬配置</h3><div class="risk-assessment-position-list">${positions.map(position=>`<div class="risk-assessment-position"><span><strong>${escapeHtml(position.name||position.symbol)}</strong><small>${escapeHtml(position.symbol)} · ${fmt(Number(position.shares)||0)} 股</small></span><span><strong>NT$ ${formatPrice(Number(position.value)||0)}</strong><small>${position.price===null?'無價格快照':`單價 NT$ ${formatPrice(Number(position.price))}`}</small></span></div>`).join('')}</div></div>
  <div class="risk-scenario-reasons"><div><strong>主要原因</strong><ul>${reasons.length?reasons.map(reason=>`<li>${escapeHtml(reason)}</li>`).join(''):'<li>目前資料沒有觸發主要風險條件。</li>'}</ul></div><div><strong>相對有利訊號</strong><ul>${strengths.length?strengths.map(reason=>`<li>${escapeHtml(reason)}</li>`).join(''):'<li>目前沒有足夠資料列出有利訊號。</li>'}</ul></div></div>
  <p class="risk-scenario-method">分數 0–100，越高表示目前可見的風險訊號越多；基本分由個別標的警訊 55%、市值與產業集中度 45% 組成。只有加權與櫃買均低於 20 日均線、兩者 20 日波動都較前期擴大至少 20%，且平均跌幅都大於平均漲幅時，才額外加 5 分（最高 100）。低於 25 為相對穩健，25–54 為中等風險，55 以上為較高風險。評估參考季報獲利、營收趨勢、均線、KD、MACD、量價方向與近期回落；ETF 活躍度及波動研究只用於市場風險脈絡，不推定因果或方向。公告庫藏股、內部人質押及衍生性商品使用資料目前未完整接入，不納入評分；公告購回不直接視為利多。估值未有足夠歷史區間及同業基準，不用單一固定門檻計分。KD 高低檔不代表必然反轉。不含資產間連動、ETF 成分重疊、現金部位或報酬預測。</p>${saveWarning?'<div class="risk-history-warning">本次評估仍可查看，但雲端歷史儲存失敗，稍後可再試。</div>':''}`;
}
function formatRiskHistoryDate(value){
  const date=value?.toDate?value.toDate():value instanceof Date?value:new Date(value||'');
  return Number.isNaN(date.valueOf())?'時間未提供':new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
}
function parseHistoryJson(value,fallback=[]){try{const parsed=JSON.parse(value||'');return Array.isArray(parsed)?parsed:fallback;}catch{return fallback;}}
function renderRiskScenarioHistory(){
  const host=$('#riskScenarioHistoryList'),query=$('#riskScenarioHistorySearch').value.trim().toLocaleLowerCase('zh-TW');
  const records=[...state.riskScenarioHistory].sort((a,b)=>{const at=a.createdAt?.toMillis?.()??new Date(a.createdAt||0).getTime(),bt=b.createdAt?.toMillis?.()??new Date(b.createdAt||0).getTime();return bt-at;});
  const filtered=records.filter(record=>{const positions=parseHistoryJson(record.positionsJson);return !query||`${formatRiskHistoryDate(record.createdAt)} ${positions.map(position=>`${position.symbol} ${position.name}`).join(' ')}`.toLocaleLowerCase('zh-TW').includes(query);});
  if(!state.riskScenarioHistoryLoaded){host.innerHTML='<div class="risk-history-empty">登入後載入你的模擬紀錄…</div>';return;}
  if(state.riskScenarioHistoryError){host.innerHTML=`<div class="risk-history-empty">${escapeHtml(state.riskScenarioHistoryError)}</div>`;return;}
  if(!filtered.length){host.innerHTML=`<div class="risk-history-empty">${records.length?'沒有符合搜尋條件的歷史模擬。':'目前還沒有模擬紀錄。完成一次風險評估後，紀錄會保存在這裡。'}</div>`;return;}
  host.innerHTML=filtered.map(record=>{const positions=parseHistoryJson(record.positionsJson),symbols=positions.map(position=>`${position.name||position.symbol} ${position.symbol}`).join('、');const levelText=record.level==='low'?'相對穩健':record.level==='medium'?'中等風險':'較高風險';return `<div class="risk-history-entry"><button class="risk-history-open" type="button" data-risk-history-id="${escapeHtml(record.id)}"><span class="risk-history-detail"><strong>${escapeHtml(formatRiskHistoryDate(record.createdAt))} · ${Number(record.positionCount)||positions.length} 檔標的</strong><small>${escapeHtml(symbols)}</small></span><span class="risk-history-score risk-history-${escapeHtml(record.level)}">${Number(record.score)} 分 · ${levelText}<small>查看評估 →</small></span></button><button class="risk-history-delete" type="button" data-delete-risk-history-id="${escapeHtml(record.id)}" aria-label="刪除這筆模擬紀錄">刪除</button></div>`;}).join('');
}
async function saveRiskScenarioHistory(assessment){
  if(!state.user||!state.db||!state.firestore)throw new Error('需要登入才能保存歷史模擬。');
  const f=state.firestore,historyRef=f.collection(state.db,'users',state.user.uid,'riskScenarioHistory'),recordRef=f.doc(historyRef);
  const record={createdAt:f.serverTimestamp(),score:assessment.score,level:assessment.level,plain:assessment.plain,totalValue:assessment.totalValue,positionCount:assessment.positions.length,positionsJson:JSON.stringify(assessment.positions),reasonsJson:JSON.stringify(assessment.reasons),strengthsJson:JSON.stringify(assessment.strengths)};
  if(assessment.positions.length>20||record.positionsJson.length>12000||record.reasonsJson.length>2500||record.strengthsJson.length>2500)throw new Error('試算資料過多，無法保存歷史紀錄。');
  await f.setDoc(recordRef,record);
  const saved={...record,id:recordRef.id,createdAt:new Date()};state.riskScenarioHistory=[saved,...state.riskScenarioHistory].slice(0,50);state.riskScenarioHistoryLoaded=true;renderRiskScenarioHistory();
  try{const all=await f.getDocs(historyRef);const sorted=all.docs.map(doc=>({id:doc.id,...doc.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));if(sorted.length>50){const batch=f.writeBatch(state.db);sorted.slice(50).forEach(old=>batch.delete(f.doc(historyRef,old.id)));await batch.commit();}}
  catch(error){console.warn('Risk history cleanup deferred',error);}
  return saved;
}
async function loadRiskScenarioHistory(){
  state.riskScenarioHistory=[];state.riskScenarioHistoryLoaded=false;state.riskScenarioHistoryError=null;renderRiskScenarioHistory();
  try{
    const f=state.firestore,historyRef=f.collection(state.db,'users',state.user.uid,'riskScenarioHistory'),snapshot=await f.getDocs(historyRef);
    state.riskScenarioHistory=snapshot.docs.map(doc=>({id:doc.id,...doc.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0)).slice(0,50);
  }catch(error){console.warn('Risk scenario history load failed',error);state.riskScenarioHistoryError='歷史模擬暫時無法載入，請稍後再試。';}
  state.riskScenarioHistoryLoaded=true;renderRiskScenarioHistory();
}
function showRiskHistoryRecord(record){
  const positions=parseHistoryJson(record.positionsJson),assessment={score:Number(record.score),level:record.level,levelText:record.level==='low'?'相對穩健':record.level==='medium'?'中等風險':'較高風險',plain:record.plain,totalValue:Number(record.totalValue),positions,reasons:parseHistoryJson(record.reasonsJson),strengths:parseHistoryJson(record.strengthsJson),dataIsStale:positions.some(position=>position.stale)};
  renderRiskAssessmentModal(assessment,{createdAt:record.createdAt,historical:true,fromHistory:true});$('#riskScenarioSetup').hidden=true;$('#riskAssessmentView').hidden=false;$('#riskHistoryView').hidden=true;openModal('riskScenarioModal');
}
function openRiskScenarioHistory(){
  $('#riskScenarioSetup').hidden=true;$('#riskAssessmentView').hidden=true;$('#riskHistoryView').hidden=false;$('#riskScenarioModalTitle').textContent='模擬紀錄';$('#riskScenarioModalIntro').textContent='搜尋先前保存的試算結果，也可以刪除不需要的紀錄。';renderRiskScenarioHistory();openModal('riskScenarioModal');
}
async function deleteRiskScenarioHistory(historyId){
  if(!state.user||!state.firestore||!state.db){toast('請先登入才能刪除個人模擬紀錄。');return;}
  if(!window.confirm('確定刪除這筆模擬紀錄？刪除後無法復原。'))return;
  try{
    const f=state.firestore,ref=f.doc(state.db,'users',state.user.uid,'riskScenarioHistory',historyId);await f.deleteDoc(ref);
    state.riskScenarioHistory=state.riskScenarioHistory.filter(record=>record.id!==historyId);renderRiskScenarioHistory();toast('模擬紀錄已刪除。');
  }catch(error){console.error('Risk history delete failed',error);toast('模擬紀錄刪除失敗，請稍後再試。');}
}
function addRiskScenarioItem(){
  state.riskScenario=[];$('#riskScenarioForm').reset();$('#riskScenarioSetup').hidden=false;$('#riskAssessmentView').hidden=true;$('#riskHistoryView').hidden=true;$('#riskScenarioModalTitle').textContent='開始模擬';$('#riskScenarioModalIntro').textContent='加入想試算的股票或 ETF，輸入股數後再開始分析；也可從待模擬序列整批加入。';renderRiskScenarioInputs();renderSimulationQueueImport();openModal('riskScenarioModal');$('#scenarioInstrument').focus();
}
function percentText(value){return hasNumericValue(value)?`${Number(value)>0?'+':''}${Number(value).toFixed(2)}%`:'尚無資料';}
function percentMarkup(value){if(!hasNumericValue(value))return `<span class="muted">${escapeHtml(percentText(value))}</span>`;const numeric=Number(value),klass=numeric>0?'positive':numeric<0?'negative':'';return `<span${klass?` class="${klass}"`:''}>${escapeHtml(percentText(numeric))}</span>`;}
function millionText(value){return hasNumericValue(value)?`NT$ ${fmt(Math.round(Number(value)/1000))} 百萬元`:'尚無資料';}
function dateText(value){return value?String(value).replaceAll('/','-'):'日期未提供';}
function volumeAndVolatilityContext(data){
  if(!data)return {notes:[],risks:[]};
  const notes=[],risks=[],change=hasNumericValue(data.changePercent)?Number(data.changePercent):null;
  const ratio5=hasNumericValue(data.volumeRatio5)?Number(data.volumeRatio5):hasNumericValue(data.volumeRatio)?Number(data.volumeRatio):null;
  const ratio20=hasNumericValue(data.volumeRatio20)?Number(data.volumeRatio20):null;
  if(data.volumeSignal==='above'){
    const baseline=ratio20===null?'短期均量': '前 5 日及前 20 日均量';
    if(change!==null&&change>.1)notes.push(`成交量高於${baseline}且當日收漲，量價同向；交易活躍增加不代表漲勢必然延續`);
    else if(change!==null&&change<-.1)risks.push(`成交量高於${baseline}且當日收跌，留意賣壓及波動擴大`);
    else notes.push(`成交量高於${baseline}，但當日價格方向不明`);
  }else if(data.volumeSignal==='mixed')notes.push('近 5 日與 20 日均量比較方向不一致，交易量訊號尚未一致');
  else if(data.volumeSignal===null&&ratio5!==null&&ratio20===null)notes.push('僅有前 5 日均量比較，較長期交易量參照尚未載入');
  if(hasNumericValue(data.volumePercentile60)&&Number(data.volumePercentile60)>=.8)notes.push(`今日成交量高於近 60 個交易日約 ${(Number(data.volumePercentile60)*100).toFixed(0)}% 的日子；量能偏高不代表利多`);
  if(hasNumericValue(data.realizedVolatility20)){
    const recent=Number(data.realizedVolatility20),previous=hasNumericValue(data.previousRealizedVolatility20)?Number(data.previousRealizedVolatility20):null;
    if(previous!==null&&hasNumericValue(data.volatilityChangeRatio)){
      const ratio=Number(data.volatilityChangeRatio),direction=ratio>1?'擴大':ratio<1?'收斂':'持平';
      const changeText=`近 20 日日報酬標準差 ${recent.toFixed(2)}%，較前 20 日${direction}（前期 ${previous.toFixed(2)}%）`;
      if(ratio>1)risks.push(`${changeText}；只反映近期波動，不代表未來方向`);
      else notes.push(`${changeText}；只反映近期波動，不代表未來方向`);
    }else notes.push(`近 20 日日報酬標準差 ${recent.toFixed(2)}%；近期波動觀察，不是未來預測`);
  }
  if(Number(data.downDays20)>0&&Number(data.upDays20)>0&&hasNumericValue(data.averageDownMove20)&&hasNumericValue(data.averageUpMove20)){
    const down=Number(data.averageDownMove20),up=Number(data.averageUpMove20),comparison=`近 20 日下跌日平均跌幅 ${down.toFixed(2)}%（${data.downDays20} 日），上漲日平均漲幅 ${up.toFixed(2)}%（${data.upDays20} 日）；僅描述這段期間`;
    if(down>up)risks.push(comparison);else notes.push(comparison);
  }
  return {notes,risks};
}
function hasConfirmedVolumeExpansion(data){
  const ratio5=hasNumericValue(data?.volumeRatio5)?Number(data.volumeRatio5):hasNumericValue(data?.volumeRatio)?Number(data.volumeRatio):null;
  const ratio20=hasNumericValue(data?.volumeRatio20)?Number(data.volumeRatio20):null;
  return ratio5!==null&&ratio20!==null&&ratio5>=1&&ratio20>=1;
}
function buildFundamentalFacts(item){
  const data=state.marketFundamentals[item.id];
  if(item.type==='etf')return [item.fundType||'ETF 基金',item.trackingIndex&&item.trackingIndex!=='不適用'?`追蹤指數：${item.trackingIndex}`:'主動式或未設定追蹤指數',`境外成分：${item.foreignExposure||'資料未提供'}`];
  if(!data)return [];
  const facts=[];
  if(data.revenue){
    facts.push(`${data.revenue.period||'最新月份'}營收年增 ${percentText(data.revenue.yearOverYearPercent)}`);
    if(hasNumericValue(data.revenue.yearToDateYoYPercent))facts.push(`年度累計營收年增 ${percentText(data.revenue.yearToDateYoYPercent)}`);
  }
  if(data.earnings){
    const period=`${data.earnings.period} 累計`;
    facts.push(`${period}稅後淨利 ${millionText(data.earnings.netIncomeThousand)}`);
    facts.push(`${period} EPS ${hasNumericValue(data.earnings.eps)?`${Number(data.earnings.eps).toFixed(2)} 元`:'尚無資料'}`);
    const operatingIncome=hasNumericValue(data.earnings.operatingIncomeThousand)?Number(data.earnings.operatingIncomeThousand):null;
    const revenue=hasNumericValue(data.earnings.reportedRevenueThousand)?Number(data.earnings.reportedRevenueThousand):null;
    if(operatingIncome!==null&&revenue!==null&&revenue!==0)facts.push(`${period}營業利益率 ${(operatingIncome/revenue*100).toFixed(1)}%`);
  }
  return facts;
}
function buildTechnicalFacts(item){
  const data=state.marketTechnical[item.id];if(!data)return [];
  const facts=[];
  if(data.kd){
    facts.push(`KD：K ${data.kd.k.toFixed(1)} / D ${data.kd.d.toFixed(1)} · ${data.kd.direction==='golden'?'K 高於 D':'K 低於 D'}`);
    if(data.kd.k>=80)facts.push('KD 解讀：位於高檔偏熱區，強勢趨勢中也可能維持高檔，不是自動賣出訊號');
    else if(data.kd.k<=20)facts.push('KD 解讀：位於低檔偏弱區，不代表股價必然反彈');
  }
  if(data.macd)facts.push(`MACD：柱體${data.macd.histogram>=0?'為正':'為負'}（${data.macd.histogram.toFixed(3)}），${data.macd.line>=data.macd.signal?'DIF 在訊號線上方':'DIF 在訊號線下方'}`);
  if(hasNumericValue(data.sma5)||hasNumericValue(data.sma20)){
    const trend=[];if(hasNumericValue(data.close)&&hasNumericValue(data.sma20))trend.push(`收盤${data.close>=data.sma20?'在':'低於'} SMA20`);
    if(hasNumericValue(data.sma5)&&hasNumericValue(data.sma20))trend.push(`SMA5 ${data.sma5>=data.sma20?'在':'低於'} SMA20`);
    facts.push(`均線：${trend.join('；')||'均線資料累積中'}${hasNumericValue(data.sma5)?` · SMA5 ${formatPrice(data.sma5)}`:''}${hasNumericValue(data.sma20)?` · SMA20 ${formatPrice(data.sma20)}`:''}`);
  }
  if(hasNumericValue(data.volume)){
    const ratio5=hasNumericValue(data.volumeRatio5)?Number(data.volumeRatio5):hasNumericValue(data.volumeRatio)?Number(data.volumeRatio):null;
    const ratio20=hasNumericValue(data.volumeRatio20)?Number(data.volumeRatio20):null;
    const volumeLabel=[ratio5!==null?`前 5 日均量 ${(ratio5*100).toFixed(0)}%`:null,ratio20!==null?`前 20 日均量 ${(ratio20*100).toFixed(0)}%`:null].filter(Boolean).join(' · ');
    facts.push(`VOL（最新收盤日成交量）：${fmt(data.volume)} 股${volumeLabel?` · ${volumeLabel}`:''}`);
  }
  const volumeContext=volumeAndVolatilityContext(data);facts.push(...volumeContext.notes,...volumeContext.risks);
  return facts;
}
function isTaiwanMarketSession(){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(part=>[part.type,part.value]));
  const minutes=Number(parts.hour)*60+Number(parts.minute);
  return !['Sat','Sun'].includes(parts.weekday)&&minutes>=540&&minutes<810;
}
function volumeCell(item){
  const data=item.technicalData,quote=state.marketQuotes[item.id];
  const hasLiveVolume=hasNumericValue(quote?.volume)&&!quote?.stale&&!item.quoteStale;
  // TWSE MIS's `v` is reported in lots; official daily history is in shares.
  const volume=hasLiveVolume?Number(quote.volume)*1000:hasNumericValue(data?.volume)?Number(data.volume):null;
  const averageVolume=hasNumericValue(data?.averageVolume5)?Number(data.averageVolume5):null;
  const averageVolume20=hasNumericValue(data?.averageVolume20)?Number(data.averageVolume20):null;
  const liveDuringSession=hasLiveVolume&&isTaiwanMarketSession();
  const ratio5=hasLiveVolume&&averageVolume>0&&!liveDuringSession?volume/averageVolume:hasNumericValue(data?.volumeRatio5)?Number(data.volumeRatio5):hasNumericValue(data?.volumeRatio)?Number(data.volumeRatio):null;
  const ratio20=hasLiveVolume&&averageVolume20>0&&!liveDuringSession?volume/averageVolume20:hasNumericValue(data?.volumeRatio20)?Number(data.volumeRatio20):null;
  if(volume===null)return '<td><span class="analysis-value muted">尚無成交量</span></td>';
  const periodLabel=hasLiveVolume?(liveDuringSession?'盤中累積':'最新行情'):'收盤日成交量';
  const volumeLabel=`${periodLabel} ${fmt(Math.round(volume))} 股`;
  const comparisons=liveDuringSession?['盤中尚未收盤，暫不與整日均量比較']: [
    averageVolume!==null?`前 5 日均量 ${fmt(Math.round(averageVolume))} 股`:null,
    averageVolume20!==null?`前 20 日均量 ${fmt(Math.round(averageVolume20))} 股`:null
  ].filter(Boolean);
  const ratioText=liveDuringSession?'':[
    ratio5!==null?`5 日基準 ${(ratio5*100).toFixed(0)}%`:null,
    ratio20!==null?`20 日基準 ${(ratio20*100).toFixed(0)}%`:null
  ].filter(Boolean).join(' · ');
  let signal='';
  if(!liveDuringSession&&ratio5!==null&&ratio20!==null){
    signal=ratio5>=1&&ratio20>=1?'短期與 20 日基準均放量':ratio5<1&&ratio20<1?'短期與 20 日基準均量縮':'短期與 20 日比較不一致';
  }else if(!liveDuringSession&&ratio5!==null)signal=`${ratio5>=1?'高於':'低於'}前 5 日均量`;
  return `<td><span class="analysis-value">${escapeHtml(volumeLabel)}${comparisons.length?`<br><small>${escapeHtml(comparisons.join(' · '))}</small>`:''}${ratioText?`<br><small>${escapeHtml(ratioText)}</small>`:''}${signal?`<br><small>${escapeHtml(signal)}</small>`:''}</span></td>`;
}
function analyzeInstrument(item){
  const fundamentals=state.marketFundamentals[item.id],technical=state.marketTechnical[item.id];
  const reasons=[],risks=[];
  if(item.type==='etf'){
    if(!technical?.kd||!technical?.macd||!hasNumericValue(technical?.sma20))return {score:null,label:null,observation:'ETF 基本資料已載入；技術資料仍在累積。',risk:'日線資料未滿 35 個交易日，暫不排序。'};
    let points=0;
    if(technical.close>technical.sma20){points+=25;reasons.push('收盤價高於 SMA20');}else risks.push('收盤價低於 SMA20');
    if(technical.kd.k>=technical.kd.d){points+=25;reasons.push('KD K 值高於 D 值');}else risks.push('KD K 值低於 D 值');
    if(technical.macd.histogram>=0){points+=35;reasons.push('MACD 柱體為正');}else risks.push('MACD 柱體為負');
    const volumeContext=volumeAndVolatilityContext(technical);reasons.push(...volumeContext.notes);risks.push(...volumeContext.risks);
    addKdContext(technical,risks);
    const score=Math.round(points/85*100);
    return {score,label:score>=65?'research':score>=40?'caution':'avoid',observation:reasons.join('；')||'技術訊號偏弱',risk:risks.join('；')||'技術指標仍可能快速反轉'};
  }
  if(!fundamentals||!technical?.kd||!technical?.macd||!hasNumericValue(technical?.sma20)){
    return {score:null,label:null,observation:'正在等待公開財報與至少 35 個交易日技術資料。',risk:'資料未齊全時不產生適合度排序。'};
  }
  const revenueYoY=hasNumericValue(fundamentals.revenue?.yearOverYearPercent)?Number(fundamentals.revenue.yearOverYearPercent):null;
  const netIncome=hasNumericValue(fundamentals.earnings?.netIncomeThousand)?Number(fundamentals.earnings.netIncomeThousand):null;
  const eps=hasNumericValue(fundamentals.earnings?.eps)?Number(fundamentals.earnings.eps):null;
  const operatingIncome=hasNumericValue(fundamentals.earnings?.operatingIncomeThousand)?Number(fundamentals.earnings.operatingIncomeThousand):null;
  const reportedRevenue=hasNumericValue(fundamentals.earnings?.reportedRevenueThousand)?Number(fundamentals.earnings.reportedRevenueThousand):null;
  const operatingMargin=operatingIncome!==null&&reportedRevenue!==null&&reportedRevenue!==0?operatingIncome/reportedRevenue*100:null;
  const fundamentalsChecks=[];
  if(netIncome!==null||eps!==null){
    let points=0;
    if(netIncome!==null&&eps!==null){
      if(netIncome>0&&eps>0){points=15;reasons.push('最近季報累計淨利與 EPS 均為正');}
      else if((netIncome>0)!==(eps>0)){points=7;risks.push('最近季報累計淨利與 EPS 訊號不一致，建議查看財報細項');}
      else risks.push('最近季報累計淨利與 EPS 均未轉正');
    }else if((netIncome??eps)>0){points=10;reasons.push(`最近季報累計${netIncome!==null?'淨利':'EPS'}為正，另一項資料未提供`);}
    else risks.push(`最近季報累計${netIncome!==null?'淨利':'EPS'}未轉正，另一項資料未提供`);
    fundamentalsChecks.push([points,15]);
  }
  const cumulativeRevenueYoY=hasNumericValue(fundamentals.revenue?.yearToDateYoYPercent)?Number(fundamentals.revenue.yearToDateYoYPercent):null;
  if(revenueYoY!==null||cumulativeRevenueYoY!==null){
    let points=0;
    if(revenueYoY!==null&&cumulativeRevenueYoY!==null){
      if(revenueYoY>0&&cumulativeRevenueYoY>0){points=15;reasons.push(`月營收年增 ${percentText(revenueYoY)}，年度累計年增 ${percentText(cumulativeRevenueYoY)}`);}
      else if(revenueYoY<0&&cumulativeRevenueYoY<0)risks.push(`月營收與年度累計皆年減（${percentText(revenueYoY)}／${percentText(cumulativeRevenueYoY)}）`);
      else if(revenueYoY===0&&cumulativeRevenueYoY===0){points=8;reasons.push('月營收與年度累計營收大致持平');}
      else{points=7;risks.push(`單月與年度累計營收方向不同（${percentText(revenueYoY)}／${percentText(cumulativeRevenueYoY)}），觀察後續是否延續`);}
    }else if((revenueYoY??cumulativeRevenueYoY)>0){points=10;reasons.push(`${revenueYoY!==null?'月營收':'年度累計營收'}年增 ${percentText(revenueYoY??cumulativeRevenueYoY)}，另一期間資料未提供`);}
    else if((revenueYoY??cumulativeRevenueYoY)<0)risks.push(`${revenueYoY!==null?'月營收':'年度累計營收'}年減 ${percentText(revenueYoY??cumulativeRevenueYoY)}，另一期間資料未提供`);
    else{points=7;reasons.push(`${revenueYoY!==null?'月營收':'年度累計營收'}大致持平，另一期間資料未提供`);}
    fundamentalsChecks.push([points,15]);
  }
  if(operatingMargin!==null){fundamentalsChecks.push([operatingMargin>0?10:0,10]);if(operatingMargin>0)reasons.push(`累計營業利益率 ${operatingMargin.toFixed(1)}%`);else risks.push('累計營業利益率未轉正');}
  const fundamentalMax=fundamentalsChecks.reduce((sum,check)=>sum+check[1],0);
  const fundamentalPoints=fundamentalsChecks.reduce((sum,check)=>sum+check[0],0);
  const technicalChecks=[];
  if(hasNumericValue(technical.close)&&hasNumericValue(technical.sma20)){const positive=Number(technical.close)>Number(technical.sma20);technicalChecks.push([positive?12:0,12]);if(positive)reasons.push('收盤價高於 SMA20');else risks.push('收盤價低於 SMA20');}
  if(hasNumericValue(technical.kd.k)&&hasNumericValue(technical.kd.d)){const positive=Number(technical.kd.k)>=Number(technical.kd.d);technicalChecks.push([positive?8:0,8]);if(positive)reasons.push('KD K 值高於 D 值');else risks.push('KD K 值低於 D 值');}
  if(hasNumericValue(technical.macd.histogram)){const positive=Number(technical.macd.histogram)>=0;technicalChecks.push([positive?12:0,12]);if(positive)reasons.push('MACD 柱體為正');else risks.push('MACD 柱體為負');}
  const volumeContext=volumeAndVolatilityContext(technical);reasons.push(...volumeContext.notes);risks.push(...volumeContext.risks);
  addKdContext(technical,risks);
  const technicalMax=technicalChecks.reduce((sum,check)=>sum+check[1],0);
  const technicalPoints=technicalChecks.reduce((sum,check)=>sum+check[0],0);
  if(fundamentalMax<25||!technicalMax)return {score:null,label:null,observation:'目前基本面或技術面資料尚不足以形成穩定比較。',risk:'基本面至少需有兩類有效指標，並具備均線、KD 與 MACD 資料後才排序。'};
  if(fundamentalMax<40)risks.push('部分基本面資料缺漏，分數只反映已取得的財報項目');
  if(hasNumericValue(fundamentals.valuation?.pe)&&Number(fundamentals.valuation.pe)<=0)risks.push('本益比目前不具一般比較意義；虧損或特殊資料期間需另行檢視');
  const longTerm=state.profile?.horizon==='long';
  const weights=[longTerm?55:35,longTerm?45:65];
  const scores=[fundamentalPoints/fundamentalMax,technicalPoints/technicalMax];
  const score=Math.round(weights.reduce((sum,weight,index)=>sum+weight*scores[index],0));
  const tolerance=state.profile?.riskTolerance;
  const researchThreshold=tolerance==='保守'?75:tolerance==='積極'?58:65;
  const cautionThreshold=tolerance==='保守'?55:tolerance==='積極'?35:42;
  const label=score>=researchThreshold?'research':score>=cautionThreshold?'caution':'avoid';
  return {score,label,observation:reasons.slice(0,3).join('；')||'目前條件尚無明確正向訊號',risk:risks.slice(0,3).join('；')||'仍需留意產業、市場與個別公司風險'};
}
function addKdContext(technical,risks){
  const k=Number(technical?.kd?.k);if(!Number.isFinite(k))return;
  if(k>=80)risks.push('KD 位於高檔區，短線可能偏熱；強勢趨勢也可能維持高檔，不能單憑此判定反轉');
  else if(k<=20)risks.push('KD 位於低檔區，可能偏弱或超賣；低檔不代表必然反彈');
}
function applyMarketAnalysis(fundamentals,technical,indices){
  if(fundamentals?.instruments){state.marketFundamentals=fundamentals.instruments;state.marketFundamentalsMeta=fundamentals;}
  if(technical?.instruments){state.marketTechnical=technical.instruments;state.marketTechnicalMeta=technical;}
  if(indices?.indices){state.marketIndices=indices;renderIndexSparkline('taiex');renderIndexSparkline('otc');if($('#marketIndexModal').classList.contains('open'))renderMarketIndexModal();}
  const coverage=state.marketFundamentalsMeta?.coverage;
  if(coverage){
    $('#marketCoverageSummary').textContent=`名錄 ${fmt(coverage.stocks)} 檔個股、${fmt(coverage.etfs)} 檔 ETF · 月營收 ${fmt(coverage.revenue)}/${fmt(coverage.stocks)} · 季報 ${fmt(coverage.earnings)}/${fmt(coverage.stocks)} · 估值 ${fmt(coverage.valuation)}/${fmt(coverage.stocks)}`;
    const date=state.marketFundamentalsMeta.updatedAt?new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(state.marketFundamentalsMeta.updatedAt)):'等待更新';
    const technicalCoverage=state.marketTechnicalMeta?.coverage;
    $('#analysisUpdatedLabel').textContent=`財報資料更新 ${date}${technicalCoverage?` · 日線完整 ${fmt(technicalCoverage.full)}/${fmt(technicalCoverage.instruments)} 檔（有行情歷史 ${fmt(technicalCoverage.withHistory||0)} 檔）`:''}`;
  }
  for(const instrument of instruments){
    instrument.financialData=state.marketFundamentals[instrument.id]||null;
    instrument.technicalData=state.marketTechnical[instrument.id]||null;
    instrument.fundamentals=buildFundamentalFacts(instrument);
    instrument.technical=buildTechnicalFacts(instrument);
    const analysis=analyzeInstrument(instrument);
    instrument.score=analysis.score;instrument.label=analysis.label;instrument.observation=analysis.observation;instrument.risk=analysis.risk;
    instrument.valuation=instrument.financialData?.valuation||null;
  }
  renderRiskScenarioResult();
  if($('#portfolioAnalysisModal').classList.contains('open'))renderPortfolioAnalysis();
}
function applyMarketSnapshot(snapshot){
  state.marketSnapshot=snapshot;state.marketQuotes=snapshot?.quotes||{};
  const snapshotTime=snapshot?.updatedAt?new Date(snapshot.updatedAt):null;
  const agedOut=!snapshotTime||Number.isNaN(snapshotTime.valueOf())||Date.now()-snapshotTime.valueOf()>15*60*1000;
  const today=getTaipeiDateLabel();
  const hasTodayQuote=[...Object.values(snapshot?.indices||{}),...Object.values(state.marketQuotes)].some(quote=>String(quote?.quoteTime||'').startsWith(today));
  const afterHours=!isTaiwanMarketSession(),staleSnapshot=agedOut&&!(afterHours&&hasTodayQuote);
  for(const instrument of instruments){const quote=state.marketQuotes[instrument.id];instrument.price=hasNumericValue(quote?.price)?Number(quote.price):null;instrument.changePercent=hasNumericValue(quote?.changePercent)?Number(quote.changePercent):null;instrument.quoteType=quote?.priceType||'';instrument.quoteTime=quote?.quoteTime||'';instrument.quoteStale=Boolean(quote?.stale)||staleSnapshot||Boolean(quote?.quoteTime&&!quote.quoteTime.startsWith(today));}
  const taiex=snapshot?.indices?.taiex,otc=snapshot?.indices?.otc;
  const indexIsStale=quote=>Boolean(quote?.stale)||staleSnapshot||Boolean(quote?.quoteTime&&!quote.quoteTime.startsWith(today));
  renderIndexQuote('#taiexValue','#taiexTime',taiex?{...taiex,stale:indexIsStale(taiex)}:taiex);renderIndexQuote('#otcValue','#otcTime',otc?{...otc,stale:indexIsStale(otc)}:otc);
  renderIndexSparkline('taiex');renderIndexSparkline('otc');if($('#marketIndexModal').classList.contains('open'))renderMarketIndexModal();
  const updated=snapshot?.updatedAt?new Date(snapshot.updatedAt):null;
  const time=updated&&!Number.isNaN(updated.valueOf())?new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(updated):'等待行情';
  $('#lastUpdated').textContent=time;
  const quoteCoverage=snapshot?.coverage;
  const current=(snapshot?.status==='ok'||snapshot?.status==='partial')&&!staleSnapshot;
  $('#marketStatusLabel').textContent=current?(afterHours&&hasTodayQuote?'今日已收盤':snapshot.status==='partial'?'部分更新':'已連線'):'暫停';
  $('#marketStatusText').textContent=current?(afterHours&&hasTodayQuote?`今日收盤行情 · ${quoteCoverage?`全市場 ${fmt(quoteCoverage.fresh)}/${fmt(quoteCoverage.target)} 檔可用`:'公開行情可用'}`:quoteCoverage?`全市場行情 ${fmt(quoteCoverage.fresh)}/${fmt(quoteCoverage.target)} 檔可用`:'公開行情可用'):staleSnapshot?'快取超過 15 分鐘':'尚未取得新行情';
  $('#marketStatusDot').classList.toggle('amber',!current);
  $('#marketStatusTime').textContent='盤中約 5 分鐘更新 · 來源 TWSE MIS 公開行情';
  renderRows();renderHoldings();renderPortfolioSummary();
  if($('#portfolioAnalysisModal').classList.contains('open'))renderPortfolioMarketCandidates();
  renderRiskScenarioResult();
}
function getTaipeiDateLabel(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
async function remoteMarketJson(file){
  if(file==='market-indices.json'){
    const local=await fetch(`./market-data/${file}?v=${Date.now()}`,{cache:'no-store'});
    if(local.ok)return local.json();
    const api=await fetch(`https://api.github.com/repos/chenyou951121-hue/12-4/contents/market-data/${file}?ref=market-data`,{cache:'no-store'});
    if(!api.ok)throw new Error(`${file} HTTP ${api.status}`);
    const payload=await api.json(),binary=atob(String(payload.content||'').replaceAll('\n','')),bytes=Uint8Array.from(binary,char=>char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const url=`https://raw.githubusercontent.com/chenyou951121-hue/12-4/market-data/market-data/${file}?v=${Date.now()}`;
  const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error(`${file} HTTP ${response.status}`);return response.json();
}
function formatNewsDate(value){const date=new Date(value);return Number.isNaN(date.valueOf())?'時間未提供':new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);}
function newsCategoryLabel(category){return category==='etf'?'ETF':category==='company'?'公司動態':'市場焦點';}
const newsIndustryTerms={
  technology:['半導體','電子股','科技股','AI','晶片','IC設計','伺服器','科技電子'],
  finance:['金融股','金融業','金控','銀行','壽險','保險','證券','金融保險'],
  transport:['航運','貨櫃','散裝','航空','海運','運輸','航運運輸'],
  healthcare:['生技','醫療','製藥','藥品','醫材','生技醫療'],
  industry:['鋼鐵','塑化','原物料','機械','紡織','傳統製造'],
  consumer:['食品','零售','觀光','餐飲','消費','民生消費'],
  property:['營建','建設','建材','房市','不動產'],
  energy:['綠能','能源','電力','太陽能','風電','公用事業'],
  other:['其他產業','台股個股']
};
function newsItemMentionsInstrument(item,instrument){
  const content=`${item.title||''} ${item.summary||''} ${item.source||''}`.toLocaleLowerCase('zh-TW');
  return [instrument.name,instrument.id].some(value=>value&&content.includes(String(value).toLocaleLowerCase('zh-TW')));
}
function newsItemMatchesIndustry(item,industryId){
  const content=`${item.title||''} ${item.summary||''} ${item.source||''}`.toLocaleLowerCase('zh-TW');
  if((newsIndustryTerms[industryId]||[]).some(term=>content.includes(term.toLocaleLowerCase('zh-TW'))))return true;
  return instruments.some(instrument=>instrument.type==='stock'&&industryMatchesInstrument(instrument,industryId,'comprehensive')&&newsItemMentionsInstrument(item,instrument));
}
function renderNewsIndustryOptions(){
  const select=$('#newsIndustryFilter');if(!select)return;
  select.innerHTML='<option value="all">全部產業</option>'+stockIndustries.map(group=>`<option value="${escapeHtml(group.id)}">${escapeHtml(group.name)}</option>`).join('');
}
function renderHomeNews(){
  const host=$('#homeNewsList');if(!host)return;
  $('#homeNewsUpdated').textContent=state.newsMeta?.updatedAt?`更新 ${formatNewsDate(state.newsMeta.updatedAt)}`:state.newsLoaded?'最近更新':'正在載入新聞…';
  if(!state.newsItems.length){host.innerHTML=`<div class="home-news-empty">${state.newsLoaded?'目前沒有可顯示的台股新聞。':'正在載入台股新聞…'}</div>`;return;}
  host.innerHTML=state.newsItems.slice(0,5).map(item=>{
    let href='';try{const url=new URL(item.url);if(url.protocol==='https:')href=escapeHtml(url.href);}catch{}
    const title=escapeHtml(item.title||'未提供新聞標題'),published=escapeHtml(formatNewsDate(item.publishedAt));
    return `<article class="home-news-item"><div class="home-news-meta"><span>${newsCategoryLabel(item.category)}</span><time datetime="${escapeHtml(item.publishedAt||'')}">${published}</time></div>${href?`<a class="home-news-link" href="${href}" target="_blank" rel="noopener noreferrer">${title}<span aria-hidden="true">↗</span></a>`:`<div class="home-news-link">${title}</div>`}</article>`;
  }).join('');
}
function renderNews(){
  renderHomeNews();
  const host=$('#newsList'),query=state.newsQuery.trim().toLocaleLowerCase('zh-TW');
  const companyQuery=state.newsCompanyQuery.trim(),selectedInstrument=resolveRiskScenarioInstrument(companyQuery),companyNeedle=(selectedInstrument?.name||companyQuery).toLocaleLowerCase('zh-TW');
  const items=state.newsItems.filter(item=>(state.newsCategory==='all'||item.category===state.newsCategory)&&(!query||`${item.title} ${item.source} ${item.summary}`.toLocaleLowerCase('zh-TW').includes(query))&&(!companyQuery||(selectedInstrument?newsItemMentionsInstrument(item,selectedInstrument):`${item.title} ${item.source} ${item.summary}`.toLocaleLowerCase('zh-TW').includes(companyNeedle)))&&(state.newsIndustry==='all'||newsItemMatchesIndustry(item,state.newsIndustry)));
  const isScoped=Boolean(companyQuery||state.newsIndustry!=='all');
  $('#newsFeedStatus').textContent=state.newsLoaded?`已載入 ${state.newsItems.length} 則 · 顯示 ${items.length} 則`:'暫時無法取得新聞';
  $('#newsFeedUpdated').textContent=state.newsMeta?.updatedAt?`更新時間 ${formatNewsDate(state.newsMeta.updatedAt)}`:'';
  $('#newsSourceNote').textContent=`${state.newsMeta?.sourceNote||'新聞由 Google News RSS 彙整；內容與觀點屬原發布媒體，請點入原文查證。'} 指定公司與產業會比對目前彙整的新聞標題及摘要。`;
  const industryName=stockIndustries.find(group=>group.id===state.newsIndustry)?.name||'',scopeParts=[];
  if(companyQuery)scopeParts.push(selectedInstrument?.name||companyQuery);if(industryName)scopeParts.push(industryName);
  const externalSearch=$('#newsTargetSearch');externalSearch.hidden=!scopeParts.length;
  if(scopeParts.length){const searchQuery=`${scopeParts.join(' ')} 台股 when:7d`;externalSearch.href=`https://news.google.com/search?q=${encodeURIComponent(searchQuery)}&hl=zh-TW&gl=TW&ceid=TW%3Azh-Hant`;externalSearch.textContent=`Google 新聞搜尋「${scopeParts.join(' · ')}」 ↗`;}
  $('#newsFocusHint').textContent=isScoped?`${scopeParts.join(' · ')}：在目前彙整新聞中找到 ${items.length} 則`:'可依公司或產業縮小新聞範圍';
  if(!items.length){const emptyMessage=!state.newsLoaded?'新聞來源暫時無法連線，請稍後重新整理。':!state.newsItems.length?'目前沒有可顯示的新聞。':isScoped?'目前彙整的新聞沒有符合項目，可使用上方 Google 新聞搜尋查看相關報導。':'沒有符合目前分類或搜尋條件的新聞。';host.innerHTML=`<div class="news-empty">${escapeHtml(emptyMessage)}</div>`;return;}
  host.innerHTML=items.map(item=>{
    let href='';try{const url=new URL(item.url);if(url.protocol==='https:')href=escapeHtml(url.href);}catch{}
    return `<article class="news-card"><div class="news-card-meta"><span class="news-category news-category-${escapeHtml(item.category)}">${newsCategoryLabel(item.category)}</span><span>${escapeHtml(item.source||'新聞來源')}</span><time datetime="${escapeHtml(item.publishedAt||'')}">${formatNewsDate(item.publishedAt)}</time></div>${href?`<a class="news-card-link" href="${href}" target="_blank" rel="noopener noreferrer"><h2>${escapeHtml(item.title)}</h2><span class="news-open-icon" aria-hidden="true">↗</span></a>`:`<h2 class="news-card-title">${escapeHtml(item.title)}</h2>`}<p>${escapeHtml(item.summary||'點擊標題查看新聞原文。')}</p></article>`;
  }).join('');
}
async function refreshMarketNews(){
  if(state.newsRefreshing)return;state.newsRefreshing=true;$('#newsFeedStatus').textContent='正在更新新聞…';$('#refreshNewsButton').disabled=true;
  try{const snapshot=await remoteMarketJson('market-news.json');if(!Array.isArray(snapshot.items))throw new Error('News feed is missing its item list');state.newsItems=snapshot.items;state.newsMeta=snapshot;state.newsLoaded=true;state.newsFetchedAt=Date.now();}
  catch(error){console.warn('Taiwan stock news refresh failed',error);if(!state.newsLoaded)$('#newsFeedStatus').textContent='新聞來源暫時無法連線';}
  finally{state.newsRefreshing=false;$('#refreshNewsButton').disabled=false;renderNews();}
}
async function loadInstrumentUniverse(){
  try{
    const response=await fetch(`./market-data/instruments.json?v=${Date.now()}`,{cache:'no-store'});
    if(!response.ok)throw new Error(`Listing HTTP ${response.status}`);
    const data=await response.json();
    if(!Array.isArray(data.instruments)||data.instruments.length<1500)throw new Error('Listing snapshot is incomplete');
    instruments=data.instruments.map(entry=>({...entry,price:null,changePercent:null,score:null,label:null,observation:'等待公開行情與分析資料',risk:'公開財報趨勢與日線技術資料載入後才會產生分析排序',fundamentals:[],technical:[],holding:null}));
    state.listingSnapshot=data;
  }catch(error){
    console.warn('Taiwan listing refresh failed; showing only the bundled sample directory',error);
    instruments=demoInstruments.map(item=>({...item,price:null,changePercent:null,score:null,label:null,observation:'名錄暫時無法載入',risk:'等待官方市場資料',fundamentals:[],technical:[]}));
    state.listingSnapshot=null;
  }
  renderRiskScenarioUniverse();renderRiskScenarioResult();
}
async function refreshMarketQuotes(){
  if(state.marketRefreshing)return;state.marketRefreshing=true;
  try{
    try{applyMarketSnapshot(await remoteMarketJson('market-quotes.json'));}
    catch(error){console.warn('Market quote refresh failed',error);$('#marketStatusLabel').textContent='暫停';$('#marketStatusText').textContent='無法讀取全市場行情快取';$('#marketStatusDot').classList.add('amber');}
    renderRows();renderHoldings();renderPortfolioSummary();
  }finally{state.marketRefreshing=false;}
}
async function refreshMarketAnalysis(){
  if(state.marketAnalysisRefreshing||state.marketAnalysisLoaded&&Date.now()-state.marketAnalysisFetchedAt<6*60*60*1000)return;state.marketAnalysisRefreshing=true;
  try{
    const results=await Promise.allSettled([remoteMarketJson('market-fundamentals.json'),remoteMarketJson('market-technical.json'),remoteMarketJson('market-indices.json')]);
    const fundamentals=results[0].status==='fulfilled'?results[0].value:null;
    const technical=results[1].status==='fulfilled'?results[1].value:null;
    const indices=results[2].status==='fulfilled'?results[2].value:null;
    if(fundamentals||technical||indices)applyMarketAnalysis(fundamentals,technical,indices);
    state.marketAnalysisLoaded=results.every(result=>result.status==='fulfilled');
    if(state.marketAnalysisLoaded)state.marketAnalysisFetchedAt=Date.now();
    for(const result of results)if(result.status==='rejected')console.warn('Market analysis feed unavailable',result.reason);
    renderRows();
  }finally{state.marketAnalysisRefreshing=false;}
}
function industryItemsFor(category){
  if(category==='holdings')return [{id:'all',name:'全部持倉',hint:'查看你已登記的持有標的'},...stockIndustries,{id:'etf',name:'ETF 持倉',hint:'篩選已登記的 ETF 持倉'}];
  if(category==='etf')return [{id:'all',name:'全部 ETF',hint:'瀏覽交易所名錄中的 ETF'}, {id:'favorites',name:'關注項目',hint:'只看你已加星號的 ETF'}, ...etfIndustries.slice(1)];
  const items=[
    {id:'favorites',name:'關注項目',hint:'只看你已加星號的個股與 ETF'},
    {id:'all_stocks',name:'所有台灣股票',hint:'上市與上櫃個股完整名錄'},
    ...stockIndustries
  ];
  if(!['fundamentals','valuation'].includes(category))items.push({id:'etf',name:'ETF 專區',hint:'ETF 依市值型、高股息、債券與主題分類'});
  return items;
}
function industryMatchesInstrument(item,industry,category=state.category){
  if(category==='etf'){
    if(item.type!=='etf')return false;
    if(industry==='favorites')return state.watchlist.has(item.id);
    if(industry==='all')return true;
    if(industry==='etf_market')return item.sector.includes('市值型');
    if(industry==='etf_dividend')return item.sector.includes('高股息');
    if(industry==='etf_bond')return item.sector.includes('債券');
    if(industry==='etf_theme')return item.sector.includes('主題')||item.sector.includes('產業');
    return false;
  }
  if(['fundamentals','valuation'].includes(category)&&item.type!=='stock')return false;
  if(industry==='favorites')return state.watchlist.has(item.id);
  if(industry==='all_stocks'||industry==='all')return item.type==='stock';
  if(industry==='etf')return item.type==='etf';
  const group=stockIndustries.find(entry=>entry.id===industry);
  return item.type==='stock'&&Boolean(group?.keywords.some(keyword=>item.sector.includes(keyword)));
}
function industryMatchesHolding(holding,industry){
  const symbol=String(holding.symbol||'').toUpperCase();
  if(industry==='all')return true;
  const instrument=instruments.find(item=>item.id===symbol);
  if(industry==='etf')return instrument?instrument.type==='etf':symbol.startsWith('00');
  return instrument?industryMatchesInstrument(instrument,industry,'comprehensive'):false;
}
function industryCount(industry,category=state.category){
  if(category==='holdings')return (Array.isArray(state.userHoldings)?state.userHoldings:[]).filter(item=>industryMatchesHolding(item,industry)).length;
  if(category==='etf'&&industry==='all')return instruments.filter(item=>item.type==='etf').length;
  return instruments.filter(item=>industryMatchesInstrument(item,industry,category)).length;
}
function renderIndustryNavigation(){
  const items=industryItemsFor(state.category),holdingsOnly=state.category==='holdings';
  $('#industryNavTitle').textContent=state.category==='etf'?'ETF 類型':'產業分類';
  const allIndustry=state.category==='etf'?'all':holdingsOnly?'all':'all_stocks';
  const total=industryCount(allIndustry);$('#industryTotalCount').textContent=total;
  $('#industryOptions').innerHTML=items.map(item=>`<button class="industry-option${state.industry===item.id?' active':''}" type="button" data-industry="${item.id}" aria-pressed="${state.industry===item.id}"><span class="industry-option-copy"><strong>${item.name}</strong><small>${item.hint}</small></span><span class="industry-option-count">${industryCount(item.id)}</span></button>`).join('');
  const selected=items.find(item=>item.id===state.industry)||items[0];
  if(selected){state.industry=selected.id;$('#selectedIndustryTitle').textContent=selected.name;$('#selectedIndustryDescription').textContent=selected.hint;}
  $$('#industryOptions .industry-option').forEach(button=>button.addEventListener('click',()=>{state.industry=button.dataset.industry;renderRows();}));
  $('#industryResultCount').textContent=holdingsOnly?`${total} 檔持倉`:`${total} 檔標的`;
}
function renderRows(){
  const category=state.category;
  $('#researchRows').closest('table')?.classList.toggle('fundamentals-list',category==='fundamentals');
  const technicalOnly=category==='technical';
  const holdingsOnly=category==='holdings';
  $('.label-filter-wrap').hidden=category!=='comprehensive';
  $('#filterButton').hidden=category!=='comprehensive';
  $('#technicalFilters').hidden=!technicalOnly;
  renderIndustryNavigation();
  const descriptions={
    comprehensive:['綜合分析',`${state.profile?.horizon==='long'?'長期投資：基本面 55%、技術面 45%':'短期投資：基本面 35%、技術面 65%'}；估值倍數只作脈絡參考，不直接計分。`, '依官方公開資料更新'],
    fundamentals:['公司基本面','查看上市櫃公司最新月營收年增、最近季報累計獲利與 EPS。財報依公司申報進度更新。','證交所／櫃買中心財報'],
    technical:['技術面','依每日 OHLCV 資料計算 KD、MACD、均線及 5／20 日均量比較，並觀察近 20 日日報酬波動；盤中累積量不直接與整日均量比較。','官方日線指標'],
    valuation:['估值與股利','比較最新本益比、股價淨值比與殖利率；各家公司資料日期會顯示於標的詳情。','交易所估值資料'],
    etf:['ETF 分析','瀏覽上市 ETF 行情、基金類型、追蹤指數與技術趨勢；ETF 不使用公司盈餘評分。','證交所 ETF 名錄與行情'],
    holdings:['持股與風險','依你儲存的持股與公開行情顯示市值、未實現損益與資料狀態。','個人持倉與公開行情']
  };
  const [title,description,badge]=descriptions[category]||descriptions.comprehensive;
  $('#analysisPageTitle').textContent=title;$('#categoryDescription').textContent=description;$('#categoryDataBadge').textContent=badge;$('#analysisModeEyebrow').textContent=`ANALYSIS WORKSPACE · ${title}`;

  const nameCell=x=>{const watching=state.watchlist.has(x.id),queued=state.simulationQueue.some(entry=>entry.symbol===x.id),canSimulate=instruments.some(item=>item.id===x.id);return `<td><div class="asset-cell"><span class="asset-logo">${x.type==='etf'?'ETF':'TW'}</span><button class="watch-star${watching?' active':''}" type="button" data-watch-symbol="${escapeHtml(x.id)}" aria-label="${watching?'取消':'加入'}關注 ${escapeHtml(x.name)}" aria-pressed="${watching}" title="${watching?'取消關注':'加入關注項目'}">${watching?'★':'☆'}</button>${canSimulate?`<button class="pending-sim-button${queued?' active':''}" type="button" data-simulation-queue-symbol="${escapeHtml(x.id)}" aria-label="${queued?'移出':'放入'}待模擬序列：${escapeHtml(x.name)}" aria-pressed="${queued}" title="${queued?'點擊移出待模擬序列':'加入待模擬序列'}">${queued?'✓ 已待模擬':'＋待模擬'}</button>`:''}<span class="asset-name"><strong>${escapeHtml(x.name)}</strong><small>${escapeHtml(x.id)} · ${escapeHtml(x.sector)}</small></span></div></td>`;};
  const priceCell=x=>`<td><span class="price-cell"><strong>${Number.isFinite(x.price)?`NT$ ${formatPrice(x.price)}`:'—'}</strong><small class="${Number.isFinite(x.changePercent)?(x.changePercent>=0?'positive':'negative'):'muted'}">${Number.isFinite(x.changePercent)?`${x.changePercent>0?'+':''}${x.changePercent.toFixed(2)}% · ${x.quoteType==='mid'?'買賣中價':'最新成交'}${x.quoteStale?' · 前次資料':''}`:'尚未取得行情'}</small></span></td>`;
  const recommendationCell=(x,className='')=>x.label&&Number.isFinite(x.score)?`<td${className?` class="${className}"`:''}><span class="label-pill label-${x.label}">${labels[x.label]}</span><span class="score-wrap"><span class="score-track"><span class="score-fill" style="display:block;width:${x.score}%;background:${scoreColor(x.label)}"></span></span><small><strong class="score-number">${x.score}</strong> 分 · 個人化規則</small></span></td>`:'<td><span class="analysis-value muted">資料未齊，暫不排序</span></td>';
  const tagCell=(value,muted=false)=>`<td><span class="analysis-value${muted?' muted':''}">${escapeHtml(value||'—')}</span></td>`;
  const financialCells=x=>{
    const f=x.financialData||{},revenue=f.revenue,valuation=f.valuation;
    const revenueText=revenue?`${escapeHtml(revenue.period||'最新月份')} · YoY ${percentMarkup(revenue.yearOverYearPercent)}`:'等待月營收申報';
    const valuationText=valuation?`PE ${hasNumericValue(valuation.pe)?Number(valuation.pe).toFixed(1):'—'} · PB ${hasNumericValue(valuation.pb)?Number(valuation.pb).toFixed(2):'—'} · 殖利率 ${percentMarkup(valuation.dividendYieldPercent)}`:'等待估值資料';
    return {revenueText,valuationText};
  };
  let rows=[];
  if(holdingsOnly){
    const holdings=Array.isArray(state.userHoldings)?state.userHoldings:[];
    $('#researchHead').innerHTML='<th>標的</th><th>持有股數</th><th>目前市值</th><th>未實現損益</th><th>行情狀態</th>';
    const filteredHoldings=holdings.filter(h=>{
      const symbol=String(h.symbol||'').toUpperCase(),searchText=`${symbol}${h.name||''}`.toLowerCase();
      return industryMatchesHolding(h,state.industry)&&(!state.query||searchText.includes(state.query.toLowerCase()));
    });
    rows=filteredHoldings.map(h=>{
      const symbol=String(h.symbol||'').toUpperCase(),quote=state.marketQuotes[symbol];
      const price=hasNumericValue(quote?.price)?Number(quote.price):null,quantity=Number(h.quantity||0),cost=hasNumericValue(h.averageCost)?Number(h.averageCost):null;
      const pnl=price===null||cost===null?null:(price-cost)*quantity;
      return `<tr data-id="${escapeHtml(symbol)}">${nameCell({id:symbol,name:h.name||symbol,type:symbol.startsWith('00')?'etf':'stock',sector:'個人持倉'})}<td>${fmt(quantity)} 股</td><td>${price===null?'—':`NT$ ${fmt(Math.round(price*quantity))}`}</td><td class="${pnl===null?'muted':pnl<0?'negative':'positive'}">${pnl===null?'待成本或行情':`${pnl<0?'−':'+'}NT$ ${fmt(Math.round(Math.abs(pnl)))}`}</td><td>${price===null?'尚無可用公開行情':`${quote?.stale?'前次行情':'行情可用'} · ${escapeHtml(quote?.quoteTime||'')}`}</td></tr>`;
    });
    if(!holdings.length){
      $('#researchRows').innerHTML='<tr><td colspan="5" class="empty-state">尚未設定持股。填入持有標的後，這裡會整理市值與損益。<br><button class="button button-outline holdings-empty-action" id="setHoldingsFromAnalysis" type="button">設定目前持股</button></td></tr>';
      $('#resultCount').textContent='目前尚無持股資料';$('#industryResultCount').textContent='0 檔持倉';$('#tableFootnote').innerHTML='持倉資料僅供本人查看 <span>ⓘ</span>';
      $('#setHoldingsFromAnalysis')?.addEventListener('click',()=>openManageHoldings(true));return;
    }
  }else{
    rows=instruments.filter(x=>{
      if(!industryMatchesInstrument(x,state.industry,category))return false;
      if(state.query&&!(x.id+x.name+x.sector+x.exchange).toLowerCase().includes(state.query.toLowerCase()))return false;
      if(category==='comprehensive'&&state.label!=='all'&&x.label!==state.label)return false;
      if(category==='technical'&&state.techSignals.size){
        const text=x.technical.join(' ').toLowerCase();
        const matched=[...state.techSignals].every(signal=>signal==='kd'?text.includes('kd'):signal==='macd'?text.includes('macd'):signal==='ma'?text.includes('sma')||text.includes('均線'):Boolean(x.technicalData?.volumeSignal));
        if(!matched)return false;
      }
      return true;
    }).sort((a,b)=>b.score-a.score);
    if(category==='fundamentals'){
      $('#researchHead').innerHTML='<th>標的</th><th>月營收趨勢</th><th>本益比 / 淨值比 / 殖利率</th><th>個人化分數</th><th>風險提示</th><th></th>';
      rows=rows.map(x=>{const c=financialCells(x);return `<tr data-id="${x.id}">${nameCell(x)}<td><span class="analysis-value${x.financialData?.revenue?'':' muted'}">${c.revenueText}</span></td><td><span class="analysis-value${x.financialData?.valuation?'':' muted'}">${c.valuationText}</span></td>${recommendationCell(x,'fundamentals-score-cell')}<td><span class="risk-note">${escapeHtml(x.risk)}</span></td><td><span class="row-arrow">›</span></td></tr>`;});
    }else if(category==='technical'){
      $('#researchHead').innerHTML='<th>標的</th><th>最新行情</th><th>KD（9 日）</th><th>MACD（12/26/9）</th><th>SMA 趨勢</th><th>VOL（成交量）</th><th>指標狀態</th>';
      rows=rows.map(x=>{const t=x.technicalData,kd=t?.kd,macd=t?.macd,ma=hasNumericValue(t?.sma20)?`收盤 ${formatPrice(t.close)} · SMA20 ${formatPrice(t.sma20)}`:`日線累積中（${t?.samples||0}/20）`;return `<tr data-id="${x.id}">${nameCell(x)}${priceCell(x)}${tagCell(kd?`K ${kd.k.toFixed(1)} / D ${kd.d.toFixed(1)} · ${kd.direction==='golden'?'K>D':'K<D'}`:ma,!kd)}${tagCell(macd?`柱體 ${macd.histogram.toFixed(3)} · ${macd.direction==='positive'?'正值':'負值'}`:ma,!macd)}${tagCell(ma,!hasNumericValue(t?.sma20))}${volumeCell(x)}${recommendationCell(x)}</tr>`;});
    }else if(category==='valuation'){
      $('#researchHead').innerHTML='<th>標的</th><th>本益比</th><th>股價淨值比</th><th>殖利率</th><th>資料日期</th><th>觀察事項</th><th></th>';
      rows=rows.map(x=>{const v=x.financialData?.valuation;return `<tr data-id="${x.id}">${nameCell(x)}${tagCell(hasNumericValue(v?.pe)?`${Number(v.pe).toFixed(2)} 倍`:'尚無資料',!hasNumericValue(v?.pe))}${tagCell(hasNumericValue(v?.pb)?`${Number(v.pb).toFixed(2)} 倍`:'尚無資料',!hasNumericValue(v?.pb))}<td><span class="analysis-value">${percentMarkup(v?.dividendYieldPercent)}</span></td>${tagCell(v?.asOf?dateText(v.asOf):'尚無資料',!v)}<td><span class="risk-note">${escapeHtml(x.risk)}</span></td><td><span class="row-arrow">›</span></td></tr>`;});
    }else if(category==='etf'){
      $('#researchHead').innerHTML='<th>ETF</th><th>市場行情</th><th>基金類型</th><th>追蹤指數</th><th>技術狀態</th><th>風險提示</th><th></th>';
      rows=rows.map(x=>`<tr data-id="${x.id}">${nameCell(x)}${priceCell(x)}${tagCell(x.fundType||'公開名錄未提供',!x.fundType)}${tagCell(x.trackingIndex&&x.trackingIndex!=='不適用'?x.trackingIndex:'主動式／不適用',!x.trackingIndex)}${recommendationCell(x)}<td><span class="risk-note">${escapeHtml(x.risk||'ETF 市場波動與追蹤差異風險')}</span></td><td><span class="row-arrow">›</span></td></tr>`);
    }else{
      $('#researchHead').innerHTML='<th>標的</th><th>全市場行情</th><th>個人化研究排序</th><th>主要觀察</th><th>風險提示</th><th></th>';
      rows=rows.map(x=>`<tr data-id="${x.id}">${nameCell(x)}${priceCell(x)}${recommendationCell(x)}<td><span class="observation">${escapeHtml(x.observation)}</span></td><td><span class="risk-note">${escapeHtml(x.risk)}</span></td><td><span class="row-arrow">›</span></td></tr>`);
    }
  }
  const colspan=$('#researchHead').children.length||6;
  const emptyMessage=industryCount(state.industry)===0?(state.industry==='favorites'?'目前還沒有關注項目，點選標的旁的星號即可加入。':holdingsOnly?`你的持倉中目前沒有「${$('#selectedIndustryTitle').textContent}」標的。`:`目前名錄沒有「${$('#selectedIndustryTitle').textContent}」標的。`):'沒有符合目前篩選條件的標的，試試其他條件。';
  const matchedCount=rows.length,visibleRows=rows.slice(0,state.rowLimit);
  $('#researchRows').innerHTML=matchedCount?visibleRows.join(''):`<tr><td colspan="${colspan}" class="empty-state">${escapeHtml(emptyMessage)}</td></tr>`;
  $('#resultCount').textContent=holdingsOnly?`顯示 ${visibleRows.length} / ${matchedCount} 檔個人持倉`:`顯示 ${visibleRows.length} / ${matchedCount} 檔${category==='technical'&&state.techSignals.size?'符合所選技術條件的':''}標的`;
  $('#industryResultCount').textContent=holdingsOnly?`${matchedCount} 檔持倉`:`${matchedCount} 檔標的`;
  $('#tableLoadMore').hidden=visibleRows.length>=matchedCount;$('#tableLoadMore').textContent=`載入更多（還有 ${matchedCount-visibleRows.length} 檔）`;
  $('#tableFootnote').innerHTML=state.listingSnapshot?`名錄 ${dateText(state.listingSnapshot.updatedAt?.slice(0,10))} · 分析以官方公開資料與規則排序，非買賣保證 <span>ⓘ</span>`:category==='holdings'?'未計手續費與稅費；行情可能延遲 <span>ⓘ</span>':'正在讀取公開市場資料 <span>ⓘ</span>';
  $$('#researchRows tr[data-id]').forEach(row=>row.addEventListener('click',event=>{if(!event.target.closest('.watch-star,.pending-sim-button'))openDetails(row.dataset.id);}));
  $$('#researchRows .watch-star').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();toggleWatchlist(button.dataset.watchSymbol);}));
  $$('#researchRows .pending-sim-button').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();toggleSimulationQueue(button.dataset.simulationQueueSymbol);}));
  renderSimulationQueueImport();
  $('#tableLoadMore').onclick=()=>{state.rowLimit+=100;renderRows();};
}
function renderHoldings(){
  const holdings=Array.isArray(state.userHoldings)?state.userHoldings:[];
  $('#holdingsList').innerHTML=holdings.length?holdings.slice(0,3).map(h=>{
    const quote=state.marketQuotes[h.symbol],price=hasNumericValue(quote?.price)?Number(quote.price):null;
    const value=price===null?null:price*Number(h.quantity||0);
    const cost=hasNumericValue(h.averageCost)?Number(h.averageCost):null;
    const pnl=price===null||cost===null?null:(price-cost)*Number(h.quantity||0);
    const pnlPct=pnl===null||cost===null||cost===0?null:pnl/(cost*Number(h.quantity||0))*100;
    return `<div class="holding-row"><div class="holding-asset"><span class="asset-logo">${h.symbol.startsWith('00')?'ETF':'TW'}</span><span><strong>${h.name||h.symbol}</strong><small>${fmt(h.quantity)} 股 · ${cost===null?'未填成本':`成本 ${formatPrice(cost)}`}</small></span></div><div class="holding-value"><strong>${value===null?'—':`NT$ ${fmt(Math.round(value))}`}</strong><small>${price===null?'尚無可用公開行情':`${quote?.priceType==='mid'?'買賣中價':'最新成交'} · ${formatQuoteTime(quote?.quoteTime)}`}</small></div><div class="holding-pnl"><strong class="${pnl===null?'muted':pnl<0?'negative':'positive'}">${pnl===null?'—':`${pnl<0?'−':'+'}NT$ ${fmt(Math.round(Math.abs(pnl)))}`}</strong><small class="${pnl===null?'muted':pnl<0?'negative':'positive'}">${pnlPct===null?'待成本資料':`${pnlPct<0?'−':'+'}${Math.abs(pnlPct).toFixed(2)}%`}</small></div></div>`;
  }).join('')+(holdings.length>3?`<button class="text-link dashboard-holdings-more" type="button" data-view-all-holdings>查看全部 ${holdings.length} 檔持倉 <span>→</span></button>`:''):'<div class="empty-holdings">目前沒有持股資料。你可以從「管理持倉」新增股票或 ETF。</div>';
  $('#holdingsList').querySelector('[data-view-all-holdings]')?.addEventListener('click',()=>openAnalysisWorkspace('holdings'));
}
function resolveHoldingInstrument(query){
  const value=String(query||'').trim().toLocaleLowerCase('zh-TW');if(!value)return null;
  return instruments.find(item=>item.id.toLocaleLowerCase('zh-TW')===value)||instruments.find(item=>item.name.toLocaleLowerCase('zh-TW')===value)||null;
}
function holdingInstrumentMatches(query){
  const value=String(query||'').trim().toLocaleLowerCase('zh-TW');if(!value)return[];
  return instruments.filter(item=>item.id.toLocaleLowerCase('zh-TW').startsWith(value)||item.name.toLocaleLowerCase('zh-TW').includes(value))
    .sort((a,b)=>Number(b.id.toLocaleLowerCase('zh-TW')===value||b.name.toLocaleLowerCase('zh-TW')===value)-Number(a.id.toLocaleLowerCase('zh-TW')===value||a.name.toLocaleLowerCase('zh-TW')===value)||a.name.localeCompare(b.name,'zh-TW')).slice(0,8);
}
function closeHoldingSuggestions(row){
  const input=row.querySelector('.holding-symbol-input'),list=row.querySelector('.holding-instrument-suggestions');list.hidden=true;row.classList.remove('has-suggestions');input.setAttribute('aria-expanded','false');
}
function selectHoldingInstrument(row,item){
  const input=row.querySelector('.holding-symbol-input');input.value=item.id;input.dataset.selectedSymbol=item.id;row.querySelector('.holding-name-input').value=item.name;closeHoldingSuggestions(row);
}
function updateHoldingSuggestions(row){
  const input=row.querySelector('.holding-symbol-input'),name=row.querySelector('.holding-name-input'),list=row.querySelector('.holding-instrument-suggestions'),query=input.value.trim(),exact=resolveHoldingInstrument(query);
  delete input.dataset.selectedSymbol;
  if(exact){input.dataset.selectedSymbol=exact.id;name.value=exact.name;closeHoldingSuggestions(row);return;}
  name.value='';const matches=holdingInstrumentMatches(query);row.dataset.holdingSuggestionIndex='-1';
  list.innerHTML=matches.length?matches.map(item=>`<button class="holding-instrument-option" type="button" role="option" aria-selected="false" data-holding-symbol="${escapeHtml(item.id)}"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.id)} · ${escapeHtml(item.exchange==='TPEX'?'上櫃':'上市')} · ${escapeHtml(item.sector||'台股標的')}</span></button>`).join(''):query?'<div class="holding-instrument-empty">沒有符合的股票或 ETF，請確認代碼或名稱。</div>':'';
  list.hidden=!query;row.classList.toggle('has-suggestions',Boolean(query));input.setAttribute('aria-expanded',String(Boolean(query)));
}
function addHoldingInputRow(holding={}){
  const row=document.createElement('div'),suggestionId=`holding-instrument-list-${++holdingRowSequence}`;row.className='holding-input-row';
  row.innerHTML=`<div class="holding-symbol-picker"><input class="holding-symbol-input" data-field="symbol" maxlength="40" placeholder="輸入代碼或名稱搜尋" aria-label="搜尋股票或 ETF 代碼或名稱" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${suggestionId}" autocomplete="off" value="${escapeHtml(holding.symbol)}"><div class="holding-instrument-suggestions" id="${suggestionId}" role="listbox" hidden></div></div><input class="holding-name-input" data-field="name" maxlength="40" placeholder="名稱自動帶入" aria-label="標的名稱" value="${escapeHtml(holding.name)}"><input class="holding-quantity-input" data-field="quantity" type="number" min="1" max="100000000" step="1" placeholder="持有股數" aria-label="持有股數" value="${escapeHtml(holding.quantity??'')}"><input class="holding-cost-input" data-field="averageCost" type="number" min="0" max="10000000" step="0.01" placeholder="平均成本（選填）" aria-label="平均成本" value="${escapeHtml(holding.averageCost??'')}"><button class="remove-holding" type="button" aria-label="移除此筆持股">×</button>`;
  const input=row.querySelector('.holding-symbol-input'),list=row.querySelector('.holding-instrument-suggestions');
  input.addEventListener('input',()=>updateHoldingSuggestions(row));
  input.addEventListener('keydown',event=>{
    const options=$$('.holding-instrument-option',list);if(list.hidden||!options.length){if(event.key==='Enter'&&resolveHoldingInstrument(input.value)){input.value=resolveHoldingInstrument(input.value).id;closeHoldingSuggestions(row);}return;}
    let index=Number(row.dataset.holdingSuggestionIndex||-1);
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();index=(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;row.dataset.holdingSuggestionIndex=String(index);options.forEach((option,i)=>{option.classList.toggle('active',i===index);option.setAttribute('aria-selected',String(i===index));});options[index].scrollIntoView({block:'nearest'});}
    else if(event.key==='Enter'){event.preventDefault();selectHoldingInstrument(row,instruments.find(item=>item.id===options[Math.max(0,index)].dataset.holdingSymbol));}
    else if(event.key==='Escape')closeHoldingSuggestions(row);
  });
  input.addEventListener('blur',()=>setTimeout(()=>{const exact=resolveHoldingInstrument(input.value);if(exact){input.value=exact.id;input.dataset.selectedSymbol=exact.id;row.querySelector('.holding-name-input').value=exact.name;}closeHoldingSuggestions(row);},180));
  list.addEventListener('mousedown',event=>{if(event.target.closest('.holding-instrument-option'))event.preventDefault();});
  list.addEventListener('click',event=>{const option=event.target.closest('[data-holding-symbol]');if(option){const item=instruments.find(entry=>entry.id===option.dataset.holdingSymbol);if(item)selectHoldingInstrument(row,item);}});
  $('#holdingRows').append(row);row.querySelector('.remove-holding').addEventListener('click',()=>{row.remove();if(!$('#holdingRows').children.length&&!$('#noHoldings').checked)addHoldingInputRow();});
}
function renderHoldingInputs(holdings=[]){
  $('#holdingRows').replaceChildren();$('#noHoldings').checked=holdings.length===0&&state.onboardingRequired&&state.profile?.hasNoHoldings===true;
  if(!$('#noHoldings').checked){(holdings.length?holdings:[{}]).forEach(addHoldingInputRow);}
  toggleHoldingsEditor();
}
function renderHoldingsProfileSummary(){
  const profile=state.profile||{},horizon=profile.horizon==='long'?'長期投資':profile.horizon==='short'?'短期投資':'尚未設定';
  const amount=hasNumericValue(profile.amount)?`NT$ ${fmt(Number(profile.amount))}${profile.horizon==='long'?`／${profile.frequency==='weekly'?'每週':'每月'}`:'（投入總額）'}`:'尚未設定';
  const entries=[['年齡區間',profile.ageBand||'尚未設定'],['投資目的',horizon],['預計持有時間',profile.holdingPeriod||'尚未設定'],['風險承受度',profile.riskTolerance||'尚未設定'],['預計投入金額',amount]];
  $('#holdingsProfileSummary').innerHTML=entries.map(([label,value])=>`<span class="holdings-profile-item"><small>${escapeHtml(label)}</small><strong>${escapeHtml(value)}</strong></span>`).join('');
}
function toggleHoldingsEditor(){const none=$('#noHoldings').checked;$('.holdings-editor').classList.toggle('is-empty',none);if(!none&&!$('#holdingRows').children.length)addHoldingInputRow();}
function openModal(id){const el=document.getElementById(id);el.classList.add('open');el.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';const first=el.querySelector('button,select,input');first?.focus();}
function closeModal(el,force=false){if(!force&&state.onboardingRequired&&['profileModal','holdingsModal'].includes(el.id))return;el.classList.remove('open');el.setAttribute('aria-hidden','true');document.body.style.overflow='';}
function setOnboardingRequired(required,stage='conditions'){
  state.onboardingRequired=required;state.onboardingStage=required?stage:null;
  const profileStep=required&&stage==='conditions',holdingsStep=required&&stage==='holdings';
  $('#profileModal').classList.toggle('onboarding-required',profileStep);$('#onboardingNotice').hidden=!profileStep;
  $('#holdingsModal').classList.toggle('onboarding-required',holdingsStep);$('#holdingsOnboardingNotice').hidden=!holdingsStep;
  $('#modalTitle').textContent=profileStep?'完成投資條件':'設定投資條件';$('#profileIntro').textContent=state.user?'條件只用於個人分析與研究清單排序，並保存在你的登入帳號。':'訪客預覽資料只會存在此瀏覽器；登入功能尚未設定。';
  $('#profileForm').querySelector('[type="submit"]').textContent=profileStep?'儲存條件並繼續':'儲存投資條件';
  $('#holdingsModalTitle').textContent=holdingsStep?'設定目前持倉':'管理個人持倉';$('#holdingsModalIntro').textContent=holdingsStep?'第二步：設定目前持有的股票與 ETF，沒有持股也可以直接勾選。':'僅調整股票與 ETF 持倉，不會更改投資條件。';
  $('#saveHoldingsButton').textContent=holdingsStep?'完成設定並進入首頁':'儲存持倉變更';
}
function stockChartBars(item){return(item.technicalData?.series||[]).map(point=>({date:String(point.date||''),open:hasNumericValue(point.open)?Number(point.open):null,high:hasNumericValue(point.high)?Number(point.high):null,low:hasNumericValue(point.low)?Number(point.low):null,close:hasNumericValue(point.close)?Number(point.close):null,volume:hasNumericValue(point.volume)?Number(point.volume):null})).filter(bar=>bar.date&&hasNumericValue(bar.close));}
function renderStockTechnicalChart(kind,item){
  const bars=stockChartBars(item);if(bars.length<2)return indexEmptyChart('目前沒有足夠的個股日線資料，請稍後再查看。');
  if(kind==='kline'){const ohlc=bars.filter(bar=>[bar.open,bar.high,bar.low].every(hasNumericValue));return ohlc.length<2?indexEmptyChart('個股開、高、低價日線資料正在載入，請稍後再查看。'):renderIndexKline(ohlc,'股價（元）','個股 K 線圖');}
  if(kind==='vol')return bars.some(bar=>hasNumericValue(bar.volume))?renderIndexVolume(bars,'成交股數（刻度以萬／億股顯示）','個股 VOL 成交量圖'):indexEmptyChart('個股成交量日線資料正在載入，請稍後再查看。');
  if(kind==='macd')return bars.length<35?indexEmptyChart('MACD 至少需要 35 個交易日的個股日線資料。'):renderIndexMacd(indexIndicators(bars));
  if(kind==='kd')return bars.length<10?indexEmptyChart('KD 至少需要 10 個交易日的個股日線資料。'):renderIndexKd(indexIndicators(bars));
  return indexEmptyChart('無法辨識此圖表。');
}
function openDetails(id){
  const x=instruments.find(item=>item.id===id); if(!x)return; state.selected=x;
  $('#detailEyebrow').textContent=x.type==='etf'?'ETF OVERVIEW':'STOCK OVERVIEW';
  $('#detailTitle').textContent=`${x.name}　${x.id}`;
  $('#detailSubtitle').textContent=`${x.exchange==='TPEX'?'上櫃':'上市'} · ${x.sector} · 行情時間 ${formatQuoteTime(x.quoteTime)}`;
  const hasPrice=hasNumericValue(x.price),priceMeta=x.quoteType==='mid'?'買賣中價估算':'最新成交價';
  const recommendation=x.label&&Number.isFinite(x.score)?`<div class="detail-badge"><span class="label-pill label-${x.label}">${labels[x.label]}</span><div class="score-wrap"><span class="score-track"><span class="score-fill" style="display:block;width:${x.score}%;background:${scoreColor(x.label)}"></span></span><small>${x.score} 分 · 個人化規則</small></div></div>`:'<div class="detail-badge"><span class="analysis-value muted">資料尚未齊全</span></div>';
  const f=x.financialData||{};
  const metrics=x.type==='etf'?[['基金類型',x.fundType||'名錄未提供'],['追蹤指數',x.trackingIndex||'未設定'],['境外成分',x.foreignExposure||'資料未提供'],['上市日期',x.listingDate||'資料未提供']]:[
    ['月營收期間',f.revenue?.period||'尚無資料'],['月營收年增',percentMarkup(f.revenue?.yearOverYearPercent),true],['年度累計營收年增',percentMarkup(f.revenue?.yearToDateYoYPercent),true],['季報期間',f.earnings?.period||'尚無資料'],['最近季報累計 EPS',hasNumericValue(f.earnings?.eps)?`${Number(f.earnings.eps).toFixed(2)} 元`:'尚無資料'],['最近季報累計淨利',millionText(f.earnings?.netIncomeThousand)],['累計營業利益率',hasNumericValue(f.earnings?.operatingIncomeThousand)&&hasNumericValue(f.earnings?.reportedRevenueThousand)&&Number(f.earnings.reportedRevenueThousand)!==0?`${(Number(f.earnings.operatingIncomeThousand)/Number(f.earnings.reportedRevenueThousand)*100).toFixed(1)}%`:'尚無資料'],['估值資料日期',f.valuation?.asOf||'尚無資料'],['本益比',hasNumericValue(f.valuation?.pe)?`${Number(f.valuation.pe).toFixed(2)} 倍`:'尚無資料'],['股價淨值比',hasNumericValue(f.valuation?.pb)?`${Number(f.valuation.pb).toFixed(2)} 倍`:'尚無資料'],['殖利率',percentMarkup(f.valuation?.dividendYieldPercent),true]
  ];
  const fundamentals=metrics.map(([label,value,isMarkup=false])=>`<div class="detail-metric"><small>${escapeHtml(label)}</small><strong>${isMarkup?value:escapeHtml(value)}</strong></div>`).join('');
  const series=x.technicalData?.series||[];
  const technicalChartOptions=[['kline','K 線','開盤、最高、最低與收盤'],['vol','VOL 成交量','每日成交股數'],['macd','MACD','趨勢與動能變化'],['kd','KD','短期相對強弱（9 日）']];
  const technicalCharts=`<div class="detail-section-title">個股技術圖表</div><div class="index-chart-stack stock-chart-stack">${technicalChartOptions.map(([key,title,description])=>`<section class="index-chart-section stock-chart-section"><button class="index-chart-toggle" type="button" data-stock-chart="${key}" aria-expanded="false"><span><strong>${title}</strong><small>${description}</small></span><b aria-hidden="true">＋</b></button><div class="index-chart-content stock-chart-content" hidden></div></section>`).join('')}</div>`;
  let chart='<div class="detail-section-title">歷史收盤價</div><div class="history-unavailable">目前已累積日線資料，等待更多交易日完成圖表。</div>';
  if(series.length>1){
    const values=series.map(point=>Number(point.close)),min=Math.min(...values),max=Math.max(...values),span=max-min||1,width=620,height=112,left=60,right=10,top=8,bottom=8,plotW=width-left-right,plotH=height-top-bottom;
    const x=index=>left+index*plotW/(values.length-1),y=value=>top+(max-value)*plotH/span,points=values.map((value,index)=>`${x(index).toFixed(1)},${y(value).toFixed(1)}`),line=points.map((point,index)=>`${index?'L':'M'}${point}`).join(' '),area=`${line} L${x(values.length-1).toFixed(1)} ${top+plotH} L${left} ${top+plotH} Z`;
    const ylabels=[max,(max+min)/2,min].map(value=>{const yy=y(value);return `<line class="chart-grid" x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}"/><text x="${left-7}" y="${yy+3}" text-anchor="end">${chartNumber(value,2)}</text>`;}).join('');
    chart=`<div class="detail-section-title">近 ${series.length} 個交易日收盤價</div><div class="chart-axis-caption stock-chart-axis-caption"><span><strong>縱軸</strong>股價（元）</span><span><strong>橫軸</strong>交易日期</span></div><div class="mini-chart"><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="官方收盤價走勢圖，縱軸是股價元，橫軸是交易日期"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#76b5a8" stop-opacity=".25"/><stop offset="1" stop-color="#76b5a8" stop-opacity="0"/></linearGradient></defs>${ylabels}<line class="chart-axis" x1="${left}" y1="${top+plotH}" x2="${width-right}" y2="${top+plotH}"/><path d="${area}" fill="url(#chartFill)"/><path d="${line}" fill="none" stroke="#458e80" stroke-width="2.4"/></svg></div><div class="chart-label"><span>${escapeHtml(series[0].date)}</span><span>資料日期 ${escapeHtml(series.at(-1).date)}</span></div>`;
  }
  $('#detailContent').innerHTML=`<div class="detail-price-row"><div class="detail-price">${hasPrice?`NT$ ${formatPrice(x.price)}`:'尚無可用行情'}<small>${hasPrice?`${priceMeta} · 行情時間 ${formatQuoteTime(x.quoteTime)}${x.quoteStale?' · 前次資料':''}`:'可能因休市、停牌或來源暫未回傳而缺值'}</small></div>${recommendation}</div>
  <div class="detail-grid">${fundamentals}</div>
  ${chart}${technicalCharts}
  <div class="detail-section-title">技術指標與分析依據</div><div class="factor-list">${x.technical.length?x.technical.map(t=>`<div class="factor-item"><span class="factor-check">✓</span><span>${escapeHtml(t)}</span></div>`).join(''):'<div class="factor-item"><span class="factor-risk">!</span><span>日線資料不足以計算完整指標；等待市場日線更新。</span></div>'}<div class="factor-item"><span class="factor-risk">!</span><span>技術指標是歷史行情的整理，需互相參照；KD 高低檔不是自動買賣訊號，也不能保證未來漲跌。</span></div><div class="factor-item"><span class="factor-risk">!</span><span>主要風險：${escapeHtml(x.risk)}。評分依個人投資期間、風險承受度及公開資料規則計算，並非買賣保證。</span></div></div>`;
  $$('#detailContent [data-stock-chart]').forEach(button=>button.addEventListener('click',()=>{const host=button.nextElementSibling,expanded=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!expanded));button.querySelector('b').textContent=expanded?'＋':'−';host.hidden=expanded;if(!expanded)host.innerHTML=renderStockTechnicalChart(button.dataset.stockChart,x);}));
  const watchButton=$('#addWatchlist');watchButton.textContent=state.watchlist.has(x.id)?'★ 已加入關注':'☆ 加入關注項目';watchButton.onclick=async()=>{const saved=await toggleWatchlist(x.id);if(saved){openDetails(x.id);}};
  const isQueued=state.simulationQueue.some(entry=>entry.symbol===x.id),simulationButton=$('#addSimulationQueue');simulationButton.textContent=isQueued?'✓ 已放入待模擬序列':'＋ 放入待模擬序列';simulationButton.setAttribute('aria-pressed',String(isQueued));simulationButton.onclick=()=>{if(toggleSimulationQueue(x.id))openDetails(x.id);};
  openModal('detailModal');
}
async function toggleWatchlist(symbol){
  if(!state.user||!state.db||!state.firestore){toast('請先登入，才能保存個人關注項目。');return false;}
  const wasWatching=state.watchlist.has(symbol),f=state.firestore,ref=f.doc(state.db,'users',state.user.uid,'watchlist',symbol);
  try{
    if(wasWatching)await f.deleteDoc(ref);
    else await f.setDoc(ref,{symbol,updatedAt:f.serverTimestamp()});
    if(wasWatching)state.watchlist.delete(symbol);else state.watchlist.add(symbol);
    renderRows();
    const item=instruments.find(entry=>entry.id===symbol);
    toast(wasWatching?`${item?.name||symbol} 已從關注項目移除`:`${item?.name||symbol} 已加入關注項目`);
    return true;
  }catch(error){console.error('Watchlist save failed',error);toast('關注項目未能保存，請確認 Firestore Rules 已更新後重試。');return false;}
}
function loadProfile(profile={}){
  state.profile=profile;
  applyMarketAnalysis(null,null);
  const form=$('#profileForm');
  Object.entries(profile).forEach(([key,value])=>{const el=form.elements.namedItem(key);if(el&&value!==undefined&&value!==null)el.value=value;});
  const horizon=form.elements.namedItem('horizon').value;
  $('#amountHint').textContent=horizon==='long'?'長期投資填寫每週或每月投入金額。':'短期投資填寫預計投入總額；長期投資填每週或每月金額。';
  if(profile.riskTolerance||profile.horizon){$('#profileSummary').textContent=`${profile.horizon==='long'?'長期':'短期'}投資 · ${profile.riskTolerance||'風險未設定'}`;$('#completeProfile').textContent='已設定 · 編輯條件 →';$('#profileStatus').innerHTML='已完成 <span class="small-note">個人投資設定</span>';}
}
function collectHoldings(){
  if($('#noHoldings').checked)return [];
  const rows=$$('#holdingRows .holding-input-row');
  const items=rows.map(row=>{const typed=row.querySelector('[data-field="symbol"]').value.trim(),instrument=resolveHoldingInstrument(typed)||instruments.find(item=>item.id===row.querySelector('[data-field="symbol"]').dataset.selectedSymbol);return{symbol:instrument?.id||typed.toUpperCase(),name:instrument?.name||row.querySelector('[data-field="name"]').value.trim(),quantity:Number(row.querySelector('[data-field="quantity"]').value),averageCost:row.querySelector('[data-field="averageCost"]').value===''?null:Number(row.querySelector('[data-field="averageCost"]').value),instrument};}).filter(x=>x.symbol||x.name||x.quantity||x.averageCost!==null);
  if(!items.length)throw new Error('請新增至少一筆持股，或勾選「我目前沒有持股」。');
  if(items.length>20)throw new Error('目前最多可輸入 20 筆持股。');
  const seen=new Set();
  for(const item of items){
    if(!item.instrument)throw new Error(`找不到「${item.symbol}」；請從建議清單選擇有效的台股或 ETF。`);
    if(!/^[A-Z0-9.-]{1,12}$/.test(item.symbol))throw new Error('請輸入有效的股票或 ETF 代號。');
    if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>100000000)throw new Error(`「${item.symbol}」的持有股數請填正整數。`);
    if(item.averageCost!==null&&(!Number.isFinite(item.averageCost)||item.averageCost<0||item.averageCost>10000000))throw new Error(`「${item.symbol}」的平均成本格式不正確。`);
    if(seen.has(item.symbol))throw new Error(`代號 ${item.symbol} 重複，請合併成一筆持股。`);seen.add(item.symbol);
  }
  return items.map(({instrument,...item})=>item);
}
async function saveProfile(profile){
  if(!state.user||!state.db||!state.firestore){toast('請先使用 Google 登入，再保存投資設定。');return false;}
  try{
    const f=state.firestore,profileRef=f.doc(state.db,'users',state.user.uid),nextProfile={...state.profile,...profile};
    await f.setDoc(profileRef,{profile:nextProfile,onboardingCompleted:!state.onboardingRequired,updatedAt:f.serverTimestamp()},{merge:true});
    state.profile=nextProfile;state.profileCheckedUid=state.user.uid;loadProfile(nextProfile);
    if(state.onboardingRequired){
      closeModal($('#profileModal'),true);setOnboardingRequired(true,'holdings');renderHoldingInputs(state.userHoldings||[]);renderHoldingsProfileSummary();openModal('holdingsModal');toast('投資條件已儲存，請接著設定個人持倉。');
    }else{closeModal($('#profileModal'),true);toast('投資條件已儲存；個人持倉未變更。');}
    return true;
  }catch(error){console.error('Private profile sync failed',error);toast('投資條件未能保存，請確認 Firebase Firestore Rules');return false;}
}
async function saveUserHoldings(holdings){
  if(!state.user||!state.db||!state.firestore){toast('請先使用 Google 登入，再保存個人持倉。');return false;}
  try{
    const f=state.firestore,profileRef=f.doc(state.db,'users',state.user.uid),holdingsRef=f.collection(state.db,'users',state.user.uid,'holdings');
    const existing=await f.getDocs(holdingsRef);
    const batch=f.writeBatch(state.db);existing.forEach(item=>batch.delete(item.ref));
    batch.set(profileRef,{holdingsConfigured:true,onboardingCompleted:true,updatedAt:f.serverTimestamp()},{merge:true});
    holdings.forEach(item=>{const id=item.symbol.replace(/[^A-Z0-9_-]/g,'_');batch.set(f.doc(holdingsRef,id),{...item,updatedAt:f.serverTimestamp()});});
    await batch.commit();
    state.userHoldings=holdings;state.profileCheckedUid=state.user.uid;renderRows();renderHoldings();renderPortfolioSummary();
    const wasOnboarding=state.onboardingRequired;setOnboardingRequired(false);closeModal($('#holdingsModal'),true);
    if(wasOnboarding)setAppReady(true);
    toast(wasOnboarding?'投資條件與持倉已完成設定':'個人持倉已更新；投資條件未變更');return true;
  }catch(error){console.error('Private holdings sync failed',error);toast('個人持倉未能保存，請確認 Firebase Firestore Rules');return false;}
}
async function resolveUserAccess(user){
  state.user=user;setAppReady(false);
  if(!user){
    state.profileCheckedUid=null;state.userHoldings=null;state.profile=null;state.watchlist.clear();state.simulationQueue=[];state.simulationQueueUid=null;state.analysisQueueOpen=false;state.riskScenario=[];state.riskScenarioHistory=[];state.riskScenarioHistoryLoaded=false;state.riskScenarioHistoryError=null;state.onboardingRequired=false;renderRiskScenarioInputs();renderRiskScenarioHistory();renderSimulationQueueImport();
    setOnboardingRequired(false);['profileModal','holdingsModal'].forEach(id=>{const modal=$(`#${id}`);modal.classList.remove('open');modal.setAttribute('aria-hidden','true');});document.body.style.overflow='';
    renderAccountAvatar(null);$('#userLabel').textContent='尚未登入';$('#profileSummary').textContent='登入後使用個人化功能';$('#accountEmail').textContent='';$('#accountMenuButton').setAttribute('aria-label','個人帳戶管理');$('#switchAccountButton').hidden=true;$('#authButton').title='使用 Google 登入';$('#authButton').setAttribute('aria-label','使用 Google 登入');$('#authButton').innerHTML='<span class="google-g">G</span><span class="auth-label">使用 Google 登入</span>';
    $('#researchRows').replaceChildren();$('#holdingsList').replaceChildren();renderPortfolioSummary();setGateMode('signedout','請先使用 Google 登入，並完成投資目的與持股設定。');return;
  }
  loadSimulationQueue(user.uid);
  const accountName=googleAccountName(user);renderAccountAvatar(user);$('#userLabel').textContent=accountName;$('#accountEmail').textContent=user.email||'Google 帳號已連結';$('#accountMenuButton').setAttribute('aria-label',`個人帳戶管理：${accountName}`);$('#switchAccountButton').hidden=false;$('#authButton').title='登出';$('#authButton').setAttribute('aria-label','登出');$('#authButton').innerHTML='<span>↪</span><span class="auth-label">登出</span>';
  if(state.profileCheckedUid===user.uid){if(!state.riskScenarioHistoryLoaded)void loadRiskScenarioHistory();if(state.onboardingRequired){setGateMode('onboarding','請完成投資目的與持股設定，才能開啟系統。');const modalId=state.onboardingStage==='holdings'?'holdingsModal':'profileModal';if(!$(`#${modalId}`).classList.contains('open'))openModal(modalId);}else{renderRows();renderHoldings();renderPortfolioSummary();setAppReady(true);}return;}
  setGateMode('loading','登入成功，正在安全載入你的個人設定…');
  try{
    const f=state.firestore;const profileSnap=await f.getDoc(f.doc(state.db,'users',user.uid));const data=profileSnap.exists()?profileSnap.data():{};const profile=data.profile||{};
    const [holdingsSnap,watchlistSnap]=await Promise.all([
      f.getDocs(f.collection(state.db,'users',user.uid,'holdings')),
      f.getDocs(f.collection(state.db,'users',user.uid,'watchlist'))
    ]);
    state.userHoldings=holdingsSnap.docs.map(item=>({id:item.id,...item.data()}));state.watchlist=new Set(watchlistSnap.docs.map(item=>item.id));
    loadProfile(profile);renderHoldingInputs(state.userHoldings);renderRows();renderHoldings();renderPortfolioSummary();
    void loadRiskScenarioHistory();
    const conditionsComplete=Boolean(profile.ageBand)&&Boolean(profile.horizon)&&Boolean(profile.holdingPeriod)&&Boolean(profile.riskTolerance)&&Number(profile.amount)>0;
    const holdingsConfigured=data.holdingsConfigured===true||typeof profile.hasNoHoldings==='boolean'||state.userHoldings.length>0;
    const complete=conditionsComplete&&holdingsConfigured;
    const onboardingStage=conditionsComplete?'holdings':'conditions';
    state.profileCheckedUid=user.uid;setOnboardingRequired(!complete,onboardingStage);
    if(!complete){setGateMode('onboarding','請完成投資目的與持股設定，才能開啟系統。');openModal(conditionsComplete?'holdingsModal':'profileModal');toast(conditionsComplete?'請設定目前持倉，或勾選目前沒有持股':'第一次登入，請先完成投資條件');}
    else{setAppReady(true);}
  }catch(error){console.error('Private profile load failed',error);state.profileCheckedUid=null;setOnboardingRequired(false);setGateMode('error','無法讀取個人設定，工作區仍保持鎖定。請確認連線後重試。');}
}
async function startFirebase(){
  setAppReady(false);setGateMode('pending','正在確認登入狀態…');
  await loadInstrumentUniverse();
  renderRows();
  if(!isFirebaseConfigured){setGateMode('setupError','Firebase 尚未完成設定，請稍後再試。');return;}
  try{
    const [appMod,authMod,firestoreMod]=await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js')
    ]);
    const app=appMod.getApps().length?appMod.getApp():appMod.initializeApp(firebaseConfig);state.auth=authMod.getAuth(app);state.authApi=authMod;state.db=firestoreMod.getFirestore(app,'stocks-private');state.firestore=firestoreMod;
    if(!state.authListenerStarted){authMod.onAuthStateChanged(state.auth,resolveUserAccess,error=>{console.error('Firebase auth state failed',error);setAppReady(false);setGateMode('error','無法確認登入狀態，工作區仍保持鎖定。請重試。');});state.authListenerStarted=true;}
  }catch(error){console.error('Firebase init failed',error);setGateMode('setupError','無法連接 Firebase，請確認網路後重試。');}
}
async function signInWithGoogle(forceAccountChooser=false){
  if(!state.auth||!state.authApi){setGateMode('setupError','登入服務仍在連線，請稍後重試。');return;}
  try{const provider=new state.authApi.GoogleAuthProvider();if(forceAccountChooser)provider.setCustomParameters({prompt:'select_account'});await state.authApi.signInWithPopup(state.auth,provider);}
  catch(error){console.error('Authentication failed',error);setAppReady(false);setGateMode('signedout',error.code==='auth/popup-closed-by-user'?'登入視窗已關閉，請再次登入。':'登入失敗，請確認 Google 帳號後重試。');}
}
$('#profileForm').addEventListener('submit',async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);const profile={ageBand:f.get('ageBand'),horizon:f.get('horizon'),holdingPeriod:f.get('holdingPeriod'),riskTolerance:f.get('riskTolerance'),amount:f.get('amount')?Number(f.get('amount')):null,frequency:f.get('frequency')};
  if(!profile.ageBand||!profile.horizon||!profile.holdingPeriod||!profile.riskTolerance){toast('請完成年齡、投資目的、持有時間與風險承受度');return;}
  if(!Number.isFinite(profile.amount)||profile.amount<=0){toast('請輸入大於 0 的預計投入金額');return;}
  const submit=e.currentTarget.querySelector('[type="submit"]');submit.disabled=true;submit.textContent='正在保存…';
  try{await saveProfile(profile);}finally{submit.disabled=false;submit.textContent=state.onboardingRequired?'儲存條件並繼續':'儲存投資條件';}
});
$('#holdingsForm').addEventListener('submit',async e=>{
  e.preventDefault();let holdings;try{holdings=collectHoldings();}catch(error){toast(error.message);return;}
  const submit=$('#saveHoldingsButton');submit.disabled=true;submit.textContent='正在保存…';
  try{await saveUserHoldings(holdings);}finally{submit.disabled=false;submit.textContent=state.onboardingRequired?'完成設定並進入首頁':'儲存持倉變更';}
});
$$('[data-close]').forEach(btn=>btn.addEventListener('click',()=>closeModal(btn.closest('.modal-backdrop'))));
$$('.modal-backdrop').forEach(backdrop=>backdrop.addEventListener('click',e=>{if(e.target===backdrop)closeModal(backdrop);}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal-backdrop.open').forEach(closeModal);if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();if($('#analysisView').hidden)openAnalysisWorkspace('comprehensive');$('#searchInput').focus();}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.user)refreshMarketQuotes();});
function openProfileSettings(){
  if(!state.user){setAppReady(false);setGateMode('signedout','請先使用 Google 登入，並完成投資目的與持股設定。');return;}
  setOnboardingRequired(state.onboardingRequired,state.onboardingStage||'conditions');openModal('profileModal');
}
function openManageHoldings(startAdding=false){
  if(!state.user){setAppReady(false);setGateMode('signedout','請先使用 Google 登入，才能管理個人持倉。');return;}
  setOnboardingRequired(state.onboardingRequired,state.onboardingStage||'conditions');renderHoldingsProfileSummary();renderHoldingInputs(state.userHoldings||[]);
  if(startAdding&&!state.userHoldings?.length){$('#noHoldings').checked=false;toggleHoldingsEditor();}
  openModal('holdingsModal');
}
function closeNavigationMenus(){ $$('[data-dropdown-menu]').forEach(menu=>menu.hidden=true);$$('[data-dropdown-trigger]').forEach(trigger=>trigger.setAttribute('aria-expanded','false')); }
function toggleNavigationMenu(trigger){const target=$(`#${trigger.getAttribute('aria-controls')}`),shouldOpen=target.hidden;closeNavigationMenus();if(shouldOpen){target.hidden=false;trigger.setAttribute('aria-expanded','true');}}
function setActiveNavigation(key){$$('[data-nav-key]').forEach(item=>item.classList.toggle('active',item.dataset.navKey===key));}
$$('[data-dropdown-trigger]').forEach(trigger=>trigger.addEventListener('click',()=>toggleNavigationMenu(trigger)));
document.addEventListener('click',event=>{if(!event.target.closest('[data-dropdown-wrap]'))closeNavigationMenus();});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeNavigationMenus();});
$$('[data-analysis-option]').forEach(button=>button.addEventListener('click',()=>{const category=button.dataset.analysisOption;closeNavigationMenus();openAnalysisWorkspace(category);}));
$$('[data-personal-action]').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.personalAction;closeNavigationMenus();if(action==='conditions')openProfileSettings();else showDashboard(action==='holdings'?'holdings':'riskScenario');}));
$('#switchAccountButton').addEventListener('click',async()=>{closeNavigationMenus();if(!state.user){await signInWithGoogle(true);return;}setAppReady(false);setGateMode('pending','正在切換 Google 帳號…');try{await state.authApi.signOut(state.auth);await signInWithGoogle(true);}catch(error){console.error('Account switch failed',error);await resolveUserAccess(state.user);toast('切換帳號失敗，請再試一次。');}});
$('#noHoldings').addEventListener('change',toggleHoldingsEditor);
$('#addHoldingRow').addEventListener('click',()=>addHoldingInputRow());
$('#completeProfile').addEventListener('click',openProfileSettings);
$('#riskScenarioForm').addEventListener('submit',event=>{
  event.preventDefault();const sharesInput=$('#scenarioShares');if(!validateRiskShares(sharesInput,$('#scenarioSharesError'))){sharesInput.focus();return;}const item=resolveRiskScenarioInstrument($('#scenarioInstrument').value),shares=Number(sharesInput.value);
  if(!item){toast('請從清單選擇有效的台股或 ETF。');$('#scenarioInstrument').focus();return;}
  if(!Number.isInteger(shares)||shares<1||shares>100000000){toast('請輸入 1 至 100,000,000 的整數股數。');$('#scenarioShares').focus();return;}
  if(state.riskScenario.length>=20){toast('一次模擬最多加入 20 檔股票或 ETF。');return;}
  if(state.riskScenario.some(entry=>resolveRiskScenarioInstrument(entry.instrument)?.id===item.id)){toast('這檔標的已在試算清單，請直接調整原有股數。');return;}
  state.riskScenario.push({instrument:`${item.name}（${item.id}）`,shares:String(shares)});
  renderRiskScenarioInputs();$('#riskScenarioForm').reset();$('#scenarioInstrument').focus();toast(`${item.name} 已加入配置，可繼續新增標的。`);
});
$('#scenarioShares').addEventListener('input',()=>validateRiskShares($('#scenarioShares'),$('#scenarioSharesError')));
$('#importSimulationQueue').addEventListener('click',importSimulationQueue);
$('#runRiskScenarioButton').addEventListener('click',async event=>{
  const button=event.currentTarget,assessment=buildRiskScenarioAssessment();if(assessment.error){toast(assessment.error);return;}
  button.disabled=true;button.textContent='正在計算與儲存…';
  try{
    const saved=await saveRiskScenarioHistory(assessment);renderRiskAssessmentModal(assessment,{createdAt:saved.createdAt});$('#riskScenarioSetup').hidden=true;$('#riskAssessmentView').hidden=false;
  }catch(error){console.error('Risk simulation save failed',error);renderRiskAssessmentModal(assessment,{createdAt:new Date(),saveWarning:true});$('#riskScenarioSetup').hidden=true;$('#riskAssessmentView').hidden=false;toast('評估完成，但歷史紀錄無法保存；請確認 Firebase Firestore Rules。');}
  finally{renderRiskScenarioResult();}
});
$('#riskAssessmentActionButton').addEventListener('click',event=>{
  if(event.currentTarget.dataset.action==='history'){$('#riskAssessmentView').hidden=true;$('#riskHistoryView').hidden=false;$('#riskScenarioModalTitle').textContent='模擬紀錄';$('#riskScenarioModalIntro').textContent='搜尋先前保存的試算結果，也可以刪除不需要的紀錄。';renderRiskScenarioHistory();return;}
  if(event.currentTarget.dataset.action==='new'){state.riskScenario=[];$('#riskScenarioForm').reset();renderRiskScenarioInputs();}
  $('#riskScenarioSetup').hidden=false;$('#riskAssessmentView').hidden=true;$('#riskHistoryView').hidden=true;$('#riskScenarioModalTitle').textContent='開始模擬';$('#riskScenarioModalIntro').textContent='加入想試算的股票或 ETF，輸入股數後再開始分析；也可從待模擬序列整批加入。';renderSimulationQueueImport();$('#scenarioInstrument').focus();
});
$('#riskScenarioHistorySearch').addEventListener('input',renderRiskScenarioHistory);
$('#riskScenarioHistoryList').addEventListener('click',async event=>{
  const deleteButton=event.target.closest('[data-delete-risk-history-id]');if(deleteButton){await deleteRiskScenarioHistory(deleteButton.dataset.deleteRiskHistoryId);return;}
  const button=event.target.closest('[data-risk-history-id]');if(!button)return;const record=state.riskScenarioHistory.find(item=>item.id===button.dataset.riskHistoryId);if(record)showRiskHistoryRecord(record);
});
$('#openRiskScenarioHistory').addEventListener('click',openRiskScenarioHistory);
$('#riskHistoryNewSimulation').addEventListener('click',addRiskScenarioItem);
$('#taiexCard').addEventListener('click',()=>openMarketIndex('taiex'));
$('#otcCard').addEventListener('click',()=>openMarketIndex('otc'));
$$('.index-market-tab').forEach(button=>button.addEventListener('click',()=>{state.selectedMarketIndex=button.dataset.indexMarket;renderMarketIndexModal();}));
$$('[data-index-range]').forEach(button=>button.addEventListener('click',()=>{state.indexChartRange=Number(button.dataset.indexRange);$$('[data-index-range]').forEach(option=>{const active=option===button;option.classList.toggle('active',active);option.setAttribute('aria-pressed',String(active));});renderMarketIndexModal();}));
$$('[data-index-chart]').forEach(button=>button.addEventListener('click',()=>{const chart=button.dataset.indexChart;if(state.openIndexCharts.has(chart))state.openIndexCharts.delete(chart);else state.openIndexCharts.add(chart);renderMarketIndexModal();}));
$('#searchInput').addEventListener('input',e=>{state.query=e.target.value.trim();state.rowLimit=100;renderRows();});
$('#labelFilter').addEventListener('change',e=>{state.label=e.target.value;state.rowLimit=100;renderRows();});
$('#analysisSimulationQueueToggle').addEventListener('click',()=>{state.analysisQueueOpen=!state.analysisQueueOpen;renderAnalysisSimulationQueue();});
$('#analysisSimulationQueueRows').addEventListener('input',event=>{
  const input=event.target.closest('[data-queue-shares]');if(!input)return;const entry=state.simulationQueue.find(item=>item.symbol===input.dataset.queueShares);if(!entry)return;
  const value=input.value;if(value===''||/^\d+$/.test(value)&&Number(value)>=1&&Number(value)<=100000000){entry.shares=value;saveSimulationQueue();}
});
$('#analysisSimulationQueueRows').addEventListener('click',event=>{
  const button=event.target.closest('[data-queue-remove]');if(!button)return;const index=state.simulationQueue.findIndex(item=>item.symbol===button.dataset.queueRemove);if(index<0)return;
  state.simulationQueue.splice(index,1);saveSimulationQueue();renderRows();renderSimulationQueueImport();
});
$('#clearAnalysisSimulationQueue').addEventListener('click',()=>{
  if(!state.simulationQueue.length)return;if(!window.confirm('確定清空所有待模擬標的與已填股數？'))return;state.simulationQueue=[];saveSimulationQueue();renderRows();renderSimulationQueueImport();
});
$('#analysisQueueGoHome').addEventListener('click',()=>showDashboard('riskScenario'));
function openAnalysisWorkspace(category){
  state.category=category;state.industry=category==='etf'?'all':'all_stocks';state.rowLimit=100;state.techSignals.clear();state.query='';
  $('#searchInput').value='';$('#labelFilter').value='all';
  $('#dashboardView').hidden=true;$('#newsView').hidden=true;$('#analysisView').hidden=false;$('#breadcrumbTitle').textContent='分析工作區';
  setActiveNavigation('screener');
  $$('.signal-chip').forEach(chip=>{chip.classList.remove('active');chip.setAttribute('aria-pressed','false');});
  renderRows();window.scrollTo({top:0,behavior:'smooth'});
}
function openNewsWorkspace(){
  closeNavigationMenus();$('#dashboardView').hidden=true;$('#analysisView').hidden=true;$('#newsView').hidden=false;$('#breadcrumbTitle').textContent='股票新聞';setActiveNavigation('news');renderNews();window.scrollTo({top:0,behavior:'smooth'});
  if(!state.newsLoaded||Date.now()-state.newsFetchedAt>15*60*1000)refreshMarketNews();
}
function showDashboard(scrollTarget){
  $('#analysisView').hidden=true;$('#newsView').hidden=true;$('#dashboardView').hidden=false;
  const title=scrollTarget==='holdings'?'個人持倉':scrollTarget==='riskScenario'?'投資風險預估':'首頁';$('#breadcrumbTitle').textContent=title;
  setActiveNavigation(['holdings','riskScenario'].includes(scrollTarget)?'personal':'overview');
  if(scrollTarget)document.querySelector(`#${scrollTarget}`)?.scrollIntoView({behavior:'smooth',block:'start'});else window.scrollTo({top:0,behavior:'smooth'});
}
$$('.analysis-open-card').forEach(button=>button.addEventListener('click',()=>openAnalysisWorkspace(button.dataset.analysis)));
$('#backToDashboard').addEventListener('click',()=>showDashboard());
$('#newsNavButton').addEventListener('click',openNewsWorkspace);
$('#backFromNews').addEventListener('click',()=>showDashboard());
$('#refreshNewsButton').addEventListener('click',refreshMarketNews);
$('#homeNewsMore').addEventListener('click',openNewsWorkspace);
renderNewsIndustryOptions();
$('#newsSearchInput').addEventListener('input',event=>{state.newsQuery=event.target.value;renderNews();});
$('#newsCompanyInput').addEventListener('input',event=>{state.newsCompanyQuery=event.target.value;renderNews();});
$('#newsIndustryFilter').addEventListener('change',event=>{state.newsIndustry=event.target.value;renderNews();});
$$('[data-news-filter]').forEach(button=>button.addEventListener('click',()=>{state.newsCategory=button.dataset.newsFilter;$$('[data-news-filter]').forEach(filter=>{const active=filter===button;filter.classList.toggle('active',active);filter.setAttribute('aria-pressed',String(active));});renderNews();}));
$$('.signal-chip').forEach(button=>button.addEventListener('click',()=>{
  const signal=button.dataset.signal;
  if(state.techSignals.has(signal)){state.techSignals.delete(signal);button.classList.remove('active');}
  else{state.techSignals.add(signal);button.classList.add('active');}
  button.setAttribute('aria-pressed',String(state.techSignals.has(signal)));renderRows();
}));
$('#clearSignalFilters').addEventListener('click',()=>{state.techSignals.clear();$$('.signal-chip').forEach(button=>{button.classList.remove('active');button.setAttribute('aria-pressed','false');});renderRows();});
$('#manageHoldings').addEventListener('click',()=>openManageHoldings());
$('#managePortfolioTop').addEventListener('click',()=>openManageHoldings(true));
$('#analyzePortfolioButton').addEventListener('click',openPortfolioAnalysis);
$('#addRiskScenarioItem').addEventListener('click',addRiskScenarioItem);
$('#riskDetails').addEventListener('click',()=>toast('綜合分數依投資期間加權財報趨勢與日線技術訊號；估值倍數沒有可比基準時只供參考，基本面資料不足時不排序。'));
$('#filterButton').addEventListener('click',()=>{$('#labelFilter').focus();toast('可使用「所有分類」選單篩選建議分類');});
$('#noticeClose').addEventListener('click',()=>$('.notice-banner').remove());
$$('.nav-link[data-view="overview"]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();closeNavigationMenus();showDashboard();}));
$('#gateLoginButton').addEventListener('click',signInWithGoogle);
$('#gateRetryButton').addEventListener('click',()=>state.user?resolveUserAccess(state.user):startFirebase());
$('#authButton').addEventListener('click',async()=>{
  closeNavigationMenus();
  if(!state.user){await signInWithGoogle();return;}
  setAppReady(false);setGateMode('pending','正在登出…');
  try{await state.authApi.signOut(state.auth);}
  catch(error){console.error('Sign-out failed',error);await resolveUserAccess(state.user);toast('登出失敗，請再試一次。');}
});
renderLocalDate();
startFirebase();
refreshMarketNews();

