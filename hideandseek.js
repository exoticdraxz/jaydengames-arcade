/* GMOD HIDE & SEEK 3D — Classic Hide & Seek + Prop Hunt */
(()=>{'use strict';
const KEY='jg.hideandseek.stats.v1', CASH='jg.hideandseek.cash.v1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{roundsWon:0,hidersCaught:0,bestSurvivalTime:0}}catch(e){return{roundsWon:0,hidersCaught:0,bestSurvivalTime:0}}};
const write=d=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}};
const MAP={construct:[0x75b8e8,0xc8d8e7],mall:[0xa9b5c1,0xe2e8ef],lab:[0x6c83a0,0xb8c7d8],sewer:[0x597d83,0x9bb5ad]};
const PROPS=[['Cardboard Box','📦',0xb78a52],['Rubber Duck','🦆',0xffd83d],['Sneaker Box','👟',0x5b87d9],['Shopping Cart','🛒',0xb8c5d4],['Grimace Cup','🥤',0x8e56bd],['Skibidi Toilet','🚽',0xe7efff]];
function loadThree(src){if(window.THREE)return Promise.resolve(window.THREE);return new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL('three.min.js',src||location.href).href;s.onload=()=>window.THREE?ok(window.THREE):no(Error('Three.js missing'));s.onerror=()=>no(Error('Three.js failed'));document.head.append(s)})}
function mount(area){
 let G=null,raf=0,dead=false;const stats=read();
 area.innerHTML=`<section class="hs-root"><div class="hs-lobby">
 <div class="hs-brand">🕵️ <div><b>GMOD HIDE & SEEK 3D</b><small>JAYDENGAMES · PARTY MODE</small></div></div>
 <p class="hs-intro">Choose your mode and set up your bot lobby.</p>
 <div class="hs-modes"><button class="hs-mode on" data-mode="classic"><b>CLASSIC HIDE & SEEK</b><small>Blocky players · parkour · stunstick</small></button><button class="hs-mode" data-mode="prop"><b>PROP HUNT</b><small>Disguise as objects · freeze · blend in</small></button></div>
 <div class="hs-settings">
 <label>YOUR ROLE<select data-role><option value="random">Random</option><option value="hider">Hider</option><option value="seeker">Seeker</option></select></label>
 <label>MAP<select data-map><option value="construct">gm_construct_mini</option><option value="mall">Resell Tycoon Mega-Mall</option><option value="lab">Grimace Shake Lab</option><option value="sewer">Skibidi Bathroom & Sewer Maze</option></select></label>
 <label>AI DIFFICULTY<select data-diff><option value="easy">Clueless Goofball · Easy</option><option value="medium" selected>Average Gamer · Medium</option><option value="hard">Sweaty Tryhard · Hard</option></select></label>
 <label>AI Hiders <output data-hiderout>5</output><input data-hiders type="range" min="1" max="10" value="5"></label>
 <label>AI Seekers <output data-seekerout>2</output><input data-seekers type="range" min="1" max="6" value="2"></label>
 <label>AI MOVE SPEED<select data-speed><option value=".5">0.5×</option><option value="1" selected>1.0×</option><option value="1.5">1.5×</option><option value="2">2.0×</option></select></label>
 <label>PARKOUR SKILL<select data-parkour><option>Low</option><option selected>Normal</option><option>Pro</option></select></label>
 <label>VISION / HEARING<select data-senses><option>Low</option><option selected>Normal</option><option>Eagle-Eye</option></select></label>
 <label>AI TAUNTS<select data-taunt><option>Never</option><option selected>Normal 15s</option><option>Spammy Meme Mode</option></select></label>
 <label>HIDE TIMER<select data-hide><option>15</option><option selected>30</option><option>45</option></select></label>
 <label>HUNT TIMER<select data-hunt><option>90</option><option selected>120</option><option>180</option></select></label>
 <label class="hs-check"><input data-infection type="checkbox"> Infection Mode</label></div>
 <div class="hs-stats"><span>🏆 Rounds Won<b data-stat="roundsWon">0</b></span><span>🎯 Hiders Caught<b data-stat="hidersCaught">0</b></span><span>⏱ Best Survival<b data-stat="bestSurvivalTime">0s</b></span></div>
 <button class="hs-start" data-start>START MATCH ▶</button><small class="hs-hint">WASD move · Mouse drag look · Space jump · Ctrl crouch · Shift sprint · E prop · F freeze · T taunt · Q gadget · Click tag · Right-click physgun</small>
 </div>
 <div class="hs-game" hidden><div class="hs-top"><b data-status>HIDE!</b><span data-clock>00:30</span><span data-team>TEAM</span><button data-back>LOBBY</button></div>
 <div class="hs-stage"><canvas class="hs-canvas" aria-label="GMOD Hide and Seek 3D game"></canvas><div class="hs-cross">＋</div><div class="hs-toast" data-toast></div><div class="hs-speech" data-speech></div>
 <div class="hs-touch"><div class="hs-pad"><button data-key="w">▲</button><div><button data-key="a">◀</button><button data-key="s">▼</button><button data-key="d">▶</button></div></div><div class="hs-actions"><button data-action="jump">JUMP</button><button data-action="crouch">CROUCH</button><button data-action="tag">TAG</button><button data-action="prop">PROP</button><button data-action="taunt">TAUNT</button><button data-action="gadget">GADGET</button></div></div></div>
 <div class="hs-bottom"><span data-objective>Find a hiding spot!</span><span data-count>Hiders: 0</span><button data-resume>RESUME LOOK</button></div></div></section>`;
 const $=s=>area.querySelector(s);let mode='classic';const paint=()=>{const d=read();$('[data-stat="roundsWon"]').textContent=d.roundsWon;$('[data-stat="hidersCaught"]').textContent=d.hidersCaught;$('[data-stat="bestSurvivalTime"]').textContent=Math.floor(d.bestSurvivalTime)+'s'};paint();
 area.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;area.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('on',x===b))});
 ['hiders','seekers'].forEach(k=>$('[data-'+k+']').oninput=e=>$('[data-'+k+'out]').textContent=e.target.value);
 $('[data-start]').onclick=()=>{const c={mode,role:$('[data-role]').value,map:$('[data-map]').value,diff:$('[data-diff]').value,hiders:+$('[data-hiders]').value,seekers:+$('[data-seekers]').value,speed:+$('[data-speed]').value,parkour:$('[data-parkour]').value,senses:$('[data-senses]').value,taunt:$('[data-taunt]').value,hide:+$('[data-hide]').value,hunt:+$('[data-hunt]').value,infection:$('[data-infection]').checked};loadThree().then(T=>{if(!dead)start(T,c)}).catch(e=>{$('[data-toast]').textContent='3D engine unavailable. Check three.min.js.';console.error(e)})};
 $('[data-back]').onclick=()=>{if(G){dispose();G=null;lobby.hidden=false;game.hidden=true;document.exitPointerLock?.()}};
 $('[data-resume]').onclick=()=>G?.canvas?.requestPointerLock?.();
 area.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();if(G)G.keys[k]=true};['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>{if(G)G.keys[k]=false}))});
 area.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{if(!G)return;({jump:()=>G.jump=true,crouch:()=>G.keys.control=!G.keys.control,tag:()=>attack(),prop:()=>morph(),taunt:()=>taunt(),gadget:()=>gadget()})[b.dataset.action]?.()});
 function toast(s){if(!G)return;const el=$('[data-toast]');el.textContent=s;el.classList.add('show');clearTimeout(G.toastTimer);G.toastTimer=setTimeout(()=>el.classList.remove('show'),1900)}
 function sound(freq=440,type='sine'){try{const C=window.AudioContext||window.webkitAudioContext;G.audio=G.audio||new C();const o=G.audio.createOscillator(),v=G.audio.createGain();o.type=type;o.frequency.value=freq;v.gain.value=.05;o.connect(v);v.connect(G.audio.destination);o.start();v.gain.exponentialRampToValueAtTime(.001,G.audio.currentTime+.16);o.stop(G.audio.currentTime+.16)}catch(e){}}
 function start(T,c){
  const lobby=$('.hs-lobby'),game=$('.hs-game'),canvas=$('.hs-canvas');lobby.hidden=true;game.hidden=false;
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color(0x87ceeb);scene.fog=new T.Fog(0x87ceeb,72,145);
  const camera=new T.PerspectiveCamera(72,1,.1,160);scene.add(camera);scene.add(new T.HemisphereLight(0xeaf7ff,0x647b55,2.1));const light=new T.DirectionalLight(0xfff2d5,2.15);light.position.set(-24,38,16);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-42;light.shadow.camera.right=42;light.shadow.camera.top=42;light.shadow.camera.bottom=-42;scene.add(light);
  const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.9}),geo=new T.BoxGeometry(1,1,1),m={floor:mat(c.map==='construct'?0x74a84b:MAP[c.map][0]),wall:mat(c.map==='construct'?0xc8cdd1:MAP[c.map][1]),cyan:mat(0x35e7ff),dark:mat(0x35404a),skin:mat(0xf0bd91),hider:mat(0x3c9cff),seeker:mat(0xe45c66),purple:mat(0x8653b5),yellow:mat(0xffd447),white:mat(0xe8efff),brick:mat(0x9b5945),wood:mat(0x9b693d),metal:mat(0x53748d)};
  G={T,c,renderer,scene,camera,canvas,lobby,game,keys:{},bots:[],hiders:[],seekers:[],props:[],movables:[],platforms:[],running:true,phase:'hide',time:c.hide,player:null,camYaw:0,camPitch:-.12,last:performance.now(),started:performance.now(),tagCooldown:0,finished:false,toastTimer:0,botTauntTimer:c.taunt==='Spammy Meme Mode'?4:15,heartbeatCooldown:0,padPrev:{}};
  const stunstick=new T.Group(),stickRod=new T.Mesh(new T.CylinderGeometry(.035,.035,.82,6),m.cyan),stickGrip=new T.Mesh(new T.CylinderGeometry(.06,.06,.2,6),m.dark);stickRod.position.y=-.42;stickRod.position.x=.48;stickRod.position.z=-.78;stickGrip.position.set(.48,-.82,-.78);stunstick.add(stickRod,stickGrip);camera.add(stunstick);G.stunstick=stunstick;stunstick.visible=G.role==='seeker';
  function cube(x,y,z,w,h,d,material,move=false){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o);if(move){G.movables.push(o);G.platforms.push(o)}return o}
  const floor=new T.Mesh(new T.PlaneGeometry(90,90),m.floor);floor.rotation.x=-Math.PI/2;floor.position.y=-.08;floor.receiveShadow=true;scene.add(floor);const plaza=new T.Mesh(new T.PlaneGeometry(24,90),mat(0xb9c0c5));plaza.rotation.x=-Math.PI/2;plaza.position.set(-29.8,-.065,0);scene.add(plaza);const sky=new T.Mesh(new T.SphereGeometry(130,24,12),new T.MeshBasicMaterial({color:0x87ceeb,side:T.BackSide}));scene.add(sky);
  cube(0,2,-24,48,4,1,m.wall);cube(0,2,24,48,4,1,m.wall);cube(-24,2,0,1,4,48,m.wall);cube(24,2,0,1,4,48,m.wall);
  for(let i=-2;i<=2;i++){cube(i*7,1.5,-9,4,3,1,m.brick);cube(i*7,1.5,9,4,3,1,m.brick)}
  for(let i=0;i<15;i++){let x=rand(-18,18),z=rand(-18,18);if(Math.abs(x)<4&&Math.abs(z)<4)continue;let h=rand(1.2,3.5);cube(x,h/2,z,rand(1.4,3.2),h,rand(1.4,3),i%3?m.wall:m.metal,true)}
  for(let i=0;i<8;i++){const x=-18+i*5,z=i%2?15:-15;cube(x,3.5,z,4,.25,.25,m.cyan);cube(x,2.1,z,1.2,2.2,1.2,m.dark)}
  PROPS.forEach((p,i)=>{const x=-17+(i%3)*17,z=-14+Math.floor(i/3)*27,o=new T.Mesh(new T.CylinderGeometry(.65,.8,1.5,8),mat(p[2]));o.position.set(x,.75,z);o.userData.prop=p;scene.add(o);G.props.push(o)});
  if(c.map==='mall')for(let i=0;i<4;i++)cube(-15+i*10,1.5,0,2.8,3,2.8,m.white,true);
  if(c.map==='lab')for(let i=0;i<5;i++){const o=new T.Mesh(new T.CylinderGeometry(1,1,2.5,10),m.purple);o.position.set(-15+i*7,1.25,-12);scene.add(o)}
  if(c.map==='sewer')for(let i=0;i<6;i++)cube(-18+i*7,2,0,1,4,25,m.dark);
  function actor(name,team,player=false){const g=new T.Group(),body=new T.Mesh(geo,team==='seeker'?m.seeker:m.hider),head=new T.Mesh(geo,m.skin),legs=new T.Group(),arms=new T.Group(),limbMat=mat(0x283342);body.scale.set(.72,1,.42);body.position.y=1.15;head.scale.set(.46,.46,.46);head.position.y=1.92;const l1=new T.Mesh(geo,limbMat),l2=new T.Mesh(geo,limbMat),a1=new T.Mesh(geo,team==='seeker'?m.seeker:m.hider),a2=new T.Mesh(geo,team==='seeker'?m.seeker:m.hider);l1.scale.set(.25,.7,.28);l2.scale.set(.25,.7,.28);l1.position.set(-.2,.35,0);l2.position.set(.2,.35,0);a1.scale.set(.23,.78,.25);a2.scale.set(.23,.78,.25);a1.position.set(-.5,1.2,0);a2.position.set(.5,1.2,0);legs.add(l1,l2);arms.add(a1,a2);g.add(body,head,legs,arms);scene.add(g);return{name,team,group:g,body,legs,arms,alive:true,player,speed:rand(2.1,2.8),vx:0,vz:0,vy:0,grounded:true,think:rand(.5,2),stun:0,prop:null}}
  G.role=c.role==='random'?(Math.random()<.5?'hider':'seeker'):c.role;G.player=actor('YOU',G.role,true);G.player.group.position.set(0,0,0);
  for(let i=0;i<c.hiders+c.seekers;i++){const team=i<c.hiders?'hider':'seeker',b=actor(team+' '+(i+1),team);b.group.position.set(rand(-18,18),0,rand(-18,18));G.bots.push(b);(team==='hider'?G.hiders:G.seekers).push(b)}
  (G.role==='hider'?G.hiders:G.seekers).push(G.player);
  function count(){ $('[data-count]').textContent='Hiders: '+G.hiders.filter(x=>x.alive).length+' · Seekers: '+G.seekers.filter(x=>x.alive).length}
  function resize(){if(!G)return;const w=canvas.clientWidth||640,h=canvas.clientHeight||360;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}G.resize=resize;window.addEventListener('resize',resize);resize();
  G.keydown=e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();G.keys[k]=true;if(k==='e')morph();if(k==='f')freeze();if(k==='t')taunt();if(k==='q')gadget();if(k===' ')G.jump=true};
  G.keyup=e=>G.keys[e.key.toLowerCase()]=false;G.blur=()=>G.keys={};window.addEventListener('keydown',G.keydown);window.addEventListener('keyup',G.keyup);window.addEventListener('blur',G.blur);
  canvas.addEventListener('pointerdown',e=>{G.drag=true;G.lastX=e.clientX;G.lastY=e.clientY;if(e.button===0)attack();if(e.button===2)grab()});canvas.addEventListener('pointermove',e=>{if(G.drag){G.camYaw-=(e.clientX-G.lastX)*.005;G.camPitch=clamp(G.camPitch-(e.clientY-G.lastY)*.004,-.7,.45);G.lastX=e.clientX;G.lastY=e.clientY}});window.addEventListener('pointerup',()=>{if(G)G.drag=false});canvas.oncontextmenu=e=>e.preventDefault();
  $('[data-team]').textContent=G.role.toUpperCase();$('[data-status]').textContent='HIDE!';$('[data-objective]').textContent=G.role==='hider'?'Hide until the timer ends.':'Find the hiders!';count();
  function clearSpeech(){const el=$('[data-speech]');if(el){el.textContent='';el.classList.remove('show')}}
  function finish(win,msg){if(G.finished)return;G.finished=true;G.running=false;clearSpeech();document.exitPointerLock?.();const elapsed=(performance.now()-G.started)/1000,d=read();if(G.role==='hider'||G.player.team==='hider')d.bestSurvivalTime=Math.max(d.bestSurvivalTime,elapsed);let got=0;if(win){d.roundsWon++;const reward=15+Math.floor(Math.random()*31);got=window.JGArcade?.pass?.award(reward,'GMOD Hide & Seek win')?.got||0}write(d);paint();$('[data-status]').textContent=win?'ROUND WON':'ROUND OVER';$('[data-objective]').textContent=msg;const stage=$('.hs-stage'),card=document.createElement('div');card.className='hs-end';card.innerHTML='<div class="hs-end-card"><small>JAYDENGAMES · MATCH COMPLETE</small><h2>'+(win?'ROUND WON':'ROUND OVER')+'</h2><div class="hs-end-grid"><span>WINNING TEAM<b>'+(win?(G.player.team==='hider'?'HIDERS':'SEEKERS'):'NO WINNER')+'</b></span><span>HIDERS CAUGHT<b>'+d.hidersCaught+'</b></span><span>SURVIVAL TIME<b>'+Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0')+'</b></span><span>ARCADE TOKENS<b>+'+got+'</b></span></div><button data-play-again>PLAY AGAIN</button><button data-change-lobby>CHANGE AI SETTINGS · LOBBY</button></div>';stage.append(card);card.querySelector('[data-play-again]').onclick=()=>{const cfg={...c};dispose();game.hidden=true;lobby.hidden=false;start(T,cfg)};card.querySelector('[data-change-lobby]').onclick=()=>{dispose();game.hidden=true;lobby.hidden=false;document.exitPointerLock?.()};sound(win?820:140)}
  function tag(seeker,hider){if(!hider.alive||G.phase!=='hunt')return;clearSpeech();hider.alive=false;hider.group.visible=false;const d=read();d.hidersCaught++;write(d);G.hiders=G.hiders.filter(x=>x!==hider);if(c.infection){hider.team='seeker';hider.alive=true;hider.group.visible=true;G.seekers.push(hider);if(hider.player)toast('INFECTION! YOU JOINED THE SEEKERS')}else if(hider.player){hider.team='ghost';hider.alive=true;hider.group.visible=true;hider.group.position.y=4;toast('GHOST SPECTATOR MODE')}count();if(!G.hiders.some(x=>x.alive))finish(G.role==='seeker'||G.player.team==='seeker','All hiders caught!')}
  function attack(){if(!G||G.player.team!=='seeker'||G.phase!=='hunt'||G.tagCooldown>0)return;G.tagCooldown=.5;G.swingT=.24;const p=G.player,h=G.hiders.filter(x=>x.alive).sort((a,b)=>p.group.position.distanceTo(a.group.position)-p.group.position.distanceTo(b.group.position))[0];if(h&&p.group.position.distanceTo(h.group.position)<3.2){tag(p,h);toast('BONK! STUNSTICK HIT');sound(700,'square')}else{toast('STUNSTICK SWING');sound(300,'sawtooth')}}
  function nearest(){return G.props.map(o=>({o,d:o.position.distanceTo(G.player.group.position)})).sort((a,b)=>a.d-b.d)[0]}
  function morph(){if(!G||c.mode!=='prop'||G.role!=='hider')return;const n=nearest();if(!n||n.d>4){toast('Move closer to a prop');return}G.player.prop=n.o.userData.prop;G.player.body.material=mat(G.player.prop[2]);G.player.group.scale.set(.8,.8,.8);toast('MORPHED INTO '+G.player.prop[0].toUpperCase());sound(540)}
  function freeze(){if(!G?.player.prop)return;G.player.frozen=!G.player.frozen;toast(G.player.frozen?'PROP FROZEN':'ROTATION UNLOCKED')}
  function taunt(){if(!G||!G.player.alive||G.phase!=='hunt')return;if(G.tauntStamp&&performance.now()-G.tauntStamp<15000){toast('TAUNT COOLDOWN');return}G.tauntStamp=performance.now();const lines=['VINE BOOM!','HE’S ON THE RAFTERS!!','BRO HOW DID YOU GET UP THERE?!','CHECK BEHIND THE VENDING MACHINE!'];$('[data-speech]').textContent=lines[Math.floor(Math.random()*lines.length)];$('[data-speech]').classList.add('show');setTimeout(()=> $('[data-speech]').classList.remove('show'),1600);sound(850,'triangle');const stamp=performance.now();setTimeout(()=>{if(G&&!G.finished&&G.player.alive&&performance.now()-stamp>2100){const got=window.JGArcade?.pass?.().award(2,'Hide & Seek taunt survived')?.got||0;localStorage.setItem('jg.hideandseek.cash.v1',String((+localStorage.getItem(CASH)||0)+5));toast('+5 CASH · +'+got+' TOKENS')}},2200)}
  function gadget(){if(!G)return;G.bots.filter(b=>b.team==='seeker').forEach(b=>b.stun=2);toast('CONFETTI SMOKE · SEEKERS DISTRACTED');sound(950,'triangle')}
  function grab(){if(!G||G.role!=='hider')return;const o=G.movables.map(o=>({o,d:o.position.distanceTo(G.player.group.position)})).sort((a,b)=>a.d-b.d)[0];if(o&&o.d<5){o.o.position.x=clamp(G.player.group.position.x+Math.sin(G.camYaw)*3,-20,20);o.o.position.z=clamp(G.player.group.position.z+Math.cos(G.camYaw)*3,-20,20);toast('PHYSGUN · CRATE MOVED')}}
  function updatePlayer(dt){const p=G.player;if(!p.alive||(G.phase==='hide'&&p.team==='seeker'))return;const f=(G.keys.w||G.keys.arrowup?1:0)-(G.keys.s||G.keys.arrowdown?1:0),s=(G.keys.d||G.keys.arrowright?1:0)-(G.keys.a||G.keys.arrowleft?1:0),x=Math.sin(G.camYaw)*f+Math.cos(G.camYaw)*s,z=Math.cos(G.camYaw)*f-Math.sin(G.camYaw)*s,l=Math.hypot(x,z)||1,spd=(G.keys.shift?6:3.8)*(G.keys.control?.5:1)*(p.prop?.7:1);p.group.position.x=clamp(p.group.position.x+x/l*spd*dt,-22,22);p.group.position.z=clamp(p.group.position.z+z/l*spd*dt,-22,22);if(p.prop&&!p.frozen)p.group.rotation.y=G.camYaw;if(G.jump&&p.grounded){p.vy=G.keys.control&&c.parkour==='Pro'?8.5:6.2;p.grounded=false}G.jump=false;const oldY=p.group.position.y;p.vy=(p.vy||0)-18*dt;let nextY=oldY+p.vy*dt;if(p.vy<=0){for(const platform of G.platforms){const top=platform.position.y+platform.scale.y/2,dx=Math.abs(p.group.position.x-platform.position.x),dz=Math.abs(p.group.position.z-platform.position.z);if(top>.05&&dx<=platform.scale.x/2+.25&&dz<=platform.scale.z/2+.25&&oldY>=top-.06&&nextY<=top){nextY=top;p.vy=0;p.grounded=true;break}}}if(nextY<=0){nextY=0;p.vy=0;p.grounded=true}p.group.position.y=nextY;const pad=[...(navigator.getGamepads?.()||[])].find(Boolean);if(pad){const ax=pad.axes[0]||0,ay=pad.axes[1]||0;if(Math.abs(ax)>.15||Math.abs(ay)>.15){p.group.position.x=clamp(p.group.position.x+ax*spd*dt,-22,22);p.group.position.z=clamp(p.group.position.z+ay*spd*dt,-22,22)}const edge=(n)=>{const now=!!pad.buttons[n]?.pressed,was=!!G.padPrev?.[n];G.padPrev=G.padPrev||{};G.padPrev[n]=now;return now&&!was};if(pad.buttons[0]?.pressed)G.jump=true;if(edge(1))G.keys.control=!G.keys.control;if(edge(2))morph();if(edge(3))freeze();if(edge(4))gadget();if(edge(6))grab();if(edge(7))attack();if(edge(12))taunt()}}
  function updateBots(dt){
    if(G.phase==='hunt'&&c.taunt!=='Never'){
      G.botTauntTimer-=dt;
      if(G.botTauntTimer<=0){
        const lines=['HE’S ON THE RAFTERS!!','BRO HOW DID YOU GET UP THERE?!','CHECK BEHIND THE VENDING MACHINE!','YOU CAN’T CATCH ME!'];
        $('[data-speech]').textContent=lines[Math.floor(Math.random()*lines.length)];
        $('[data-speech]').classList.add('show');
        G.botTauntTimer=c.taunt==='Spammy Meme Mode'?5:15;
      }
    }
    const sense=c.senses==='Low'?7:c.senses==='Eagle-Eye'?30:14;
    for(const b of G.bots){
      if(!b.alive)continue;
      if(G.phase==='hide'&&b.team==='seeker')continue;
      if(b.stun>0){b.stun-=dt;continue}
      if(c.mode==='prop'&&b.team==='hider'&&!b.prop&&G.phase==='hunt'){
        b.prop=PROPS[Math.floor(Math.random()*PROPS.length)];
        b.body.material=mat(b.prop[2]);b.group.scale.set(.82,.82,.82)
      }
      const targets=(b.team==='seeker'?G.hiders:G.seekers).filter(x=>x.alive);
      const nearby=targets.map(x=>({x,d:b.group.position.distanceTo(x.group.position)})).filter(x=>x.d<=sense).sort((a,z)=>a.d-z.d);
      const target=nearby.length?nearby[0].x:null;
      if(target){
        const dx=(b.team==='seeker'?target.group.position.x-b.group.position.x:b.group.position.x-target.group.position.x);
        const dz=(b.team==='seeker'?target.group.position.z-b.group.position.z:b.group.position.z-target.group.position.z);
        const l=Math.hypot(dx,dz)||1;b.vx=dx/l;b.vz=dz/l;
      }else if((b.think-=dt)<=0){
        const a=rand(0,6.28);b.vx=Math.cos(a);b.vz=Math.sin(a);b.think=rand(1,3)
      }
      const mult=c.diff==='hard'?1.22:c.diff==='easy'?.72:1,spd=b.speed*c.speed*mult;
      if(target&&b.team==='seeker'&&c.parkour!=='Low'&&b.grounded&&nearby[0].d<=(c.parkour==='Pro'?8:4)&&Math.random()<(c.parkour==='Pro'?.025:.008)){b.vy=c.parkour==='Pro'?6.5:5.2;b.grounded=false}
      const oldY=b.group.position.y;b.vy=(b.vy||0)-18*dt;let nextY=oldY+b.vy*dt;if(b.vy<=0){for(const platform of G.platforms){const top=platform.position.y+platform.scale.y/2,dx=Math.abs(b.group.position.x-platform.position.x),dz=Math.abs(b.group.position.z-platform.position.z);if(top>.05&&dx<=platform.scale.x/2+.25&&dz<=platform.scale.z/2+.25&&oldY>=top-.06&&nextY<=top){nextY=top;b.vy=0;b.grounded=true;break}}}if(nextY<=0){nextY=0;b.vy=0;b.grounded=true}b.group.position.y=nextY;
      b.group.position.x=clamp(b.group.position.x+b.vx*spd*dt,-22,22);
      b.group.position.z=clamp(b.group.position.z+b.vz*spd*dt,-22,22);
      if(G.phase==='hunt'&&b.team==='seeker')for(const h of [...G.hiders])if(h.alive&&b.group.position.distanceTo(h.group.position)<1.35)tag(b,h)
    }
  }
  function updateCamera(dt){const p=G.player,t=new T.Vector3(p.group.position.x,1.3+p.group.position.y,p.group.position.z),cp=G.camPitch,d=5.5,dir=new T.Vector3(-Math.sin(G.camYaw)*Math.cos(cp),Math.sin(cp),-Math.cos(G.camYaw)*Math.cos(cp)).normalize(),des=t.clone().addScaledVector(dir,d),ray=new T.Raycaster(t,dir,0,d);const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object!==G.camera&&h.object!==G.stunstick&&!G.player.group.getObjectById(h.object.id));if(hits.length)des.copy(t).addScaledVector(dir,Math.max(.65,hits[0].distance-.35));G.camera.position.lerp(des,Math.min(1,dt*10));G.camera.lookAt(t)}
  function frame(now){if(dead||!G||!G.running)return;raf=requestAnimationFrame(frame);const dt=Math.min(.04,(now-G.last)/1000||.016);G.last=now;G.time-=dt;if(G.phase==='hide'&&G.time<=0){G.phase='hunt';G.time=c.hunt;$('[data-status]').textContent='HUNT!';$('[data-objective]').textContent='Seekers are loose!';toast('THE HUNT IS ON!');sound(220,'sawtooth')}if(G.phase==='hunt'&&G.time<=0)finish(G.player.team==='hider'&&G.player.alive,'The timer ended!');updatePlayer(dt);updateBots(dt);if(G.tagCooldown>0)G.tagCooldown-=dt;if(G.player.team==='hider'&&G.player.alive&&G.phase==='hunt'){const near=G.seekers.filter(x=>x.alive).reduce((d,x)=>Math.min(d,G.player.group.position.distanceTo(x.group.position)),Infinity),stage=$('.hs-stage');stage.classList.toggle('heartbeat',near<11);G.heartbeatCooldown-=dt;if(near<8&&G.heartbeatCooldown<=0){sound(near<4?48:62,'sine');G.heartbeatCooldown=near<4?.55:1.05}}else $('.hs-stage').classList.remove('heartbeat');if(G.stunstick){G.stunstick.visible=G.player.team==='seeker';G.swingT=Math.max(0,(G.swingT||0)-dt);G.stunstick.rotation.z=G.swingT>0?Math.sin((.24-G.swingT)/.24*Math.PI)*-.9:0}updateCamera(dt);count();$('[data-clock]').textContent=String(Math.floor(Math.max(0,G.time)/60)).padStart(2,'0')+':'+String(Math.floor(Math.max(0,G.time)%60)).padStart(2,'0');renderer.render(scene,camera)}
  G.last=performance.now();raf=requestAnimationFrame(frame);
 }
 function dispose(){if(!G)return;G.running=false;window.removeEventListener('keydown',G.keydown);window.removeEventListener('keyup',G.keyup);window.removeEventListener('blur',G.blur);window.removeEventListener('resize',G.resize);try{G.renderer.dispose();G.renderer.forceContextLoss?.()}catch(e){}G=null}
 return()=>{dead=true;cancelAnimationFrame(raf);dispose();area.replaceChildren()};
}
window.GModHideSeek={mount,version:'1.0.0',stats:read};
})();