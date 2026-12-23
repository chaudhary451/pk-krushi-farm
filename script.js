const $ = id => document.getElementById(id);
const language = $('lang');
function translate(){
  document.documentElement.lang = language.value;
  const index = ['en','hi','gu'].indexOf(language.value);
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=el.dataset.t.split('|')[index]);
}
try{const saved=localStorage.getItem('farm-language');if(['en','hi','gu'].includes(saved))language.value=saved;}catch{}
language.onchange=()=>{translate();try{localStorage.setItem('farm-language',language.value)}catch{}};
translate();

const film=$('film');
film.onplay=()=>$('motion').textContent='Ⅱ';
film.onpause=()=>$('motion').textContent='▶';
let wanted=!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData && !['slow-2g','2g'].includes(navigator.connection?.effectiveType);
let visible=false;
function updateFilm(){
  if(wanted && visible && !document.hidden && !$('viewer').open) film.play().catch(()=>{});
  else film.pause();
}
$('motion').onclick=()=>{wanted=film.paused;updateFilm()};
document.addEventListener('visibilitychange',updateFilm);
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  updateFilm();
}).observe(film);


const allMedia=['images/framehouse03.jpg','video/frameHOusereel.mp4','images/framehouse01.jpg','video/HarshadChhapri%20.mp4','images/pic1.jpg','video/FramehouseReel2%20.mp4'];
const viewer=$('viewer'), screenBox=$('screen');
const albums={
  photo:allMedia.filter(path=>!path.endsWith('.mp4')),
  video:allMedia.filter(path=>path.endsWith('.mp4'))
};
let album='photo',current=0,startX;
function renderSlide(){
  const media=albums[album];
  const item=document.createElement(album==='video'?'video':'img');
  if(album==='video'){
    item.controls=true;
    item.playsInline=true;
    item.autoplay=true;
  }else item.alt='PK Krushi Farm '+(current+1);
  item.src=media[current];
  screenBox.replaceChildren(item);
  $('count').textContent=(current+1)+' / '+media.length;
  if(!viewer.open){film.pause();viewer.showModal()}
}
function show(index){
  const length=albums[album].length;
  current=(index+length)%length;
  // Only opening a tile adds a history entry. Swiping replaces it.
  const hash='#'+album+'-'+(current+1);
  if(viewer.open)history.replaceState(history.state,'',hash);
  else history.pushState({farmViewer:true},'',hash);
  renderSlide();
}
allMedia.forEach((src,i)=>{
  const tile=document.createElement('button'),video=src.endsWith('.mp4');
  const group=video?'video':'photo',index=albums[group].indexOf(src);
  tile.className='tile';
  tile.setAttribute('aria-label',(video?'Video ':'Photo ')+(index+1));
  const thumb=document.createElement('img');
  thumb.loading='lazy';
  thumb.alt='';
  thumb.decoding='async';
  thumb.src=video?allMedia[i-1]:src;
  tile.append(thumb);
  if(video){const icon=document.createElement('b');icon.textContent='▶';tile.append(icon)}
  tile.onclick=()=>{album=group;show(index)};
  $(video?'clips':'tiles').append(tile);
});
$('prev').onclick=()=>show(current-1);
$('next').onclick=()=>show(current+1);
function syncViewer(){
  const route=/^#(video|photo)-(\d+)$/.exec(location.hash);
  if(!route||!albums[route[1]][Number(route[2])-1]){
    if(viewer.open)viewer.close();
    return;
  }
  album=route[1];
  current=Number(route[2])-1;
  renderSlide();
}
function closeViewer(){
  if(!viewer.open)return;
  viewer.close();
  if(history.state?.farmViewer)history.back();
  else history.replaceState(null,'',album==='video'?'#videos':'#gallery');
}
window.addEventListener('popstate',syncViewer);
$('close').onclick=closeViewer;
viewer.oncancel=e=>{e.preventDefault();closeViewer()};
viewer.onclose=()=>{
  if(viewer.open)return;
  screenBox.querySelector('video')?.pause();
  screenBox.replaceChildren();
  updateFilm();
};
if(/^#(video|photo)-\d+$/.test(location.hash)&&!history.state?.farmViewer){
  const hash=location.hash;
  const base=hash.startsWith('#video-')?'videos':'gallery';
  history.replaceState(null,'','#'+base);
  $(base).scrollIntoView({behavior:'instant'});
  history.pushState({farmViewer:true},'',hash);
}
syncViewer();
viewer.onkeydown=e=>{
  if(e.key==='Escape'&&!document.fullscreenElement){e.preventDefault();closeViewer();return}
  if(e.target.tagName==='VIDEO')return;
  if(e.key==='ArrowLeft')show(current-1);
  if(e.key==='ArrowRight')show(current+1);
};
screenBox.ontouchstart=e=>startX=e.touches[0].clientX;
screenBox.ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-startX;
  if(Math.abs(dx)>65)show(current+(dx<0?1:-1));
};

const nearby=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const target=entry.target;
    nearby.unobserve(target);
    if(target.id==='forecast')startWeather();
    else target.src=target.dataset.src;
  }
},{rootMargin:'300px'});
nearby.observe($('forecast'));
document.querySelectorAll('iframe[data-src]').forEach(frame=>nearby.observe(frame));


const weatherURL='https://api.open-meteo.com/v1/forecast?latitude=24.289709&longitude=72.357384&timezone=Asia%2FKolkata&forecast_days=7&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset';
let report,weatherStarted=false,busy=false,lastCheck=0;
const refreshMs=300000;
const localText=text=>text.split('|')[['en','hi','gu'].indexOf(language.value)];
const indiaTime=value=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit',hour12:true}).format(value);
const measure=(n,unit)=>Number.isFinite(n)?Math.round(n)+unit:'—';
function skyIcon(code,day=true){
  const sun='<circle cx="24" cy="22" r="10" fill="#ffd477"/><path stroke="#ffd477" stroke-width="3" d="M24 3v4m0 30v4M5 22h4m30 0h4M10 8l3 3m22 22 3 3M10 36l3-3M35 11l3-3"/>';
  const moon='<path fill="#ffe99d" d="M31 6a17 17 0 1 0 11 25A18 18 0 0 1 31 6"/>';
  const cloud='<path fill="#e3f2ef" d="M12 32a9 9 0 0 1 0-18 12 12 0 0 1 23 2 8 8 0 1 1 1 16Z"/>';
  let art=cloud,label='Cloudy|बादल|વાદળછાયું';
  if(code==null){art='';label='Unknown|अज्ञात|અજ્ઞાત'}
  else if(code===0){art=day?sun:moon;label='Clear|साफ़ आसमान|સ્વચ્છ આકાશ'}
  else if(code<=2){art='<g transform="translate(12 0) scale(.7)">'+(day?sun:moon)+'</g><g transform="translate(0 8)">'+cloud+'</g>';label='Partly cloudy|हल्के बादल|આંશિક વાદળછાયું'}
  else if(code>=95){art+='<path fill="#ffd477" d="M24 24h10l-8 9h6L17 47l4-11h-6Z"/>';label='Thunderstorms|गरज और बारिश|ગાજવીજ'}
  else if((code>=71&&code<=77)||code===85||code===86){art+='<path stroke="white" stroke-width="4" d="M14 39h3m6 3h3m6-3h3"/>';label='Snow|बर्फ़|હિમવર્ષા'}
  else if(code>=51){art+='<path stroke="#91d8ff" stroke-width="3" d="M16 35l-4 9m14-9-4 9m14-9-4 9"/>';label='Rain|बारिश|વરસાદ'}
  else if(code>=45){art+='<path stroke="#c8d8dc" stroke-width="3" d="M8 37h31M14 43h28"/>';label='Fog|कोहरा|ધુમ્મસ'}
  const text=localText(label);
  return {text,svg:'<svg viewBox="0 0 48 48" role="img" aria-label="'+text+'">'+art+'</svg>'};
}
function renderWeather(){
  if(!report)return;
  const {current:c,daily:d}=report;
  const icon=skyIcon(c.weather_code,c.is_day===1);
  $('weather').textContent=measure(c.temperature_2m,'°C');
  $('nowIcon').innerHTML=icon.svg;
  $('skyLabel').textContent=icon.text;
  const solar=t=>t?indiaTime(new Date(t+'+05:30')):'—';
  [measure(c.relative_humidity_2m,'%'),measure(c.wind_speed_10m,' km/h'),measure(d.precipitation_probability_max[0],'%'),solar(d.sunrise[0]),solar(d.sunset[0])].forEach((v,i)=>$('stat'+i).textContent=v);
  const weekday=new Intl.DateTimeFormat(language.value+'-IN',{weekday:'short',day:'numeric',timeZone:'Asia/Kolkata'});
  $('week').innerHTML=d.time.map((t,i)=>{
    const name=i?weekday.format(new Date(t+'T12:00:00+05:30')):localText('Today|आज|આજે');
    return '<div class="day"><b>'+name+'</b>'+skyIcon(d.weather_code[i]).svg+'<div>'+measure(d.temperature_2m_max[i],'°')+' / '+measure(d.temperature_2m_min[i],'°')+'</div><span>'+measure(d.precipitation_probability_max[i],'%')+'</span></div>';
  }).join('');
  $('asOf').textContent=indiaTime(new Date(c.time+'+05:30'));
  $('conditions').hidden=false;
}
async function loadWeather(){
  if(busy||document.hidden)return;
  busy=true;
  lastCheck=Date.now();
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  $('retryWeather').disabled=true;
  try{
    const response=await fetch(weatherURL,{signal:controller.signal,cache:'no-store'});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!Number.isFinite(data.current?.temperature_2m)||!data.current.time||data.daily?.time?.length!==7)throw Error();
    report=data;
    renderWeather();
    $('wxStatus').hidden=true;
    $('retryWeather').hidden=true;
  }catch{
    const status=$('wxStatus');
    status.dataset.t=report?'Showing previous data|पिछली जानकारी दिखाई गई है|જૂની માહિતી બતાવી છે':'Weather unavailable|मौसम की जानकारी उपलब्ध नहीं है|હવામાનની માહિતી ઉપલબ્ધ નથી';
    status.textContent=localText(status.dataset.t);
    status.hidden=false;
    $('retryWeather').hidden=false;
  }finally{
    clearTimeout(timer);
    busy=false;
    $('retryWeather').disabled=false;
  }
}
function startWeather(){
  if(weatherStarted)return;
  weatherStarted=true;
  loadWeather();
  setInterval(loadWeather,refreshMs);
  document.addEventListener('visibilitychange',()=>{if(Date.now()-lastCheck>=refreshMs)loadWeather()});
}
$('retryWeather').onclick=loadWeather;
language.addEventListener('change',renderWeather);
