(() => {
'use strict';
const root=document.getElementById('page-danmaku');
if(!root||root.dataset.ready)return;root.dataset.ready='1';
const canvas=document.getElementById('dm-canvas'),ctx=canvas.getContext('2d');
const W=480,H=640,TAU=Math.PI*2;
const $=id=>document.getElementById(id);
const stages=[
{name:'FOREST OF FORGOTTEN STARS',sub:'A quiet forest where the stars fell',boss:'Lunara, Star Weaver',color:'#8d7bff',bg:'#10172d',enemy:'wisp'},
{name:'THE ABANDONED SHRINE',sub:'The old gods still remember',boss:'Miko, Last Shrine Keeper',color:'#f08b9d',bg:'#291a2c',enemy:'paper'},
{name:'FROZEN MOONLIT LAKE',sub:'Something moves beneath the ice',boss:'Yuki, Winter Phantom',color:'#79d7ee',bg:'#102b3c',enemy:'ice'},
{name:'THE UNDERGROUND CITY',sub:'A thousand lights beneath the earth',boss:'Vesper, Ember Queen',color:'#ff985f',bg:'#321c25',enemy:'ember'},
{name:'CLOCKWORK PALACE',sub:'Every second is borrowed time',boss:'Chrona, Clockwork Angel',color:'#f4ce72',bg:'#282337',enemy:'gear'},
{name:'THE CELESTIAL GATE',sub:'The last light beyond the world',boss:'Astra, The First Dawn',color:'#f3e5ff',bg:'#191b38',enemy:'star'}
];
const pilots=[
{name:'REI',title:'Shrine-bound wanderer',shot:'WIDE SHOT',speed:3.2,color:'#ff8ea8',desc:'Wide spread · balanced movement'},
{name:'MIRA',title:'Astral researcher',shot:'FOCUSED LASER',speed:3.8,color:'#9a9bff',desc:'Narrow, powerful stream · fast'},
{name:'KAI',title:'Runaway mechanic',shot:'HOMING ORBS',speed:3.5,color:'#73e1d0',desc:'Seeking shots · forgiving coverage'}
];
const diffs=['EASY','NORMAL','HARD','LUNATIC'];
let pilot=0,difficulty=1,stage=0,mode='title',paused=false,frame=0,score=0,best=Number(localStorage.getItem('danmaku-best')||0),lives=3,bombs=3,power=1,graze=0,combo=0,player={x:W/2,y:H-95,inv:0},shots=[],bullets=[],foes=[],particles=[],stars=[],boss=null,spawnClock=0,stageClock=0,shake=0,bombFlash=0,keys={},lastTime=0,stageNotice=0;
const difficultyScale=()=>[.68,1,1.28,1.55][difficulty];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
for(let i=0;i<100;i++)stars.push({x:Math.random()*W,y:Math.random()*H,s:rnd(.4,2),v:rnd(.3,1.8),a:rnd(.2,.8)});
function setScreen(name){root.querySelectorAll('.dm-screen').forEach(e=>e.hidden=true);const el=$('dm-'+name);if(el)el.hidden=false;}
function hud(){ $('dm-score').textContent=score.toLocaleString();$('dm-best').textContent=best.toLocaleString();$('dm-lives').textContent='♥ '.repeat(Math.max(0,lives));$('dm-bombs').textContent='✦ '.repeat(Math.max(0,bombs));$('dm-power').textContent=power.toFixed(1);$('dm-graze').textContent=graze; if(boss){$('dm-boss-name').textContent=boss.name;$('dm-boss-bar').style.width=(100*boss.hp/boss.max)+'%';} }
function selectPilot(i){pilot=(i+pilots.length)%pilots.length;root.querySelectorAll('[data-pilot]').forEach(b=>b.classList.toggle('active',Number(b.dataset.pilot)===pilot));}
function selectDifficulty(i){difficulty=(i+4)%4;root.querySelectorAll('[data-diff]').forEach(b=>b.classList.toggle('active',Number(b.dataset.diff)===difficulty));}
function resetRun(){stage=0;score=0;lives=3;bombs=3;power=1;graze=0;combo=0;startStage();}
function startStage(){mode='play';paused=false;frame=0;stageClock=0;spawnClock=50;shots=[];bullets=[];foes=[];particles=[];boss=null;player={x:W/2,y:H-95,inv:100};stageNotice=150;setScreen('game');$('dm-stage-title').textContent='STAGE '+(stage+1)+' · '+stages[stage].name;$('dm-stage-sub').textContent=stages[stage].sub;$('dm-boss-ui').hidden=true;$('dm-pause').hidden=true;$('dm-stage-clear').hidden=true;hud();}
function startRun(){resetRun();}
function particle(x,y,color,n=8){for(let i=0;i<n;i++){let a=rnd(0,TAU),v=rnd(.5,3);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(16,34),max:34,color,r:rnd(1,3)});}}
function addBullet(x,y,vx,vy,color,r=5,type='orb'){bullets.push({x,y,vx,vy,color,r,type,near:false});}
function aimed(x,y,speed,angleOffset=0){let a=Math.atan2(player.y-y,player.x-x)+angleOffset;return [Math.cos(a)*speed,Math.sin(a)*speed];}
function spawnEnemy(){let x=rnd(35,W-35),y=-20,kind=stages[stage].enemy;foes.push({x,y,hp:2+stage,v:1.1+stage*.08,phase:rnd(0,TAU),kind,shot:rnd(40,110)});}
function enemyFire(e){let n=3+Math.floor(stage/2),sp=1.7+stage*.12;for(let i=0;i<n;i++){let a=Math.PI/2+(i-(n-1)/2)*.23;addBullet(e.x,e.y,Math.cos(a)*sp,Math.sin(a)*sp,stages[stage].color,4);}}
function spawnBoss(){const s=stages[stage];boss={name:s.boss,hp:300+stage*120,max:300+stage*120,x:W/2,y:105,phase:0,t:0,fire:0,dir:1};$('dm-boss-ui').hidden=false;hud();particle(W/2,105,s.color,30);}
function bossPattern(){if(!boss)return;const s=stages[stage],t=boss.t,scale=difficultyScale(),speed=(1+stage*.07)*scale;
if(stage===0){if(t%82===0){for(let i=0;i<24;i++){let a=i*TAU/24+t*.025;addBullet(boss.x,boss.y,Math.cos(a)*1.65*scale,Math.sin(a)*1.65*scale,s.color,5);}}if(t%145===0){for(let i=0;i<13;i++){let a=Math.PI/2+(i-6)*.075;let v=aimed(boss.x,boss.y,2.3*scale,(i-6)*.018);addBullet(boss.x,boss.y,v[0],v[1],'#ffe4a6',4);}}}
else if(stage===1){if(t%65===0){let a=Math.atan2(player.y-boss.y,player.x-boss.x);for(let i=-2;i<=2;i++)addBullet(boss.x,boss.y,Math.cos(a+i*.15)*2.2*scale,Math.sin(a+i*.15)*2.2*scale,'#ff9ab2',5,'paper');}if(t%125===0){for(let i=0;i<18;i++){let a=i*TAU/18;addBullet(boss.x,boss.y,Math.cos(a)*1.3,Math.sin(a)*1.3,'#fff0d0',3,'paper');}}}
else if(stage===2){if(t%92===0){for(let i=0;i<16;i++){let a=i*TAU/16+t*.04;addBullet(boss.x,boss.y,Math.cos(a)*1.8*scale,Math.sin(a)*1.8*scale,'#9beaff',6,'ice');}}if(t%150===0){for(let i=0;i<9;i++)addBullet(35+i*51,-5,0,2.2*scale,'#d7f7ff',5,'ice');}}
else if(stage===3){if(t%75===0){for(let i=0;i<12;i++){let a=Math.PI/2+i*TAU/12;addBullet(boss.x,boss.y,Math.cos(a)*2*scale,Math.sin(a)*2*scale,'#ff9b63',5,'ember');}}if(t%120===0){for(let i=0;i<7;i++){let v=aimed(boss.x,boss.y,2.6*scale,(i-3)*.09);addBullet(boss.x,boss.y,v[0],v[1],'#ffd08a',4,'ember');}}}
else if(stage===4){if(t%60===0){let a=t*.035;for(let i=0;i<8;i++){let q=a+i*TAU/8;addBullet(boss.x,boss.y,Math.cos(q)*2.1*scale,Math.sin(q)*2.1*scale,'#f5d98a',4,'gear');}}if(t%135===0){for(let i=0;i<5;i++){let x=70+i*85;for(let j=0;j<3;j++)addBullet(x+j*12,-8,0,2.5*scale,'#c8b6ff',5,'gear');}}}
else{if(t%58===0){for(let i=0;i<20;i++){let a=i*TAU/20-t*.02;addBullet(boss.x,boss.y,Math.cos(a)*2*scale,Math.sin(a)*2*scale,'#f5dfff',4,'star');}}if(t%110===0){for(let i=0;i<11;i++){let v=aimed(boss.x,boss.y,2.4*scale,(i-5)*.07);addBullet(boss.x,boss.y,v[0],v[1],'#ffe8ad',5,'star');}}}
}
function shoot(){if(frame%7!==0)return;let p=pilots[pilot];if(pilot===0){for(let a of [-.22,-.11,0,.11,.22])shots.push({x:player.x,y:player.y-15,vx:Math.sin(a)*2.8,vy:-8.5,damage:1.1*power,color:p.color});}else if(pilot===1){shots.push({x:player.x-7,y:player.y-16,vx:0,vy:-11,damage:2.2*power,color:p.color},{x:player.x+7,y:player.y-16,vx:0,vy:-11,damage:2.2*power,color:p.color});}else{for(let a of [-.35,0,.35])shots.push({x:player.x,y:player.y-15,vx:Math.sin(a)*2,vy:-7.7,damage:1.3*power,color:p.color,homing:true});}}
function bomb(){if(bombs<=0||mode!=='play')return;bombs--;bombFlash=45;shake=12;for(const b of bullets)particle(b.x,b.y,b.color,2);bullets=[];if(boss){boss.hp-=65+stage*8;particle(boss.x,boss.y,'#fff2bd',40);}score+=5000;hud();}
function hit(){if(player.inv>0||mode!=='play')return;lives--;player.inv=130;shake=13;combo=0;particle(player.x,player.y,'#fff',25);if(lives<=0){mode='over';saveBest();setScreen('result');$('dm-result-title').textContent='RUN ENDED';$('dm-result-copy').textContent='You reached stage '+(stage+1)+'. Score: '+score.toLocaleString();$('dm-next').textContent='TRY AGAIN';}hud();}
function saveBest(){if(score>best){best=score;try{localStorage.setItem('danmaku-best',String(best));}catch(_){}}hud();}
function clearStage(){saveBest();mode='clear';setScreen('game');$('dm-stage-clear').hidden=false;$('dm-clear-score').textContent=score.toLocaleString();$('dm-clear-next').textContent=stage===5?'VIEW RESULTS':'NEXT STAGE';}
function nextStage(){if(stage<5){stage++;startStage();}else{saveBest();mode='win';setScreen('result');$('dm-result-title').textContent='THE SKY IS YOURS';$('dm-result-copy').textContent='Campaign cleared! Final score: '+score.toLocaleString();$('dm-next').textContent='PLAY AGAIN';}}
function update(){frame++;stageClock++;if(stageNotice>0)stageNotice--;if(shake>0)shake*=.85;if(bombFlash>0)bombFlash--;for(const st of stars){st.y+=st.v;if(st.y>H){st.y=0;st.x=Math.random()*W;}}
if(mode!=='play'||paused)return;
const focus=keys.ShiftLeft||keys.ShiftRight||keys.shift,spd=pilots[pilot].speed*(focus?.48:1),dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),dy=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0),len=Math.hypot(dx,dy)||1;
player.x=clamp(player.x+dx/len*spd,14,W-14);player.y=clamp(player.y+dy/len*spd,28,H-24);if(player.inv>0)player.inv--;
if(keys.KeyZ||keys.z)shoot();if(keys.KeyX||keys.x){keys.KeyX=false;keys.x=false;bomb();}
if(!boss){spawnClock--;if(stageClock>450&&stageClock<2300&&spawnClock<=0){spawnEnemy();spawnClock=Math.max(25,65-stage*5)*rnd(.7,1.2);}if(stageClock>2400&&!foes.length)spawnBoss();}
if(boss){boss.t++;boss.x=W/2+Math.sin(boss.t*.012)*(100+stage*4);boss.y=90+Math.sin(boss.t*.021)*22;bossPattern();if(boss.hp<=0){score+=20000+stage*5000;particle(boss.x,boss.y,'#fff4c2',65);boss=null;clearStage();}}
for(let i=shots.length-1;i>=0;i--){let s=shots[i];s.x+=s.vx;s.y+=s.vy;if(s.homing&&boss){let a=Math.atan2(boss.y-s.y,boss.x-s.x);s.vx+=(Math.cos(a)*.35-s.vx)*.04;}if(s.y<-20){shots.splice(i,1);continue;}if(boss&&Math.hypot(s.x-boss.x,s.y-boss.y)<35){boss.hp-=s.damage;score+=10;shots.splice(i,1);continue;}for(let j=foes.length-1;j>=0;j--){let e=foes[j];if(Math.hypot(s.x-e.x,s.y-e.y)<17){e.hp-=s.damage;shots.splice(i,1);if(e.hp<=0){score+=250;power=Math.min(4,power+.03);particle(e.x,e.y,e.kind==='ice'?'#b9f3ff':stages[stage].color,8);foes.splice(j,1);}break;}}}
for(let i=foes.length-1;i>=0;i--){let e=foes[i];e.y+=e.v;e.x+=Math.sin(frame*.025+e.phase)*.7;e.shot--;if(e.shot<=0){enemyFire(e);e.shot=rnd(65,125);}if(e.y>H+30)foes.splice(i,1);else if(Math.hypot(player.x-e.x,player.y-e.y)<18)hit();}
for(let i=bullets.length-1;i>=0;i--){let b=bullets[i];b.x+=b.vx;b.y+=b.vy;if(b.x<-30||b.x>W+30||b.y<-35||b.y>H+35){bullets.splice(i,1);continue;}let d=Math.hypot(player.x-b.x,player.y-b.y);if(d<25&&d>10&&!b.near){b.near=true;graze++;combo++;score+=50;hud();}if(d<b.r+4)hit();}
for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.x+=p.vx;p.y+=p.vy;p.life--;if(p.life<=0)particles.splice(i,1);}
if(frame%30===0)hud();
}
function circle(x,y,r,color,glow=false){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill();if(glow){ctx.shadowBlur=14;ctx.shadowColor=color;ctx.fill();ctx.shadowBlur=0;}}
function drawPilot(){let p=pilots[pilot];ctx.save();ctx.translate(player.x,player.y);ctx.globalAlpha=player.inv>0&&Math.floor(frame/5)%2===0?.35:1;ctx.shadowBlur=14;ctx.shadowColor=p.color;ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(11,10);ctx.lineTo(0,6);ctx.lineTo(-11,10);ctx.closePath();ctx.fill();ctx.shadowBlur=0;circle(0,0,3,'#fff');if(keys.ShiftLeft||keys.ShiftRight||keys.shift){ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke();circle(0,0,2,'#fff');}ctx.restore();}
function drawBoss(){if(!boss)return;let c=stages[stage].color;ctx.save();ctx.translate(boss.x,boss.y);ctx.shadowBlur=28;ctx.shadowColor=c;circle(0,0,24,c,true);ctx.shadowBlur=0;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,31,frame*.01,frame*.01+Math.PI*1.5);ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillText('✦',0,4);ctx.restore();}
function draw(){ctx.save();if(shake>1)ctx.translate(rnd(-shake,shake),rnd(-shake,shake));let bg=stages[stage]?.bg||'#10172a';ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);let grad=ctx.createRadialGradient(W/2,180,20,W/2,300,480);grad.addColorStop(0,stages[stage]?.color+'22'||'#ffffff10');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
for(const st of stars){ctx.globalAlpha=st.a;circle(st.x,st.y,st.s,'#dce6ff');}ctx.globalAlpha=1;
ctx.strokeStyle='#ffffff12';ctx.lineWidth=1;for(let x=20;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
for(const e of foes){ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=stages[stage].color;ctx.shadowBlur=12;ctx.shadowColor=stages[stage].color;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(10,0);ctx.lineTo(0,11);ctx.lineTo(-10,0);ctx.closePath();ctx.fill();ctx.restore();}
drawBoss();
for(const s of shots){ctx.shadowBlur=10;ctx.shadowColor=s.color;ctx.fillStyle=s.color;ctx.fillRect(s.x-2,s.y-8,4,13);ctx.shadowBlur=0;}
for(const b of bullets){ctx.shadowBlur=8;ctx.shadowColor=b.color;circle(b.x,b.y,b.r,b.color);ctx.shadowBlur=0;if(b.type==='paper'){ctx.strokeStyle='#fff9';ctx.strokeRect(b.x-b.r,b.y-b.r,b.r*2,b.r*2);}}
for(const p of particles){ctx.globalAlpha=p.life/p.max;circle(p.x,p.y,p.r,p.color);}ctx.globalAlpha=1;
drawPilot();if(bombFlash>0){ctx.fillStyle='rgba(255,255,255,'+(bombFlash/70)+')';ctx.fillRect(0,0,W,H);}
if(stageNotice>0){ctx.globalAlpha=Math.min(1,stageNotice/30);ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 16px monospace';ctx.fillText('STAGE '+(stage+1),W/2,H/2-5);ctx.font='11px monospace';ctx.fillStyle=stages[stage].color;ctx.fillText(stages[stage].name,W/2,H/2+18);ctx.globalAlpha=1;}
ctx.restore();}
function loop(ts){if(mode!=='play')return;update();draw();raf=requestAnimationFrame(loop);}
function togglePause(){if(mode!=='play')return;paused=!paused;$('dm-pause').hidden=!paused;if(paused){cancelAnimationFrame(raf);}else{loop();}}
function enterGame(){if(mode==='title'){startRun();}else if(mode==='play'&&paused)togglePause();}
function keydown(e){if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.code]=true;keys[e.key.toLowerCase()]=true;if(e.code==='Enter'&&mode==='title')enterGame();if(e.code==='Escape'||e.code==='KeyP')togglePause();}
function keyup(e){keys[e.code]=false;keys[e.key.toLowerCase()]=false;}
window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
root.querySelectorAll('[data-pilot]').forEach(b=>b.addEventListener('click',()=>selectPilot(Number(b.dataset.pilot))));
root.querySelectorAll('[data-diff]').forEach(b=>b.addEventListener('click',()=>selectDifficulty(Number(b.dataset.diff))));
$('dm-start').addEventListener('click',()=>startRun());$('dm-resume').addEventListener('click',()=>togglePause());$('dm-quit').addEventListener('click',()=>{cancelAnimationFrame(raf);mode='title';setScreen('title');});
$('dm-next').addEventListener('click',()=>{if(mode==='over'||mode==='win')startRun();else nextStage();});$('dm-clear-next').addEventListener('click',nextStage);
$('dm-fullscreen').addEventListener('click',async()=>{const el=$('dm-shell');try{if(!document.fullscreenElement)await el.requestFullscreen();else await document.exitFullscreen();}catch(_){$('dm-fullscreen').textContent='Fullscreen unavailable';}});
$('dm-bomb-button').addEventListener('click',bomb);
$('dm-play-again').addEventListener('click',startRun);
function touchBind(id,code){const b=$(id);if(!b)return;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[code]=true;});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>keys[code]=false));}
touchBind('dm-left','ArrowLeft');touchBind('dm-right','ArrowRight');touchBind('dm-up','ArrowUp');touchBind('dm-down','ArrowDown');touchBind('dm-fire','KeyZ');
selectPilot(0);selectDifficulty(1);$('dm-best').textContent=best.toLocaleString();setScreen('title');
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&!paused)togglePause();});
})();
