(() => {
'use strict';
const $ = (id) => document.getElementById(id);
const root = $('page-dark-world-arena');
if (!root || root.dataset.dwaReady) return;
root.dataset.dwaReady = '1';

const bosses = [
  { id:'jevil', name:'Jevil', role:'CHAOS, CHAOS', color:'#a88aff', hp:120, desc:'A chaotic dance of spinning cards and bouncing stars.' },
  { id:'spamton', name:'Spamton NEO', role:'BIG SHOT', color:'#f4d45e', hp:150, desc:'Dodge the deals, wires, and falling advertisements.' },
  { id:'king', name:'King', role:'THE DARK KING', color:'#8e9ab8', hp:140, desc:'Survive sweeping attacks from the throne room.' },
  { id:'queen', name:'Queen', role:'ROBOTIC OVERLORD', color:'#70c9f0', hp:135, desc:'Avoid targeted projectiles and electric lanes.' }
];
let selected = bosses[0], running = false, raf = 0, frame = 0, player = {x:350,y:330}, bullets = [], keys = {}, hp = 3, bossHp = 120, invuln = 0, lastAct = 0, pointer = null;
const canvas = $('dwa-canvas'), ctx = canvas?.getContext('2d');
const W = 700, H = 420;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const rand = (a,b) => a + Math.random()*(b-a);
const setStatus = (s) => { const el=$('dwa-status'); if(el) el.textContent=s; };
const setBoss = (id) => {
  selected = bosses.find(b=>b.id===id) || bosses[0];
  root.querySelectorAll('[data-dwa-boss]').forEach(el=>el.classList.toggle('active',el.dataset.dwaBoss===id));
  $('dwa-boss-name').textContent=selected.name;
  $('dwa-boss-role').textContent=selected.role;
  $('dwa-boss-desc').textContent=selected.desc;
  $('dwa-boss-hp').textContent=selected.hp;
  $('dwa-boss-fill').style.width='100%';
  $('dwa-boss-mark').style.color=selected.color;
  $('dwa-boss-mark').textContent=selected.name==='Spamton NEO'?'$':selected.name==='Jevil'?'✦':selected.name==='Queen'?'♛':'♜';
  stopGame();
};
function stopGame(){running=false;cancelAnimationFrame(raf);$('dwa-arena').hidden=true;$('dwa-select').hidden=false;setStatus('CHOOSE YOUR OPPONENT');}
function startGame(){
  cancelAnimationFrame(raf); running=true;frame=0;$('dwa-fight-name').textContent=selected.name;bullets=[];hp=3;bossHp=selected.hp;invuln=0;lastAct=-99;player={x:W/2,y:H-65};
  $('dwa-select').hidden=true;$('dwa-arena').hidden=false;
  $('dwa-player-hp').textContent='♥ ♥ ♥';$('dwa-boss-hp').textContent=bossHp;
  $('dwa-boss-fill').style.width='100%';$('dwa-result').hidden=true;
  setStatus('BATTLE IN PROGRESS · MOVE TO DODGE');
  loop();
}
function endGame(win){
  running=false;cancelAnimationFrame(raf);
  $('dwa-result').hidden=false;
  $('dwa-result-title').textContent=win?'YOU WON!':'YOU WERE DEFEATED';
  $('dwa-result-copy').textContent=win?'The battle is over. Want another round?':'Take a breath, then give it another try.';
  $('dwa-result-title').style.color=win?'#8de0b0':'#ff9aab';
  setStatus(win?'VICTORY':'BATTLE OVER');
}
function addBullet(x,y,vx,vy,r=7,color='#f4d45e',kind='orb'){bullets.push({x,y,vx,vy,r,color,kind});}
function spawnPattern(){
  if(selected.id==='jevil'){
    const a=frame*.105, count=3;
    for(let i=0;i<count;i++){const t=a+i*Math.PI*2/count;addBullet(W/2+Math.cos(t)*255,40+Math.sin(t)*18,Math.cos(t+Math.PI/2)*2.2,2.25,8,'#b59aff','star');}
    if(frame%95===0) for(let i=0;i<8;i++){const t=i*Math.PI/4;addBullet(W/2,95,Math.cos(t)*2.5,Math.sin(t)*2.5,7,'#f0d6ff','card');}
  } else if(selected.id==='spamton'){
    if(frame%24===0){const x=rand(35,W-35);addBullet(x,-12,(player.x-x)*.006,3.4,10,'#ffe36c','deal');}
    if(frame%100===0) for(let i=0;i<7;i++) addBullet(70+i*93,0,0,2.8,6,'#fff0a5','wire');
  } else if(selected.id==='king'){
    if(frame%48===0){const lane=rand(70,W-70);for(let i=0;i<5;i++)addBullet(lane+(i-2)*30,-12,0,3.4,9,'#aab5d1','orb');}
    if(frame%115===0){for(let i=0;i<9;i++)addBullet(i*87+20,0,0,2.5,8,'#7f8cae','orb');}
  } else {
    if(frame%30===0){const x=clamp(player.x+rand(-150,150),30,W-30);addBullet(x,-10,0,4,8,'#80dcff','orb');}
    if(frame%105===0){for(let i=0;i<6;i++)addBullet(90+i*104,0,0,3.2,7,'#b6efff','laser');}
  }
}
function drawHeart(x,y,size,color){
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=color;ctx.fillRect(-size/2,-size/2,size,size);
  ctx.beginPath();ctx.arc(-size/2,-size/2,size/2,0,Math.PI*2);ctx.arc(size/2,-size/2,size/2,0,Math.PI*2);ctx.fill();ctx.restore();
}
function draw(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#090b15';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#ffffff12';ctx.lineWidth=1;
  for(let x=0;x<W;x+=35){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
  for(let y=0;y<H;y+=35){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  ctx.strokeStyle='#c5b7ff';ctx.lineWidth=2;ctx.strokeRect(12,12,W-24,H-24);
  ctx.save();ctx.translate(W/2,67);ctx.fillStyle=selected.color;ctx.shadowColor=selected.color;ctx.shadowBlur=20;
  ctx.font='bold 44px Georgia';ctx.textAlign='center';ctx.fillText(selected.id==='spamton'?'$':selected.id==='jevil'?'✦':selected.id==='queen'?'♛':'♜',0,12);ctx.restore();
  bullets.forEach(b=>{ctx.save();ctx.translate(b.x,b.y);ctx.fillStyle=b.color;ctx.shadowColor=b.color;ctx.shadowBlur=10;if(b.kind==='star'){ctx.rotate(frame*.06);ctx.beginPath();for(let i=0;i<10;i++){const r=i%2?b.r*.45:b.r;const a=i*Math.PI/5;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();}else if(b.kind==='laser'){ctx.fillRect(-b.r/2,-b.r*1.7,b.r,b.r*3.4);}else{ctx.beginPath();ctx.arc(0,0,b.r,0,Math.PI*2);ctx.fill();}ctx.restore();});
  if(invuln%8<4||invuln===0)drawHeart(player.x,player.y,17,'#ff526d');
  ctx.fillStyle='#ffffffaa';ctx.font='11px Arial';ctx.textAlign='left';ctx.fillText('MOVE  WASD / ARROWS   ·   ACT  SPACE',22,H-19);
}
function loop(){
  if(!running)return;frame++;
  if(frame%5===0)spawnPattern();
  const speed=4.1;
  let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
  let dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
  if(pointer){player.x+=(pointer.x-player.x)*.18;player.y+=(pointer.y-player.y)*.18;}
  else{player.x=clamp(player.x+dx*speed,32,W-32);player.y=clamp(player.y+dy*speed,155,H-35);}
  bullets=bullets.filter(b=>b.y<H+25&&b.x>-25&&b.x<W+25);
  bullets.forEach(b=>{b.x+=b.vx;b.y+=b.vy;if(invuln===0&&Math.hypot(b.x-player.x,b.y-player.y)<b.r+9){hp--;invuln=85;$('dwa-player-hp').textContent=Array.from({length:3},(_,i)=>i<hp?'♥':'♡').join(' ');if(hp<=0)endGame(false);}});
  if(invuln>0)invuln--;
  if(frame%150===0){bossHp=Math.max(0,bossHp-3);$('dwa-boss-hp').textContent=bossHp;$('dwa-boss-fill').style.width=(bossHp/selected.hp*100)+'%';if(bossHp===0)endGame(true);}
  draw();if(running)raf=requestAnimationFrame(loop);
}
function act(){
  if(!running||frame-lastAct<24)return;lastAct=frame;
  bossHp=Math.max(0,bossHp-12);$('dwa-boss-hp').textContent=bossHp;$('dwa-boss-fill').style.width=(bossHp/selected.hp*100)+'%';
  if(bossHp===0)endGame(true);else setStatus('ACT USED · KEEP DODGING');
}
root.addEventListener('click',e=>{
  const pick=e.target.closest('[data-dwa-boss]');if(pick){setBoss(pick.dataset.dwaBoss);return;}
  if(e.target.closest('[data-dwa-start]')){startGame();return;}
  if(e.target.closest('[data-dwa-act]')){act();return;}
  if(e.target.closest('[data-dwa-retry]')){startGame();return;}
  if(e.target.closest('[data-dwa-back]')){stopGame();return;}
});
window.addEventListener('keydown',e=>{if(!running)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.key]=true;if(e.key===' '||e.key==='Enter')act();});
window.addEventListener('keyup',e=>{keys[e.key]=false;});
if(canvas){
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);const r=canvas.getBoundingClientRect();pointer={x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};});
 canvas.addEventListener('pointermove',e=>{if(e.buttons){const r=canvas.getBoundingClientRect();pointer={x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}});
 canvas.addEventListener('pointerup',()=>{pointer=null;});
}
setBoss('jevil');
})();