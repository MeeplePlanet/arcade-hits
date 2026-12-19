// Lightweight instanced toy meshes. Coordinates are in game units, y points up.
(() => {
  'use strict';
  const T = window.THREE;
  const {sin,cos,PI} = Math, tau=2*PI;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const $=id=>document.getElementById(id);
  const rnd=n=>{const x=sin(n*73.775+12.919)*43758.54532;return x-Math.floor(x)};
  const byId=(id,s)=>{const el=$(id);if(el.textContent!==String(s))el.textContent=s};
  function stamp(seed){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d');ctx.fillStyle='#fafafa';ctx.fillRect(0,0,128,128);
    for(let n=0;n<400;n++){
      const x=rnd(seed+n)*128,y=rnd(n+440)*128;
      ctx.fillStyle=n%2?'#eee':'#fff';ctx.fillRect(x,y,2+rnd(300+n)*6,1+rnd(900+n)*3)
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
  }
  function world(night){
    const scene=new T.Scene();
    const cam=new T.PerspectiveCamera(47,9/16,.1,145);
    const renderer=new T.WebGLRenderer({canvas:$('view'),alpha:false,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
    let quality=1,tardy=0;
    function resize(){renderer.setSize(720*quality,1280*quality,false)}
    resize();renderer.outputColorSpace=T.SRGBColorSpace;
    scene.fog=new T.Fog(night?0x7469b2:0xffd9b0,night?23:20,night?52:55);
    const sky=new T.Mesh(new T.SphereGeometry(100,20,12),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(night?'#241953':'#2dacf7')},base:{value:new T.Color(night?'#9174d9':'#ffe7ad')},mid:{value:new T.Color(night?'#514296':'#8eecfa')}},
      vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 ray; uniform vec3 top,base,mid; void main(){vec3 d=normalize(ray); float h=smoothstep(-.35,.07,d.y); vec3 c=mix(base,mid,h); c=mix(c,top,smoothstep(-.06,.36,d.y));float glow=pow(max(0.,dot(d,normalize(vec3(.32,.06,-1.)))),14.); gl_FragColor=vec4(c+glow*.09,1.);\n#include <colorspace_fragment>\n}'
    }));sky.frustumCulled=false;sky.renderOrder=-99;scene.add(sky);
    scene.add(new T.HemisphereLight(night?0xe2eaff:0xfff9e1,night?0x9f78dc:0xffb695,night?1.68:1.86));
    const main=new T.DirectionalLight(night?0xc4f9ff:0xfff3d9,2.04);main.position.set(-5,10,5);scene.add(main);
    const edge=new T.DirectionalLight(night?0xff8afe:0xffbf78,1.17);edge.position.set(7,4,-8);scene.add(edge);
    const grain=stamp(night?31:1);
    const paint=new T.MeshStandardMaterial({roughness:.72,metalness:.03});
    const fleck=new T.MeshStandardMaterial({roughness:.87,map:grain,bumpMap:grain,bumpScale:.014});
    const light=new T.MeshBasicMaterial();
    const shadow=new T.MeshBasicMaterial({transparent:true,opacity:.28,depthWrite:false});
    const batches={};
    const shapes={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,10,7),rock:new T.DodecahedronGeometry(.5),tip:new T.ConeGeometry(.5,1,8),tube:new T.CylinderGeometry(.5,.5,1,12),gem:new T.OctahedronGeometry(.5),loop:new T.TorusGeometry(.5,.052,6,20),flat:new T.CircleGeometry(.5,16)};
    for(const [key,geo,mat,cap] of [['b','box',paint,1400],['tile','box',fleck,200],['s','ball',paint,480],['rock','rock',paint,400],['c','tube',paint,300],['dot','tube',light,160],['p','tip',paint,260],['g','gem',paint,220],['lit','box',light,320],['star','gem',light,220],['ring','loop',light,140],['shade','flat',shadow,200]]){
      const m=new T.InstancedMesh(shapes[geo],mat,cap);m.frustumCulled=false;m.count=0;batches[key]=m;scene.add(m);
    }
    const all=Object.values(batches);const o=new T.Group();const col=new T.Color();const colors=new Map();
    let calls=0,tri=0,overflow=0;
    function part(type,color,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
      const m=batches[type],i=m.count;
      if(i>=m.instanceMatrix.count){overflow++;return}
      o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix();
      m.setMatrixAt(i,o.matrix);let value=colors.get(color);
      if(!value){value=col.set(color).clone();colors.set(color,value)}
      m.setColorAt(i,value);m.count++;
    }
    const shade=(x,y,z,w,d=w)=>part('shade',night?'#211645':'#421c2c',x,y,z,w,d,1,-PI/2);
    const hoop=(x,y,z,r,color)=>part('ring',color,x,y,z,r,r,r,PI/2);
    function begin(x,y,z,tx,ty,tz){
      for(const m of all)m.count=0;
      cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);sky.position.copy(cam.position);
    }
    function draw(dt){
      for(const m of all) {
        m.visible=m.count>0;
        if(!m.visible)continue;
        m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
      }
      renderer.render(scene,cam);
      calls=renderer.info.render.calls;tri=renderer.info.render.triangles;
      tardy=clamp(tardy+(dt>.024?1:-.25),0,45);
      if(tardy>38&&quality>.71){quality-=.15;tardy=0;resize()}
    }
    // Mesh factory for jointed characters with a turn about the vertical axis.
    function at(x,y,z,scale,angle=0){
      const ca=cos(angle),sa=sin(angle);
      return (k,c,a,b,d,w,h=w,l=w,rx=0,ry=0,rz=0)=>part(k,c,x+scale*(a*ca+d*sa),y+scale*b,z+scale*(d*ca-a*sa),w*scale,h*scale,l*scale,rx,ry+angle,rz);
    }
    const bits=[];
    function burst(x,y,z,c,count=9,force=1){
      for(let i=0;i<count && bits.length<72;i++){
        let t=Math.random()*tau,v=force*(1+Math.random()*3);
        bits.push({x,y,z,vx:cos(t)*v,vz:sin(t)*v,vy:3+Math.random()*4,t:.48+Math.random()*.23,c})
      }
    }
    function sparks(dt){
      for(let i=bits.length-1;i>=0;i--){
        const a=bits[i];a.t-=dt;if(a.t<=0){bits.splice(i,1);continue}
        a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=16*dt;const r=Math.min(a.t*.5,.16);
        part('lit',a.c,a.x,a.y,a.z,r,r*1.55,r*.65,a.t*8,1,a.t*17)
      }
    }
    return {scene,cam,begin,draw,at,part,shade,hoop,sparks,burst,stats:()=>({calls,tri,overflow,quality}),dispose(){renderer.dispose();grain.dispose();for(const mesh of all){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose()}sky.geometry.dispose();sky.material.dispose()}};
  }
  function sound(settings,night){
    let ctx;
    function open(){
      if(!settings.sound)return;
      try{if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});}catch{}
    }
    function note(hz,d=.11,volume=.05,delay=0,to=hz,type='sine'){
      if(!ctx||!settings.sound||document.hidden||ctx.state!=='running')return;
      const t=ctx.currentTime+delay,a=ctx.createOscillator(),g=ctx.createGain();a.type=type;
      a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(to,t+d);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d);
      a.connect(g);g.connect(ctx.destination);a.start(t);a.stop(t+d+.01)
    }
    const chord=(win=true)=>{(win?[523,659,784,1046]:[440,330,220]).forEach((n,i)=>note(n,.34,.09,.09*i,n,'triangle'))};
    let beat=0,until=.2;
    function music(dt){
      if(!settings.sound||!ctx)return;
      until-=dt;if(until>0)return;
      const tune=night?[0,7,12,14,15,12,10,7,3,10,15,19,17,15,10,7]:[0,4,7,12,9,7,4,2,5,9,12,16,14,9,7,4];
      const i=beat++%16,h=(night?174.61:220)*2**(tune[i]/12);until+=night?.34:.255;
      note(h,.26,.022,0,h,'triangle');if(!(i%4))note(h*.5,.5,.028)
    }
    return {open,note,chord,music,stop:()=>ctx?.close().catch(()=>{}),mute:()=>ctx?.suspend().catch(()=>{})};
  }
  // The host calls run once per mount. Keep cloud writes ordered across rapid retries.
  function install(spec){
    let prev,sequence=0;
    window.run=async mode=>{
      const mount=++sequence;
      if(prev)prev();
      const cleanup=new AbortController(),signal=cleanup.signal;
      const on=(el,ev,fn)=>el.addEventListener(ev,fn,{signal});
      let id,world3,snd;
      prev=()=>{cleanup.abort();cancelAnimationFrame(id);world3?.dispose();snd?.stop()};
      const store={stage:1,coins:0,best:0,levelA:0,levelB:0,cleared:0,sound:true,endless:4};
      let load;
      try{load=await window.lib?.getUserGameState?.()}catch{}
      if(mount!==sequence)return;
      const data=load?.state??load;
      if(data&&typeof data==='object')for(const k of Object.keys(store)){
        if(k==='sound'){store.sound=data.sound!==false;continue}
        if(Number.isFinite(data[k]))store[k]=Math.max(0,Math.floor(data[k]));
      }
      store.stage=clamp(store.stage,1,3);store.endless=Math.max(4,store.endless);store.levelA=Math.min(store.levelA,4);store.levelB=Math.min(store.levelB,4);
      let q=Promise.resolve();
      function save(){
        if(mode==='edit')return;
        const snapshot={...store};
        q=q.then(()=>window.lib?.saveUserGameState?.(snapshot)).catch(()=>{});
      }
      let w=world3=world(spec.night),audio=snd=sound(store,spec.night);
      const keys=new Set();
      let phase='ready',game,level=store.stage,paused=false,last=0,elapsed=0,tipTime=0,earned=0,points=0,next=0;
      const haptic=kind=>{try{lib.haptics.play(kind)}catch{}};
      const tip=(s,t=1.45)=>{byId('tip',s);$('tip').hidden=false;tipTime=t};
      function award(n,score){earned+=n;points+=score;byId('purse',store.coins+earned)}
      const port={w,audio,store,keys,tip,award,haptic,finish,get stage(){return level},get phase(){return phase},get elapsed(){return elapsed},get time(){return clock}};
      let clock=0;
      game=spec.create(port);
      function settings(){byId('audio',store.sound?'♪':'×');$('audio').ariaLabel=store.sound?'Mute':'Unmute';$('audio').setAttribute('aria-pressed',String(!store.sound))}
      function loadStage(n,play=false){
        level=n;earned=points=elapsed=0;keys.clear();phase='ready';paused=false;tipTime=0;
        $('tip').hidden=$('sheet').hidden=$('resume').hidden=true;$('ready').hidden=false;
        $('alt').hidden=store.cleared<3;$('alt').textContent='Endless · '+(store.endless-3);
        byId('stage',(level<=3?spec.unit+' '+level+' / 3':'Endless '+(level-3)));
        byId('purse',store.coins);byId('place',spec.stages[(level-1)%3]);
        byId('action',spec.action);$('action').hidden=false;
        game.reset();if(play)start();
      }
      function start(){
        if(mode==='edit'||phase!=='ready'||paused)return;
        audio.open();elapsed=0;phase='run';$('ready').hidden=true;game.start();haptic('light')
      }
      function renderShop(){
        ['levelA','levelB'].forEach((k,i)=>{
          const el=$(k),cost=(store[k]+1)*spec.cost;
          el.disabled=store.coins<cost||store[k]>=4;
          el.querySelector('strong').textContent=spec.upgrades[i]+' · '+(store[k]+1);
          el.querySelector('span').textContent=store[k]>=4?'Max level':spec.effects[i]+'   ·   '+cost+' '+spec.currency;
        });
        byId('purse',store.coins);byId('wallet',store.coins+' '+spec.currency)
      }
      function finish(won,why){
        if(phase!=='run')return;
        phase='result';keys.clear();byId('hint','');$('tip').hidden=$('action').hidden=true;
        const finale=won&&level===3;
        if(won){award(10+level*2,350*level);store.cleared=Math.max(store.cleared,level)}
        store.coins+=earned;store.best=Math.max(store.best,points);
        next=won?(finale?1:level+1):level;
        if(level<=3)store.stage=next;else store.endless=Math.max(store.endless,next);
        save();audio.chord(won);haptic(won?'medium':'heavy');
        if(points>0)try{Promise.resolve(window.lib?.addPlayerScoreToLeaderboard?.(points)).catch(()=>{})}catch{}
        byId('stamp',finale?spec.ending:won?spec.win:spec.loss);
        byId('reason',finale?spec.epilogue:why);
        byId('score',points+' pts   ·   Best '+store.best+'   ·   +'+earned+' '+spec.currency);
        byId('next',finale?'Replay campaign':!won?'Retry '+(level>3?'endless '+(level-3):spec.unit.toLowerCase()+' '+level):level>=4?'Next endless '+(next-3):'Next · '+spec.stages[next-1]);
        $('other').hidden=!finale&&level<=3;
        byId('other',finale?'Play endless':'Back to campaign');
        $('sheet').classList.toggle('victory',won);$('sheet').hidden=false;
        renderShop()
      }
      function togglePause(force){
        if(phase!=='run')return;
        paused=force===true||!paused;$('resume').hidden=!paused;keys.clear();game.up?.();last=0;
        if(paused)audio.mute();else audio.open()
      }
      for(let k of ['levelA','levelB'])on($(k),'click',()=>{
        let cost=(store[k]+1)*spec.cost;
        if(phase!=='result'||store[k]>=4||store.coins<cost)return;
        store.coins-=cost;store[k]++;renderShop();save();audio.note(740,.19,.075,0,1200)
      });
      on($('next'),'click',()=>{if(phase==='result')loadStage(next)});
      on($('other'),'click',()=>{if(phase==='result')loadStage(level===3?store.endless:store.stage)});
      on($('alt'),'click',()=>{if(phase==='ready'&&store.cleared>=3)loadStage(store.endless,true)});
      on($('pause'),'click',()=>togglePause());
      on($('resumePlay'),'click',()=>togglePause());
      on($('audio'),'click',()=>{store.sound=!store.sound;settings();save();if(!store.sound)audio.mute();else if(!paused){audio.open();audio.note(700)}});
      function act(){if(phase==='ready'){start();return}if(phase==='run'&&!paused)game.action()}
      on($('action'),'click',act);
      const canvas=$('view');
      const xy=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
      let pointer=null;
      on(canvas,'pointerdown',e=>{
        if(paused||phase==='result'||mode==='edit'||pointer!==null)return;
        e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(e.pointerId);start();game.down(...xy(e))
      });
      on(canvas,'pointermove',e=>{if(e.pointerId===pointer&&phase==='run'&&!paused)game.move(...xy(e))});
      const release=e=>{if(pointer!==e.pointerId)return;pointer=null;game.up?.()};
      for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(canvas,ev,release);
      on(window,'keydown',e=>{
        if(e.code==='Escape'&&!e.repeat){togglePause();return}
        if(paused||phase==='result'||mode==='edit'||!['KeyW','KeyA','KeyD','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))return;
        e.preventDefault();if(e.repeat)return;
        keys.add(e.code);if(e.code==='Space')act();else{start();game.key?.(e.code)}
      });
      on(window,'keyup',e=>keys.delete(e.code));
      on(document,'visibilitychange',()=>{if(document.hidden)togglePause(true);last=0});
      on(window,'blur',()=>{keys.clear();game.up?.();pointer=null});
      on(window,'pagehide',()=>{if(mode!=='edit'&&phase==='run')save()});
      loadStage(level);settings();
      if(mode==='edit'){
        $('ready').hidden=true;tip('Preview · adjust the difficulty',Infinity);
        window.lib?.showGameParameters?.({name:spec.title,params:{'Pace':{key:'pace',type:'slider',min:.8,max:1.15,step:.05,onChange:v=>{window.gameConfig.pace=Number(v)}}}});
      }
      const pace=clamp(Number(window.gameConfig?.pace)||1,.8,1.15);
      function tick(t){
        if(signal.aborted)return;const dt=last?clamp((t-last)*.001,0,.066):0;last=t;
        if(!paused&&!document.hidden){
          if(phase==='run'||phase==='ready'){
            clock+=dt;if(phase==='run'){elapsed+=dt*pace;game.tick(dt*pace);audio.music(dt)}
            if(tipTime>0&&(tipTime-=dt)<=0)$('tip').hidden=true;
            game.paint(dt);w.sparks(dt);w.draw(dt)
          }
        }
        id=requestAnimationFrame(tick)
      }
      tick(performance.now());
      window.islandStats=()=>({phase,level,paused,earned,points,elapsed,...w.stats(),...game.read()});
    };
  }
  window.Island={$,byId,world,clamp,rnd,tau,install};
})();
