const cv=document.getElementById('c');
if(!cv) throw new Error("BlockBuilder could not start: the HTML needs a <canvas id=\"c\"></canvas> element.");
const g=cv.getContext('2d');
if(!g) throw new Error("BlockBuilder could not start: this browser does not support a 2D canvas.");
const T=32,W=240,H=90;
// CREDITS: these roll after you beat Psycho Fang. Lines starting with '# ' are big titles and
// lines starting with '## ' are headings. Change 'YOUR NAME HERE' and add anything you like!
const CREDITS=[
 '# BLOCKBUILDER','','THE END','',
 '## Created by','YOUR NAME HERE','',
 '## Bosses of BlockBuilder','Kai the Storm Fighter','The Shadow King','The Voider','PSYCHO FANG','',
 '## Worlds','The Overworld','The Void','Loot World','The Doom','',
 '## Special thanks','Everyone who played with you','',
 'Thanks for playing!'
];
let sw,sh;function rs(){sw=cv.width=innerWidth;sh=cv.height=innerHeight}rs();addEventListener('resize',rs);
// blocks: 0 air
const B=[null,
{n:'Dirt',c:'#8b5a2b',d:'#6e4520'},{n:'Grass',c:'#8b5a2b',d:'#6e4520',top:'#5fbf3a'},{n:'Stone',c:'#888',d:'#6d6d6d'},
{n:'Wood',c:'#a0743c',d:'#6b4a22',stripe:1},{n:'Planks',c:'#c49a5a',d:'#9c7840',plank:1},{n:'Leaves',c:'#3e9b2f',d:'#2d7a22'},
{n:'Coal',c:'#888',d:'#6d6d6d',ore:'#222'},{n:'Iron',c:'#888',d:'#6d6d6d',ore:'#d8a77a'},{n:'Diamond',c:'#4ef0e6',d:'#25b9b2'},
{n:'Emerald',c:'#888',d:'#6d6d6d',ore:'#2ee05a'},{n:'Bedrock',c:'#333',d:'#111'},{n:'Bed',bed:1},{n:'Void Stone',c:'#2a1f3d',d:'#3d2d5a'},{n:'Void Crystal',c:'#2a1f3d',d:'#3d2d5a',ore:'#c77dff'}];
// THE DOOM blocks: 15 Doom Rock, 16 Ember Block, 17 Lava (lava hurts and can't be mined)
B[15]={n:'Doom Rock',c:'#5a1a14',d:'#3a0f0b'};B[16]={n:'Ember Block',c:'#5a1a14',d:'#3a0f0b',ore:'#ff7a1a'};B[17]={n:'Lava',c:'#e8470c',d:'#ff8a1f',ore:'#ffd23f'};
const MOBS={chicken:{c:'#fff',w:16,h:16,hp:2},pig:{c:'#f4a3b4',w:26,h:18,hp:3},cow:{c:'#5a3b26',s:'#fff',w:30,h:22,hp:4},sheep:{c:'#eee',w:28,h:20,hp:3,wool:1},
 zombie:{c:'#3f9e5a',s:'#3a5bb0',w:18,h:56,hp:5,bad:1},blaster:{c:'#e0662e',w:18,h:46,hp:4,bad:1,boom:1},slime:{c:'#6fdc5a',w:24,h:24,hp:3,bad:1,slime:1},boss:{c:'#2a1840',w:64,h:96,hp:40,max:40,bad:1,boss:1,name:'Shadow King'},voider:{c:'#7100a8',w:60,h:90,hp:60,max:60,bad:1,boss:1,voider:1,name:'The Voider'}};
MOBS.kai={c:'#1f8a8a',w:22,h:56,hp:15,max:15,bad:1,boss:1,kai:1,name:'Kai the Storm Fighter'};
MOBS.fang={c:'#c4161c',w:56,h:84,hp:70,max:70,bad:1,boss:1,fang:1,name:'Psycho Fang'};
let shots=[];
function kaiAI(m){const dx=P.x+P.w/2-(m.x+m.w/2),dy=P.y-m.y;if(!m.ch&&!m.beam)m.dir=Math.sign(dx)||1;
 if(m.beam){m.beam--;m.vx=0;const bx=m.dir>0?m.x+m.w:m.x-T*12,by=m.y+16;
  if(P.x+P.w>bx&&P.x<bx+T*12&&P.y+P.h>by&&P.y<by+24)hurt(2,-m.dir)}
 else if(m.ch){m.ch--;m.vx=0;if(m.ch%8==0)snd(300+(60-m.ch)*10,.08,'sine',.06);if(!m.ch){m.beam=35;shake=10;snd(90,.6,'sawtooth',.15);say('STORM WAVE!')}}
 else{m.vx=Math.abs(dx)>T?m.dir*2.4:0;if(m.t<0&&Math.abs(dx)<T*10&&Math.abs(dy)<T*2){m.t=200+Math.random()*80;m.ch=60;say('Kai charges his Storm Wave...')}
  if(m.on&&Math.random()<.01)m.vy=-10}
 if(Math.abs(dx)<m.w/2+P.w/2+2&&P.y+P.h>m.y&&P.y<m.y+m.h)hurt(1,-m.dir);
 m.vy=Math.min(m.vy+.5,15);m.bump=0;collide(m);if(m.bump&&m.on)m.vy=-10}
// ---- PSYCHO FANG: blind, red, all teeth. It hunts you by sound, winds up, then LUNGES. ----
function fangAI(m){
 const dx=P.x+P.w/2-(m.x+m.w/2);
 if(m.dying){ // falling apart before the big explosion
  m.vx=0;m.dying++;m.hurt=0;
  if(m.dying%5==0){burst(m.x+Math.random()*m.w,m.y+Math.random()*m.h,Math.random()<.5?'#ff3020':'#ffb030',8);shake=8;snd(80+Math.random()*80,.15,'sawtooth',.12)}
  if(m.dying>=110){
   const cx=m.x+m.w/2,cy=m.y+m.h/2;
   for(let i=0;i<8;i++)burst(cx+(Math.random()-.5)*70,cy+(Math.random()-.5)*90,i%2?'#ff3020':'#ffb030',30);
   burst(cx,cy,'#fff',60);shake=45;snd(45,1.2,'sawtooth',.3);snd(130,.8,'square',.2);
   m.dead=1;fangDefeated=true;earnBlockBucks(m);ending={t:0};return;
  }
 }else{
  if(!(m.lunge>0))m.dir=Math.sign(dx)||1;
  const mad=m.hp<m.max/2;
  if(mad&&!m.mad){m.mad=1;say('PSYCHO FANG IS ENRAGED!');shake=18;snd(70,.6,'sawtooth',.2)}
  if(m.warn>0){m.warn--;m.vx=0;if(!m.warn){m.lunge=16;m.vy=-5;snd(70,.3,'sawtooth',.2)}} // wind-up, then lunge
  else if(m.lunge>0){m.lunge--;m.vx=m.dir*(mad?9:7)}
  else{
   m.vx=Math.abs(dx)>T*.8?m.dir*(mad?2.6:1.9):0;
   if(m.t<0&&Math.abs(dx)<T*10){m.t=(mad?80:120)+Math.random()*50;m.warn=22;snd(520,.25,'sawtooth',.08)}
  }
  if(Math.abs(dx)<m.w/2+P.w/2+2&&P.y+P.h>m.y&&P.y<m.y+m.h)hurt(m.lunge>0?3:2,-m.dir);
 }
 m.vy=Math.min(m.vy+.5,15);
 const lav=get(Math.floor((m.x+m.w/2)/T),Math.floor((m.y+m.h-4)/T))==17;
 if(lav)m.vy=-4; // wades through lava
 m.bump=0;collide(m);
 if(m.bump&&(m.on||lav)&&!m.dying){m.vy=-10;
  // Psycho Fang SMASHES through rock that blocks its way (never gets stuck behind spires or walls)
  const cx=Math.floor((m.dir>0?m.x+m.w+4:m.x-4)/T);
  for(let y=Math.floor(m.y/T);y<=Math.floor((m.y+m.h-1)/T);y++){const b=get(cx,y);if(b&&b!=11&&b!=17){set(cx,y,0);burst(cx*T+16,y*T+16,B[b].c,6)}}
  snd(90,.12,'square',.1)}}
// a spot on flat ground with head room, so Fang doesn't spawn inside a wall
function fangSpawnY(x){
 const t=[0,1,2].map(i=>{let y=0;while(y<H&&!solid(x+i,y))y++;return y});
 if(t.some(y=>y>=H)||Math.max(...t)-Math.min(...t)>1)return -1;
 const top=Math.min(...t);
 for(let i=0;i<3;i++)for(let j=1;j<=3;j++)if(get(x+i,top-j)!==0)return -1;
 return top}
// tries a bunch of spots 10-23 tiles away (either side) until it finds a good one
function trySpawnFang(){
 for(let i=0;i<14;i++){
  const x=Math.floor(P.x/T)+(Math.random()<.5?-1:1)*(10+(Math.random()*14|0));
  if(x<3||x>W-7)continue;
  const y=fangSpawnY(x);
  if(y>0){addMob('fang',x*T,y*T);return true}}
 return false}
// ---- the ending: screen dims, then the credits roll ----
function updateEnding(){
 const e=ending;e.t++;mobs=[];
 for(const c in k)k[c]=0;mDown=-1;
 P.vx=0;P.vy=Math.min(P.vy+.5,15);collide(P);
 for(const q of parts){q.x+=q.vx;q.y+=q.vy;q.vy+=.3;q.l--}
 parts=parts.filter(q=>q.l>0);
 if(msgT)msgT--;
 cam.x+=(P.x-sw/2-cam.x)*.12;cam.y+=(P.y-sh/2-cam.y)*.12;
 if(e.t==2)saveGame(); // your world is saved the moment you win
 if((e.t-420)*1.2>sh+60+CREDITS.length*44+60)finishEnding()}
function finishEnding(){ending=null;mobs=[];mode=null;screen='home';hardcoreDead=false}
function drawEnding(){
 const e=ending;
 g.fillStyle='rgba(0,0,0,'+Math.min(1,e.t/360)+')';g.fillRect(0,0,sw,sh); // slow fade to black
 if(e.t>420){
  const ct=(e.t-420)*1.2;g.textAlign='center';
  for(let i=0;i<CREDITS.length;i++){
   const c=CREDITS[i],y=sh+60+i*44-ct;if(y<-40||y>sh+40)continue;
   const big=c.startsWith('# '),head=c.startsWith('## ');
   g.fillStyle=big?'#ff4040':head?'#ffd84a':'#fff';
   g.font=(big?'bold 52px':head?'bold 24px':'22px')+' sans-serif';
   g.fillText(big?c.slice(2):head?c.slice(3):c,sw/2,y)}
  g.font='14px sans-serif';g.fillStyle='#888';g.fillText('Press Esc to skip',sw/2,sh-20);g.textAlign='left'}}
function rocket(){if(gunCD>0)return;gunCD=30;if(inv.ammo!==Infinity)inv.ammo--;const px=P.x+P.w/2,py=P.y+20,a=Math.atan2(my+cam.y-py,mx+cam.x-px);
 shots.push({x:px,y:py,vx:Math.cos(a)*12,vy:Math.sin(a)*12,l:90,kind:'rocket'});snd(120,.3,'sawtooth',.12);shake=4}
function craftAmmo(){if(inv[10]>=3){inv[10]-=3;inv.ammo+=10;say('U MADE 10 ROCKETS!');snd(700,.2,'sine')}else say('10 rockets need 3 emeralds')}
function boom(x,y){const cx=Math.floor(x/T),cy=Math.floor(y/T);
 for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(dx*dx+dy*dy<=5&&get(cx+dx,cy+dy)!=11)set(cx+dx,cy+dy,0);
 for(const m of mobs)if(!m.dead&&Math.hypot(m.x+m.w/2-x,m.y+m.h/2-y)<T*3)damage(m,8);
 burst(x,y,'#ddd',40);burst(x,y,'#f80',30);shake=16;snd(60,.5,'sawtooth',.2)}
function updShots(){for(const s of shots){s.x+=s.vx;s.y+=s.vy;s.l--;const hit=solid(Math.floor(s.x/T),Math.floor(s.y/T));
 if(s.kind=='void'){parts.push({x:s.x,y:s.y,vx:0,vy:0,l:8,c:'#c77dff'});if(s.x>P.x&&s.x<P.x+P.w&&s.y>P.y&&s.y<P.y+P.h){hurt(2,0);s.l=0}if(hit)s.l=0}
 else{parts.push({x:s.x,y:s.y,vx:0,vy:0,l:15,c:'#bbb'});if(hit||mobs.some(m=>!m.dead&&s.x>m.x&&s.x<m.x+m.w&&s.y>m.y&&s.y<m.y+m.h))s.l=0;if(s.l<=0)boom(s.x,s.y)}}
 shots=shots.filter(s=>s.l>0)}
function voiderAI(m){const dx=P.x+P.w/2-(m.x+m.w/2);m.dir=Math.sign(dx)||1;
 if(m.t<0){m.t=100+Math.random()*60;const ox=(Math.random()<.5?-1:1)*(T*5+Math.random()*T*6);m.x=Math.max(T,Math.min(W*T-m.w-T,P.x+ox));m.y=Math.max(T,Math.min(H*T-m.h-T,P.y+(Math.random()-.5)*T*4));burst(m.x+m.w/2,m.y+m.h/2,'#c77dff',22);say('THE VOIDER TELEPORTED!');shake=5}
 if(Math.abs(dx)<m.w/2+P.w/2&&Math.abs(P.y-m.y)<m.h)hurt(2,-m.dir);
 if(Math.random()<.025){const a=Math.atan2(P.y+20-(m.y+30),P.x+10-(m.x+m.w/2));shots.push({x:m.x+m.w/2,y:m.y+30,vx:Math.cos(a)*6,vy:Math.sin(a)*6,l:100,kind:'void'})}
 m.vx=0;m.vy=0;
}
function bossAI(m){const dx=P.x+P.w/2-(m.x+m.w/2);m.dir=Math.sign(dx)||1;
 if(m.on){if(m.air){m.air=0;shake=14;snd(60,.4,'sawtooth',.2);burst(m.x+m.w/2,m.y+m.h,'#7a3cc0',30);
   if(Math.abs(dx)<T*4&&Math.abs(P.y+P.h-(m.y+m.h))<T*2)hurt(3,-m.dir)}
  m.vx=m.dir*1.3;if(m.t<0&&Math.abs(dx)<T*14){m.t=120+Math.random()*60;m.vy=-13;m.vx=Math.max(-6,Math.min(6,dx/40));m.air=1}}
 if(Math.abs(dx)<m.w/2+P.w/2+2&&P.y+P.h>m.y&&P.y<m.y+m.h)hurt(2,-m.dir);
 m.vy=Math.min(m.vy+.5,15);m.bump=0;collide(m);if(m.bump&&m.on){m.vy=-10;m.air=1}}
const EGGS=['chicken','pig','cow','sheep','zombie','blaster','slime','kai','boss','voider','fang'];
let bar=[1,2,3,4,5,6,7,8,9,10,12,13,14,15,16,'sword','gun','baz','pball'],lasers=[],gunCD=0,mode=null,lastSp=0,hardcoreDead=false,ending=null,fangDefeated=false,doomTimer=0;
function startMode(md){dismissWelcome();screen='game';mode=md;welcomeTimer=0;hardcoreDead=false;ending=null;fangDefeated=false;doomTimer=0;portalLock=false;sel=0;P.hp=10;P.fly=false;P.inv=0;P.x=W/2*T;P.y=(hgt[W/2]-4)*T;P.vx=P.vy=0;dim=0;w=worlds[0];mobs=[];shots=[];lasers=[];time=0;inv.wool=0;inv.ammo=0;for(let i=1;i<=16;i++)inv[i]=(i<7?20:0);inv.sword=0;inv.gun=0;inv.baz=0;inv.pball=0;bar=[1,2,3,4,5,6,7,8,9,10,12,13,14,15,16,'sword','gun','baz','pball'];if(md=='c'){bar=bar.concat(multiplayer?EGGS.filter(e=>!MOBS[e].bad):EGGS);for(let i=1;i<=16;i++)inv[i]=Infinity;inv.sword=2;inv.gun=1;inv.baz=1;inv.ammo=Infinity;inv.pball=1;say('Creative mode: double-tap jump to fly!')}else if(md=='z'){say('Zen Mode: peaceful building and mining!')}else say(md=='h'?'HARDCORE mode: one life only!':multiplayer?'Peaceful Survival: no monsters, just friends!':'Survival mode: good luck!');cam.x=P.x-sw/2;cam.y=P.y-sh/2;au()}
function tapSpace(){if(mode!='c')return;const n=performance.now();if(n-lastSp<300){P.fly=!P.fly;P.vy=0;say(P.fly?'Flying':'Landed')}lastSp=n}
const inv={wool:0,ammo:0};for(let i=1;i<=16;i++)inv[i]=i<7?20:0;

// BLOCKBUCKS SHOP: wallet is saved separately so it survives starting a new world.
let blockBucks=0,shopOpen=false,shopScroll=0;
const shopItems=[
 {id:'red_cap',name:'Red Cap',kind:'hat',price:40,desc:'A bright red baseball cap'},
 {id:'crown',name:'Golden Crown',kind:'hat',price:180,desc:'Rule the block kingdom'},
 {id:'halo',name:'Glowing Halo',kind:'hat',price:250,desc:'A floating golden halo'},
 {id:'blue_cape',name:'Blue Cape',kind:'cape',price:100,desc:'A flowing royal-blue cape'},
 {id:'angel_wings',name:'Angel Wings',kind:'wings',price:220,desc:'White pixel wings'},
 {id:'shadow_aura',name:'Shadow Aura',kind:'aura',price:300,desc:'Dark purple energy'},
 {id:'blue_aura',name:'Blue Plasma Aura',kind:'aura',price:180,desc:'Bright blue body-wide glow'},
 {id:'neon_aura',name:'Neon Pulse Aura',kind:'aura',price:260,desc:'Electric cyan and magenta glow'},
 {id:'fire_aura',name:'Inferno Aura',kind:'aura',price:240,desc:'Flames surround your body'},
 {id:'ice_aura',name:'Frost Aura',kind:'aura',price:220,desc:'Icy blue shimmering energy'},
 {id:'emerald_aura',name:'Emerald Aura',kind:'aura',price:200,desc:'Bright green energy field'},
 {id:'gold_skin',name:'Gold Armor Style',kind:'skin',price:150,desc:'Golden player outfit'},
 {id:'lime_skin',name:'Lime Explorer Style',kind:'skin',price:90,desc:'Bright green player outfit'},
 {id:'neon_theme',name:'Neon World Theme',kind:'theme',price:350,desc:'Neon colors and glowing blocks'},
 {id:'sunset_theme',name:'Sunset World Theme',kind:'theme',price:280,desc:'Warm sunset colors'}
];
let ownedCosmetics=[],equipped={hat:'',cape:'',wings:'',aura:'',skin:'',theme:''};
try{const wallet=JSON.parse(localStorage.getItem('BlockBuilder_wallet')||'null');if(wallet){blockBucks=Math.max(0,Number(wallet.blockBucks)||0);ownedCosmetics=Array.isArray(wallet.ownedCosmetics)?wallet.ownedCosmetics:[];equipped=Object.assign(equipped,wallet.equipped||{})}}catch(e){}}
function saveWallet(){try{localStorage.setItem('BlockBuilder_wallet',JSON.stringify({blockBucks,ownedCosmetics,equipped}))}catch(e){}}const mobRewards={zombie:10,slime:8,blaster:15,kai:150,boss:200,voider:300,fang:500};
function earnBlockBucks(m){const amount=mobRewards[m.type]||0;if(amount){blockBucks+=amount;saveWallet();say('+'+amount+' BlockBucks! Total: '+blockBucks);snd(980,.22,'triangle',.12)}}
function buyShopItem(item){
 if(ownedCosmetics.includes(item.id)){
  if(equipped[item.kind]===item.id){equipped[item.kind]='';say('Unequipped '+item.name+'.')}
  else{equipped[item.kind]=item.id;say('Equipped '+item.name+'!')}
  saveWallet();return;
 }
 if(blockBucks<item.price){say('You need '+(item.price-blockBucks)+' more BlockBucks!');return;}
 blockBucks-=item.price;ownedCosmetics.push(item.id);equipped[item.kind]=item.id;saveWallet();say('Purchased '+item.name+'!');snd(850,.25,'sine',.12);saveGame();
}
function shopLayout(){
 const cols=sw<620?1:2,gap=8,cw=cols===1?Math.min(460,sw-28):Math.min(330,(sw-40)/2),ch=56;
 const rows=Math.ceil(shopItems.length/cols),visible=Math.max(1,Math.floor((sh-190)/(ch+gap))),maxScroll=Math.max(0,rows-visible);
 shopScroll=Math.max(0,Math.min(maxScroll,shopScroll));
 return {cols,gap,cw,ch,rows,visible,maxScroll,startX:(sw-(cols*cw+(cols-1)*gap))/2,startY:116};
}
function drawShop(){
 g.fillStyle='rgba(5,10,25,.97)';g.fillRect(0,0,sw,sh);g.textAlign='center';
 g.fillStyle='#ffd84a';g.font='bold 30px sans-serif';g.fillText('BLOCKBUILDER SHOP',sw/2,38);
 g.fillStyle='#fff';g.font='bold 18px sans-serif';g.fillText('🪙 '+blockBucks+' BlockBucks',sw/2,68);
 g.font='12px sans-serif';g.fillStyle='#cbd8ed';g.fillText('Click to buy or equip. Press B or Esc to close. Defeat hostile mobs to earn BlockBucks.',sw/2,94);
 g.fillStyle='#8b3030';g.fillRect(sw-54,14,40,34);g.strokeStyle='#fff';g.strokeRect(sw-54,14,40,34);g.fillStyle='#fff';g.font='bold 22px sans-serif';g.fillText('×',sw-34,39);
 const L=shopLayout();g.save();g.beginPath();g.rect(0,108,sw,sh-154);g.clip();
 for(let i=0;i<shopItems.length;i++){
  const row=Math.floor(i/L.cols);if(row<shopScroll||row>=shopScroll+L.visible)continue;
  const it=shopItems[i],x=L.startX+(i%L.cols)*(L.cw+L.gap),y=L.startY+(row-shopScroll)*(L.ch+L.gap);
  const owned=ownedCosmetics.includes(it.id),active=equipped[it.kind]===it.id;
  g.fillStyle=active?'#315c46':owned?'#34445d':'#26344b';g.fillRect(x,y,L.cw,L.ch);
  g.strokeStyle=active?'#8cffb0':'#8194b5';g.lineWidth=2;g.strokeRect(x,y,L.cw,L.ch);
  g.textAlign='left';g.fillStyle='#fff';g.font='bold 14px sans-serif';g.fillText(it.name,x+9,y+20);
  g.font='11px sans-serif';g.fillStyle='#cbd8ed';g.fillText(it.desc,x+9,y+40,Math.max(80,L.cw-18));
  g.textAlign='right';g.fillStyle=owned?(active?'#8cffb0':'#ffd84a'):'#ffd84a';g.font='bold 11px sans-serif';
  const status=owned?(active?'EQUIPPED · CLICK TO REMOVE':'OWNED · CLICK TO EQUIP'):(it.price+' BB');
  g.fillText(status,x+L.cw-8,y+20,Math.max(55,L.cw*.48));
 }
 g.restore();
 g.textAlign='center';g.fillStyle='#fff';g.font='12px sans-serif';
 if(L.maxScroll)g.fillText('Scroll to see more items  •  '+(shopScroll+1)+' / '+(L.maxScroll+1),sw/2,sh-24);
 g.textAlign='left';
}
function shopClick(x,y){
 if(x>sw-60&&x<sw-8&&y>8&&y<54){shopOpen=false;return;}
 const L=shopLayout();if(y<L.startY||y>L.startY+L.visible*(L.ch+L.gap))return;
 const col=Math.floor((x-L.startX)/(L.cw+L.gap));if(col<0||col>=L.cols)return;
 const row=Math.floor((y-L.startY)/(L.ch+L.gap))+shopScroll;
 const i=row*L.cols+col;if(i>=0&&i<shopItems.length)buyShopItem(shopItems[i]);
}
function drawPlayerCosmetics(x,y){
 if(equipped.aura){const colors={shadow_aura:'#9b4dff',blue_aura:'#35cfff',neon_aura:'#ff4de1',fire_aura:'#ff682e',ice_aura:'#9cecff',emerald_aura:'#42f078'};g.strokeStyle=colors[equipped.aura]||'#fff';g.lineWidth=3;g.strokeRect(x-4,y-4,28,62);}
 if(equipped.wings==='angel_wings'){g.fillStyle='#f4f7ff';g.fillRect(x-10,y+20,9,22);g.fillRect(x+21,y+20,9,22);g.fillRect(x-7,y+15,7,8);g.fillRect(x+20,y+15,7,8);}
 if(equipped.cape==='blue_cape'){g.fillStyle='#1768c5';g.fillRect(x-2,y+17,24,34);g.fillStyle='#4b9cff';g.fillRect(x+1,y+19,4,27);}
 if(equipped.hat==='red_cap'){g.fillStyle='#e32d36';g.fillRect(x+1,y-5,18,6);g.fillRect(x+13,y-1,10,3);}
 else if(equipped.hat==='crown'){g.fillStyle='#ffd43b';g.fillRect(x+2,y-8,16,7);g.fillRect(x+2,y-12,4,5);g.fillRect(x+8,y-14,4,7);g.fillRect(x+14,y-12,4,5);}
 else if(equipped.hat==='halo'){g.strokeStyle='#ffe66d';g.lineWidth=3;g.beginPath();g.ellipse(x+10,y-8,12,4,0,0,Math.PI*2);g.stroke();}
}
let welcomeTimer=0;
let screen='home';
let showFirstWelcome=false;
try { showFirstWelcome=!localStorage.getItem('BlockBuilder_welcome_seen'); } catch(e) { showFirstWelcome=true; }
function dismissWelcome(){showFirstWelcome=false;try{localStorage.setItem('BlockBuilder_welcome_seen','yes')}catch(e){}}
let time=0;const DAY=7200,NIGHT=7200;const isNight=()=>time%(DAY+NIGHT)>=DAY;let spawn=null,msg='',msgT=0;
const say=s=>{msg=s;msgT=150};
let sel=0;
let w=new Uint8Array(W*H),dim=0;
let socket=null,multiplayer=false,roomCode='',playerName='Player',remotePlayers={},lastNetSend=0,applyingRemote=false,chatLog=[],chatOpen=false,chatText='',pvpCD=0,joystickAxis=0;
const get=(x,y)=>x<0||x>=W||y<0?0:y>=H?(dim?0:11):w[y*W+x];
const set=(x,y,v)=>{if(x>=0&&x<W&&y>=0&&y<H){w[y*W+x]=v;if(multiplayer&&!applyingRemote&&socket&&socket.connected&&dim===0)socket.emit('blockChange',{x,y,v});}};
function stopOnline(){multiplayer=false;roomCode='';remotePlayers={};chatLog=[];chatOpen=false;chatText='';if(socket){socket.disconnect();socket=null;}}
function addChat(name,text,sys){chatLog.push({name,text,sys,t:performance.now()});if(chatLog.length>30)chatLog.shift()}
function connectOnline(action,code,hostMode){
 if(typeof io!=='function'){say('Socket.IO is missing. Start the BlockBuilder server and check index.html.');return;}
 playerName=(prompt('Choose your player name:','Player')||'Player').trim().slice(0,16)||'Player';
 if(action==='create'){multiplayer=true;startMode(hostMode||'s');}
 socket=io();
 socket.on('connect',()=>{if(action==='create')socket.emit('createRoom',{name:playerName,mode:hostMode||'s',world:Array.from(worlds[0])});else socket.emit('joinRoom',{name:playerName,code});});
 socket.on('roomCreated',data=>{multiplayer=true;roomCode=data.code;remotePlayers={};say('Room '+roomCode+' created! Share the code with friends.');});
 socket.on('roomJoined',data=>{multiplayer=true;roomCode=data.code;remotePlayers=data.players||{};startMode(data.mode||'s');worlds[0]=new Uint8Array(data.world);w=worlds[0];dim=0;P.x=(W/2)*T;P.y=(hgt[Math.floor(W/2)]-3)*T;P.vx=P.vy=0;cam.x=P.x-sw/2;cam.y=P.y-sh/2;say('Joined room '+roomCode+'!');});
 socket.on('playerJoined',p=>{remotePlayers[p.id]=p;say((p.name||'A player')+' joined!');addChat('',(p.name||'A player')+' joined the room',1);});
 socket.on('playerMoved',p=>{if(p.id!==socket.id)remotePlayers[p.id]=p;});
 socket.on('playerDamaged',data=>{if(!data)return;if(data.id===socket.id){P.hp=data.hp;if(data.respawn){P.x=data.x;P.y=data.y;P.vx=P.vy=0;}P.inv=24;say(data.respawn?'You were defeated! Respawned.':'You were hit by '+(data.by||'another player')+'!');}else if(remotePlayers[data.id]){Object.assign(remotePlayers[data.id],{hp:data.hp,x:data.x,y:data.y});if(data.respawn)addChat('',(remotePlayers[data.id].name||'A player')+' was defeated and respawned',1);}});
 socket.on('playerLeft',id=>{const p=remotePlayers[id];if(p)addChat('',(p.name||'A player')+' left the room',1);delete remotePlayers[id];});
 socket.on('chat',c=>{if(c&&c.text)addChat(c.name||'Player',String(c.text))});
 socket.on('blockChanged',b=>{if(dim===0){applyingRemote=true;set(b.x,b.y,b.v);applyingRemote=false;}});
 socket.on('roomError',m=>{say(m||'Could not join that room.');stopOnline();mode=null;screen='online';});
 socket.on('disconnect',()=>{if(multiplayer){say('Disconnected from multiplayer server.');multiplayer=false;remotePlayers={};}});
 socket.on('connect_error',()=>{say('Could not reach the BlockBuilder server. Is it running?');stopOnline();mode=null;screen='online';});
}

// generate
let hgt=[];{let h=35;for(let x=0;x<W;x++){h+=Math.round((Math.random()-.5)*2);h=Math.max(25,Math.min(45,h));hgt[x]=h}}
for(let x=0;x<W;x++){const h=hgt[x];for(let y=h;y<H;y++){let v=y==h?2:y<h+4?1:3;
 if(v==3){const r=Math.random(),d=y-h;if(r<.04)v=7;else if(r<.065)v=8;else if(d>25&&r<.075)v=9;else if(d>15&&r<.08)v=10}
 if(y==H-1)v=11;set(x,y,v)}
 if(x>3&&x<W-3&&Math.random()<.08&&get(x-2,hgt[x-2]-1)!=4){const th=4+(Math.random()*2|0);for(let i=1;i<=th;i++)set(x,h-i,4);
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=0;dy++)if(Math.abs(dx)+Math.abs(dy)<4&&!get(x+dx,h-th+dy))set(x+dx,h-th+dy,6);set(x,h-th-1,6)}}
function genVoid(){const v=new Uint8Array(W*H),put=(x,y,b)=>{if(x>=0&&x<W&&y>=0&&y<H)v[y*W+x]=b};
 const isl=(cx,cy,r)=>{const ry=(r>>1)+1;for(let dx=-r;dx<=r;dx++)for(let dy=0;dy<=ry;dy++)if(dx*dx/(r*r)+dy*dy/(ry*ry)<=1)put(cx+dx,cy+dy,Math.random()<.07?14:13)};
 isl(W/2,40,8);for(let i=0;i<45;i++)isl(Math.random()*W|0,12+Math.random()*65|0,2+Math.random()*6|0);return v}
function genLoot(){
 const v=new Uint8Array(W*H);
 for(let x=0;x<W;x++){
  const h=37+Math.round(Math.sin(x*.09)*3+Math.sin(x*.027)*4);
  for(let y=h;y<H;y++)v[y*W+x]=9;
 }
 return v;
}
function genDoom(){
 const v=new Uint8Array(W*H),put=(x,y,b)=>{if(x>=0&&x<W&&y>=0&&y<H)v[y*W+x]=b};
 const h=[],lv=[];
 for(let x=0;x<W;x++){h[x]=Math.round(40+Math.sin(x*.07)*4+Math.sin(x*.19)*2+Math.sin(x*.031)*5);lv[x]=0}
 for(let x=W/2-8;x<=W/2+8;x++)h[x]=40; // flat, lava-free landing zone in the middle

 for(let i=0;i<16;i++){ // lava lakes (never touching each other, so every shore stays climbable)
  const wd=6+(Math.random()*9|0),a=8+(Math.random()*(W-wd-17)|0),b=a+wd;
  if(b>W/2-14&&a<W/2+14)continue;
  let busy=false;for(let x=a-16;x<=b+16;x++)if(lv[x])busy=true;
  if(busy)continue;
  const L=Math.max(h[a-1],h[b+1]);
  for(let d=1;d<=14;d++)for(const x of[a-d,b+d])if(x>=0&&x<W&&Math.abs(x-W/2)>9)h[x]=Math.max(h[x],L-1-d); // gentle shore: walls max 2 high
  for(let x=a;x<=b;x++){h[x]=L+3+(Math.random()*3|0);lv[x]=L}
 }
 for(let x=0;x<W;x++){
  if(lv[x])for(let y=lv[x];y<h[x];y++)put(x,y,17);
  for(let y=h[x];y<H;y++){const d=y-h[x],r=Math.random();
   put(x,y,y==H-1?11:r<.05?16:d>10&&r<.065?9:d>4&&r<.09?8:15)}
 }
 for(let i=0;i<14;i++){ // tall rock spires with a glowing ember on top
  const x=6+(Math.random()*(W-12)|0);
  if(Math.abs(x-W/2)<12||lv[x-3]||lv[x-2]||lv[x-1]||lv[x]||lv[x+1]||lv[x+2]||lv[x+3])continue; // keep lake shores clear
  const ht=5+(Math.random()*9|0);
  for(let j=1;j<=ht;j++)put(x,h[x]-j,15);
  put(x,h[x]-ht-1,16);
 }
 return v}
let worlds=[w,genVoid(),genLoot(),genDoom()],savedPos=[null,null,null,null],savedMobs=[[],[],[],[]];
function travelTo(target){
 savedPos[dim]=P.y>H*T-P.h?null:{x:P.x,y:P.y};savedMobs[dim]=mobs; // fell out of the world? forget that spot
 dim=target;w=worlds[dim];mobs=savedMobs[dim];shots=[];lasers=[];
 const s=savedPos[dim]&&savedPos[dim].y<H*T-P.h?savedPos[dim]:null;
 if(s){P.x=s.x;P.y=s.y}
 else if(dim==0){P.x=W/2*T;P.y=(hgt[W/2]-3)*T}
 else if(dim==1){P.x=W/2*T;P.y=40*T-P.h}
 else if(dim==3){P.x=W/2*T;let y=0;while(y<H&&!solid(W/2,y))y++;P.y=y*T-P.h}
 else{P.x=W/2*T;let y=0;while(y<H&&!get(W/2,y))y++;P.y=y*T-P.h}
 P.vy=0;P.vx=0;cam.x=P.x-sw/2;cam.y=P.y-sh/2;diamondPortalCD=60;portalLock=true;
 burst(P.x+10,P.y+28,dim==2?'#4ef0e6':dim==3?'#ff6a1a':'#c77dff',40);shake=12;
 snd(200,.5,'sine',.15);snd(600,.5,'sine',.1);
 say(dim==1?'Welcome to THE VOID':dim==2?'Welcome to LOOT WORLD':dim==3?'Welcome to THE DOOM':'Back to the Overworld');
}
function travel(){travelTo(dim==0?1:0)}
const solid=(x,y)=>{const b=get(x,y);return b>0&&b!=12&&b!=17};
const P={x:W/2*T,y:(hgt[W/2]-3)*T,vx:0,vy:0,w:20,h:56,hp:10,on:0,inv:0};
let mobs=[],parts=[],shake=0,cam={x:0,y:0},diamondPortalCD=0,portalLock=false;// A portal is a 4-block-wide by 6-block-tall rectangle.
// Its complete outside border must be diamond blocks (block ID 9) for LOOT WORLD,
// or Void Crystal blocks (block ID 14) for THE DOOM.
function standingInPortal(frame){
 const px=Math.floor((P.x+P.w/2)/T),py=Math.floor((P.y+P.h/2)/T);
 for(let top=py-5;top<=py;top++)for(let left=px-3;left<=px;left++){
  let valid=true;
  for(let y=0;y<6&&valid;y++)for(let x=0;x<4;x++){
   const border=x==0||x==3||y==0||y==5;
   if(border?get(left+x,top+y)!=frame:get(left+x,top+y)!=0){valid=false;break}
  }
  const inside=P.x+P.w>(left+1)*T&&P.x<(left+3)*T&&
   P.y+P.h>(top+1)*T&&P.y<(top+5)*T;
  if(valid&&inside)return true;
 }
 return false;
}
function collide(o){o.on=0;o.x+=o.vx;hitX(o);o.y+=o.vy;hitY(o)}
function hitX(o){for(let y=Math.floor(o.y/T);y<=Math.floor((o.y+o.h-1)/T);y++)for(let x=Math.floor(o.x/T);x<=Math.floor((o.x+o.w-1)/T);x++)if(solid(x,y)){if(o.vx>0)o.x=x*T-o.w;else if(o.vx<0)o.x=(x+1)*T;o.vx=0;o.bump=1;return}}
function hitY(o){for(let y=Math.floor(o.y/T);y<=Math.floor((o.y+o.h-1)/T);y++)for(let x=Math.floor(o.x/T);x<=Math.floor((o.x+o.w-1)/T);x++)if(solid(x,y)){if(o.vy>0){o.y=y*T-o.h;o.on=1}else o.y=(y+1)*T;o.vy=0;return}}
// audio
let ac;function snd(f,d=.08,t='square',v=.08){if(!ac)return;const o=ac.createOscillator(),gn=ac.createGain();o.type=t;o.frequency.value=f;gn.gain.setValueAtTime(v,ac.currentTime);gn.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(gn).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
function au(){if(!ac)ac=new AudioContext();ac.resume()}// input
const k={};
addEventListener('keydown',e=>{
 au();
 if(!mode){
  if(e.code=='Escape'){
   if(screen=='hostmode')screen='online';else if(screen=='online'||screen=='modes')screen='home';
   return;
  }
  if(screen=='hostmode'){
   if(e.code=='KeyS')connectOnline('create',null,'s');
   if(e.code=='KeyC')connectOnline('create',null,'c');
   if(e.code=='KeyZ')connectOnline('create',null,'z');
  }
  if(screen=='modes'){
   if(e.code=='KeyS')startMode('s');
   if(e.code=='KeyC')startMode('c');
   if(e.code=='KeyH')startMode('h');
   if(e.code=='KeyZ')startMode('z');
   if(e.code=='KeyL')loadGame();
  }
  return;
 }
 if(chatOpen){
  e.preventDefault();
  if(e.code=='Enter'){const t=chatText.trim();if(t&&socket&&socket.connected)socket.emit('chat',{text:t});chatOpen=false;chatText=''}
  else if(e.code=='Escape'){chatOpen=false;chatText=''}
  else if(e.code=='Backspace')chatText=chatText.slice(0,-1);
  else if(e.key.length==1&&!e.ctrlKey&&!e.metaKey&&chatText.length<80)chatText+=e.key;
  return;
 }
 if(shopOpen){if(e.code=='Escape'||e.code=='KeyB'){shopOpen=false;for(const c in k)k[c]=0;}return}
 if(e.code=='KeyB'&&!e.repeat){shopOpen=true;shopScroll=0;for(const c in k)k[c]=0;return}
 if(multiplayer&&(e.code=='Enter'||e.code=='KeyT')&&!e.repeat){e.preventDefault();chatOpen=true;chatText='';for(const c in k)k[c]=0;return}
 if(e.code=='KeyV')saveGame();
 if(e.code=='KeyL')loadGame();
 if(e.code=='Escape'){
  saveGame();if(multiplayer)stopOnline();mode=null;screen='home';hardcoreDead=false;
  say('Saved and quit to menu');k[e.code]=0;return;
 }
 if(e.code=='Space'&&!e.repeat)tapSpace();
 k[e.code]=1;
 const n=+e.key;if(n>=1&&n<=9)sel=n-1;if(e.key=='0')sel=9;
});addEventListener('keyup',e=>k[e.code]=0);
addEventListener('wheel',e=>{if(shopOpen){shopScroll=Math.max(0,shopScroll+(e.deltaY>0?1:-1));shopLayout();return;}sel=(sel+(e.deltaY>0?1:-1)+bar.length)%bar.length});
const hs=()=>Math.min(1,sw/(bar.length*48+16));
let mx=0,my=0,mDown=-1,mineT=0,mineAt=null,placeMode=0;
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{au();mx=e.clientX;my=e.clientY;
 if(!mode){
  if(screen=='home'){
   if(my>sh/2-35&&my<sh/2+65){
    if(mx>sw/2-230&&mx<sw/2-10){dismissWelcome();screen='modes';}
    else if(mx>sw/2+10&&mx<sw/2+230){dismissWelcome();screen='online';}
   }
   return;
  }
  if(screen=='online'){
   if(mx>sw/2-145&&mx<sw/2+145){
    if(my>sh/2-45&&my<sh/2+20)screen='hostmode';
    else if(my>sh/2+30&&my<sh/2+95){const code=(prompt('Enter your friends’ room code:','')||'').trim().toUpperCase();if(code)connectOnline('join',code);}
    else if(my>sh/2+105&&my<sh/2+175)screen='home';
   }
   return;
  }
  if(screen=='hostmode'){
   if(Math.abs(mx-sw/2)<150){
    if(my>sh/2-120&&my<sh/2-60)connectOnline('create',null,'s');
    else if(my>sh/2-45&&my<sh/2+15)connectOnline('create',null,'c');
    else if(my>sh/2+30&&my<sh/2+90)connectOnline('create',null,'z');
    else if(my>sh/2+105&&my<sh/2+165)screen='online';
   }
   return;
  }
  if(screen=='modes'){
   if(Math.abs(mx-sw/2)<150){
    if(my>sh/2-120&&my<sh/2-60)startMode('s');
    else if(my>sh/2-45&&my<sh/2+15)startMode('c');
    else if(my>sh/2+30&&my<sh/2+90)startMode('h');
    else if(my>sh/2+105&&my<sh/2+165)startMode('z');
    else if(my>sh/2+180&&my<sh/2+240)loadGame();
   }
   return;
  }
  return;
 }
 if(ending)return;
 if(shopOpen){shopClick(mx,my);return;}
 if(mx>=sw-154&&mx<=sw-10&&my>=48&&my<=88){shopOpen=true;shopScroll=0;return;}
 const S=hs(),lx=sw/2+(mx-sw/2)/S,ly=sh+(my-sh)/S;
 if(ly>sh-70&&Math.abs(lx-sw/2)<bar.length*24){sel=Math.floor((lx-(sw/2-bar.length*24))/48);return}
 if(bar[sel]=='gun'&&inv.gun){shoot();return}
 if(bar[sel]=='pball'){if(inv.pball)travel();else if(inv[9]>=2&&inv[10]>=2&&inv[8]>=2&&inv[7]>=2){inv[9]-=2;inv[10]-=2;inv[8]-=2;inv[7]-=2;inv.pball=1;say('Crafted a Portal Ball! Click to travel');snd(900,.3,'sine')}
  else say('Portal Ball needs 2 diamonds + 2 emeralds + 2 iron + 2 coal');return}
 if(bar[sel]=='baz'){if(!inv.baz){if(inv[9]>=5&&inv[3]>=3){inv[9]-=5;inv[3]-=3;inv.baz=1;inv.ammo+=10;say('Crafted a Bazooka with 10 rockets!');snd(700,.3,'sine')}else say('A Bazooka needs 5 diamonds + 3 stone')}else if(e.button==2||!inv.ammo)craftAmmo();else rocket();return}
 const touch=e.pointerType=='touch';mDown=touch?(placeMode?2:0):e.button;if(mDown==2)use();
 else if(mDown==0&&attackRemoteAt(mx,my)){mDown=-1;return}
 else if(mDown==0){const t=tile();if(!solid(t.x,t.y)&&!mobAt()){use();mDown=-1}}});
cv.addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});addEventListener('pointerup',()=>{mDown=-1;mineAt=null});
function attackRemoteAt(screenX,screenY){
 if(!multiplayer||!socket||!socket.connected||pvpCD>0)return false;
 const wx=screenX+cam.x,wy=screenY+cam.y;
 let target=null,best=Infinity;
 for(const id in remotePlayers){const p=remotePlayers[id];if(!p||(p.d||0)!==dim)continue;
  const cx=p.x+10,cy=p.y+28,dist=Math.hypot(wx-cx,wy-cy),range=Math.hypot(P.x+P.w/2-cx,P.y+P.h/2-cy);
  if(dist<Math.max(24,T*.9)&&range<T*4&&range<best){best=range;target=id;}}
 if(!target)return false;
 const damage=bar[sel]==='sword'?(inv.sword===2?5:inv.sword===1?3:1):1;
 socket.emit('playerAttack',{targetId:target,damage});pvpCD=18;snd(260,.08,'square');return true;
}
const tb={bl:'ArrowLeft',br:'ArrowRight',bj:'Space',bd:'KeyS'};
const joystick=document.getElementById('joystick'),joystickKnob=document.getElementById('joystick-knob');
if(joystick&&joystickKnob){let joyPointer=null;const moveJoy=e=>{const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,lim=r.width*.34,len=Math.hypot(dx,dy)||1,n=Math.min(1,len/lim);joystickAxis=Math.max(-1,Math.min(1,dx/lim));joystickKnob.style.transform=`translate(${dx/len*lim*n}px,${dy/len*lim*n}px)`;};
 joystick.addEventListener('pointerdown',e=>{e.preventDefault();joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoy(e);});
 joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveJoy(e);});
 const endJoy=e=>{if(e.pointerId!==joyPointer)return;joyPointer=null;joystickAxis=0;joystickKnob.style.transform='translate(0,0)';};
 joystick.addEventListener('pointerup',endJoy);joystick.addEventListener('pointercancel',endJoy);}
const bj=document.getElementById('bj');
if(bj){
 bj.addEventListener('pointerdown',e=>{e.preventDefault();au();k.Space=1;tapSpace()});
 bj.addEventListener('pointerup',()=>k.Space=0);
 bj.addEventListener('pointerleave',()=>k.Space=0);
 bj.addEventListener('pointercancel',()=>k.Space=0);
}
if(typeof matchMedia==='function' && matchMedia('(pointer:coarse)').matches){
 const touchPanel=document.getElementById('t');
 if(touchPanel)touchPanel.style.display='flex';
 for(const id in tb){
  const el=document.getElementById(id);
  if(el){
   el.onpointerdown=e=>{au();k[tb[id]]=1};
   el.onpointerup=el.onpointerleave=el.onpointercancel=()=>k[tb[id]]=0;
  }
 }
 const bm=document.getElementById('bm');
 if(bm)bm.onpointerdown=e=>{e.preventDefault();placeMode^=1;bm.textContent=placeMode?'🧱':'⛏'};
 const ba=document.getElementById('ba');if(ba)ba.onpointerdown=e=>{e.preventDefault();const p=Object.values(remotePlayers).filter(p=>(p.d||0)===dim).sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y))[0];if(p)attackRemoteAt(p.x+10-cam.x,p.y+28-cam.y);else if(hitMob()){}else say('No player close enough to attack!')};
}
const tile=()=>({x:Math.floor((mx+cam.x)/T),y:Math.floor((my+cam.y)/T)});
const near=t=>Math.hypot((t.x+.5)*T-(P.x+P.w/2),(t.y+.5)*T-(P.y+P.h/2))<T*5;
function addMob(type,x,y){const m=MOBS[type];mobs.push({type,...m,x,y:y-m.h,vx:0,vy:0,dir:1,t:0,fuse:0})}
function use(){const t=tile();if(!near(t))return;const it=bar[sel]; if(get(t.x,t.y)==12){if(isNight()&&!mobs.some(m=>m.boss||m.bad&&Math.abs(m.x-P.x)<T*8)){time=Math.ceil(time/(DAY+NIGHT))*(DAY+NIGHT);mobs=mobs.filter(m=>!m.bad);say('Good morning!')}
  else if(isNight())say("You can't sleep, monsters are nearby!");else say('You can only sleep at night');spawn={x:t.x*T,y:t.y*T-P.h};say(msg+' (spawn point set)');return}
 if(it=='sword'){if(inv.sword==2)say('Diamond Sword: the best there is!');
  else if(inv.sword==1){if(inv[9]>=2){inv[9]-=2;inv.sword=2;say('Upgraded to a Diamond Sword! +4 damage');snd(990,.3,'sine');burst(P.x+10,P.y,'#4ef0e6',25)}else say('Upgrade needs 2 diamonds')}
  else if(inv[5]>=4&&inv[8]>=2){inv[5]-=4;inv[8]-=2;inv.sword=1;say('Crafted an Iron Sword! +2 damage');snd(700,.2,'sine')}else say('A sword needs 4 planks + 2 iron');return}
 if(it=='gun'){if(inv.gun)return;if(inv[9]>=1&&inv[10]>=1&&inv[3]>=2){inv[9]--;inv[10]--;inv[3]-=2;inv.gun=1;say('Crafted a Lazer Gun! Click to fire');snd(1200,.3,'sine')}else say('A Lazer Gun needs 1 diamond + 1 emerald + 2 stone');return}
 if(typeof it=='string'){if(mode!='c')return;if(solid(t.x,t.y))return;if(MOBS[it].bad&&!isNight()&&mode!='c'){say('Hostile mobs only come out at night!');return}
  addMob(it,t.x*T,t.y*T+T);burst(t.x*T+16,t.y*T+16,'#fff',10);snd(600,.15,'sine');return}
 if(solid(t.x,t.y)||get(t.x,t.y))return;
 if(it==12&&!inv[12]){if(inv.wool>=3&&inv[5]>=3){inv.wool-=3;inv[5]-=3;inv[12]++;say('Crafted a bed!')}else{say('A bed needs 3 wool + 3 planks');return}}
 if(!inv[it])return;
 const r={x:t.x*T,y:t.y*T};if(r.x<P.x+P.w&&r.x+T>P.x&&r.y<P.y+P.h&&r.y+T>P.y)return;
 set(t.x,t.y,it);inv[it]--;snd(220,.06)}
function burst(x,y,c,n){for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*6,vy:-Math.random()*5,l:30,c})}
function mobAt(){const wx=mx+cam.x,wy=my+cam.y;return mobs.some(m=>wx>m.x&&wx<m.x+m.w&&wy>m.y&&wy<m.y+m.h)}
function shoot(){if(gunCD>0)return;gunCD=12;const px=P.x+P.w/2,py=P.y+20,a=Math.atan2(my+cam.y-py,mx+cam.x-px);
 lasers.push({x:px,y:py,vx:Math.cos(a)*16,vy:Math.sin(a)*16,l:50});snd(1400,.12,'sawtooth',.06)}
function damage(m,d){m.hp-=d;m.vx=Math.sign(m.x-P.x)*6;m.vy=-5;m.hurt=10;snd(150,.1);if(m.hp<=0)kill(m)}
function hitMob(){const wx=mx+cam.x,wy=my+cam.y;for(const m of mobs)if(wx>m.x&&wx<m.x+m.w&&wy>m.y&&wy<m.y+m.h&&Math.hypot(m.x-P.x,m.y-P.y)<T*5){damage(m,[1,3,5][bar[sel]=='sword'?inv.sword||0:0]);return 1}return 0}
function kill(m){if(m.dead||m.dying)return;if(m.fang){m.dying=1;m.hp=0;say('PSYCHO FANG IS FALLING APART!');snd(70,.5,'sawtooth',.2);return}{burst(m.x+m.w/2,m.y+m.h/2,m.c,20);m.dead=1;earnBlockBucks(m);if(m.wool){inv.wool++;say('U GOT +1 WOOL!')}
 if(m.voider){inv[9]+=8;inv[10]+=8;inv.pball=1;shake=30;burst(m.x+m.w/2,m.y+m.h/2,'#c77dff',60);say('U DEFEATED THE VOIDER! +8 diamonds, +8 emeralds, Portal Ball!');snd(880,.6,'sine',.15)}
 else if(m.kai){inv[8]+=3;inv[9]+=1;shake=20;burst(m.x+m.w/2,m.y+m.h/2,'#7fe8ff',40);say('U DEFEATED KAI! +3 iron, +1 diamond');snd(880,.5,'sine',.15)}
 else if(m.boss){inv[9]+=5;inv[10]+=5;shake=30;burst(m.x+m.w/2,m.y+m.h/2,'#c080ff',60);say('U DEFEATED THE SHADOW KING! +5 diamonds, +5 emeralds');snd(880,.6,'sine',.15)}
 if(m.slime&&m.w>14)for(let i=0;i<2;i++){addMob('slime',m.x+i*10,m.y+m.h);const s=mobs[mobs.length-1];s.w=s.h=12;s.hp=1}}}
function mineNeed(b){return b>=15?20:b>=7?40:b==3?30:b==6?6:15}
let hitCD=0;
function update(){
 if(ending){updateEnding();return}
 const sp=4;P.vx=joystickAxis*sp+((k.ArrowRight||k.KeyD?sp:0)-(k.ArrowLeft||k.KeyA?sp:0));if(pvpCD>0)pvpCD--;
 const up=k.Space||k.ArrowUp||k.KeyW,dn=k.KeyS||k.ArrowDown||k.ShiftLeft;
 const lavaAt=yy=>get(Math.floor((P.x+P.w/2)/T),Math.floor(yy/T))==17,inLava=lavaAt(P.y+P.h-4)||lavaAt(P.y+P.h/2);
 if(P.fly){P.vx*=1.5;P.vy=(up?-6:0)+(dn?6:0);collide(P);if(P.on&&dn)P.fly=0}
 else if(inLava){P.vy=Math.min(P.vy+.25,2.5);if(up)P.vy=P.bump?-10:-4.5;P.bump=0;collide(P);hurt(1,0)}
 else{if(up&&P.on)P.vy=-9.5;P.vy=Math.min(P.vy+.5,15);collide(P)}
 if(diamondPortalCD>0)diamondPortalCD--;
 else if(mode&&portalLock){if(!standingInPortal(9)&&!standingInPortal(14))portalLock=false}
 else if(mode&&standingInPortal(9)){
  diamondPortalCD=60;
  travelTo(dim==2?0:2);
 }
 else if(mode&&standingInPortal(14)){
  diamondPortalCD=60;
  travelTo(dim==3?0:3);
 }
 if(P.y>H*T){if(dim){travel();P.inv=0;hurt(3,0);say('You fell out of the world!')}else P.y=0}
 if(mDown==0){if(hitCD--<=0&&hitMob())hitCD=15;else{const t=tile();if(solid(t.x,t.y)&&near(t)&&get(t.x,t.y)!=11){
  if(!mineAt||mineAt.x!=t.x||mineAt.y!=t.y){mineAt=t;mineT=0}const b=get(t.x,t.y);const need=mineNeed(b);
  if(++mineT%6==0)snd(100+Math.random()*60,.04,'triangle',.05);
  if(mineT>=need||mode=='c'||mode=='z'){set(t.x,t.y,0);inv[b]=(inv[b]||0)+1;burst(t.x*T+16,t.y*T+16,B[b].ore||B[b].c,12);mineAt=null;snd(80,.1,'sawtooth');shake=3}}else mineAt=null}}
 if(P.inv>0)P.inv--;if(gunCD>0)gunCD--;
 for(const L of lasers){for(let s=0;s<2&&L.l>0;s++){L.x+=L.vx/2;L.y+=L.vy/2;
  if(solid(Math.floor(L.x/T),Math.floor(L.y/T))){L.l=0;burst(L.x,L.y,'#ff3b3b',6);break}
  for(const m of mobs)if(!m.dead&&L.x>m.x&&L.x<m.x+m.w&&L.y>m.y&&L.y<m.y+m.h){damage(m,3);L.l=0;burst(L.x,L.y,'#ff3b3b',8);break}}L.l--}
 lasers=lasers.filter(L=>L.l>0);updShots();
 if(mode!='z')for(const m of mobs){m.t--;if(m.hurt)m.hurt--;if(!m.boss&&get(Math.floor((m.x+m.w/2)/T),Math.floor((m.y+m.h-2)/T))==17){m.dead=1;burst(m.x+m.w/2,m.y+m.h/2,'#ff6a1a',14);continue}if(m.kai){kaiAI(m);continue}if(m.fang){fangAI(m);continue}if(m.voider){voiderAI(m);continue}if(m.boss){bossAI(m);continue}
  if(m.bad){const dx=P.x-m.x;if(Math.abs(dx)<T*10)m.dir=Math.sign(dx)||1;
   if(m.boom&&Math.hypot(dx,P.y-m.y)<T*1.8){if(++m.fuse>60){explode(m);continue}}else m.fuse=Math.max(0,m.fuse-1);
   if(m.slime&&m.on&&m.t<0){m.t=50;m.vy=-8}
   if(!m.boom&&Math.abs(dx)<m.w+4&&Math.abs(P.y-m.y)<40)hurt(1,Math.sign(dx))}
  else if(m.t<0){m.t=60+Math.random()*120;m.dir=Math.random()<.4?0:Math.random()<.5?-1:1}
  if(!m.hurt)m.vx=m.slime&&m.on?0:m.dir*(m.bad?1.6:1);m.vy=Math.min(m.vy+.5,15);m.bump=0;collide(m);if(m.bump&&m.on)m.vy=-8;if(m.y>H*T)m.dead=1}
 if(mode=='z')mobs=[];mobs=mobs.filter(m=>!m.dead);
 const wasN=isNight();if(mode=='z')time=0;else time++;if(mode!='z'&&wasN&&!isNight()&&dim!=3){for(const m of mobs)if(m.bad&&!m.boss){m.dead=1;burst(m.x,m.y,'#999',15)}say('The sun rises... monsters vanish')}
 if(mode!='z'&&!wasN&&isNight()){const n=Math.floor(time/(DAY+NIGHT))+1;
  if(!multiplayer&&dim==0&&(n%4==0||n==1)&&!mobs.some(m=>m.boss)){const kb=n==1;addMob(kb?'kai':'boss',P.x+T*12,P.y-T*6);say('Night '+n+': '+(kb?'KAI THE STORM FIGHTER CHALLENGES YOU!':'THE SHADOW KING HAS ARRIVED!'));shake=25;snd(50,1.2,'sawtooth',.25)}
  else say(multiplayer?'Night '+n+' falls...':'Night '+n+' falls... watch out!'+(n%4==3?' The boss comes next night!':''))}
 if(mode!='z'&&!multiplayer&&dim==1&&!mobs.some(m=>m.voider)&&Math.random()<.001){addMob('voider',P.x+T*8,P.y-T*3);say('THE VOIDER HAS FOUND YOU!');shake=18}
 if(mode!='z'&&!multiplayer&&!dim&&isNight()&&Math.random()<.008&&mobs.filter(m=>m.bad).length<8){const x=Math.floor(P.x/T)+(Math.random()<.5?-1:1)*(12+Math.random()*8|0);
  if(x>1&&x<W-1){let y=0;while(y<H&&!solid(x,y))y++;const r=Math.random();addMob(r<.45?'zombie':r<.75?'slime':'blaster',x*T,y*T)}}
 if(mode!='z'&&!multiplayer&&dim==3&&Math.random()<.008&&mobs.filter(m=>m.bad).length<8){const x=Math.floor(P.x/T)+(Math.random()<.5?-1:1)*(12+Math.random()*8|0);
  if(x>1&&x<W-1){let y=0;while(y<H&&!solid(x,y))y++;if(y<H&&get(x,y-1)!=17){const r=Math.random();addMob(r<.45?'zombie':r<.8?'blaster':'slime',x*T,y*T)}}}
 if(mode!='z'&&!multiplayer&&dim==3&&!fangDefeated&&!mobs.some(m=>m.fang)&&++doomTimer>=900&&trySpawnFang()){
  doomTimer=0;say('PSYCHO FANG HAS SMELLED YOU!');shake=20;snd(55,1,'sawtooth',.25)}
 if(mode!='z'&&!dim&&!isNight()&&Math.random()<.005&&mobs.filter(m=>!m.bad).length<10){const x=Math.floor(P.x/T)+(Math.random()<.5?-1:1)*(10+Math.random()*12|0);
  if(x>1&&x<W-1){let y=0;while(y<H&&!get(x,y))y++;if(get(x,y)==2)addMob(['chicken','pig','cow','sheep'][Math.random()*4|0],x*T,y*T)}}
 if(msgT)msgT--;
 for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.vy+=.3;p.l--}parts=parts.filter(p=>p.l>0);
 cam.x+=(P.x-sw/2-cam.x)*.12;cam.y+=(P.y-sh/2-cam.y)*.12;
 if(multiplayer&&socket&&socket.connected&&performance.now()-lastNetSend>50){lastNetSend=performance.now();socket.emit('playerMove',{x:P.x,y:P.y,d:dim});}
 if(P.hp<=0){if(mode=='h'){hardcoreDead=true;P.hp=0;say('U DIED! THIS WORLD IS GONE!');mode=null;screen='modes';return}P.hp=10;if(dim)travelTo(0);if(spawn){P.x=spawn.x;P.y=spawn.y}else{P.x=W/2*T;P.y=(hgt[W/2]-4)*T}P.vy=0;say('You died!')}
 if(!isNight()&&time%600==0&&P.hp<10)P.hp++}
function hurt(d,dir){if(P.inv||mode=='c'||mode=='z')return;P.hp-=d;P.inv=40;P.vx=0;P.vy=-6;P.x+=dir*-0;shake=6;snd(120,.2,'sawtooth')}
function explode(m){const cx=Math.floor((m.x+m.w/2)/T),cy=Math.floor((m.y+m.h/2)/T);
 for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++)if(dx*dx+dy*dy<=9&&get(cx+dx,cy+dy)!=11)set(cx+dx,cy+dy,0);
 burst(m.x,m.y,'#ddd',50);burst(m.x,m.y,'#f80',30);shake=18;m.dead=1;snd(60,.6,'sawtooth',.2);
 if(Math.hypot(P.x-m.x,P.y-m.y)<T*4){P.inv=0;hurt(4,1)}}function drawBlock(b,x,y,s=T){const d=B[b];
 if(d.bed){g.fillStyle='#c22';g.fillRect(x,y+s*.45,s,s*.35);g.fillStyle='#fff';g.fillRect(x+2,y+s*.35,s*.35,s*.2);g.fillStyle='#8a5a2b';g.fillRect(x,y+s*.8,s*.12,s*.2);g.fillRect(x+s*.88,y+s*.8,s*.12,s*.2);return}
 g.fillStyle=d.c;g.fillRect(x,y,s,s);g.fillStyle=d.d;
 const q=s/8;
 if(d.stripe){g.fillRect(x+q*2,y,q,s);g.fillRect(x+q*5,y,q,s)}
 else if(d.plank){g.fillRect(x,y+s/2-1,s,2);g.fillRect(x+s/2,y,2,s/2);g.fillRect(x+s/4,y+s/2,2,s/2)}
 else{g.fillRect(x+q,y+q,q,q);g.fillRect(x+q*5,y+q*3,q,q);g.fillRect(x+q*2,y+q*6,q,q)}
 if(d.top){g.fillStyle=d.top;g.fillRect(x,y,s,q*2);g.fillRect(x+q,y+q*2,q,q);g.fillRect(x+q*5,y+q*2,q,q)}
 if(d.ore){g.fillStyle=d.ore;for(const[a,c]of[[1,1],[5,2],[2,5],[6,6],[4,4]])g.fillRect(x+q*a,y+q*c,q*1.4,q*1.4)}}
function drawMob(m,x,y){g.fillStyle=m.hurt?'#fff':m.c;
 if(m.kai){g.fillStyle='#e0b48a';g.fillRect(x+3,y,16,16);g.fillStyle='#3a2a1a';g.fillRect(x+3,y-4,16,6);g.fillStyle='#fff';g.fillRect(x+3,y+3,16,3);
  g.fillStyle=m.hurt?'#fff':m.c;g.fillRect(x,y+16,22,22);g.fillStyle='#f4f4f4';g.fillRect(x,y+30,22,4);g.fillStyle='#14555a';g.fillRect(x+2,y+38,18,18);
  g.fillStyle='#000';g.fillRect(m.dir<0?x+5:x+13,y+8,3,3);const hx=m.dir>0?x+m.w+4:x-4;
  if(m.ch){const r=4+(60-m.ch)/5;g.fillStyle='#7fe8ff';g.globalAlpha=.6+Math.random()*.4;g.beginPath();g.arc(hx,y+28,r,0,7);g.fill();g.globalAlpha=1}
  if(m.beam){const bx=m.dir>0?x+m.w:x-T*12;g.fillStyle='#7fe8ff';g.fillRect(bx,y+16,T*12,24);g.fillStyle='#fff';g.fillRect(bx,y+23,T*12,10)}return}
 if(m.fang){
  const fl=m.hurt||(m.dying&&m.dying%8<4),sk=fl?'#fff':m.mad?'#e0141c':'#c4161c',dk=fl?'#ffd0d0':m.mad?'#a00c12':'#8f0c11',jaw=(m.warn>0||m.lunge>0)?9:0;
  g.fillStyle=dk;g.fillRect(x+6,y+34,m.w-12,36); // body
  g.fillRect(x+9,y+68,14,16);g.fillRect(x+m.w-23,y+68,14,16); // legs
  g.fillRect(x-10,y+36,12,32);g.fillRect(x+m.w-2,y+36,12,32); // arms
  g.fillStyle='#fff';for(const ax of[-10,m.w-2])for(let i=0;i<3;i++)g.fillRect(x+ax+i*4,y+66,3,8); // claws
  g.fillStyle=sk;g.fillRect(x+2,y,m.w-4,34+jaw); // big head... and no eyes!
  g.fillStyle=dk;g.fillRect(x+10,y+4,m.w-20,2);g.fillRect(x+16,y+8,m.w-32,1); // wrinkled brow
  g.fillStyle='#2a0004';g.fillRect(x+5,y+12,m.w-10,20+jaw); // mouth
  g.fillStyle='#fff';const n=9,tw=(m.w-10)/n;
  for(let i=0;i<n;i++){const tx=x+5+i*tw;
   g.beginPath();g.moveTo(tx,y+12);g.lineTo(tx+tw,y+12);g.lineTo(tx+tw/2,y+22+(i%2)*4);g.fill(); // top fangs
   g.beginPath();g.moveTo(tx,y+32+jaw);g.lineTo(tx+tw,y+32+jaw);g.lineTo(tx+tw/2,y+22+jaw-((i+1)%2)*4);g.fill()} // bottom fangs
  return}
 if(m.boss){g.fillRect(x,y+20,m.w,m.h-20);g.fillRect(x+12,y,m.w-24,26);g.fillStyle='#ffcc33';for(let i=0;i<3;i++)g.fillRect(x+14+i*14,y-12+(i==1?-4:0),8,14);g.fillRect(x+12,y-2,m.w-24,4);
  g.fillStyle='#d040ff';g.fillRect(x+18,y+8,8,6);g.fillRect(x+m.w-26,y+8,8,6);g.fillStyle='#4a2a70';g.fillRect(x-8,y+28,10,40);g.fillRect(x+m.w-2,y+28,10,40);return}
 if(m.slime){g.globalAlpha=.8;g.fillRect(x,y,m.w,m.h);g.globalAlpha=1;g.fillStyle='#2d7a22';g.fillRect(x+m.w*.2,y+m.h*.3,m.w*.2,m.h*.2);g.fillRect(x+m.w*.6,y+m.h*.3,m.w*.2,m.h*.2);return}
 if(m.type=='chicken'){g.fillRect(x,y,m.w,m.h-4);g.fillStyle='#fc0';g.fillRect(x+4,y+m.h-4,2,4);g.fillRect(x+10,y+m.h-4,2,4);const hx=m.dir<0?x-3:x+m.w-5;
  g.fillStyle='#fff';g.fillRect(hx,y-6,8,9);g.fillStyle='#f80';g.fillRect(m.dir<0?hx-3:hx+8,y-3,3,3);g.fillStyle='#e22';g.fillRect(hx+2,y,3,3);g.fillStyle='#000';g.fillRect(hx+(m.dir<0?1:5),y-4,2,2);return}
 if(m.type=='zombie'||m.type=='blaster'){g.fillRect(x,y,m.w,m.h);if(m.s){g.fillStyle=m.s;g.fillRect(x,y+18,m.w,20)}
  g.fillStyle='#000';const fx=m.dir<0?x+2:x+m.w-8;g.fillRect(fx,y+4,4,4);if(m.boom){g.fillRect(x+3,y+4,4,4);g.fillRect(x+11,y+4,4,4);g.fillRect(x+6,y+10,6,6);
  if(m.fuse&&m.fuse%10<5){g.fillStyle='rgba(255,255,255,.6)';g.fillRect(x,y,m.w,m.h)}}}
 else{g.fillRect(x,y,m.w,m.h-6);g.fillRect(x+2,y+m.h-6,5,6);g.fillRect(x+m.w-7,y+m.h-6,5,6);
  const hx=m.dir<0?x-8:x+m.w-4;g.fillRect(hx,y-6,12,12);if(m.s){g.fillStyle=m.s;g.fillRect(x+6,y+3,8,6)}
  g.fillStyle='#000';g.fillRect(hx+(m.dir<0?1:7),y-3,3,3)}}function draw(){const sx=shake?(Math.random()-.5)*shake:0;shake=Math.max(0,shake-1);
 const gr=g.createLinearGradient(0,0,0,sh);gr.addColorStop(0,dim==3?'#1c0402':dim?'#05010d':'#6fb6ff');gr.addColorStop(1,dim==3?'#8a2a06':dim?'#2a0f45':'#bfe3ff');g.fillStyle=gr;g.fillRect(0,0,sw,sh);
 if(dim){g.fillStyle=dim==3?'#ff9a3c':'#fff';for(let i=0;i<80;i++){const sx2=((i*977-cam.x*.2)%sw+sw)%sw,sy2=((i*571-cam.y*.2-(dim==3?time*.7:0))%sh+sh)%sh;g.globalAlpha=.3+(i%5)/7;g.fillRect(sx2,sy2,2,2)}g.globalAlpha=1}
 g.save();g.translate(-Math.round(cam.x)+sx,-Math.round(cam.y));
 const x0=Math.floor(cam.x/T)-1,y0=Math.floor(cam.y/T)-1;
 for(let y=y0;y<y0+sh/T+3;y++)for(let x=x0;x<x0+sw/T+3;x++){const b=get(x,y);if(b&&y<H)drawBlock(b,x*T,y*T)}
 if(mineAt){const b=get(mineAt.x,mineAt.y),need=mineNeed(b);g.fillStyle=`rgba(0,0,0,${mineT/need*.6})`;g.fillRect(mineAt.x*T,mineAt.y*T,T,T)}
 for(const m of mobs)drawMob(m,m.x,m.y);
 if(!(P.inv%8>4)){const x=P.x,y=P.y;drawPlayerCosmetics(x,y);g.fillStyle='#c99a6e';g.fillRect(x+2,y,16,16);g.fillStyle='#4a2f1b';g.fillRect(x+2,y,16,5);
  g.fillStyle=equipped.skin==='gold_skin'?'#d6a928':equipped.skin==='lime_skin'?'#70cf39':'#2bb5c9';g.fillRect(x,y+16,20,22);g.fillStyle=equipped.skin==='gold_skin'?'#8e6b18':equipped.skin==='lime_skin'?'#3b8b25':'#3b3fa8';g.fillRect(x+2,y+38,16,18);g.fillStyle='#fff';g.fillRect(P.vx<0?x+4:x+12,y+7,4,3)}
 if(multiplayer){for(const id in remotePlayers){const rp=remotePlayers[id];if(!rp||(rp.d||0)!==dim)continue;const rx=rp.x,ry=rp.y;g.fillStyle='#e7b98b';g.fillRect(rx+2,ry,16,16);g.fillStyle='#69452b';g.fillRect(rx+2,ry,16,5);g.fillStyle='#e0a52e';g.fillRect(rx,ry+16,20,22);g.fillStyle='#2852a5';g.fillRect(rx+2,ry+38,16,18);g.fillStyle='#fff';g.font='12px sans-serif';g.textAlign='center';g.fillText(rp.name||'Player',rx+10,ry-8);g.fillStyle='#333';g.fillRect(rx-2,ry-17,24,4);g.fillStyle='#e33';g.fillRect(rx-2,ry-17,24*Math.max(0,Math.min(1,(rp.hp==null?10:rp.hp)/10)),4);g.textAlign='left';}}
 for(const p of parts){g.fillStyle=p.c;g.fillRect(p.x,p.y,5,5)}
 for(const s of shots){
  {g.save();g.translate(s.x,s.y);g.rotate(Math.atan2(s.vy,s.vx));g.fillStyle='#5a6a40';g.fillRect(-10,-4,16,8);g.fillStyle='#d33';g.fillRect(6,-4,6,8);g.restore()}}
 g.lineCap='round';for(const L of lasers){g.strokeStyle='#ff3b3b';g.lineWidth=6;g.beginPath();g.moveTo(L.x,L.y);g.lineTo(L.x-L.vx*1.5,L.y-L.vy*1.5);g.stroke();
  g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}
 const t=tile();if(near(t)){g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2;g.strokeRect(t.x*T+1,t.y*T+1,T-2,T-2)}
 g.restore();
 const cyc=time%(DAY+NIGHT);let dk=cyc<DAY-300?0:cyc<DAY?(cyc-DAY+300)/300:cyc<DAY+NIGHT-300?1:(DAY+NIGHT-cyc)/300;
 if(!dim){if(dk>0){g.fillStyle=`rgba(10,15,50,${dk*.6})`;g.fillRect(0,0,sw,sh)}
 g.fillStyle=isNight()?'#eef':'#ffd84a';g.beginPath();g.arc(sw-40,40,16,0,7);g.fill()}
 if(msgT){g.fillStyle='#fff';g.font='bold 20px sans-serif';g.textAlign='center';g.fillText(msg,sw/2,90);g.textAlign='left'}
 if(multiplayer&&roomCode){g.fillStyle='#fff';g.font='bold 15px sans-serif';g.textAlign='right';g.fillText('ROOM CODE: '+roomCode,sw-18,25);g.textAlign='left'}
 if(multiplayer){const now=performance.now(),lines=chatOpen?chatLog.slice(-10):chatLog.filter(c=>now-c.t<12000).slice(-6);
  g.font='bold 14px sans-serif';
  for(let i=0;i<lines.length;i++){const c=lines[i],y=sh-132-(lines.length-1-i)*22,s=c.sys?c.text:c.name+': '+c.text;
   g.fillStyle='rgba(0,0,0,.5)';g.fillRect(12,y-16,Math.min(sw-24,g.measureText(s).width+12),21);
   g.fillStyle=c.sys?'#ffd84a':'#fff';g.fillText(s,18,y,sw-44)}
  if(chatOpen){const cw=Math.min(520,sw-24);g.fillStyle='rgba(0,0,0,.75)';g.fillRect(12,sh-124,cw,26);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(12,sh-124,cw,26);
   g.fillStyle='#fff';g.fillText('> '+chatText+(Math.floor(now/400)%2?'_':''),20,sh-105,cw-16)}}
 g.fillStyle='#fff';g.font='bold 14px sans-serif';g.fillText('Wool: '+inv.wool+'   Day '+(Math.floor(time/(DAY+NIGHT))+1),16,68);
 g.fillStyle='#ffd84a';g.font='bold 14px sans-serif';g.fillText('🪙 '+blockBucks+' BB',16,88);
 g.fillStyle='#243b59';g.fillRect(sw-154,48,144,40);g.strokeStyle='#ffd84a';g.lineWidth=2;g.strokeRect(sw-154,48,144,40);g.fillStyle='#fff';g.font='bold 15px sans-serif';g.textAlign='center';g.fillText('🛒 BLOCKBUCKS SHOP',sw-82,73);g.textAlign='left';
 const bo=mobs.find(m=>m.boss);if(bo){const bw=Math.min(400,sw-40);g.fillStyle='#000a';g.fillRect(sw/2-bw/2,110,bw,16);g.fillStyle=bo.fang?'#e0141c':'#b040ff';g.fillRect(sw/2-bw/2+2,112,(bw-4)*bo.hp/bo.max,12);
  g.fillStyle='#fff';g.textAlign='center';g.fillText(bo.name,sw/2,104);g.textAlign='left'}
 // hotbar
 const S=hs();g.save();g.translate(sw/2*(1-S),sh*(1-S));g.scale(S,S);
 const bx=sw/2-bar.length*24,by=sh-60;
 for(let i=0;i<bar.length;i++){const x=bx+i*48,it=bar[i];g.fillStyle=i==sel?'rgba(255,255,255,.5)':'rgba(0,0,0,.45)';g.fillRect(x+2,by,44,44);
  if(typeof it=='number'){drawBlock(it,x+10,by+6,28);g.fillStyle='#fff';g.font='bold 12px sans-serif';g.fillText(inv[it]===Infinity?'∞':inv[it]||0,x+30,by+42)}
  else if(it=='sword'){g.globalAlpha=inv.sword?1:.4;drawSword(x+24,by+22);g.globalAlpha=1}
  else if(it=='gun'){g.globalAlpha=inv.gun?1:.4;g.fillStyle='#556';g.fillRect(x+8,by+14,30,10);g.fillStyle='#2ee05a';g.fillRect(x+12,by+16,8,6);g.fillStyle='#4ef0e6';g.fillRect(x+36,by+16,6,6);
   g.fillStyle='#333';g.fillRect(x+12,by+24,8,12);g.globalAlpha=1}
  else if(it=='pball'){g.globalAlpha=inv.pball?1:.4;const gg=g.createRadialGradient(x+20,by+18,2,x+24,by+22,14);gg.addColorStop(0,'#f0d0ff');gg.addColorStop(1,'#5a189a');
   g.fillStyle=gg;g.beginPath();g.arc(x+24,by+22,14,0,7);g.fill();g.globalAlpha=1}
  else if(it=='baz'){g.globalAlpha=inv.baz?1:.4;g.fillStyle='#5a6a40';g.fillRect(x+6,by+14,36,12);g.fillStyle='#333';g.fillRect(x+38,by+12,6,16);g.fillRect(x+18,by+26,6,10);g.globalAlpha=1;
   if(inv.baz){g.fillStyle='#fff';g.font='bold 12px sans-serif';g.fillText(inv.ammo===Infinity?'∞':inv.ammo,x+30,by+42)}}
  else{const m=MOBS[it];g.fillStyle='#f3e6c8';g.beginPath();g.ellipse(x+24,by+23,13,17,0,0,7);g.fill();g.fillStyle=m.c;for(const[a,c]of[[-5,-6],[5,2],[-3,8]]){g.beginPath();g.arc(x+24+a,by+23+c,3,0,7);g.fill()}}}
 const it=bar[sel];g.fillStyle='#fff';g.font='bold 16px sans-serif';g.textAlign='center';g.fillText(typeof it=='number'?B[it].n+(it==9?' (4x6 frame = Loot World)':it==14?' (4x6 frame = THE DOOM)':''):it=='sword'?(inv.sword==2?'Diamond Sword (+4 damage)':inv.sword?'Iron Sword (+2) - click to upgrade (2 diamonds)':'Sword: click to craft (4 planks + 2 iron)'):it=='gun'?(inv.gun?'Lazer Gun - click to fire':'Lazer Gun: click to craft (1 diamond + 1 emerald + 2 stone)'):it=='baz'?(inv.baz?'Bazooka ('+(inv.ammo===Infinity?'∞':inv.ammo)+' rockets) - right click: 3 emeralds = 10 rockets':'Bazooka: click to craft (5 diamonds + 3 stone)'):it=='pball'?(inv.pball?'Portal Ball - click to '+(dim?'go home':'enter THE VOID'):'Portal Ball: click to craft (2 diamonds, 2 emeralds, 2 iron, 2 coal)'):it=='boss'?'Shadow King Egg':it=='kai'?'Kai Egg':it=='fang'?'Psycho Fang Egg':it[0].toUpperCase()+it.slice(1)+' Egg',sw/2,by-10);g.textAlign='left';g.restore();
 for(let i=0;i<10;i++){g.fillStyle=i<P.hp?'#e22':'#433';g.fillRect(16+i*20,16,16,14)}
 g.fillStyle='#fff';g.font='13px sans-serif';g.fillText('Left click: mine/hit · Right click: place · 1-0 / wheel: pick',16,48);g.fillText('V: save · L: load · Esc: save & quit',16,86);if(multiplayer)g.fillText('Enter or T: chat',16,104);if(ending)drawEnding();if(shopOpen)drawShop()}
function drawSword(cx,cy){g.save();g.translate(cx,cy);g.rotate(-Math.PI/4);g.fillStyle=inv.sword==2?'#4ef0e6':'#dfe6ee';g.fillRect(-3,-16,6,22);g.fillStyle=inv.sword==2?'#c8fffb':'#fff';g.fillRect(-1,-16,2,20);
 g.fillStyle='#8a5a2b';g.fillRect(-8,6,16,4);g.fillRect(-2,10,4,8);g.restore()}function saveGame(){
 try{const data={version:1,mode,dim,worlds:worlds.map(a=>Array.from(a)),savedPos,savedMobs,mobs,
  player:{x:P.x,y:P.y,hp:P.hp,fly:P.fly},inventory:inv,spawn,time,bar,sel,hardcoreDead,fangDefeated,blockBucks,ownedCosmetics,equipped};
  localStorage.setItem('BlockBuilder_save',JSON.stringify(data));say('World saved!');snd(700,.15,'sine')}
 catch(e){say('Save failed: '+e.message)}
}
function loadGame(){
 try{const raw=localStorage.getItem('BlockBuilder_save');if(!raw){say('NO SAVED WORLD!');return}
  const d=JSON.parse(raw);if(!d||!d.worlds)throw Error('Invalid save');
  worlds=d.worlds.map(a=>new Uint8Array(a));
  // Add Loot World when loading an older save made before it existed.
  if(!worlds[2])worlds[2]=genLoot();
  if(!worlds[3])worlds[3]=genDoom();
  dim=Number.isInteger(d.dim)?d.dim:0;
  if(dim<0||dim>3)dim=0;
  w=worlds[dim];
  Object.assign(P,d.player||{});
  for(const key of Object.keys(inv))inv[key]=0;Object.assign(inv,d.inventory||{});
  for(const key of Object.keys(inv))if(typeof inv[key]!=='number'||inv[key]!==inv[key])inv[key]=0; // null/NaN from JSON
  if(d.mode==='c'){for(let i=1;i<=16;i++)inv[i]=Infinity;inv.ammo=Infinity} // JSON can't store Infinity, so creative gets it back here
  savedPos=d.savedPos||[null,null,null];
  savedMobs=d.savedMobs||[[],[],[]];
  while(savedPos.length<4)savedPos.push(null);
  while(savedMobs.length<4)savedMobs.push([]);
  mobs=d.mobs||savedMobs[dim]||[];
  {const noFire=a=>(a||[]).filter(m=>!m.fire);savedMobs=savedMobs.map(noFire);mobs=noFire(mobs)}
  spawn=d.spawn||null;time=d.time||0;if(Number.isFinite(Number(d.blockBucks))){blockBucks=Math.max(0,Number(d.blockBucks));if(Array.isArray(d.ownedCosmetics))ownedCosmetics=d.ownedCosmetics;equipped=Object.assign({hat:'',cape:'',wings:'',aura:'',skin:'',theme:''},d.equipped||{});saveWallet();}bar=d.bar||bar;for(const n of[15,16])if(!bar.includes(n)){const i=bar.indexOf('sword');bar.splice(i<0?bar.length:i,0,n)}
  bar=bar.filter(b=>b!=='fire');if(d.mode==='c'&&!bar.includes('fang'))bar.push('fang');sel=d.sel||0;mode=d.mode||'s';screen='game';hardcoreDead=!!d.hardcoreDead;fangDefeated=!!d.fangDefeated;ending=null;doomTimer=0;portalLock=true;
  cam.x=P.x-sw/2;cam.y=P.y-sh/2;shots=[];lasers=[];say('LOADED WORLD!');snd(700,.15,'sine')}
 catch(e){say('Load failed: '+e.message)}
}
function drawButton(x,y,w,h,color,label){
 g.fillStyle=color;g.fillRect(x,y,w,h);
 g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(x,y,w,h);
 g.fillStyle='#fff';g.textAlign='center';g.font='bold 25px sans-serif';
 g.fillText(label,x+w/2,y+h/2+9);
}
function menu(){
 g.fillStyle='#14243a';g.fillRect(0,0,sw,sh);
 if(screen=='home'){
  const bg=g.createLinearGradient(0,0,sw,sh);bg.addColorStop(0,'#254e70');bg.addColorStop(1,'#14243a');g.fillStyle=bg;g.fillRect(0,0,sw,sh);
  g.textAlign='center';g.fillStyle='#fff';g.font='bold 48px sans-serif';g.fillText('BLOCKBUILDER',sw/2,sh/2-130);
  g.font='20px sans-serif';g.fillStyle='#cce5ff';g.fillText('Build. Explore. Survive.',sw/2,sh/2-88);
  drawButton(sw/2-230,sh/2-35,220,100,'#348b42','OFFLINE');
  drawButton(sw/2+10,sh/2-35,220,100,'#2879bd','ONLINE');
  if(showFirstWelcome){g.fillStyle='#ffd84a';g.font='bold 23px sans-serif';g.fillText('WELCOME TO BLOCKBUILDER!',sw/2,sh/2+115);}
  g.textAlign='left';return;
 }
 if(screen=='online'){
  g.fillStyle='#142c48';g.fillRect(0,0,sw,sh);g.textAlign='center';
  g.fillStyle='#fff';g.font='bold 42px sans-serif';g.fillText('ONLINE MODE',sw/2,sh/2-130);
  g.font='19px sans-serif';g.fillStyle='#bde4ff';g.fillText('Play BlockBuilder with friends!',sw/2,sh/2-85);
  drawButton(sw/2-130,sh/2-45,260,60,'#348b42','CREATE WORLD');
  drawButton(sw/2-130,sh/2+30,260,60,'#2879bd','JOIN WORLD');
  drawButton(sw/2-130,sh/2+105,260,60,'#a34a4a','BACK');
  g.font='14px sans-serif';g.fillStyle='#c7d8e8';g.fillText('Create a room and share its code with your friends.',sw/2,sh/2+195);
  g.textAlign='left';return;
 }
 if(screen=='hostmode'){
  g.fillStyle='#142c48';g.fillRect(0,0,sw,sh);g.textAlign='center';
  g.fillStyle='#fff';g.font='bold 38px sans-serif';g.fillText('PICK THE ROOM MODE',sw/2,sh/2-165);
  g.font='17px sans-serif';g.fillStyle='#bde4ff';g.fillText('Everyone who joins plays this mode. Monsters are turned off!',sw/2,sh/2-135);
  drawButton(sw/2-130,sh/2-120,260,60,'#4a8f2e','Survival (S)');
  drawButton(sw/2-130,sh/2-45,260,60,'#2e6f9f','Creative (C)');
  drawButton(sw/2-130,sh/2+30,260,60,'#268c78','Zen Mode (Z)');
  drawButton(sw/2-130,sh/2+105,260,60,'#a34a4a','BACK');
  g.textAlign='left';return;
 }
 if(screen=='modes'){
  g.fillStyle='#0008';g.fillRect(0,0,sw,sh);g.textAlign='center';g.fillStyle='#fff';
  g.font='bold 40px sans-serif';g.fillText('Choose Your Mode',sw/2,sh/2-150);
  drawButton(sw/2-130,sh/2-120,260,60,'#4a8f2e','Survival (S)');
  drawButton(sw/2-130,sh/2-45,260,60,'#2e6f9f','Creative (C)');
  drawButton(sw/2-130,sh/2+30,260,60,'#8f2e3e','Hardcore (H)');
  drawButton(sw/2-130,sh/2+105,260,60,'#268c78','Zen Mode (Z)');
  drawButton(sw/2-130,sh/2+180,260,60,'#6a4e9f','Load (L)');
  g.textAlign='left';
 }
}

// TOUCHSCREEN SAVE & QUIT BUTTON
const bq=document.getElementById('bq');
if(bq){
 bq.addEventListener('pointerdown',e=>{
  e.preventDefault();e.stopPropagation();
  if(mode){saveGame();if(multiplayer)stopOnline();mode=null;screen='home';hardcoreDead=false;}
 });
}

const bc=document.getElementById('bc');
if(bc){
 bc.addEventListener('pointerdown',e=>{
  e.preventDefault();e.stopPropagation();
  if(!mode)return;
  if(!multiplayer){say('Chat only works in online rooms');return}
  const t=prompt('Chat message:','');
  if(t&&t.trim()&&socket&&socket.connected)socket.emit('chat',{text:t.trim().slice(0,80)});
 });
}

function loop(){
 if(mode){update();draw();}
 else{menu();if(msgT){msgT--;g.fillStyle='#ffd84a';g.font='bold 18px sans-serif';g.textAlign='center';g.fillText(msg,sw/2,sh-40);g.textAlign='left'}}
 requestAnimationFrame(loop);
}
