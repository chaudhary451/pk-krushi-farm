const $ = id => document.getElementById(id);
const menu=$('menu');
document.addEventListener('click',e=>{if(!menu.contains(e.target)||e.target.closest('a'))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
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
let wanted=!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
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
let media=[],current=0,startX;
// Keep one browser history entry per gallery session, even after swiping.
function show(i,restoring=false){
  current=(i+media.length)%media.length;
  const src=media[current], video=src.endsWith('.mp4');
  const item=document.createElement(video?'video':'img');
  if(video){item.controls=true;item.playsInline=true;item.autoplay=true}
  else item.alt='PK Krushi Farm '+(current+1);
  item.src=src;
  screenBox.replaceChildren(item);
  $('count').textContent=(current+1)+' / '+media.length;
  if(!restoring){
    const state={...history.state,pkFarmMedia:src};
    if(viewer.open)history.replaceState(state,'');
    else history.pushState(state,'');
  }
  if(!viewer.open){film.pause();viewer.showModal()}
}
allMedia.forEach((src,i)=>{
  const tile=document.createElement('button'),video=src.endsWith('.mp4');
  tile.className='tile';
  tile.setAttribute('aria-label',(video?'Video ':'Photo ')+(i+1));
  const thumb=document.createElement('img');
  thumb.loading='lazy';
  thumb.alt='';
  thumb.src=video?allMedia[i-1]:src;
  tile.append(thumb);
  if(video){const icon=document.createElement('b');icon.textContent='▶';tile.append(icon)}
  tile.onclick=()=>{media=allMedia.filter(path=>path.endsWith('.mp4')===video);show(media.indexOf(src))};
  $(video?'clips':'tiles').append(tile);
});
$('prev').onclick=()=>show(current-1);
$('next').onclick=()=>show(current+1);
function syncViewer(){
  const src=history.state?.pkFarmMedia;
  if(!allMedia.includes(src)){
    if(viewer.open)viewer.close();
    return;
  }
  media=allMedia.filter(path=>path.endsWith('.mp4')===src.endsWith('.mp4'));
  show(media.indexOf(src),true);
}
function closeViewer(){
  if(!viewer.open)return;
  viewer.close();
  if(history.state?.pkFarmMedia)history.back();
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
if(history.state?.pkFarmMedia)syncViewer();
viewer.onkeydown=e=>{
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
    if(target.id==='forecast')loadWeather();
    else target.src=target.dataset.src;
  }
},{rootMargin:'300px'});
nearby.observe($('forecast'));
nearby.observe(document.querySelector('.map'));

function loadWeather(){
fetch('https://api.open-meteo.com/v1/forecast?latitude=24.289709&longitude=72.357384&current=temperature_2m')
.then(r=>r.json()).then(({current})=>{
  if(Number.isFinite(current?.temperature_2m)){
    $('weather').textContent=current.temperature_2m+' °C';
    $('weather').hidden=false;$('unavailable').hidden=true;
  }
}).catch(()=>{});
}
