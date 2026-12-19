(() => {
  'use strict';
  const {$,byId,clamp,rnd,tau,install}=window.Island;
  const {sin,cos,PI,abs}=Math;
  const LANE=1.97, ROW=3.95;
  const palettes=[
    ['#3dbb77','#67d980','#1c8a75','#ffd476','#9d5350','#a8efff'],
    ['#f8b93a','#ffd666','#bf5c28','#fff1bd','#a63748','#ffd5b0'],
    ['#8d79ff','#b0a0ff','#6051b7','#ffb765','#502858','#faacd7']
  ];
  install({
    night:false,title:'CAPY POST: Lava Express',unit:'Route',currency:'coins',cost:16,
    stages:['Mango Bay','Ember Falls','Lava Peak'],action:'Jump',win:'Mail delivered!',loss:'Parcel down!',
    ending:'Last delivery!',epilogue:'All three islands got their mail. Your courier earned the golden stamp. Replay the route or take an endless shift.',
    upgrades:['Mail magnet','Spring boots'],effects:['Wider reach','Higher jumps'],
    create(p){
      const {w,keys,audio,store,tip,haptic,award,finish}=p;
      const {part:m,at,shade,hoop,burst}=w;
      let x,lane,y,vy,hp,inv,scroll,travel,rows,speed,stage,end,mode,pal,hits,goal,mail,combo,glance,drag,flash,post,arrive;
      const setHP=()=>{$('health').innerHTML='<span>♥</span>'.repeat(Math.max(hp,0))};
      function reset(){
        stage=p.stage;pal=palettes[(stage-1)%3];x=lane=y=vy=scroll=travel=hits=mail=combo=inv=flash=arrive=0;
        drag=null;glance=0;post=[];hp=3;setHP();mode='route';goal=5+Math.min(stage,4);
        speed=6.98+Math.min(stage-1,6)*.61;end=Math.ceil((35+Math.min(stage,6)*4)*speed/ROW);rows=[];
        let good=0;
        for(let i=-7;i<end+62;i++){
          const boss=i>=end+3;
          const line=[0,0,0],change=rnd(i*7+stage);
          if((i>4&&i<end-1||boss)&&i%3===0){
            good+=good===-1?1:good===1?-1:change<.5?-1:1;
          }
          if(i>5&&i<end-2||boss)for(let j=-1;j<=1;j++){
            if(j!==good&&(boss||rnd(i*37+j*7+stage*57)<.44+.075*Math.min(stage,5)))line[j+1]=rnd(i*5+j)<.44?-1:1
          }
          // Each row has a safe lane. Mandatory jump rows are separated by several seconds.
          if(!boss&&i>10&&i<end-3&&i%(stage===1?17:13)===0){line.fill(1)}
          const letter=boss?(i-end-3)%3===1:i>0&&i<end-1&&line[good+1]===0;
          rows.push({i,good,line,letter,boss,passed:false});
        }
        byId('hint','Follow the letters');byId('objective','Mail · 0');byId('clock','0%');$('fill').style.transform='scaleX(0)';$('action').disabled=false
      }
      function start(){tip('Follow the letters · Jump red rails',2.55)}
      function jump(){
        if(y>.025||vy>0||arrive)return;
        vy=8.22+.39*store.levelB;y=.02;audio.note(298,.21,.07,0,712,'triangle');haptic('light')
      }
      const setLane=j=>{if(lane!==j)audio.note(277,.05,.025,0,367);lane=clamp(j,-1,1)};
      function key(k){if(k==='ArrowLeft'||k==='KeyA')setLane(lane-1);if(k==='ArrowRight'||k==='KeyD')setLane(lane+1);if(k==='ArrowUp'||k==='KeyW')jump()}
      function down(u,v){drag={u,v,t:p.elapsed,moved:false,jumped:false}}
      function move(u,v){if(!drag)return;const dx=u-drag.u;
        if(abs(dx)>.105){setLane(lane+Math.sign(dx));drag.u=u;drag.moved=true}
        if(v-drag.v<-.095&&!drag.jumped){jump();drag.jumped=drag.moved=true}
      }
      function up(){if(drag&&!drag.moved&&p.elapsed-drag.t<.255&&p.phase==='run')jump();drag=null}
      function damage(reason){
        if(inv>0||arrive)return;
        hp--;inv=1.75;combo=0;setHP();burst(x,.85,0,'#ff5039',12);audio.note(215,.28,.11,0,57,'sawtooth');haptic('heavy');
        if(!hp){finish(false,reason+'! Switch lanes early or jump just before the edge.');return}
        tip(reason+' · '+hp+(hp>1?' hearts':' heart'),1.12);vy=6.3;y=.08
      }
      function tick(dt){
        inv=Math.max(0,inv-dt);flash=Math.max(0,flash-dt);
        if(arrive){arrive+=dt;if(arrive>1.04)finish(true,mail+' letters banked. Your next ferry leaves when you’re ready.');return}
        x+=(lane*LANE-x)*(1-Math.exp(-14*dt));
        y+=vy*dt-10.8*dt*dt;vy-=21.6*dt;if(y<=0){vy=0;y=0}
        travel+=speed*dt;scroll=travel/ROW;
        if(mode==='route'&&scroll>=end){mode='guardian';tip('Catch gold mail to hit the guardian!',2.45);audio.chord();byId('hint','Gold mail fires automatically');}
        if(mode==='route'){
          const target=rows[Math.ceil(scroll)+7];
          if(target?.line.every(n=>n===1))byId('hint','Jump the red rail!');
          else if(rows[Math.floor(scroll)+9]?.line.every(n=>n===1))byId('hint','Get ready to jump!');
          else byId('hint',combo>=4?'Perfect streak ×'+combo:'Follow the letters')
        }
        for(let i=Math.max(0,Math.floor(scroll)+6);i<=Math.floor(scroll)+8;i++){
          const r=rows[i];if(!r||r.i<1)continue;
          const delta=r.i*ROW-travel;
          if(r.letter&&abs(delta)<1.14&&abs(r.good*LANE-x)<.93+.31*store.levelA){
            r.letter=false;combo++;mail++;award(r.boss?3:1,20+Math.min(combo,15)*3);burst(r.good*LANE,1,0,'#ffe261',6);
            audio.note(520*2**((combo%8)/12),.145,.06,0,800+25*(combo%8));if(combo%5===0)haptic('light');
            if(r.boss){post.push({x,t:0});hits++;flash=.24;audio.note(340,.25,.085,0,1300,'triangle')}
          }
          if(delta<=0&&!r.passed){
            r.passed=true;
            if(r.letter)combo=0;
            let a=r.line[clamp(Math.round(x/LANE)+1,0,2)];
            if(a===1&&y<.86)damage('Rail hit');else if(a===-1&&y<.3)damage('Lava splash');
            if(p.phase!=='run')return
          }
        }
        if(mode==='guardian'&&hits>=goal&&!arrive){
          arrive=.01;burst(0,2.5,-8,'#ffe75c',36,1.8);burst(0,2,-7,'#fc6151',32,1.6);audio.chord(true);tip('Special delivery!',1)
        }else if(mode==='guardian'&&scroll-end>Math.ceil(17*speed/ROW)){finish(false,'The ferry left. Stay under the golden envelopes to launch mail at the guardian.')}
        for(const letter of post)letter.t+=dt*2.8;
        if(post[0]?.t>1)post.shift();
        let f=mode==='guardian'?hits/goal:scroll/end;
        $('fill').style.transform='scaleX('+clamp(f,0,1)+')';
        byId('objective',mode==='guardian'?'Guardian · '+hits+'/'+goal:'Mail · '+mail);
        byId('clock',mode==='guardian'?Math.max(0,Math.ceil(17-(scroll-end)*ROW/speed))+'s':Math.floor(f*100)+'%');
      }
      function envelope(cx,cy,cz,a,scale,gold){
        const obj=at(cx,cy,cz,scale,a);
        obj('b',gold?'#ffac17':'#f3a969',0,0,0,1.07,.76,.17);
        obj('b',gold?'#ffeb38':'#fffcde',0,.03,.064,1.03,.72,.13);
        for(const s of [-1,1])obj('b',gold?'#d04c08':'#e25635',s*.24,.19,.151,.58,.05,.042,0,0,s*.56);
        obj('dot','#ed453b',0,.015,.16,.235,.05,.235,PI/2);
      }
      function capy(t){
        const idle=p.phase==='ready',leg=idle?0:sin(t*16),bob=idle?.037*sin(t*3):.085*abs(leg);
        glance+=((idle?.33:PI+(x-lane*LANE)*.16)-glance)*.15;
        if(idle)glance=.3+.14*sin(t*1.3);
        if(inv>0&&Math.floor(inv*10)%2)return;
        const c=at(x,y+bob,.28,idle?1.45:1.19,glance);
        const fur='#cc7637',ear='#743921',muzzle='#ffca79',dark='#351d25';
        c('s',fur,0,.74,-.12,1.27,1.26,1.55);
        c('b','#dd8d40',0,1.36,.31,1.22,.88,.94);
        c('s','#e69444',0,1.4,.36,1.56,1.24,1.32);
        c('s',muzzle,0,1.22,.94,1.06,.65,.57);
        for(const s of [-1,1]){
          c('s',ear,s*.59,1.91,.16,.34,.42,.24,0,0,-s*.24);
          c('s','#f9a77e',s*.61,1.96,.235,.21,.26,.13);
          c('s',dark,s*.415,1.52,.86,.145,.176,.122);
          c('s','#fff8d1',s*.415-.024,1.56,.918,.052);
          c('s','#7a4128',s*.13,1.32,1.21,.083,.062,.054);
          c('s','#f58a63',s*.535,1.33,.795,.23,.115,.089);
          c('s','#7b421d',s*.33,.225,.17+s*leg*.31,.42,.49,.52,s*leg*.74);
          c('s','#c17639',s*.54,.84,.07-s*leg*.25,.33,.57,.42,-s*leg*.59);
          c('b','#8a3328',s*.085,1.114,1.21,.199,.035,.043,0,0,s*.23);
        }
        c('s','#ff3b31',0,1.94,.35,1.3,.47,1.1);
        c('s','#ce2622',0,1.839,.87,1.28,.105,.62);
        c('dot','#ffdf42',0,2,.874,.23,.08,.23,PI/2);
        c('c','#e73220',0,1.062,-.15,1.39,.19,1.32);
        c('b','#ff4431',.45,1.1,-.93,.34,.108,.99,.2,.27,leg*.23);
        c('b','#254fa0',0,.91,-.796,1.16,.99,.58);
        c('b','#36aff5',0,.99,-.866,1.18,.68,.535);
        c('b','#fff0bc',0,1.02,-1.16,.65,.42,.064);
        for(const s of [-1,1])c('b','#dc3932',s*.15,1.095,-1.207,.36,.045,.03,0,0,-s*.56);
        c('b','#ffd43c',0,.735,-1.163,.26,.21,.067)
      }
      function volcano(t){
        const z=-12.5,bob=2.6+sin(t*3)*.23;
        const b=at(sin(t*.81)*1.45,bob+arrive*6,z,1.38,0);
        b('rock',flash?'#ffec75':'#613242',0,.27,0,3.98,3.45,3.3);
        b('c','#ff4e1e',0,1.51,0,2.63,.29,2.28);
        b('dot','#ffd425',0,1.7,0,2.24,.12,1.93);
        b('b','#341d3b',0,-.21,1.51,1.24,.52,.15);
        for(const s of [-1,1]){
          b('p','#ffbd41',1.6*s,1.21,0,.8,1.61,.9,0,0,-s*.39);
          b('s','#fffcad',.774*s,.6,1.38,.72,.67,.37);
          b('s','#501829',.736*s,.58,1.554,.29,.43,.16);
          b('b','#33142d',.786*s,.96,1.554,1.14,.228,.16,0,0,.36*s);
          b('p','#fffcdc',s*.367,-.173,1.63,.26,.4,.32,PI);
          b('rock','#80343c',s*2.24,.25+sin(t*3+s),.51,1.38,1.27,1.48)
        }
        for(let i=0;i<9;i++)b('star','#ffe563',sin(7*i+t),2+((t*2+i*.86)%3),sin(i),.12,.35,.14,t);
      }
      function paint(dt){
        const t=p.time,offset=travel%ROW,first=Math.floor(scroll);
        const isBoss=mode==='guardian';
        w.begin(x*.42,6.48+sin(t*.61)*.09,11.7,x*.29,1.2,isBoss?-5.6:-4.3);
        m('lit','#ff6030',0,-1.5,-12,110,.25,90);
        for(let i=0;i<32;i++){
          const z=8-((i*1.45-travel*.46+920)%45);
          for(const s of [-1,1])m('lit',i%3?'#ffad21':'#ffe657',s*(3.15+rnd(83+i)*10),-1.34,z,1.5+rnd(i)*3.5,.04,.29+sin(i+t)*.15,0,s*.19);
        }
        for(let i=-2;i<12;i++){
          const n=first+i,r=rows[n+7],z=-i*ROW+offset;if(!r)continue;
          for(let a=-1;a<=1;a++){
            const xx=a*LANE,ob=r.line[a+1];
            if(ob<0){m('lit','#ffe421',xx,-1.28,z,1.51,.07,3);continue}
            m('tile',pal[4],xx,-.75,z,1.92,1.22,ROW-.09);
            m('tile',pal[(n+a)&1],xx,-.12,z,1.946,.255,ROW-.05);
            for(let g=0;g<3;g++)m('b',pal[2],xx-.64+g*.54,.015,z+1.25-rnd(n+a+g)*2.5,.207,.02,.098,0,g*.28);
            if(a!==0)m('b',pal[3],xx+a*.863,.037,z,.129,.096,3.7);
            if(ob){
              shade(xx,.049,z,1.72,.53);
              m('b','#ac362e',xx,.351,z,1.73,.7,.53);
              m('b','#f53627',xx,.678,z,1.8,.44,.635);
              for(let j=-1;j<=1;j++)m('b','#fff4cd',xx+j*.56,.67,z+.325,.23,.411,.06,0,0,-.42)
            }
          }
          if(r.letter&&z<2.4){
            shade(r.good*LANE,.035,z,.94,.45);
            envelope(r.good*LANE,1.09+sin(t*3+n)*.15,z,sin(n+t*3)*.44,r.boss?1.24:.98,r.boss);
            if(r.boss)hoop(r.good*LANE,.11,z,1.61,'#ffdf36')
          }
          if(n%2===0)for(const s of [-1,1]){
            let j=n+s*.7,k=4.42+2.5*rnd(j);
            const obj=at(s*k,-.17,z,1+1.15*rnd(j-7),j);
            obj('rock',pal[4],0,-.63,0,2.54,1.97,2.66);
            obj('c',pal[2],0,.022,0,1.87,.27,1.82);
            obj('c','#b15635',0,1.135,0,.31,2.42,.32,0,0,s*.135);
            for(let a=0;a<6;a++){const rot=a*tau/6;obj('s',a%2?'#159879':'#6fdb4e',sin(rot)*.65-s*.29,2.26+sin(j+a+t)*.11,cos(rot)*.65,.648,.38,1.92,.265,rot)}
            obj('s','#ffb327',-.28,2.07,.29,.47);obj('s','#ff7325',.03,2.01,-.34,.38)
          }
        }
        for(let i=0;i<12;i++){
          const v=i*9.5,tall=5+rnd(i)*11,xx=(i%2?1:-1)*(8+rnd(i+9)*20);
          m('p',pal[4],xx,tall*.5-1.05,-33+rnd(v)*16,9,tall,8);
          m('p',pal[2],xx,tall*.86-.9,-33+rnd(v)*16,2.91,tall*.32,2.7);
          for(let j=-1;j<=1;j++)m('s','#fff8de',xx+j*2,7.25+rnd(321+i)*4+(1-abs(j)),-35+3*sin(i),5,2.6,4)
        }
        for(let i=0;i<34;i++)m('star','#ffed6d',(i%2?1:-1)*(3.4+rnd(i+141)*4),(i*13.9+t*1.65)%4.9-1.3,5-rnd(i*27.2)*26,.081,.23,.086,0,0,sin(i)*.3);
        if(isBoss){volcano(t);for(const l of post)envelope(l.x*(1-l.t),1+2*l.t+sin(l.t*PI)*2.3,-12*l.t,4*l.t,1.4,true)}
        shade(x,.054,.21,2.01-y*.26,1.62-y*.21);capy(t);
      }
      return {reset,start,tick,paint,action:jump,key,down,move,up,read:()=>({mode,x,lane,y,hp,hits,goal,mail,scroll,end,speed,upcoming:rows.slice(Math.floor(scroll)+8,Math.floor(scroll)+11).map(r=>[r.good,r.line,r.letter,r.i-scroll])})}
    }
  })
})();
