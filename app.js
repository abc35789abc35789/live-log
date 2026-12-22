"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const records = window.CONCERTS.slice();
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const today = parts.year+'-'+parts.month+'-'+parts.day;
  const future = r => r.date >= today;
  const scheduled = records.filter(future).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
  const attended = records.filter(r=>!future(r));
  const allYears = [...new Set(records.map(r=>r.date.slice(0,4)))].sort();
  const html = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n=>n===null?'未填寫':'NT$ '+Number(n).toLocaleString('zh-TW');
  const dateText = d=>d.replaceAll('-','/');
  const shortDate = d=>d.slice(2).replaceAll('-','/');
  const weekday = d=>new Intl.DateTimeFormat('zh-TW',{weekday:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
  const days = d=>Math.round((Date.parse(d+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);
  const countdown = d=>days(d)===0?'今天演出':days(d)>0?'還有 '+days(d)+' 天':'已舉行';
  const sum = arr=>arr.reduce((s,r)=>s+(r.price||0),0);
  const avg = arr=>{const rated=arr.filter(r=>r.rating!==null);return rated.length?(rated.reduce((s,r)=>s+r.rating,0)/rated.length).toFixed(1):'—'};
  function venueName(v) {
    const s=v.trim().replaceAll('臺','台').replace(/\s+/g,'');
    if(s.includes('台北流行音樂中心'))return '台北流行音樂中心';
    if(s.includes('國家戲劇院'))return '國家戲劇院';
    if(s.includes('花漾')||s.includes('HANA'))return '花漾展演空間';
    if(s.includes('世運主場館')||s.includes('高雄國家體育場'))return '高雄國家體育場';
    if(s.includes('ZEPP'))return 'ZEPP NEW TAIPEI';
    if(s.includes('國立體育大學綜合體育館'))return '林口體育館';
    if(s.includes('桃園市立綜合體育館'))return '桃園巨蛋';
    if(s.includes('台北表演藝術中心'))return '台北表演藝術中心';
    return v.trim().replaceAll('臺','台');
  }
  const venues = [...new Set(records.map(r=>venueName(r.venue)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-Hant'));
  function score(r){if(r.rating===null) return '<span class="score pending">'+(future(r)?'待看':'未評分')+'</span>';
    const cls=r.rating===10?'perfect':r.rating>=8?'high':r.rating<=6?'low':'';
    return '<span class="score '+cls+'" title="評分 '+r.rating+' / 10"><span class="star" aria-hidden="true">★</span> '+r.rating+'<span class="sr-only"></span></span>';
  }
  function metric(label,value,unit,hint='',cls=''){
    return '<div class="metric '+cls+'"><div class="label">'+html(label)+'</div><strong'+(String(value).length>8?' class="money-value"':'')+'>'+html(value)+(unit?'<small>'+html(unit)+'</small>':'')+'</strong><div class="hint">'+html(hint)+'</div></div>';
  }
  function compact(r){
    return '<button class="compact-event" data-detail="'+r.id+'" type="button"><span class="date">'+html(shortDate(r.date))+'</span><span><span class="compact-title">'+html(r.title)+'</span><span class="compact-venue">'+html(r.venue)+'</span></span>'+score(r)+'</button>';
  }
  function yearChart(data){
    const usableYears=allYears.filter(y=>data.some(r=>r.date.startsWith(y)));
    if(!usableYears.length)return '<div class="empty">無演出紀錄</div>';
    const counts=usableYears.map(y=>({year:y,past:data.filter(r=>r.date.startsWith(y)&&!future(r)).length,up:data.filter(r=>r.date.startsWith(y)&&future(r)).length}));
    const max=Math.max(...counts.map(c=>c.past+c.up),1);
    return '<div class="year-bars">'+counts.map(c=>{
      const ph=c.past/max*100,uh=c.up/max*100;
      return '<div class="year-col"><button data-year="'+c.year+'" aria-label="'+c.year+' 年，已舉行 '+c.past+' 場，待看 '+c.up+' 場"><span class="year-count">'+(c.past+c.up)+'</span><span class="year-bar" style="height:'+Math.max(2,((c.past+c.up)/max*73))+'%"><span class="future-bar" style="height:'+(c.up/(c.past+c.up)*100)+'%"></span><span class="past-bar" style="height:'+(c.past/(c.past+c.up)*100)+'%"></span></span><span class="year-label">'+c.year+'</span></button></div>';
    }).join('')+'</div>';
  }
  function rowChart(items,cls=''){
    if(!items.length)return '<div class="empty">目前沒有可統計的資料。</div>';
    const max=Math.max(...items.map(i=>i.value),1);
    return items.map(i=>'<div class="hbar-row"><span class="hbar-label">'+html(i.label)+'</span><div class="hbar-track" role="img" aria-label="'+html(i.label)+'：'+html(i.display||i.value)+'"><div class="hbar-fill '+cls+'" style="width:'+i.value/max*100+'%"></div></div><span class="hbar-value">'+html(i.display??i.value)+'</span></div>').join('');
  }
  const opts=(values,lab=v=>v)=>values.map(v=>'<option value="'+html(v)+'">'+html(lab(v))+'</option>').join('');
  $('year-filter').insertAdjacentHTML('beforeend',opts([...allYears].reverse(),v=>v+' 年'));
  $('stats-year').insertAdjacentHTML('beforeend',opts([...allYears].reverse(),v=>v+' 年'));
  $('venue-filter').insertAdjacentHTML('beforeend',opts(venues));
  $('hero-year').textContent=allYears[0]+' — '+allYears.at(-1);
  $('nav-count').textContent=scheduled.length||'';
  function renderOverview(){
    $('metrics').innerHTML=metric('全部紀錄',records.length,'場',allYears[0]+'–'+allYears.at(-1)+' 年','')+metric('已舉行',attended.length,'場','依演出日期統計')+metric('待看演出',scheduled.length,'場','今日及未來演出','highlight')+metric('平均評分',avg(attended),'/ 10',attended.filter(r=>r.rating!==null).length+' 場已評分','highlight');
    const next=scheduled[0];
    if(next){
      $('next-event').innerHTML='<button class="next-ticket" type="button" data-detail="'+next.id+'"><span class="date-strip"><span class="month">'+Number(next.date.slice(5,7))+' 月</span><span class="day">'+next.date.slice(8,10)+'</span><span class="weekday">'+html(weekday(next.date))+' · '+next.time+'</span></span><span class="next-info"><span class="countdown">'+html(countdown(next.date))+'</span><h3>'+html(next.title)+'</h3><p>'+html(next.venue)+'</p><span class="next-meta"><span>'+html(next.seat||'座位未填')+'</span><b>'+html(money(next.price))+'</b></span></span></button>';
    }else $('next-event').innerHTML='<div class="empty"><h3>目前沒有待看演出</h3><p>目前資料中的演出都已舉行。</p></div>';
    $('year-chart').innerHTML=yearChart(records);
    $('recent-events').innerHTML=attended.slice(0,5).map(compact).join('');
  }
  function fields(r,up=false){
    return '<dl class="detail-grid"><div><dt>日期與時間</dt><dd>'+html(dateText(r.date))+'　'+html(r.time||'未填')+'</dd></div><div><dt>票價</dt><dd class="price">'+html(money(r.price))+'</dd></div><div><dt>座位／區域</dt><dd>'+html(r.seat||'未填寫')+'</dd></div><div><dt>售票平台</dt><dd>'+html(r.platform||'未填寫')+'</dd></div></dl>';
  }
  function renderUpcoming(){
    $('upcoming-count').textContent=scheduled.length+' 場待看';
    $('upcoming-list').innerHTML=scheduled.length?scheduled.map(r=>'<article class="up-card"><div class="up-card-top"><span class="up-card-date">'+html(r.date.slice(5).replace('-','/'))+'<small>'+html(r.date.slice(0,4))+' · '+html(weekday(r.date))+'</small></span><span class="countdown">'+html(countdown(r.date))+'</span></div><div class="up-card-body"><h2>'+html(r.title)+'</h2><div class="venue">'+html(r.venue)+'</div>'+fields(r,true)+(r.note?'<div class="note-box">'+html(r.note)+'</div>':'')+'<button class="button secondary" data-detail="'+r.id+'">查看演出詳情</button></div></article>').join(''):'<div class="empty"><h3>沒有待看演出</h3><p>目前資料中的演出都已舉行。</p></div>';
  }
  let displayMode='grid',filtered=[];
  function getFiltered(){
    const query=$('search').value.trim().toLowerCase(),yr=$('year-filter').value,v=$('venue-filter').value,rt=$('rating-filter').value,st=$('status-filter').value;
    const result=records.filter(r=>{
      if(yr&&!r.date.startsWith(yr))return false;
      if(v&&venueName(r.venue)!==v)return false;
      if(st==='past'&&future(r)||st==='future'&&!future(r))return false;
      if(rt==='high'&&!(r.rating!==null&&r.rating>=8)||rt==='medium'&&r.rating!==7||rt==='low'&&!(r.rating!==null&&r.rating<=6)||rt==='unrated'&&r.rating!==null)return false;
      if(query){const hay=Object.values(r).join(' ').toLowerCase();if(!query.split(/\s+/).every(word=>hay.includes(word)))return false}
      return true;
    });
    const sort=$('sort').value;
    result.sort((a,b)=>sort==='oldest'?a.date.localeCompare(b.date)||a.time.localeCompare(b.time):sort==='rating'?(b.rating??-1)-(a.rating??-1)||b.date.localeCompare(a.date):sort==='price'?(b.price??-1)-(a.price??-1)||b.date.localeCompare(a.date):b.date.localeCompare(a.date)||b.time.localeCompare(a.time));
    return result;
  }
  function eventCard(r){return '<button type="button" class="event-card '+(future(r)?'future':'')+'" data-detail="'+r.id+'"><span class="card-top"><span class="card-date">'+html(dateText(r.date))+' · '+html(r.time)+'</span>'+score(r)+'</span><h2>'+html(r.title)+'</h2><span class="venue">'+html(r.venue)+'</span><span class="excerpt">'+html(r.note||(future(r)?'等待演出':'尚未填寫心得'))+'</span><span class="card-bottom"><b>'+html(money(r.price))+'</b><span>'+html(r.platform||'售票平台未填')+'</span></span></button>'}
  function renderArchive(){
    filtered=getFiltered();
    $('result-count').textContent='顯示 '+filtered.length+' / '+records.length+' 筆紀錄';
    $('grid-mode').setAttribute('aria-pressed',String(displayMode==='grid'));
    $('list-mode').setAttribute('aria-pressed',String(displayMode==='list'));
    if(!filtered.length){$('archive-results').innerHTML='<div class="empty"><h3>沒有符合的演出紀錄</h3><p>試試其他關鍵字，或清除篩選條件。</p></div>';return}
    if(displayMode==='grid')$('archive-results').innerHTML='<div class="archive-grid">'+filtered.map(eventCard).join('')+'</div>';
    else $('archive-results').innerHTML='<div class="archive-list"><div class="table-scroll"><table class="archive-table"><thead><tr><th>演出日期</th><th>演出名稱</th><th>場館</th><th>票價</th><th>評分</th></tr></thead><tbody>'+filtered.map(r=>'<tr data-detail="'+r.id+'"><td class="nowrap">'+html(dateText(r.date))+'<br><span style="color:var(--soft)">'+html(r.time)+'</span></td><td><button class="event-name" data-detail="'+r.id+'">'+html(r.title)+'</button></td><td>'+html(r.venue)+'</td><td class="nowrap">'+html(money(r.price))+'</td><td>'+score(r)+'</td></tr>').join('')+'</tbody></table></div></div>';
  }
  function clearFilters(){
    for(const id of ['search','year-filter','venue-filter','rating-filter','status-filter'])$(id).value='';
    $('sort').value='newest';
    renderArchive();
  }
  function renderStats(){
    const year=$('stats-year').value;const data=year?records.filter(r=>r.date.startsWith(year)):records;
    const past=data.filter(r=>!future(r)),rated=past.filter(r=>r.rating!==null),withPrice=data.filter(r=>r.price!==null);
    $('stats-metrics').innerHTML=metric('演出紀錄',data.length,'場',past.length+' 場已舉行 · '+data.filter(future).length+' 場待看')+metric('平均評分',avg(past),'/ 10',rated.length+' 場已評分','highlight')+metric('8 分以上',rated.filter(r=>r.rating>=8).length,'場','占已評分 '+(rated.length?Math.round(rated.filter(r=>r.rating>=8).length/rated.length*100):0)+'%')+metric('表列票價合計','NT$ '+sum(data).toLocaleString('zh-TW'),'','共 '+withPrice.length+' 筆有票價資料');
    $('stats-year-chart').innerHTML=yearChart(data);
    $('rating-chart').innerHTML=rowChart(Array.from({length:10},(_,i)=>10-i).map(n=>({label:n+' 分',value:rated.filter(r=>r.rating===n).length,display:rated.filter(r=>r.rating===n).length+' 場'})));
    const venueCounts={};for(const r of past){const v=venueName(r.venue);if(v)venueCounts[v]=(venueCounts[v]||0)+1;}
    $('venue-chart').innerHTML=rowChart(Object.entries(venueCounts).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([v,n])=>({label:v,value:n,display:n+' 場'})));
    $('top-events').innerHTML=rated.length?[...rated].sort((a,b)=>b.rating-a.rating||b.date.localeCompare(a.date)).slice(0,6).map(compact).join(''):'<div class="empty">尚未有評分紀錄</div>';
    $('spending-chart').innerHTML=rowChart([...new Set(data.map(r=>r.date.slice(0,4)))].sort().map(y=>({label:y+' 年',value:sum(data.filter(r=>r.date.startsWith(y))),display:money(sum(data.filter(r=>r.date.startsWith(y))))})));
  }
  const views=['overview','upcoming','archive','stats'];
  function showView(view,scroll=true){
    if(!views.includes(view))view='overview';
    for(const id of views)$(id).hidden=id!==view;
    document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    if(scroll)window.scrollTo({top:0,behavior:'instant'});
    if(view==='archive')renderArchive();if(view==='stats')renderStats();
  }
  function navigate(view){if(location.hash.slice(1)===view)showView(view);else location.hash=view;}
  function openDetail(id){
    const r=records.find(x=>x.id===Number(id));if(!r)return;
    $('detail-content').innerHTML='<div class="dialog-header"><div class="dialog-date">'+html(dateText(r.date))+' · '+html(weekday(r.date))+' '+html(r.time)+(future(r)?' · '+html(countdown(r.date)):'')+'</div><h2 id="detail-title">'+html(r.title)+'</h2><div class="venue">'+html(r.venue)+'</div>'+score(r)+'</div><div class="dialog-body">'+fields(r)+(r.guests?'<section class="detail-section"><h3>演出嘉賓</h3><p class="full-note">'+html(r.guests)+'</p></section>':'')+'<section class="detail-section"><h3>'+(future(r)?'備註':'觀演心得')+'</h3><p class="full-note">'+html(r.note||'尚未填寫')+'</p></section></div>';
    if(!$('detail').open)$('detail').showModal();
  }
  $('close-detail').addEventListener('click',()=>$('detail').close());
  $('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});
  document.addEventListener('click',e=>{
    const detail=e.target.closest('[data-detail]');if(detail){openDetail(detail.dataset.detail);return}
    const view=e.target.closest('[data-view],[data-goto]');if(view){navigate(view.dataset.view||view.dataset.goto);return}
    const yr=e.target.closest('[data-year]');if(yr){clearFilters();$('year-filter').value=yr.dataset.year;navigate('archive');renderArchive()}
  });
  window.addEventListener('hashchange',()=>showView(location.hash.slice(1),true));
  $('search').addEventListener('input',renderArchive);
  ['year-filter','venue-filter','rating-filter','status-filter','sort'].forEach(id=>$(id).addEventListener('change',renderArchive));
  $('reset').addEventListener('click',clearFilters);
  $('grid-mode').addEventListener('click',()=>{displayMode='grid';renderArchive()});
  $('list-mode').addEventListener('click',()=>{displayMode='list';renderArchive()});
  $('stats-year').addEventListener('change',renderStats);
  $('export').addEventListener('click',()=>{
    const quote=v=>'"'+String(v??'').replace(/^[=+@\-]/,"'$&").replaceAll('"','""')+'"';
    const keys=['評分','日期','時間','演出名稱','場館','票價','座位','售票平台','心得／備註','嘉賓'];
    const csv=[keys,...filtered.map(r=>[r.rating,r.date,r.time,r.title,r.venue,r.price,r.seat,r.platform,r.note,r.guests])].map(row=>row.map(quote).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='演出紀錄.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  renderOverview();renderUpcoming();renderArchive();renderStats();showView(location.hash.slice(1)||'overview',false);
})();
