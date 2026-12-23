// Netlify build only. Originals stay in Git and serve as fallbacks.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const tmp = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'farm-media-'));
let ff;
try {
  execFileSync('npm',['install','--prefix',tmp,'--ignore-scripts','--no-audit','--no-fund','--fetch-retries=1','@ffmpeg-installer/linux-x64@4.1.0'],{timeout:90000});
  ff=tmp+'/node_modules/@ffmpeg-installer/linux-x64/ffmpeg';
  fs.chmodSync(ff,0o755);
  execFileSync(ff,['-version']);
} catch {
  console.warn('Encoder unavailable; retaining original farm media.');
  process.exit(0);
}
const read=path=>fs.readFileSync(path,'utf8');
let html=read('index.html'),js=read('script.js');
fs.mkdirSync('optimized',{recursive:true});
function encode(input,name,args,smaller=true){
  const output='optimized/'+name;
  try{
    execFileSync(ff,['-loglevel','error','-y','-i',input,...args,output],{timeout:90000});
    const original=fs.statSync(input).size, size=fs.statSync(output).size;
    if(!size || (smaller && size>=original)){fs.unlinkSync(output);return null}
    console.log(input,original,'=>',output,size);
    return output;
  }catch(err){
    console.warn('Skipping',input,err.message);
    return null;
  }
}
const cover=encode('images/framehouse01.jpg','farm-share.jpg',['-vf','crop=800:420:140:610','-frames:v','1','-q:v','3'],false);
if(cover)html=html.replaceAll('https://pkfarmhouse.netlify.app/images/framehouse01.jpg','https://pkfarmhouse.netlify.app/'+cover)
  .replace('width" content="1080"','width" content="800"').replace('height" content="1350"','height" content="420"');
const logo=encode('images/new logo.png','logo.png',['-vf','scale=192:192:flags=lanczos','-frames:v','1']);
if(logo)html=html.replaceAll('images/new%20logo.png',logo);
const thumbs={};
for(const name of ['pic1','framehouse01','framehouse03']){
  const src='images/'+name+'.jpg';
  const thumb=encode(src,name+'.jpg',['-vf','scale=560:-2:flags=lanczos','-frames:v','1','-q:v','4']);
  if(thumb)thumbs[src]=thumb;
}
if(thumbs['images/pic1.jpg'])html=html.replace('src="images/pic1.jpg"','src="'+thumbs['images/pic1.jpg']+'"');
js=js.replace('thumb.src=video?allMedia[i-1]:src;', 'const photo=video?allMedia[i-1]:src; thumb.src=('+JSON.stringify(thumbs)+')[photo]||photo;');
const mp4=['-c:v','libx264','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart','-threads','2'];
const hero=encode('video/frameHOusereel.mp4','background.mp4',['-vf','scale=540:-2,fps=24','-an',...mp4,'-crf','26']);
if(hero)html=html.replace('src="video/frameHOusereel.mp4"','src="'+hero+'"');
for(const [i,file] of ['frameHOusereel.mp4','HarshadChhapri .mp4','FramehouseReel2 .mp4'].entries()){
  const path='video/'+file;
  const result=encode(path,'film-'+i+'.mp4',[...mp4,'-crf','24','-c:a','aac','-b:a','96k']);
  if(result)js=js.replace(path.replace(' ','%20'),result);
}
fs.writeFileSync('script.js',js);
fs.writeFileSync('index.html',html);
