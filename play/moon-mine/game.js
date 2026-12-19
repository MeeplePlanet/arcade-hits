(() => {
  'use strict';
  const {$,byId,clamp,rnd,tau,install}=window.Island;
  const {sin,cos,PI,hypot,atan2,abs}=Math;
  const worlds=[
    ['#7964bd','#6955b1','#413778','#5c4a94','#8df6ff','#22c8e2','#127eaf','#fff9c7','#ffa3c9'],
    ['#b06095','#ad5d88','#662c67','#743678','#ffdf93','#ffab53','#dd345a','#ffefa5','#89f8ff'],
    ['#397e98','#347798','#17345d','#2c507f','#f7c4ff','#ef73f4','#9d54ea','#ffbf70','#95e6ff']
  ];
  install({
    night:true,title:'MOON MINE: Bunny Crew',unit:'Moon',currency:'shards',cost:19,
    stages:['Plum Orbit','Honey Sky','Opal Sea'],action:'Pulse',win:'Orbit saved!',loss:'Out of orbit!',
    ending:'Crew reunited!',epilogue:'You brought the last bunny home. The three moons shine again. Explore a new endless belt or replay your rescue.',
    upgrades:['Drill power','Beam reach'],effects:['Faster mining','Longer range'],
    create(p){
      const {w,store,audio,award,tip,keys,haptic,finish}=p;
      const {at,part:m,shade,hoop,burst}=w;
      let x,z,vx,vz,dir,drag,stage,pal,mode,quota,rocks,crew,hp,inv,charge,cooldown,mined,meteors,meteorWait,boss,shield,remaining,shot,exit,lock,hitFlash,elapsed,bump;
      const health=()=>{$('health').innerHTML='<span>♥</span>'.repeat(Math.max(0,hp))};
      const radius=()=>2.36+.34*store.levelB;
      const slots=[[-2.55,2.85],[2.6,2.18],[.1,-.78],[-2.86,-2.64],[2.67,-3.6],[-1.31,-5.33],[1.33,4.63],[-.57,1.95],[2.96,-.66],[-2.45,.01],[.55,-3.39],[-1.71,4.75],[2.48,-5.4]];
      function ore(i){
        const point=slots[i%slots.length],hard=(i+stage)%4===0;
        const r={x:point[0],z:point[1],n:i,hard,max:hard?1.75:1,hp:hard?1.75:1,respawn:0,blink:0};
        return r
      }
      function reset(){
        x=0;z=1.32;vx=vz=dir=inv=cooldown=mined=charge=exit=hitFlash=elapsed=bump=0;
        drag=null;crew=[];meteors=[];stage=p.stage;pal=worlds[(stage-1)%3];
        mode='mine';hp=4;health();quota=19+Math.min(stage-1,6)*5;remaining=55+Math.min(stage,6)*5;meteorWait=3.4;shield=0;
        shot=null;lock=null;boss=null;rocks=slots.map((_,i)=>ore(i));rocks[7].respawn=4;
        byId('hint','Mine 4 to hatch a bunny');byId('clock',Math.ceil(remaining)+'s');byId('objective','Crystals · 0 / '+quota);
        $('fill').style.transform='scaleX(0)';byId('action','Pulse');$('action').disabled=false
      }
      function start(){tip('Drill nearby crystals · Dodge red rings',2.8)}
      function down(u,v){drag={u,v,dx:0,dz:0}}
      function move(u,v){
        if(!drag)return;
        let dx=(u-drag.u)*8,dz=(v-drag.v)*12.8;
        const magnitude=hypot(dx,dz);
        if(magnitude>1){dx/=magnitude;dz/=magnitude;drag.u=u-dx/8;drag.v=v-dz/12.8}
        drag.dx=dx;drag.dz=dz
      }
      function up(){drag=null}
      function hatch(){
        crew.push({x:x+.26,z:z+.38});burst(x,.65,z,'#ffdffb',19);
        tip('New bunny!   Crew ×'+(1+crew.length),1.45);audio.chord(true);haptic('medium')
      }
      function mine(r,dmg){
        if(r.respawn>0||mined>=quota)return;
        r.hp-=dmg;r.blink=.11;
        if(r.hp>0)return;
        mined++;award(r.hard?5:3,r.hard?165:95);haptic('light');
        burst(r.x,.8,r.z,pal[4],14);burst(r.x,.6,r.z,pal[7],8);
        audio.note(687,.14,.065,0,990);audio.note(960,.15,.052,.085,1360);
        r.respawn=7.6;
        if(mined%4===0&&crew.length<4)hatch()
      }
      function strike(n){
        if(!boss||boss.hp<=0)return;boss.hp=Math.max(0,boss.hp-n);hitFlash=.12;burst(boss.x,1.1,boss.z,pal[4],2);
        if(!boss.hp){
          burst(boss.x,1.3,boss.z,'#ffda54',44,1.6);exit=.01;
          tip('Shell cracked!',1.05);audio.chord();award(12,550)
        }
      }
      function action(){
        if(cooldown>0||exit)return;
        cooldown=5.5;shield=1.06;charge=.7;audio.note(200,.25,.062,0,980,'triangle');haptic('medium');
        meteors=meteors.filter(b=>hypot(x-b.x,z-b.z)>3.5);
        if(boss){if(hypot(x-boss.x,z-boss.z)<radius()+1.12)strike(5+store.levelA)}
        else for(const r of rocks)if(!r.respawn&&hypot(x-r.x,z-r.z)<3.13)mine(r,.86+store.levelA*.08)
      }
      function hurt(){
        if(inv>0||shield>0||exit)return;
        hp--;inv=1.65;health();audio.note(222,.32,.086,0,58,'triangle');burst(x,1,z,'#ff698a',19);
        haptic('heavy');tip('Move out of the red ring!',1.19);
        if(hp<=0)finish(false,'Dodge the falling stars. A pulse clears nearby impact rings and gives you a short shield.')
      }
      function guardian(){
        mode='guardian';remaining=18;meteors.length=0;
        const life=100+Math.min(stage-1,6)*24;boss={x:0,z:-1,hp:life,max:life};
        meteorWait=1.61;audio.chord(true);haptic('heavy');tip('Stay close to drill the guardian',1.85)
      }
      function closest(){
        let nearest=null,d=Infinity;
        for(const r of rocks){
          if(r.respawn>0)continue;
          const len=hypot(x-r.x,z-r.z);
          if(len<d){nearest=r;d=len}
        }
        return nearest
      }
      function tick(dt){
        if(exit){exit+=dt;if(exit>1)finish(true,mined+' crystals mined. Your bunnies have opened a passage to the next moon.');return}
        elapsed+=dt;remaining-=dt;
        if(remaining<=0){finish(false,boss?'Get closer to the shell so the whole crew can drill.':'Look for nearby crystal clusters and use Pulse to mine several at once.');return}
        for(const r of rocks){
          r.blink=Math.max(0,r.blink-dt);
          if(r.respawn>0){r.respawn=Math.max(0,r.respawn-dt);if(!r.respawn){r.hp=r.max}}
        }
        inv=Math.max(0,inv-dt);shield=Math.max(0,shield-dt);cooldown=Math.max(0,cooldown-dt);charge=Math.max(0,charge-dt);hitFlash=Math.max(0,hitFlash-dt);
        const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
        let dx=pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA')+(drag?.dx||0),dz=pressed('ArrowDown','KeyS')-pressed('ArrowUp','KeyW')+(drag?.dz||0);
        let len=Math.max(1,hypot(dx,dz));vx+=(dx/len*4.33-vx)*(1-Math.exp(-16*dt));vz+=(dz/len*4.33-vz)*(1-Math.exp(-16*dt));
        x=clamp(x+dt*vx,-3.46,3.46);z=clamp(z+dt*vz,-5.77,5.04);
        for(let i=0;i<crew.length;i++){
          const b=crew[i],ang=i*tau/crew.length+elapsed*1.5;
          b.x+=((x+sin(ang)*1.02)-b.x)*(1-Math.exp(-6*dt));b.z+=((z+cos(ang)*1.02)-b.z)*(1-Math.exp(-6*dt))
        }
        if(!boss&&mined>=quota)guardian();
        if(boss){boss.x=2.55*sin(elapsed*(.76+Math.min(4,stage)*.077));boss.z=-1.16+2.77*cos(elapsed*.88+stage*.39)}
        const target=boss||closest(),lenTo=target?hypot(x-target.x,z-target.z):1000;
        lock=lenTo<radius()+(boss ? 1 : 0)?target:null;
        if(lock&&lenTo>1.03)dir=atan2(lock.x-x,lock.z-z);
        else if(hypot(vx,vz)>.41)dir=atan2(vx,vz);
        bump-=dt;
        if(lock&&bump<=0){
          bump=.235;
          const power=(1+.15*store.levelA)*(1+crew.length*.215);
          if(boss)strike(1.31*power);else mine(lock,.153*power);
          audio.note(boss?170:273,.07,.025,0,boss?90:530,'triangle');
          if(!boss&&lock.respawn)lock=null
        }
        meteorWait-=dt;
        if(meteorWait<=0&&!exit){
          meteorWait=boss?1.68:Math.max(1.88,3.13-stage*.25);
          const width=boss?1.4:1.17,warning=boss?1.21:1.48;
          meteors.push({x,z,t:warning,max:warning,r:width});
          if((stage>1||boss)&&Math.abs(vx)+Math.abs(vz)>.25)meteors.push({x:clamp(x+(vx>0?1:-1)*2.35,-3.26,3.26),z:clamp(z+vz*.71,-5,5),t:warning+.27,max:warning+.27,r:width});
          audio.note(442,.21,.045,0,281)
        }
        for(let i=meteors.length-1;i>=0;i--){
          const a=meteors[i];a.t-=dt;
          if(a.t<0){burst(a.x,.21,a.z,'#ff8257',13);meteors.splice(i,1);if(hypot(x-a.x,z-a.z)<a.r)hurt()}
        }
        const f=boss?1-boss.hp/boss.max:mined/quota;
        $('fill').style.transform='scaleX('+clamp(f,0,1)+')';
        byId('objective',boss?'Shell · '+Math.ceil(100*boss.hp/boss.max)+'%':'Crystals · '+Math.min(quota,mined)+' / '+quota);
        byId('clock',Math.ceil(remaining)+'s');
        byId('hint',boss?(lock?'Drilling · Crew ×'+(crew.length+1):'Get closer to the guardian'):crew.length<4?'Hatch in '+(4-mined%4)+' · Crew ×'+(1+crew.length):'Full crew · ×5');
        byId('action',cooldown>0?cooldown.toFixed(1)+'s':'Pulse');$('action').disabled=cooldown>0
      }
      function bunny(a,b,size,turn,t,mini=false){
        const speed=clamp(hypot(vx,vz)*.26,0,1),hop=.06+.041*sin(t*3)+speed*Math.abs(sin(t*8))*.22;
        const obj=at(a,hop+(mini?.19:0),b,size,turn);
        const white='#fff6ed',fur=mini?'#ffe4a5':white,ink='#241849',pink='#ff77ac',suit=mini?'#f39442':'#21cdcd';
        shade(a,.037,b,1.44*size,1.28*size);
        for(const s of [-1,1]){
          obj('s',fur,.276*s,1.95,.022,.36,1.06,.367,.08,0,-s*.21+.09*sin(t*2.4));
          obj('s',pink,.276*s,1.96,.125,.208,.78,.202,.08,0,-s*.21+.09*sin(t*2.4));
          obj('s',fur,.247*s,.175,.15+s*.23*speed*sin(t*8),.422,.35,.59);
          obj('s',suit,.436*s,.74,.088,.29,.53,.325,-.24,0,s*.36);
          obj('s',fur,.53*s,.55,.18,.31,.28,.32)
        }
        obj('s',suit,0,.682,0,.99,1.09,.86);
        obj('b','#173971',0,.73,-.427,.784,.81,.368);obj('b','#76f7fb',0,.73,-.586,.54,.48,.144);
        obj('c','#393075',0,.98,0,1.2,.147,1.12);
        obj('s',fur,0,1.409,.046,1.56,1.237,1.32);
        obj('s',ink,0,1.38,.48,1.307,.86,.67);
        for(const s of [-1,1]){
          obj('s','#b7ffff',s*.25,1.444,.789,.11,.23,.069);
          obj('s',pink,.417*s,1.277,.719,.168,.093,.066);
          obj('s','#4edcdf',.741*s,1.389,.08,.27,.536,.51)
        }
        obj('s','#fca533',0,1.936,.488,.39,.36,.285);obj('s','#fff9c8',0,1.96,.584,.256,.247,.17);
        obj('s','#fff6ed',0,.648,-.71,.419);
        if(!mini){
          obj('c','#ffb12c',.634,.701,.521,.327,.55,.327,PI/2);
          obj('p','#dadffb',.634,.701,1.061,.453,.63,.454,PI/2,0,t*7);
          obj('dot','#fff594',.634,.707,.68,.429,.091,.43,PI/2)
        }
      }
      function paint(dt){
        const t=p.time,idle=p.phase==='ready',tx=x*.65,tz=z*.69;
        w.begin(tx,11.85,tz+11.13,tx,.02,tz-.78);
        m('c','#322258',0,-1.22,.06,14.92,1.866,19.85);
        m('c',pal[2],0,-.573,.06,13.19,.83,18.63);
        for(let j=-4;j<=4;j++)for(let i=-3;i<=3;i++){
          if((abs(j)===4&&abs(i)>1)||(abs(j)===3&&abs(i)>2))continue;
          const a=i*1.69,b=j*1.743;
          m('tile',pal[(i+j)&1],a,-.28,b,1.676,.572,1.73);
          if(rnd(i*8+j)>.35){
            m('c',pal[3],a+.32,.014,b-.31,.52,.023,.379);
            m('c',pal[3],a-.21,.014,b-.064,.185,.023,.133)
          }
        }
        for(let i=0;i<26;i++){
          const ang=tau*i/26,a=sin(ang)*4.99,b=cos(ang)*6.9;
          m('rock',pal[2],a,.11,b,.84,.64+rnd(i)*1.12,.92,0,i*.38);
          m('star',i%2?pal[4]:pal[7],a,.513+rnd(i)*.52,b,.172,.302,.172)
        }
        for(let i=0;i<36;i++){
          const a=(i%2?1:-1)*(5.42+rnd(i)*11),b=-16+rnd(i+11)*23,r=.14+rnd(i*3)*1.12;
          m('rock',pal[i%4],a,sin(t*.32+i)*.65-1.35,b,r,r,r,t*.11+i,0,t*.16+i);
          m('star',i%2?pal[8]:'#ffe6e9',a+.23,1.26+sin(t+i)*.3,b-.68,.13,.25,.13)
        }
        for(let i=0;i<42;i++)m('star','#fefadd',rnd(i*3.69)*28-14,-1.3+rnd(550+i)*6,-15-rnd(i)*4,.09,.18,.09,t+i);
        m('s','#ffb198',-3.6,1.18,-11.08,4.08);
        m('ring','#ffe5a1',-3.6,1.15,-11.08,6.24,6.24,6.24,1.23,0,.33);
        for(const r of rocks){
          if(r.respawn>0||boss)continue;
          const k=(r.hard?1.12:.865)*(.51+.49*r.hp/r.max);
          const gem=at(r.x,.036,r.z,k,r.n*.64);
          shade(r.x,.031,r.z,1.51*k,.98*k);
          gem('rock',pal[2],0,.16,0,1.39,.61,1.19);
          for(let s=-1;s<=1;s++){
            let ht=s===0?1.47:.94;
            gem('g',r.blink>0?'#fffadc':r.hard?pal[7]:s===0?pal[4]:pal[5],s*.29,ht*.543,abs(s)*.16,.64,ht,.63,.164*s,s*.3,-s*.394);
            gem('star',r.hard?'#fff4b5':'#efffff',s*.407,ht*.921+.04*sin(t*4+s),.065,.098,.205,.091)
          }
          if(lock===r)hoop(r.x,.063,r.z,1.54,pal[7])
        }
        if(boss){
          const b=at(boss.x,1.14+sin(t*3)*.2+exit*9,boss.z,1.3,sin(t*2)*.29);
          shade(boss.x,.041,boss.z,2.51,1.87);
          b('rock',hitFlash?'#f7b5dd':'#fa678a',0,.14,0,2.27,1.96,2.17);
          b('s','#3c1d57',0,.259,.766,1.96,.86,1.095);
          for(let s of [-1,1]){
            b('b','#ffed75',.41*s,.37,1.298,.508,.155,.148,.16,0,s*.38);
            b('rock',pal[8],s*1.171,.12+sin(t*4+s)*.24,0,.732,.87,.788,t*.86);
            b('p','#ffc259',.655*s,1.09,.09,.616,.943,.711,0,0,-s*.56);
          }
          b('g','#fffa90',0,1.016,.429,.45,.858,.5,t*.18,t);
          b('ring','#ffb4de',0,.19,0,2.602,2.602,2.602,PI/2+.14*sin(t),.4*t);
        }
        for(const r of meteors){
          const f=r.t/r.max;
          hoop(r.x,.14,r.z,r.r*2,'#ff394d');hoop(r.x,.146,r.z,r.r*2*(1-f),'#ffb185');
          m('star','#ff522e',r.x,.58+5.66*f,r.z,.62,.936,.66,t*5,0,t*3);
          m('p','#ffbe44',r.x,1.34+5.66*f,r.z,.55,1.667,.55)
        }
        if(lock&&!exit){
          const dx=lock.x-x,dz=lock.z-z,len=hypot(dx,dz);
          m('lit',pal[7],x+dx*.5,.8,z+dz*.5,.107,.12,len,0,atan2(dx,dz));
          for(const pet of crew){
            const f=(t*3+pet.x*.12)%1;
            m('star','#b3ffff',pet.x+(lock.x-pet.x)*f,.76,pet.z+(lock.z-pet.z)*f,.218)
          }
        }
        if(charge>0)hoop(x,.155,z,6.44*(1-charge/.7),'#fff9ce');
        if(shield>0)hoop(x,.235,z,2.41,'#5ffaff');
        if(!inv||Math.floor(inv*9)%2===0)bunny(x,z,idle?1.86:1.02,idle?sin(t*1.6)*.16-.19:dir,t);
        if(idle){bunny(-1.51,z+1.03,.74,.32,t+.35,true);bunny(1.53,z+.71,.65,-.44,t+1.41,true)}
        else for(const b of crew)bunny(b.x,b.z,.563,dir,t+b.x,true);
      }
      function read(){const target=boss||closest();return {mode,x,z,hp,mined,crew:crew.length,quota,remaining,cooldown,boss:boss?.hp,targetX:target?.x??0,targetZ:target?.z??0}}
      return {start,reset,down,move,up,tick,action,paint,read}
    }
  })
})();
