// Keep the original image as fallback and preserve its link, alt text and layout.
async function enhanceMotion(img){
 if(img.closest('[data-native],picture,.motion'))return;
 const src=img.currentSrc||img.src;
 if(!/\.(gif|webp)([?#]|$)/i.test(src))return;
 let media,toggle;
 if(img.dataset.video){
  const v=document.createElement('video');
  if(!v.canPlayType('video/mp4'))return;
  v.loop=v.muted=v.playsInline=true;
  v.src=img.dataset.video;
  v.preload='auto';
  await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=reject});
  media=v;
  toggle=async on=>{if(on)await v.play();else v.pause()};
 }else{
  if(!window.ImageDecoder)return;
  const res=await fetch(src);
  if(!res.ok)return;
  const type=/\.gif([?#]|$)/i.test(src)?'image/gif':'image/webp';
  const decoder=new ImageDecoder({type,data:await res.arrayBuffer(),preferAnimation:true});
  await decoder.tracks.ready;
  const count=decoder.tracks.selectedTrack.frameCount;
  if(count<2){decoder.close();return}
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let next=0,playing=false,timer,version=0,remaining=0,due=0;
  async function advance(token){
   const {image}=await decoder.decode({frameIndex:next});
   try{
    if(token!==version)return;
    if(!next){canvas.width=image.displayWidth;canvas.height=image.displayHeight}
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0);
    next=(next+1)%count;
    remaining=Math.max(16,(image.duration||100000)/1000);
   }finally{image.close()}
   if(playing)schedule();
  }
  function schedule(){
   const token=version;
   due=performance.now()+remaining;
   timer=setTimeout(()=>advance(token).catch(()=>{decoder.close();fallback()}),remaining);
  }
  await advance(version);
  media=canvas;
  toggle=on=>{
   if(playing===on)return;
   playing=on;version++;
   if(on)schedule();
   else{clearTimeout(timer);remaining=Math.max(0,due-performance.now())}
  };
 }
 const container=document.createElement('span'),link=img.parentElement;
 const target=link.matches('a')&&link.children.length===1?link:img;
 container.className='motion';
 target.before(container);
 container.append(target);
 media.setAttribute('aria-hidden','true');
 img.after(media);
 const button=document.createElement('button');
 button.type='button';
 container.append(button);
 let paused=false,visible=false,revision=0;
 function fallback(){observer.disconnect();media.remove();container.replaceWith(target)}
 function sync(){
  const request=++revision;
  button.textContent=paused?'▶ 播放':'Ⅱ 暂停';
  button.setAttribute('aria-label',(paused?'播放':'暂停')+'动图 · '+img.alt);
  container.classList.toggle('paused',paused);
  Promise.resolve(toggle(visible&&!paused)).catch(()=>{
   if(request!==revision)return;
   paused=true;button.textContent='▶ 播放';button.setAttribute('aria-label','播放动图');container.classList.add('paused')
  });
 }
 button.onclick=()=>{paused=!paused;sync()};
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
 observer.observe(container);
 sync();
}
const nearPage=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  nearPage.unobserve(entry.target);
  enhanceMotion(entry.target).catch(()=>{}); // Unsupported decoders leave the native image untouched.
 }
},{rootMargin:'250px'});
document.querySelectorAll('img').forEach(img=>nearPage.observe(img));
