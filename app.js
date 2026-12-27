'use strict';
(() => {
  // Enable only after this Site is published for its intended recipients.
  const PUBLIC_SHARING_ENABLED = true;
  const $ = id => document.getElementById(id);
  const scene = $('experience');
  const canvas = $('magic');
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = $('personalize-dialog');
  const audio = new Audio('assets/new-year-wish.mp3');
  audio.preload = 'none';
  audio.volume = 0.65;
  let musicOn = true;
  let audioAvailable = true;
  let stage = 'invitation';
  let timers = [];
  let frame = 0;
  let lastTime = 0;
  let width = innerWidth, height = innerHeight;
  let stars = [], fireflies = [], particles = [], rockets = [];
  let nextAmbientBurst = 0;
  let openedAt = 0;
  let toastTimer;
  let toName = '', fromName = 'Leah';
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const cleanName = value => Array.from(String(value || '').replace(/[\u0000-\u001f\u007f]/g,'').trim()).slice(0,60).join('');
  function readNames(){
    const query = new URLSearchParams(location.search);
    toName = cleanName(query.get('to'));
    fromName = cleanName(query.get('from')) || 'Leah';
    document.querySelectorAll('[data-from]').forEach(node => {node.textContent = fromName;});
    $('invitation-to').textContent = toName ? `Especially for ${toName}` : '';
    $('dedication').textContent = toName || 'Especially for you';
    $('dedication').style.fontSize = toName.length > 25 ? 'clamp(28px, 6.4vw, 46px)' : '';
    document.querySelector('.signature .sender-name').style.fontSize = fromName.length > 20 ? 'clamp(28px, 7vw, 46px)' : '';
    document.title = toName ? `${toName}, a New Year wish from ${fromName}` : `A New Year surprise from ${fromName}`;
    $('recipient').value = toName;
    $('sender').value = fromName;
  }
  function schedule(fn,ms){timers.push(setTimeout(fn,ms));}
  function clearTimers(){timers.forEach(clearTimeout);timers=[];}
  function setStage(next){stage=next;scene.dataset.stage=next;}
  function showToast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.add('visible');toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3400);}
  function startMusic(){
    if(!musicOn || !audioAvailable) return;
    audio.currentTime = 0;
    const promise = audio.play();
    if(promise) promise.catch(()=>{});
  }
  audio.addEventListener('error',()=>{audioAvailable=false;$('sound').hidden=true;});
  $('sound').addEventListener('click',()=>{
    musicOn=!musicOn;
    $('sound').setAttribute('aria-pressed',String(musicOn));
    $('sound').setAttribute('aria-label',musicOn?'Turn music off':'Turn music on');
    $('sound').title=musicOn?'Music on':'Music off';
    if(!musicOn) audio.pause();
    else if(stage!=='invitation') audio.play().catch(()=>{});
  });
  function finalState(){
    setStage('final');
    $('replay').hidden=false;
    $('share').hidden=!PUBLIC_SHARING_ENABLED;
    $('greeting').setAttribute('aria-hidden','false');
    $('making-wish').textContent='';
  }
  function openGift(){
    if(stage!=='invitation') return;
    clearTimers();
    openedAt=performance.now();
    $('open-gift').disabled=true;
    $('open-gift').setAttribute('aria-hidden','true');
    $('invitation').setAttribute('aria-hidden','true');
    $('making-wish').textContent='Make a wish…';
    setStage('opening');
    startMusic();
    if(reducedMotion.matches){
      scene.classList.add('lid-open');
      finalState();
      return;
    }
    schedule(()=>{scene.classList.add('lid-open');burst(width*.5,height*.55,95,true);},1300);
    schedule(()=>{$('making-wish').textContent='Something beautiful is beginning.';},2500);
    schedule(()=>{
      $('making-wish').textContent='';
      setStage('reveal');
      $('greeting').setAttribute('aria-hidden','false');
      burst(width*.22,height*.22,70);burst(width*.77,height*.28,80);
      schedule(()=>burst(width*.52,height*.15,95),500);
      schedule(()=>burst(width*.12,height*.43,60),1000);
      schedule(()=>burst(width*.88,height*.48,65),1450);
    },4200);
    schedule(finalState,6600);
  }
  function replay(){
    clearTimers();audio.pause();audio.currentTime=0;
    scene.classList.remove('lid-open');
    setStage('invitation');
    $('open-gift').disabled=false;
    $('open-gift').removeAttribute('aria-hidden');
    $('invitation').removeAttribute('aria-hidden');
    $('greeting').setAttribute('aria-hidden','true');
    $('replay').hidden=true;$('share').hidden=true;
    $('making-wish').textContent='';
    particles=[];rockets=[];
  }
  $('open-gift').addEventListener('click',openGift);
  $('replay').addEventListener('click',()=>{replay();$('open-gift').focus({preventScroll:true});});
  $('personalize').addEventListener('click',()=>{
    $('recipient').value=toName;$('sender').value=fromName;
    dialog.showModal();
  });
  $('close-dialog').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  function formURL(){
    const url=new URL(location.href);
    const recipient=cleanName($('recipient').value);
    const sender=cleanName($('sender').value)||'Leah';
    if(recipient)url.searchParams.set('to',recipient);else url.searchParams.delete('to');
    url.searchParams.set('from',sender);
    return url;
  }
  $('personalize-form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!$('personalize-form').reportValidity()) return;
    const url=formURL();history.replaceState(null,'',url);readNames();dialog.close();replay();
    showToast(toName?`Your gift for ${toName} is ready.`:'Your New Year gift is ready.');
  });
  async function copyURL(url){
    try{await navigator.clipboard.writeText(String(url));showToast('Your gift link is copied.');return true;}
    catch{
      const input=document.createElement('textarea');input.value=String(url);input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();
      let okay=false;try{okay=document.execCommand('copy');}catch{}input.remove();
      if(okay)showToast('Your gift link is copied.');else showToast('Copy the address from your browser to share.');
      return okay;
    }
  }
  $('copy-link').hidden=!PUBLIC_SHARING_ENABLED;
  $('sharing-note').textContent=PUBLIC_SHARING_ENABLED?'Each link carries its own names.':'Your names appear throughout the gift.';
  $('copy-link').addEventListener('click',()=>{if(PUBLIC_SHARING_ENABLED)copyURL(formURL());});
  $('share').addEventListener('click',async()=>{
    if(!PUBLIC_SHARING_ENABLED)return;
    const data={title:document.title,text:toName?`${toName}, a little New Year magic from ${fromName}.`:`A little New Year magic from ${fromName}.`,url:location.href};
    if(navigator.share){try{await navigator.share(data);}catch(error){if(error.name!=='AbortError')await copyURL(location.href);}}
    else await copyURL(location.href);
  });
  window.addEventListener('popstate',()=>{readNames();replay();});

  function resize(){
    const rect=scene.getBoundingClientRect();width=rect.width;height=rect.height;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(150,Math.round(width*height/6500));
    stars=Array.from({length:count},()=>({x:Math.random()*width,y:Math.random()*height,r:.35+Math.random()*1.05,a:.12+Math.random()*.5,p:Math.random()*Math.PI*2,s:.25+Math.random()*.6}));
    fireflies=Array.from({length:Math.min(36,Math.round(width/25))},()=>({x:Math.random()*width,y:Math.random()*height,r:.6+Math.random()*1.4,vy:5+Math.random()*10,vx:Math.random()*8-4,p:Math.random()*7}));
    if(reducedMotion.matches)drawStatic();
  }
  function glow(x,y,r,alpha,color='240,202,126'){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(.2,`rgba(${color},${alpha*.45})`);g.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function drawStar(s,time){
    const a=s.a*(.7+.3*Math.sin(time*s.s+s.p));ctx.fillStyle=`rgba(241,224,182,${a})`;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
    if(s.r>1.1){ctx.strokeStyle=`rgba(241,224,182,${a*.4})`;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(s.x-3,s.y);ctx.lineTo(s.x+3,s.y);ctx.moveTo(s.x,s.y-3);ctx.lineTo(s.x,s.y+3);ctx.stroke();}
  }
  function burst(x,y,count=75,upward=false){
    if(reducedMotion.matches||particles.length>620)return;
    const palette=['255,226,151','237,189,91','255,244,212','195,215,231'];
    const hue=palette[Math.floor(Math.random()*palette.length)];
    for(let i=0;i<count;i++){
      const angle=upward?(-Math.PI*.92+Math.random()*Math.PI*.84):Math.PI*2*i/count+(Math.random()-.5)*.06;
      const speed=(upward?60:35)+Math.random()*(upward?180:105);
      particles.push({x,y,px:x,py:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:2+Math.random()*1.8,maxLife:3.4,size:.5+Math.random()*1.35,color:Math.random()<.18?'255,248,222':hue,gravity:upward?20:29,twinkle:Math.random()*7});
    }
    glow(x,y,70,.4);
  }
  function launch(){
    const x=width*(Math.random()<.5?.08+Math.random()*.18:.75+Math.random()*.2);
    const targetY=height*(.12+Math.random()*.28);
    rockets.push({x,y:height*.85,targetY,vy:-250-Math.random()*100,trail:[]});
  }
  function drawStatic(){ctx.clearRect(0,0,width,height);stars.forEach(s=>drawStar(s,1));}
  function animate(now){
    frame=requestAnimationFrame(animate);
    if(document.hidden){lastTime=now;return;}
    const dt=Math.min((now-lastTime)/1000||.016,.04);lastTime=now;
    if(reducedMotion.matches){drawStatic();return;}
    ctx.clearRect(0,0,width,height);
    const t=now/1000;
    stars.forEach(s=>drawStar(s,t));
    fireflies.forEach(f=>{
      f.y-=f.vy*dt;f.x+=Math.sin(t*.5+f.p)*f.vx*dt;
      if(f.y<-15){f.y=height+10;f.x=Math.random()*width;}
      const a=.15+.22*(.5+.5*Math.sin(t+f.p));glow(f.x,f.y,f.r*6,a);
      ctx.fillStyle=`rgba(246,211,143,${a+.1})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*.7,0,Math.PI*2);ctx.fill();
    });
    if(stage==='opening'&&scene.classList.contains('lid-open')&&Math.random()<.4){
      const x=width*.5+(Math.random()-.5)*55;particles.push({x,y:height*.6,px:x,py:height*.6,vx:(Math.random()-.5)*35,vy:-100-Math.random()*150,life:1.4,maxLife:1.4,size:1+Math.random(),color:'255,224,148',gravity:-6,twinkle:Math.random()*7});
    }
    if((stage==='final'||stage==='reveal')&&now>nextAmbientBurst){launch();nextAmbientBurst=now+1800+Math.random()*2200;}
    rockets=rockets.filter(r=>{
      r.trail.push({x:r.x,y:r.y});if(r.trail.length>8)r.trail.shift();r.y+=r.vy*dt;
      for(let i=0;i<r.trail.length;i++){const p=r.trail[i];ctx.fillStyle=`rgba(244,208,134,${i/r.trail.length*.7})`;ctx.fillRect(p.x,p.y,1.3,4);}
      glow(r.x,r.y,9,.65);
      if(r.y<r.targetY){burst(r.x,r.y,60+Math.floor(Math.random()*30));return false;}return true;
    });
    ctx.globalCompositeOperation='lighter';
    particles=particles.filter(p=>{
      p.life-=dt;if(p.life<=0)return false;
      p.px=p.x;p.py=p.y;p.vx*=Math.pow(.975,dt*60);p.vy*=Math.pow(.988,dt*60);p.vy+=p.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
      const a=clamp(p.life/p.maxLife,0,1)*(.7+.3*Math.sin(t*16+p.twinkle));
      ctx.strokeStyle=`rgba(${p.color},${a})`;ctx.lineWidth=p.size;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.px,p.py);ctx.lineTo(p.x,p.y);ctx.stroke();
      if(p.size>1.4)glow(p.x,p.y,5,a*.25,p.color);
      return true;
    });
    ctx.globalCompositeOperation='source-over';
  }
  const observer=new ResizeObserver(resize);observer.observe(scene);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frame);frame=0;audio.pause();}
    else{lastTime=performance.now();if(!frame)frame=requestAnimationFrame(animate);}
  });
  reducedMotion.addEventListener('change',()=>{particles=[];rockets=[];if(reducedMotion.matches&&stage==='opening'){clearTimers();finalState();}});
  readNames();resize();frame=requestAnimationFrame(animate);
})();
