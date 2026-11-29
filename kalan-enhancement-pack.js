(() => {
'use strict';
const db = window.kalanSupabase;
if (!db) return;
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch (_) { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { toast('Browser storage is unavailable.'); return false; } };
const toast = message => { const node = $('toast'); if (node) { node.textContent = message; node.classList.add('show'); setTimeout(() => node.classList.remove('show'), 2600); } };
let userId = null;
let lastUnreadRefresh = 0;
const userKey = name => 'kalan-upgrade-' + (userId || 'guest') + '-' + name;
const style = document.createElement('style');
style.id = 'kalan-upgrade-suite-styles';
style.textContent = '.kux-toolbar{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:12px 0}.kux-toolbar input,.kux-toolbar select,.kux-theme-panel input{min-width:0;padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--text);font:inherit}.kux-toolbar input{flex:1;min-width:170px}.kux-small-action{border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--panel2);color:var(--text);font-size:11px;font-weight:700}.kux-badge{display:inline-flex;align-items:center;justify-content:center;margin-left:7px;min-width:19px;height:19px;padding:0 6px;border-radius:20px;background:var(--purple);color:white;font-size:10px;font-weight:800}.kux-pin{margin-left:auto}.kux-media-controls{display:flex;gap:9px;align-items:center;flex-wrap:wrap;padding:10px 12px;margin-top:9px;border:1px solid var(--line);border-radius:10px;background:var(--panel2)}.kux-media-controls label{display:flex;gap:6px;align-items:center;color:var(--muted);font-size:11px}.kux-media-controls select{padding:6px;border-radius:7px;border:1px solid var(--line);background:var(--panel);color:var(--text)}.kux-media-controls input[type=file]{max-width:190px;font-size:10px}.kux-theme-panel{margin-top:16px;padding:18px;border:1px solid var(--line);border-radius:13px;background:var(--panel)}.kux-theme-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}.kux-theme-grid label{display:grid;gap:6px;color:var(--muted);font-size:11px}.kux-theme-swatch{display:flex;gap:5px;margin:8px 0}.kux-theme-swatch i{display:block;width:25px;height:25px;border-radius:7px;border:1px solid #0002}.kux-admin-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-top:14px}.kux-admin-metric{padding:13px;border:1px solid var(--line);border-radius:10px;background:var(--panel2)}.kux-admin-metric small{display:block;color:var(--muted);font-size:10px}.kux-admin-metric b{display:block;font:700 20px var(--display);margin-top:5px}#friends-list,#real-conversations,#game-night-list{display:flex;flex-direction:column;gap:8px}@media(max-width:650px){.kux-media-controls{align-items:flex-start}.kux-media-controls input[type=file]{max-width:145px}}';
document.head.appendChild(style);
async function identity() { const result=await db.auth.getSession(),nextUser=result.data?.session?.user?.id||null,changed=nextUser!==userId; if(changed)clearTheme(); userId=nextUser; if(changed&&userId){try{const p=await db.from('profiles').select('theme_config').eq('id',userId).maybeSingle(),t=p.data?.theme_config;if(t&&(t.background||t.bg))paintTheme({name:'Account theme',bg:t.background||t.bg,panel:t.panel||'#fffdfb',accent:t.accent||'#98545e',text:t.text,muted:t.muted,border:t.border});}catch(_){}}else if(!userId){const t=read(userKey('active-theme'),null);if(t)paintTheme(t);} mountAll(); }
function toolbar(parent, id, html) { if (!parent || $(id)) return null; const node=document.createElement('div'); node.id=id; node.className='kux-toolbar'; node.innerHTML=html; parent.before(node); return node; }

/* Media player: existing upload, playlists and resume behavior stay intact. */
function mediaPlayer() {
 const root=$('media-player'), player=$('km-active-player'), speed=$('km-speed');
 if(player&&speed&&!speed.dataset.kuxPersistBound){
  const speedKey=userKey('video-speed'),saved=Number(read(speedKey,1));
  if(Number.isFinite(saved)){speed.value=String(saved);player.playbackRate=saved;}
  speed.dataset.kuxPersistBound='true';
  speed.addEventListener('change',()=>{const rate=Number(speed.value);if(Number.isFinite(rate)){player.playbackRate=rate;write(speedKey,rate);}});
 }
 if(!root||root.hidden||!player||player.tagName!=='VIDEO'||$('kux-media-controls'))return;
 const bar=document.createElement('div');bar.id='kux-media-controls';bar.className='kux-media-controls';
 bar.innerHTML='<button type="button" class="kux-small-action" id="kux-pip">▣ Picture-in-picture</button><label>Subtitles <input id="kux-subtitle-file" type="file" accept=".vtt,text/vtt"></label><button type="button" class="kux-small-action" id="kux-subtitle-off">Subtitles off</button>';
 root.appendChild(bar);
 $('kux-pip').addEventListener('click',async()=>{try{if(document.pictureInPictureElement)await document.exitPictureInPicture();else if(document.pictureInPictureEnabled&&player.requestPictureInPicture)await player.requestPictureInPicture();else toast('Picture-in-picture is not supported by this browser.');}catch(_){toast('Picture-in-picture could not start for this video.');}});
 $('kux-subtitle-file').addEventListener('change',event=>{
  const file=event.target.files?.[0];if(!file)return;
  if(!/\.vtt$/i.test(file.name)){toast('Subtitles must be a WebVTT (.vtt) file.');event.target.value='';return;}
  const old=player.querySelector('track[data-kux-subtitles]');if(old){if(old.dataset.objectUrl)URL.revokeObjectURL(old.dataset.objectUrl);old.remove();}
  const url=URL.createObjectURL(file),track=document.createElement('track');track.kind='subtitles';track.label=file.name;track.srclang='en';track.src=url;track.default=true;track.dataset.kuxSubtitles='true';track.dataset.objectUrl=url;player.appendChild(track);
  track.addEventListener('load',()=>{try{track.track.mode='showing';}catch(_){}});toast('Subtitle track added for this playback.');
 });
 $('kux-subtitle-off').addEventListener('click',()=>{[...player.textTracks].forEach(track=>track.mode='disabled');toast('Subtitles turned off.');});
}
function collections() {
 const tools=$('km-library-tools'),grid=$('media-grid');if(!tools||!grid)return;
 let select=$('kux-collection-filter');
 if(!select){select=document.createElement('select');select.id='kux-collection-filter';select.setAttribute('aria-label','Filter by collection');tools.appendChild(select);select.addEventListener('change',filterCollections);}
 const current=select.value,names=[...new Set([...grid.querySelectorAll('.km-collection-tag')].map(n=>n.textContent.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const html='<option value="">All collections</option>'+names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('');if(select.innerHTML!==html)select.innerHTML=html;select.value=names.includes(current)?current:'';filterCollections();
}
function filterCollections(){const selected=$('kux-collection-filter')?.value||'';document.querySelectorAll('#media-grid .km-card').forEach(card=>{const tag=card.querySelector('.km-collection-tag')?.textContent.trim()||'';card.hidden=!!selected&&tag!==selected;});}

/* Discover search and sorting. */
function discover() {
 const grid=$('discover-grid'),filters=$('filters');if(!grid||!filters)return;
 const bar=toolbar(filters,'kux-discover-tools','<input id="kux-discover-search" type="search" placeholder="Search games by name…" aria-label="Search games"><select id="kux-discover-sort" aria-label="Sort games"><option value="default">Default order</option><option value="az">Name A–Z</option><option value="za">Name Z–A</option></select>');
 if(bar){$('kux-discover-search').addEventListener('input',filterDiscover);$('kux-discover-sort').addEventListener('change',sortDiscover);}filterDiscover();
}
function filterDiscover(){const q=($('kux-discover-search')?.value||'').trim().toLowerCase();document.querySelectorAll('#discover-grid > *').forEach(card=>card.hidden=!!q&&!card.textContent.toLowerCase().includes(q));}
function sortDiscover(){const grid=$('discover-grid');if(!grid)return;const mode=$('kux-discover-sort')?.value||'default';if(mode==='default'){filterDiscover();return;}[...grid.children].sort((a,b)=>(mode==='za'?-1:1)*a.textContent.trim().localeCompare(b.textContent.trim())).forEach(card=>grid.appendChild(card));filterDiscover();}

/* Friend favorites and search; existing server-backed friend groups are untouched. */
function favoriteIds(){return read(userKey('favorite-friends'),[]);}
function friends() {
 const root=$('friends-list');if(!root)return;root.style.display='flex';root.style.flexDirection='column';
 const bar=toolbar(root,'kux-friends-tools','<input id="kux-friends-search" type="search" placeholder="Find a friend…" aria-label="Search friends"><select id="kux-friends-sort"><option value="name">Name A–Z</option><option value="favorite">Favorites first</option></select>');
 if(bar){$('kux-friends-search').addEventListener('input',filterFriends);$('kux-friends-sort').addEventListener('change',filterFriends);}decorateFriends();
}
function decorateFriends(){
 const root=$('friends-list');if(!root)return;
 root.querySelectorAll('.friend-card').forEach(card=>{const message=card.querySelector('[data-message-user]');if(!message||card.querySelector('[data-kux-favorite]'))return;const id=message.dataset.messageUser,b=document.createElement('button');b.type='button';b.className='friend-action';b.dataset.kuxFavorite=id;b.textContent=favoriteIds().includes(id)?'★ Favorite':'☆ Favorite';message.before(b);});
 filterFriends();
}
function filterFriends(){
 const root=$('friends-list');if(!root)return;const q=($('kux-friends-search')?.value||'').trim().toLowerCase(),favorites=favoriteIds();
 const cards=[...root.querySelectorAll('.friend-card')];cards.forEach(card=>card.hidden=!!q&&!card.textContent.toLowerCase().includes(q));
 cards.forEach(card=>{const id=card.querySelector('[data-message-user]')?.dataset.messageUser;card.style.order=$('kux-friends-sort')?.value==='favorite'&&favorites.includes(id)?'-1':'0';});
}

/* Search and pin chats; unread counts use the existing direct/group message tables. */
function pinnedIds(){return read(userKey('pinned-conversations'),[]);}
function seenMessages(){return read(userKey('message-seen'),{});}
function messages(){
 const root=$('real-conversations');if(!root)return;root.style.display='flex';root.style.flexDirection='column';
 const bar=toolbar(root,'kux-message-tools','<input id="kux-message-search" type="search" placeholder="Search conversations…" aria-label="Search conversations"><select id="kux-message-filter"><option value="all">All conversations</option><option value="pinned">Pinned only</option><option value="unread">Unread only</option></select>');
 if(bar){$('kux-message-search').addEventListener('input',filterConversations);$('kux-message-filter').addEventListener('change',filterConversations);}decorateConversations();
}
function decorateConversations(){
 const root=$('real-conversations');if(!root)return;const seen=seenMessages();
 root.querySelectorAll('.conversation').forEach(card=>{
  const id=card.dataset.openChat||card.dataset.openGroup,kind=card.dataset.openGroup?'group':'direct';if(!id)return;
  if(!Object.prototype.hasOwnProperty.call(seen,kind+':'+id))seen[kind+':'+id]=new Date().toISOString();
  if(!card.querySelector('[data-kux-pin]')){const b=document.createElement('button');b.type='button';b.className='kux-small-action kux-pin';b.dataset.kuxPin=kind+':'+id;b.textContent=pinnedIds().includes(kind+':'+id)?'★':'☆';b.title='Pin conversation';card.appendChild(b);}
 });
 write(userKey('message-seen'),seen);filterConversations();if(Date.now()-lastUnreadRefresh>15000){lastUnreadRefresh=Date.now();updateUnread();}
}
async function updateUnread(){
 if(!userId)return;const root=$('real-conversations');if(!root)return;
 const direct=[...root.querySelectorAll('[data-open-chat]')].map(n=>n.dataset.openChat),groups=[...root.querySelectorAll('[data-open-group]')].map(n=>n.dataset.openGroup);
 const jobs=[direct.length?db.from('messages').select('conversation_id,sender_id,created_at').in('conversation_id',direct).neq('sender_id',userId).order('created_at',{ascending:false}).limit(300):Promise.resolve({data:[]}),groups.length?db.from('group_messages').select('conversation_id,sender_id,created_at').in('conversation_id',groups).neq('sender_id',userId).order('created_at',{ascending:false}).limit(300):Promise.resolve({data:[]})];
 const [d,g]=await Promise.all(jobs),seen=seenMessages(),unread={};
 [...(d.data||[]).map(x=>({...x,kind:'direct'})),...(g.data||[]).map(x=>({...x,kind:'group'}))].forEach(m=>{const key=m.kind+':'+m.conversation_id;if(new Date(m.created_at)>new Date(seen[key]||0))unread[key]=(unread[key]||0)+1;});
 root.querySelectorAll('.conversation').forEach(card=>{const key=card.dataset.openGroup?'group:'+card.dataset.openGroup:'direct:'+card.dataset.openChat,old=card.querySelector('[data-kux-unread]'),count=unread[key]||0;if(!count){if(old)old.remove();return;}const label=count>99?'99+':String(count);if(old){if(old.textContent!==label)old.textContent=label;}else{const b=document.createElement('span');b.className='kux-badge';b.dataset.kuxUnread='true';b.textContent=label;card.appendChild(b);}});
 filterConversations();
}
function filterConversations(){
 const root=$('real-conversations');if(!root)return;const q=($('kux-message-search')?.value||'').trim().toLowerCase(),mode=$('kux-message-filter')?.value||'all',pins=pinnedIds(),cards=[...root.querySelectorAll('.conversation')];
 cards.forEach(card=>{const key=card.dataset.openGroup?'group:'+card.dataset.openGroup:'direct:'+card.dataset.openChat;card.hidden=(!!q&&!card.textContent.toLowerCase().includes(q))||(mode==='pinned'&&!pins.includes(key))||(mode==='unread'&&!card.querySelector('[data-kux-unread]'));});
 cards.forEach(card=>{const key=card.dataset.openGroup?'group:'+card.dataset.openGroup:'direct:'+card.dataset.openChat;card.style.order=pins.includes(key)?'-1':'0';});
}

/* Shared emoji reactions for direct and group messages. */
const reactionEmojis=['👍','❤️','😂','😮','😢','🔥'];
function decorateReactions(){
 const bubbles=[...document.querySelectorAll('#real-chat-messages .bubble[data-kux-message-id],#real-chat-messages .bubble[data-kux-group-message-id]')];
 if(!bubbles.length)return;
 bubbles.forEach(b=>{if(!b.querySelector('[data-kux-reaction-row]')){const row=document.createElement('div');row.dataset.kuxReactionRow='true';row.className='kux-reactions';row.style.cssText='display:flex;gap:4px;flex-wrap:wrap;margin-top:7px';b.appendChild(row);}});
 const signature=bubbles.map(b=>(b.dataset.kuxMessageId?'d:':'g:')+(b.dataset.kuxMessageId||b.dataset.kuxGroupMessageId)).join(',');
 if(signature!==reactionSignature){reactionSignature=signature;loadReactions(bubbles);}
}
async function loadReactions(bubbles){
 const direct=bubbles.filter(b=>b.dataset.kuxMessageId).map(b=>b.dataset.kuxMessageId),groups=bubbles.filter(b=>b.dataset.kuxGroupMessageId).map(b=>b.dataset.kuxGroupMessageId);
 const jobs=[direct.length?db.from('message_reactions').select('id,message_id,user_id,emoji').in('message_id',direct):Promise.resolve({data:[]}),groups.length?db.from('group_message_reactions').select('id,message_id,user_id,emoji').in('message_id',groups):Promise.resolve({data:[]})];
 const [d,g]=await Promise.all(jobs),rows=[...(d.data||[]).map(x=>({...x,kind:'direct'})),...(g.data||[]).map(x=>({...x,kind:'group'}))];
 bubbles.forEach(b=>{
  const id=b.dataset.kuxMessageId||b.dataset.kuxGroupMessageId,kind=b.dataset.kuxMessageId?'direct':'group',mine=rows.filter(r=>r.message_id===id&&r.kind===kind),root=b.querySelector('[data-kux-reaction-row]');
  if(!root)return;
  root.innerHTML=reactionEmojis.map(emoji=>{const matches=mine.filter(r=>r.emoji===emoji),active=matches.some(r=>r.user_id===userId);return '<button type="button" class="kux-small-action '+(active?'active':'')+'" data-kux-react="'+esc(id)+'" data-kux-react-kind="'+kind+'" data-kux-react-emoji="'+emoji+'" title="React with '+emoji+'">'+emoji+(matches.length?' '+matches.length:'')+'</button>';}).join('');
 });
}

/* Game Night search and copyable invites. */
function gameNights(){
 const root=$('game-night-list');if(!root)return;root.style.display='flex';root.style.flexDirection='column';
 const bar=toolbar(root,'kux-night-tools','<input id="kux-night-search" type="search" placeholder="Search Game Nights…" aria-label="Search Game Nights"><select id="kux-night-sort"><option value="soon">Soonest first</option><option value="name">Name A–Z</option></select>');
 if(bar){$('kux-night-search').addEventListener('input',filterNights);$('kux-night-sort').addEventListener('change',filterNights);}decorateNights();
}
function decorateNights(){
 const root=$('game-night-list');if(!root)return;root.querySelectorAll('.kalan-event').forEach(card=>{if(card.querySelector('[data-kux-copy-night]'))return;const b=document.createElement('button');b.type='button';b.className='kux-small-action';b.dataset.kuxCopyNight='true';b.textContent='Copy invite';card.appendChild(b);});filterNights();
}
function filterNights(){
 const root=$('game-night-list');if(!root)return;const q=($('kux-night-search')?.value||'').trim().toLowerCase(),cards=[...root.querySelectorAll('.kalan-event')];cards.forEach(card=>card.hidden=!!q&&!card.textContent.toLowerCase().includes(q));
 if($('kux-night-sort')?.value==='name')cards.sort((a,b)=>(a.querySelector('h3')?.textContent||'').localeCompare(b.querySelector('h3')?.textContent||''));cards.forEach((card,index)=>card.style.order=String(index));
}

/* Site-wide named themes. */
function normalizeTheme(t){const valid=v=>/^#[0-9a-f]{6}$/i.test(String(v||''))?String(v).toLowerCase():null;return{name:String(t.name||'My theme').slice(0,30),bg:valid(t.bg||t.background)||'#b9787b',panel:valid(t.panel)||'#fffdfb',accent:valid(t.accent)||'#98545e',text:valid(t.text),muted:valid(t.muted),border:valid(t.border)};}
function mixColor(a,b,n){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),f=s=>Math.round(((x>>s)&255)*(1-n)+((y>>s)&255)*n);return'#'+[16,8,0].map(s=>f(s).toString(16).padStart(2,'0')).join('');}
function isLight(hex){const n=parseInt(hex.slice(1),16),v=[(n>>16)&255,(n>>8)&255,n&255].map(x=>{x/=255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*v[0]+.7152*v[1]+.0722*v[2]>.48;}
function contrast(hex){return isLight(hex)?'#17131a':'#ffffff';}
function installThemeStyles(){if($('kux-sitewide-theme-styles'))return;const s=document.createElement('style');s.id='kux-sitewide-theme-styles';s.textContent='html[data-kalan-theme="custom"]{color-scheme:var(--theme-scheme);background:var(--bg)}html[data-kalan-theme="custom"] body{background:var(--bg)!important;color:var(--text)!important}html[data-kalan-theme="custom"] .shell,html[data-kalan-theme="custom"] .main,html[data-kalan-theme="custom"] .page{background:transparent!important;color:var(--text)!important}html[data-kalan-theme="custom"] :is(.sidebar,.topbar,.panel,.card,.game,.game-card,.game-icon-card,.game-player,.game-player-head,.game-player-note,.conversation,.bubble,.kalan-event,.km-preview-panel,.km-playlist,.km-card,.modal,.dialog,.dropdown,.dropdown-menu,.menu-panel,.tip,.kux-toolbar,.kux-theme-panel,.kux-admin-diagnostics,.kux-admin-metric,.profile-card,.settings-card,.friend-card,.media-card,.feed-card,.party-card,.widget,.tile,.section-card,.side-panel,.stat-card,.challenge-card,.achievement-card,.message-card,.chat-panel,.chat-list){background-color:var(--theme-panel)!important;color:var(--text)!important;border-color:var(--theme-border)!important}html[data-kalan-theme="custom"] :is(.sidebar,.tip,.hero,.welcome-card,.profile-banner,.community-banner){background-image:linear-gradient(135deg,var(--theme-panel-2),var(--theme-panel))!important}html[data-kalan-theme="custom"] :is(h1,h2,h3,h4,h5,p,span,small,label,strong,b,li,dt,dd,td,th,summary,legend,output){color:var(--text)}html[data-kalan-theme="custom"] :is(.muted,.side-label,.user-mini small,.kux-theme-grid label,.kux-media-controls label,.km-playlist small){color:var(--theme-muted)!important}html[data-kalan-theme="custom"] :is(a,.link,.eyebrow,.crumb){color:var(--purple)!important}html[data-kalan-theme="custom"] :is(button,.button,.btn,[role="button"],input,textarea,select){border-color:var(--theme-border)!important}html[data-kalan-theme="custom"] button:not(.game-icon-play):not(.game-icon-save):not(.light):not(.primary):not([data-page]){background-color:var(--theme-panel-2);color:var(--text)}html[data-kalan-theme="custom"] :is(.primary,.light,.game-icon-save,.top-avatar,.brand-mark,.avatar,[class*="primary-button"],[class*="btn-primary"]){background:var(--purple)!important;background-image:none!important;color:var(--theme-accent-text)!important;border-color:var(--purple)!important}html[data-kalan-theme="custom"] .nav button{background:transparent!important;color:var(--theme-muted)!important}html[data-kalan-theme="custom"] .nav button.active,html[data-kalan-theme="custom"] .nav button:hover{background:var(--theme-accent-soft)!important;color:var(--purple)!important}html[data-kalan-theme="custom"] :is(input,textarea,select,.search){background-color:var(--theme-panel-2)!important;color:var(--text)!important}html[data-kalan-theme="custom"] :is(input,textarea)::placeholder{color:var(--theme-muted)!important}html[data-kalan-theme="custom"] .pill{background:var(--theme-accent-soft)!important;color:var(--purple)!important}html[data-kalan-theme="custom"] :is(hr,.divider){border-color:var(--theme-border)!important}html[data-kalan-theme="custom"] :is(.game:hover,.game-icon-card:hover,.card:hover){border-color:var(--purple)!important}html[data-kalan-theme="custom"] :is(.kux-small-action,.km-playlist-actions button,.km-queue-add){background:var(--theme-panel-2)!important;color:var(--text)!important}';document.head.appendChild(s);}
function clearTheme(){const root=document.documentElement;delete root.dataset.kalanTheme;delete document.body.dataset.kalanTheme;['--bg','--panel','--panel2','--line','--text','--muted','--purple','--blue','--green','--theme-panel','--theme-panel-2','--theme-border','--theme-muted','--theme-accent-soft','--theme-accent-text','--theme-scheme'].forEach(k=>root.style.removeProperty(k));}
function paintTheme(theme){const t=normalizeTheme(theme),light=isLight(t.bg),text=t.text||(light?'#241d22':'#f5f2f5'),muted=t.muted||(light?'#71666d':'#b4aab4'),border=t.border||mixColor(t.bg,contrast(t.bg),light ? .18 : .24),panel2=mixColor(t.panel,t.bg,.18),soft=mixColor(t.panel,t.accent,.14),root=document.documentElement;root.dataset.kalanTheme='custom';[['--bg',t.bg],['--panel',t.panel],['--panel2',panel2],['--line',border],['--text',text],['--muted',muted],['--purple',t.accent],['--blue',t.accent],['--green',t.accent],['--theme-panel',t.panel],['--theme-panel-2',panel2],['--theme-border',border],['--theme-muted',muted],['--theme-accent-soft',soft],['--theme-accent-text',contrast(t.accent)],['--theme-scheme',light?'light':'dark']].forEach(([k,v])=>root.style.setProperty(k,v));document.body.dataset.kalanTheme='custom';installThemeStyles();}
function themes(){const profile=$('page-profile');if(!profile||$('kux-theme-panel'))return;const panel=document.createElement('section');panel.id='kux-theme-panel';panel.className='kux-theme-panel';panel.innerHTML='<div class="panel-head"><div><div class="eyebrow">YOUR PERSONAL LOOK</div><h3>Website-wide theme designer</h3></div></div><p class="muted">Colors apply across KALANGAMER navigation, pages, cards, chat, media, controls and widgets.</p><div class="kux-theme-grid"><label>Theme name<input id="kux-theme-name" maxlength="30" placeholder="My rose theme"></label><label>Background<input id="kux-theme-bg" type="color" value="#b9787b"></label><label>Panels / cards<input id="kux-theme-panel-color" type="color" value="#fffdfb"></label><label>Accent / buttons<input id="kux-theme-accent" type="color" value="#98545e"></label><label>Main text<input id="kux-theme-text" type="color" value="#241d22"></label><label>Muted text<input id="kux-theme-muted" type="color" value="#71666d"></label><label>Borders<input id="kux-theme-border" type="color" value="#e2d5d9"></label></div><button type="button" class="primary" id="kux-theme-save">Save theme</button><div id="kux-theme-list"></div>';const suite=$('kalan-global-suite');(suite||profile).after(panel);$('kux-theme-save').addEventListener('click',saveTheme);const active=read(userKey('active-theme'),null);if(active){const t=normalizeTheme(active);[['kux-theme-bg',t.bg],['kux-theme-panel-color',t.panel],['kux-theme-accent',t.accent],['kux-theme-text',t.text||'#241d22'],['kux-theme-muted',t.muted||'#71666d'],['kux-theme-border',t.border||'#e2d5d9']].forEach(([id,v])=>{if($(id))$(id).value=v;});}renderThemes();}
function renderThemes(){const root=$('kux-theme-list');if(!root)return;const list=read(userKey('saved-themes'),[]);root.innerHTML=list.length?list.map((x,i)=>{const t=normalizeTheme(x),colors=[t.bg,t.panel,t.accent,t.text||'#241d22',t.muted||'#71666d',t.border||'#e2d5d9'];return'<article class="kalan-event"><div><b>'+esc(t.name)+'</b><div class="kux-theme-swatch">'+colors.map(v=>'<i style="background:'+esc(v)+'"></i>').join('')+'</div></div><button type="button" class="kux-small-action" data-kux-apply-theme="'+i+'">Apply</button><button type="button" class="kux-small-action" data-kux-delete-theme="'+i+'">Delete</button></article>';}).join(''):'<p class="muted">No saved themes yet.</p>';}
function saveTheme(){const name=$('kux-theme-name').value.trim();if(!name)return toast('Give this theme a name first.');const t=normalizeTheme({name,bg:$('kux-theme-bg').value,panel:$('kux-theme-panel-color').value,accent:$('kux-theme-accent').value,text:$('kux-theme-text').value,muted:$('kux-theme-muted').value,border:$('kux-theme-border').value}),list=read(userKey('saved-themes'),[]);list.push(t);write(userKey('saved-themes'),list);$('kux-theme-name').value='';renderThemes();toast('Theme saved. Select Apply to use it across the website.');}
async function applyTheme(theme,options={}){const t=normalizeTheme(theme);paintTheme(t);write(userKey('active-theme'),t);if(options.sync===false)return;if(userId){const {error}=await db.from('profiles').update({theme_config:{preset:'custom',background:t.bg,panel:t.panel,accent:t.accent,text:t.text,muted:t.muted,border:t.border}}).eq('id',userId);if(error)toast('Theme applied here, but account sync failed: '+error.message);else toast('Theme applied across KALANGAMER and synced to your account.');}else toast('Theme applied across KALANGAMER on this browser.');}

/* Admin-only diagnostics: relies on the existing verified admin flag. */
async function adminDiagnostics(){
 const page=$('page-admin-cloud');if(!page||window.kalanIsAdmin!==true||$('kux-admin-diagnostics'))return;
 const panel=document.createElement('section');panel.id='kux-admin-diagnostics';panel.className='panel';panel.style.marginTop='16px';panel.innerHTML='<div class="eyebrow">PLATFORM HEALTH</div><h2>System diagnostics</h2><p class="muted">Live counts from existing KALANGAMER tables. Restricted to verified admins.</p><div id="kux-admin-metrics" class="kux-admin-metrics"><div class="empty">Checking platform data…</div></div><p class="muted" id="kux-admin-diagnostic-note"></p>';page.appendChild(panel);
 const tables=[['Accounts','profiles'],['Media uploads','media_items'],['Feed posts','feed_posts'],['Direct messages','messages'],['Friend links','friend_requests'],['Game Nights','game_nights'],['Reports','reports']];
 const results=await Promise.all(tables.map(async pair=>{try{const r=await db.from(pair[1]).select('*',{count:'exact',head:true});return {label:pair[0],count:r.count,error:r.error};}catch(e){return {label:pair[0],error:e};}}));
 $('kux-admin-metrics').innerHTML=results.map(r=>'<div class="kux-admin-metric"><small>'+esc(r.label)+'</small><b>'+(r.error?'—':Number(r.count||0).toLocaleString())+'</b></div>').join('');
 const media=await db.from('media_items').select('file_size'),bytes=(media.data||[]).reduce((sum,item)=>sum+(Number(item.file_size)||0),0),note=$('kux-admin-diagnostic-note');
 if(note)note.textContent=media.error?'Storage totals are unavailable with current database permissions.':'Recorded media size: '+(bytes/1048576).toFixed(1)+' MB. Counts reflect rows visible to the admin session.';
}
function mountAll(){discover();mediaPlayer();collections();friends();messages();gameNights();themes();adminDiagnostics();}
const observer=new MutationObserver(()=>{mediaPlayer();collections();decorateFriends();decorateConversations();decorateNights();filterDiscover();decorateReactions();adminDiagnostics();});
observer.observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('click',async event=>{
  const react=event.target.closest('[data-kux-react]');
  if(react){
    if(!userId){toast('Sign in to react to messages.');return;}
    const table=react.dataset.kuxReactKind==='group'?'group_message_reactions':'message_reactions';
    const messageId=react.dataset.kuxReact,emoji=react.dataset.kuxReactEmoji;
    const existing=await db.from(table).select('id').eq('message_id',messageId).eq('user_id',userId).eq('emoji',emoji).maybeSingle();
    if(existing.data){const result=await db.from(table).delete().eq('id',existing.data.id);if(result.error)toast(result.error.message);}
    else{const result=await db.from(table).insert({message_id:messageId,user_id:userId,emoji});if(result.error)toast(result.error.message);}
    reactionSignature='';decorateReactions();return;
  }
 const fav=event.target.closest('[data-kux-favorite]');
 if(fav){event.stopPropagation();const id=fav.dataset.kuxFavorite,list=favoriteIds(),next=list.includes(id)?list.filter(x=>x!==id):[...list,id];write(userKey('favorite-friends'),next);fav.textContent=next.includes(id)?'★ Favorite':'☆ Favorite';filterFriends();return;}
 const pin=event.target.closest('[data-kux-pin]');
 if(pin){event.stopPropagation();const id=pin.dataset.kuxPin,list=pinnedIds(),next=list.includes(id)?list.filter(x=>x!==id):[...list,id];write(userKey('pinned-conversations'),next);pin.textContent=next.includes(id)?'★':'☆';filterConversations();return;}
 const apply=event.target.closest('[data-kux-apply-theme]');
 if(apply){const t=read(userKey('saved-themes'),[])[Number(apply.dataset.kuxApplyTheme)];if(t)await applyTheme(t);return;}
 const del=event.target.closest('[data-kux-delete-theme]');
 if(del){const list=read(userKey('saved-themes'),[]);list.splice(Number(del.dataset.kuxDeleteTheme),1);write(userKey('saved-themes'),list);renderThemes();return;}
 const copy=event.target.closest('[data-kux-copy-night]');
 if(copy){const card=copy.closest('.kalan-event'),text=card?card.innerText.replace(/Copy invite/g,'').trim():'';try{await navigator.clipboard.writeText('KALANGAMER Game Night\n'+text);toast('Game Night invite copied.');}catch(_){prompt('Copy this Game Night invite:','KALANGAMER Game Night\n'+text);}}
});
document.addEventListener('click',event=>{
 const card=event.target.closest('.conversation');
 if(card&&!event.target.closest('[data-kux-pin]')){const key=card.dataset.openGroup?'group:'+card.dataset.openGroup:'direct:'+card.dataset.openChat,seen=seenMessages();seen[key]=new Date().toISOString();write(userKey('message-seen'),seen);setTimeout(updateUnread,500);}
});
db.auth.onAuthStateChange(()=>setTimeout(identity,0));
identity();
})();


/* KALANGAMER five-area polish: profile preview/showcase, library tools,
   media playback shortcuts, active-chat search, and accessible site-wide polish. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback));}catch(_){return fallback;}};
 const note=message=>{const t=$('toast');if(t){t.textContent=message;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400);}};
 const style=document.createElement('style');style.id='kalan-five-area-polish-styles';
 style.textContent=[
 '.kalan-polish-toolbar{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:0 0 14px;padding:11px 12px;background:var(--panel);border:1px solid var(--line);border-radius:12px}',
 '.kalan-polish-toolbar input,.kalan-polish-toolbar select{min-width:0;max-width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);color:var(--text);font:inherit;font-size:11px}',
 '.kalan-polish-toolbar input[type=search]{flex:1;min-width:170px}',
 '.kalan-polish-action{border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--panel2);color:var(--text);font-size:10px;font-weight:700}',
 '.kalan-profile-preview{margin:14px 0;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2)}',
 '.kalan-profile-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}',
 '.kalan-profile-preview-head b{font-size:11px}',
 '.kalan-profile-preview-banner{height:76px;border-radius:9px;background:linear-gradient(120deg,var(--purple),var(--panel));background-position:center;background-size:cover;overflow:hidden;position:relative}',
 '.kalan-profile-preview-banner img,.kalan-profile-preview-banner video{width:100%;height:100%;object-fit:cover}',
 '.kalan-profile-preview-person{display:flex;align-items:center;gap:10px;margin-top:-22px;padding:0 10px;position:relative}',
 '.kalan-profile-preview-avatar{width:48px;height:48px;border:3px solid var(--panel);border-radius:15px;background:var(--purple);color:white;display:grid;place-items:center;overflow:hidden;font-weight:800}',
 '.kalan-profile-preview-avatar img,.kalan-profile-preview-avatar video{width:100%;height:100%;object-fit:cover}',
 '.kalan-profile-preview-copy{padding-top:22px;min-width:0}.kalan-profile-preview-copy b{display:block;font-size:12px;overflow-wrap:anywhere}',
 '.kalan-profile-preview-copy small{display:block;color:var(--muted);font-size:10px;margin-top:3px;overflow-wrap:anywhere}',
 '.kalan-showcase-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px}',
 '.kalan-showcase-game{min-width:0;text-align:left;border:1px solid var(--line);border-radius:10px;background:var(--panel2);padding:12px;color:var(--text);cursor:pointer}',
 '.kalan-showcase-game b{display:block;font-size:11px;overflow-wrap:anywhere}.kalan-showcase-game small{display:block;color:var(--muted);font-size:9px;margin-top:5px}',
 '.kalan-showcase-empty{color:var(--muted);font-size:11px;padding:8px 0}',
 '.kalan-media-skipbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:9px;padding:9px 11px;border:1px solid var(--line);border-radius:10px;background:var(--panel2)}',
 '.kalan-media-skipbar small{color:var(--muted);font-size:10px;margin-left:auto}',
 '.kalan-chat-search{display:flex;gap:8px;padding:9px 12px;border-bottom:1px solid var(--line);background:var(--panel)}',
 '.kalan-chat-search input{flex:1;min-width:0;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);color:var(--text);font:inherit;font-size:11px}',
 '.kalan-chat-search button{border:1px solid var(--line);border-radius:8px;background:var(--panel2);color:var(--text);padding:7px 9px;font-size:10px}',
 '.kalan-chat-search[hidden]{display:none}',
 '.kalan-showcase-game:hover,.kalan-polish-action:hover{border-color:var(--purple);filter:brightness(1.03)}',
 ':where(button,a,input,select,textarea,[tabindex]):focus-visible{outline:3px solid var(--purple);outline-offset:2px}',
 '@media(max-width:650px){.kalan-polish-toolbar{align-items:stretch}.kalan-polish-toolbar input,.kalan-polish-toolbar select{width:100%;max-width:none}.kalan-media-skipbar small{width:100%;margin-left:0}.kalan-chat-search{padding:8px}}',
 '@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}'
 ].join('');
 document.head.appendChild(style);

 /* 1. Profile preview and saved-game showcase. */
 let previewUrls=[];
 function releasePreviewUrls(){previewUrls.forEach(url=>URL.revokeObjectURL(url));previewUrls=[];}
 function mediaPreview(container,file,fallback){
  container.innerHTML='';let src=fallback||'';
  if(file){src=URL.createObjectURL(file);previewUrls.push(src);}
  if(!src)return;
  const video=(file&&file.type==='video/mp4')||/\.mp4(?:\?|$)/i.test(src);
  const node=document.createElement(video?'video':'img');node.src=src;node.alt=video?'Video preview':'Image preview';
  if(video){node.muted=true;node.autoplay=true;node.loop=true;node.playsInline=true;}
  container.appendChild(node);
 }
 function profilePreview(){
  const form=$('profile-form'),modal=$('profile-modal');if(!form||!modal)return;
  let panel=$('kalan-profile-live-preview');
  if(!panel){
   panel=document.createElement('section');panel.id='kalan-profile-live-preview';panel.className='kalan-profile-preview';
   panel.innerHTML='<div class="kalan-profile-preview-head"><b>Live profile preview</b><small class="muted">Only saved when you submit the form</small></div><div class="kalan-profile-preview-banner" id="kalan-preview-banner"></div><div class="kalan-profile-preview-person"><div class="kalan-profile-preview-avatar" id="kalan-preview-avatar">K</div><div class="kalan-profile-preview-copy"><b id="kalan-preview-name">Player</b><small id="kalan-preview-status"></small></div></div><p class="muted" id="kalan-preview-bio" style="margin:10px 4px 0"></p>';
   const submit=form.querySelector('button[type="submit"],button:not([type])');if(submit)form.insertBefore(panel,submit);else form.appendChild(panel);
  }
  const avatar=$('kalan-preview-avatar'),banner=$('kalan-preview-banner');
  const currentAvatar=$('profile-avatar')?.querySelector('img,video')?.src||'';
  const currentBanner=$('profile-banner')?.querySelector('img,video')?.src||'';
  const update=()=>{
   $('kalan-preview-name').textContent=$('edit-name')?.value.trim()||'Player';
   $('kalan-preview-status').textContent=$('edit-status')?.value.trim()||'';
   $('kalan-preview-bio').textContent=$('edit-bio')?.value.trim()||'No bio yet.';
   if(!$('edit-avatar-file')?.files?.[0]&&!avatar.dataset.hasCurrent)avatar.textContent=$('kalan-preview-name').textContent.slice(0,1).toUpperCase();
   if(!$('edit-banner-file')?.files?.[0]&&!banner.dataset.hasCurrent)banner.style.backgroundImage='linear-gradient(120deg,var(--purple),var(--panel))';
  };
  ['edit-name','edit-status','edit-bio'].forEach(id=>{const input=$(id);if(input&&!input.dataset.previewBound){input.dataset.previewBound='true';input.addEventListener('input',update);}});
  const avatarFile=$('edit-avatar-file'),bannerFile=$('edit-banner-file');
  if(avatarFile&&!avatarFile.dataset.previewBound){avatarFile.dataset.previewBound='true';avatarFile.addEventListener('change',()=>{mediaPreview(avatar,avatarFile.files?.[0],currentAvatar);avatar.dataset.hasCurrent='true';});}
  if(bannerFile&&!bannerFile.dataset.previewBound){bannerFile.dataset.previewBound='true';bannerFile.addEventListener('change',()=>{mediaPreview(banner,bannerFile.files?.[0],currentBanner);banner.dataset.hasCurrent='true';});}
  mediaPreview(avatar,avatarFile?.files?.[0],currentAvatar);mediaPreview(banner,bannerFile?.files?.[0],currentBanner);
  avatar.dataset.hasCurrent=currentAvatar?'true':'';banner.dataset.hasCurrent=currentBanner?'true':'';
  update();
 }
 function renderShowcase(){
  const page=$('page-profile');if(!page)return;let panel=$('kalan-player-showcase');
  if(!panel){panel=document.createElement('section');panel.id='kalan-player-showcase';panel.className='panel';panel.style.marginTop='16px';panel.innerHTML='<div class="panel-head"><div><div class="eyebrow">YOUR PICKS</div><h3>Game showcase</h3></div><span class="muted">Saved games on your player card</span></div><div class="kalan-showcase-grid" id="kalan-showcase-grid"></div>';const progression=page.querySelector('.kalan-progression');if(progression)page.insertBefore(panel,progression);else page.appendChild(panel);}
  const root=$('kalan-showcase-grid');if(!root)return;const saved=safeRead('kalanSaved',[]);let catalog=[];
  try{if(typeof games!=='undefined'&&Array.isArray(games))catalog=games;}catch(_){}
  const items=saved.slice(0,6).map(id=>catalog.find(g=>g[0]===id)).filter(Boolean);root.innerHTML='';
  if(!items.length){const empty=document.createElement('div');empty.className='kalan-showcase-empty';empty.textContent='Save games from Discover and your favorites will appear here.';root.appendChild(empty);return;}
  items.forEach(game=>{const button=document.createElement('button');button.type='button';button.className='kalan-showcase-game';button.dataset.view=game[0];const name=document.createElement('b');name.textContent=game[1]||'Saved game';const category=document.createElement('small');category.textContent=game[2]||'Game';button.append(name,category);root.appendChild(button);});
 }

 /* 2. Search, category filters and sorting for My Library. */
 function libraryTools(){
  const grid=$('library-grid');if(!grid)return;let bar=$('kalan-library-tools');
  if(!bar){bar=document.createElement('div');bar.id='kalan-library-tools';bar.className='kalan-polish-toolbar';bar.innerHTML='<input id="kalan-library-search" type="search" placeholder="Search your games…" aria-label="Search your library"><select id="kalan-library-category" aria-label="Filter by category"><option value="">All categories</option></select><select id="kalan-library-sort" aria-label="Sort your library"><option value="saved">Saved order</option><option value="az">Name A–Z</option><option value="za">Name Z–A</option><option value="category">Category</option></select>';grid.parentNode.insertBefore(bar,grid);$('kalan-library-search').addEventListener('input',filterLibrary);$('kalan-library-category').addEventListener('change',filterLibrary);$('kalan-library-sort').addEventListener('change',filterLibrary);}
  const category=$('kalan-library-category'),old=category.value;let catalog=[];try{if(typeof games!=='undefined'&&Array.isArray(games))catalog=games;}catch(_){}
  const ids=[...grid.querySelectorAll('[data-view]')].map(x=>x.dataset.view),categories=[...new Set(ids.map(id=>catalog.find(g=>g[0]===id)?.[2]||'Other'))].sort((a,b)=>a.localeCompare(b));
  const html='<option value="">All categories</option>'+categories.map(x=>'<option value="'+x.replace(/[&<>"]/g,'')+'">'+x.replace(/[&<>"]/g,'')+'</option>').join('');
  if(category.innerHTML!==html)category.innerHTML=html;category.value=categories.includes(old)?old:'';filterLibrary();
 }
 function filterLibrary(){
  const grid=$('library-grid');if(!grid)return;const q=($('kalan-library-search')?.value||'').trim().toLowerCase(),category=$('kalan-library-category')?.value||'',sort=$('kalan-library-sort')?.value||'saved';let catalog=[];
  try{if(typeof games!=='undefined'&&Array.isArray(games))catalog=games;}catch(_){}
  const cards=[...grid.children].filter(card=>card.querySelector('[data-view]'));
  const info=card=>{const id=card.querySelector('[data-view]')?.dataset.view,game=catalog.find(g=>g[0]===id);return{id,name:card.textContent.trim(),category:game?.[2]||'Other'};};
  cards.forEach(card=>{const x=info(card);card.hidden=(!!q&&!x.name.toLowerCase().includes(q))||(!!category&&x.category!==category);});
  const ordered=[...cards].sort((a,b)=>{const x=info(a),y=info(b);return sort==='az'?x.name.localeCompare(y.name):sort==='za'?y.name.localeCompare(x.name):sort==='category'?x.category.localeCompare(y.category)||x.name.localeCompare(y.name):0;});
  if(ordered.some((card,i)=>card!==cards[i]))ordered.forEach(card=>grid.appendChild(card));
 }

 /* 3. Media Station: quick seek and loop controls. Existing playlists,
       resume, PiP, subtitles and playback speed remain unchanged. */
 function decorateMediaPlayer(){
  const root=$('media-player'),player=$('km-active-player');if(!root||root.hidden||!player||$('kalan-media-skipbar'))return;
  const bar=document.createElement('div');bar.id='kalan-media-skipbar';bar.className='kalan-media-skipbar';bar.innerHTML='<button type="button" class="kalan-polish-action" data-kalan-seek="-10">↶ 10 sec</button><button type="button" class="kalan-polish-action" data-kalan-seek="10">10 sec ↷</button><button type="button" class="kalan-polish-action" id="kalan-media-loop">Loop off</button><small>Shortcuts: J / L to seek · K to play or pause</small>';root.appendChild(bar);
  bar.querySelectorAll('[data-kalan-seek]').forEach(button=>button.addEventListener('click',()=>{const delta=Number(button.dataset.kalanSeek);player.currentTime=Math.max(0,Math.min(Number.isFinite(player.duration)?player.duration:Infinity,player.currentTime+delta));}));
  $('kalan-media-loop').addEventListener('click',()=>{player.loop=!player.loop;$('kalan-media-loop').textContent=player.loop?'Loop on':'Loop off';});
 }
 document.addEventListener('keydown',event=>{
  const player=$('km-active-player');if(!player||$('media-player')?.hidden)return;
  if(event.altKey||event.ctrlKey||event.metaKey||event.target?.matches('input,textarea,select,[contenteditable="true"]'))return;
  const key=event.key.toLowerCase();
  if(key==='j'||key==='l'){event.preventDefault();const delta=key==='j'?-10:10;player.currentTime=Math.max(0,Math.min(Number.isFinite(player.duration)?player.duration:Infinity,player.currentTime+delta));}
  if(key==='k'){event.preventDefault();if(player.paused)player.play().catch(()=>{});else player.pause();}
 });

 /* 4. Search within the active direct or group conversation. */
 function filterActiveMessages(){const input=$('kalan-chat-message-search'),root=$('real-chat-messages');if(!input||!root)return;const q=input.value.trim().toLowerCase();root.querySelectorAll('.bubble').forEach(b=>{b.hidden=!!q&&!b.textContent.toLowerCase().includes(q);});}
 function decorateActiveChat(){
  const main=$('real-chat-main'),root=$('real-chat-messages');if(!main||!root)return;let bar=$('kalan-chat-searchbar');
  if(!bar){bar=document.createElement('div');bar.id='kalan-chat-searchbar';bar.className='kalan-chat-search';bar.innerHTML='<input id="kalan-chat-message-search" type="search" placeholder="Search messages in this chat…" aria-label="Search messages in this chat"><button type="button" id="kalan-chat-search-clear">Clear</button><button type="button" id="kalan-chat-latest">Latest ↓</button>';main.insertBefore(bar,root);$('kalan-chat-message-search').addEventListener('input',filterActiveMessages);$('kalan-chat-search-clear').addEventListener('click',()=>{$('kalan-chat-message-search').value='';filterActiveMessages();});$('kalan-chat-latest').addEventListener('click',()=>{root.scrollTop=root.scrollHeight;});}
  bar.hidden=false;filterActiveMessages();
 }
 function resetChatSearch(){const input=$('kalan-chat-message-search');if(input)input.value='';const bar=$('kalan-chat-searchbar');if(bar)bar.hidden=true;}

 /* 5. Consistent focus, mobile controls and reduced-motion behavior. */
 function mount(){profilePreview();renderShowcase();libraryTools();decorateMediaPlayer();decorateActiveChat();}
 const libraryRoot=$('library-grid'),mediaRoot=$('media-player'),chatMain=$('real-chat-main');
 if(libraryRoot){const observer=new MutationObserver(()=>libraryTools());observer.observe(libraryRoot,{childList:true});}
 if(mediaRoot){const observer=new MutationObserver(()=>decorateMediaPlayer());observer.observe(mediaRoot,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});}
 if(chatMain){const observer=new MutationObserver(()=>decorateActiveChat());observer.observe(chatMain,{childList:true,subtree:true});}
 document.addEventListener('click',event=>{
  if(event.target.closest('[data-save]'))setTimeout(()=>{renderShowcase();libraryTools();},80);
  if(event.target.closest('[data-page="profile"]'))setTimeout(()=>{profilePreview();renderShowcase();},80);
  if(event.target.closest('[data-page="messages"]'))setTimeout(()=>{resetChatSearch();decorateActiveChat();},100);
  if(event.target.closest('[data-view]'))setTimeout(renderShowcase,80);
 });
 const profileModal=$('profile-modal');
 if(profileModal){const modalObserver=new MutationObserver(()=>{if(profileModal.classList.contains('open'))profilePreview();else releasePreviewUrls();});modalObserver.observe(profileModal,{attributes:true,attributeFilter:['class']});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

