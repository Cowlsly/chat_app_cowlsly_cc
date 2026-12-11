
// Simple Web Audio beeps for demo UI feedback (off by default, no files loaded)
let audioCtx;
function playTone(freq=440, dur=0.12) {
  if (!state.sound || state.volume <= 0) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.value = state.volume * 0.15;
    o.connect(g); g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* ignore */ }
}
import { showToast, setLoading, preventDuplicate, openDialog, closeDialog } from './ui.js';
import { openForwardPicker } from './forward-picker.js';
import { SEED, tidyState, escapeHtml as esc } from './state.js';
const STORAGE_KEY='cowlsly-chat-demo-v1';
const SEND_MS=550, RETRY_MS=700;
const load=()=>{try{return tidyState(JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}'))}catch{return structuredClone(SEED)}};
let state=load(); let replyTo=null; let editingId=null; let typingTimeout=null;
const $=s=>document.querySelector(s); const shell=$('.app-shell'); const list=$('#conversation-list'); const messages=$('#messages'); const input=$('#message-input');
const save=()=>localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
const active=()=>state.chats.find(c=>c.id===state.active)||state.chats[0];
// Retry is for your own messages that stalled. While a message is still 'sending' (the short delivery window) it is hidden.
const canRetry=m=>!!m.mine&&(m.state==='sent'||m.state==='failed');
function showTyping(){const status=$('#active-status'); if(!status) return; const original=status.dataset.original||status.textContent; status.dataset.original=original; status.textContent='typing…'; if(typingTimeout) clearTimeout(typingTimeout); typingTimeout=setTimeout(()=>{status.textContent=status.dataset.original||original; delete status.dataset.original},1200)}
function renderList(filter=''){list.innerHTML='';state.chats.filter(c=>c.name.toLowerCase().includes(filter.toLowerCase())).forEach(c=>{const last=c.messages.at(-1);const b=document.createElement('button');b.type='button';b.className='chat-row control'+(c.id===state.active?' active selected':'');b.setAttribute('aria-label',`Open conversation with ${c.name}${c.muted?' (muted)':''}`);b.setAttribute('aria-current',c.id===state.active?'true':'false');b.innerHTML=`<span class="row-avatar" aria-hidden="true">${esc(c.name[0]||'?')}</span><span class="row-main"><strong>${esc(c.name)}${c.muted?' · 🔇':''}</strong><span>${esc(last?.text||'No messages yet')}</span></span><time datetime="${last?new Date(last.at).toISOString():''}">${last?new Date(last.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):''}</time>`;b.onclick=()=>{state.active=c.id;save();render();shell.classList.add('chat-open')};list.appendChild(b)});if(!list.children.length)list.innerHTML='<div class="empty">No matching conversations.</div>'}
function renderMessages(){const c=active();const f=document.activeElement;const keep=f&&messages.contains?.(f)?{id:f.closest?.('.message')?.getAttribute('data-id'),act:f.dataset?.act}:null;messages.innerHTML='';const q=$('#message-search-input').value.trim().toLowerCase();const rows=c.messages.filter(m=>!q||m.text.toLowerCase().includes(q));rows.forEach(m=>{const el=document.createElement('article');el.className='message'+(m.mine?' mine':'');el.tabIndex=0;el.setAttribute('data-id',m.id);el.setAttribute('aria-label',`${m.mine?'You':'Other'}${m.forwarded?' (forwarded)':''}: ${m.text.slice(0,80)}`);const quote=m.replyText?`<div class="quoted">${esc(m.replyText)}</div>`:'';const reaction=m.reaction?`<span class="reaction">${esc(m.reaction)}</span>`:'';const retryBtn=canRetry(m)?'<button data-act="retry" class="control" aria-label="Retry sending">↻</button>':'';const forwardBtn='<button data-act="forward" class="control" aria-label="Forward message">→</button>';const fwdLabel=m.forwarded?'<div class="forwarded-label"><span class="fwd-icon" aria-hidden="true">↪</span>Forwarded</div>':'';el.innerHTML=`${fwdLabel}${quote}<div>${esc(m.text)}</div><div class="meta"><span>${new Date(m.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span><span>${esc(m.state||'sent')}</span>${m.saved?'<span>★</span>':''}${reaction}</div><div class="message-actions"><button data-act="reply" class="control" aria-label="Reply">↩</button>${m.mine?'<button data-act="edit" class="control" aria-label="Edit">✎</button>':''}<button data-act="copy" class="control" aria-label="Copy">⧉</button><button data-act="save" class="control" aria-label="Save">★</button><button data-act="react" class="control" aria-label="React">😊</button>${retryBtn}${forwardBtn}${m.mine?'<button data-act="delete" class="control" aria-label="Delete">×</button>':''}</div>`;el.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>messageAction(m,b.dataset.act));messages.appendChild(el)});if(!rows.length)messages.innerHTML='<div class="empty">No messages found.</div>';if(keep?.id)focusMessageAction(keep.id,keep.act||'');requestAnimationFrame(()=>messages.scrollTop=messages.scrollHeight)}
function renderHeader(){const c=active();$('#active-name').textContent=c.name;$('#active-status').textContent=(c.blocked?'Blocked · ':c.muted?'Muted · ':'')+c.status;$('#active-avatar').textContent=c.name[0]||'?'}
function render(){renderList($('#search').value);renderHeader();renderMessages();document.body.classList.toggle('reduced-motion',!!state.reducedMotion);const soundBtn=$('#sound-toggle');soundBtn.setAttribute('aria-pressed',String(!!state.sound));soundBtn.classList.toggle('selected',!!state.sound);const motionBtn=$('#motion-toggle');motionBtn.setAttribute('aria-pressed',String(!!state.reducedMotion));motionBtn.classList.toggle('selected',!!state.reducedMotion)}
function deliverLater(chatId,msgId,ms,toast){setTimeout(()=>{const ch=state.chats.find(x=>x.id===chatId);const m=ch?.messages.find(x=>x.id===msgId);if(m?.state==='sending'){m.state='delivered';save();render();if(toast)showToast(toast)}},ms)}
function messageAction(m,act){const c=active();if(act==='reply'){replyTo=m;editingId=null;$('#reply-banner').hidden=false;$('#reply-text').textContent=m.text;input.focus()}if(act==='edit'){editingId=m.id;replyTo=null;$('#reply-banner').hidden=false;$('#reply-text').textContent='Editing your message';input.value=m.text;input.focus()}if(act==='copy'){navigator.clipboard?.writeText(m.text);showToast('Copied')}if(act==='save'){m.saved=!m.saved;save();renderMessages();showToast(m.saved?'Saved':'Unsaved')}if(act==='delete'){c.messages=c.messages.filter(x=>x.id!==m.id);save();render();showToast('Message deleted')}if(act==='react'){m.reaction=m.reaction?'':'👍';save();renderMessages();showToast(m.reaction?'Reacted':'Reaction removed')}if(act==='retry'){if(!canRetry(m))return;m.state='sending';save();renderMessages();showToast('Retrying…');showTyping();deliverLater(c.id,m.id,RETRY_MS,'Delivered')}if(act==='forward'){const others=state.chats.filter(x=>x.id!==c.id);if(!others.length){showToast('No other chats to forward to');return}openForwardPicker({chats:state.chats,currentId:c.id,text:m.text,onPick:t=>forwardTo(t.id,m),returnFocus:()=>focusMessageAction(m.id,'forward')})}}
// Forward copies the text once into the chat picked in the forward picker. Blocked chats can't receive.
function forwardTo(targetId,m){const target=state.chats.find(x=>x.id===targetId);if(!target||target.blocked)return false;const id=crypto.randomUUID();target.messages.push({id,mine:true,text:m.text,at:Date.now(),state:'sending',forwarded:true});save();render();deliverLater(target.id,id,SEND_MS);showToast(`Forwarded to ${target.name}`);return true}
// After the picker closes, focus returns to the same message's action (the message list was re-rendered), else the composer.
function focusMessageAction(msgId,act){const el=[...messages.querySelectorAll('.message')].find(x=>x.getAttribute('data-id')===msgId);if(!el){input.focus();return}el.focus();if(act)el.querySelector(`[data-act="${act}"]`)?.focus()}
$('#composer').addEventListener('submit',e=>{e.preventDefault();const sendBtn = e.submitter || $('#composer button[type="submit"]') || e.target.querySelector('button');preventDuplicate(sendBtn, () => {const c=active();const text=input.value.trim();if(!text||c.blocked)return;if(editingId){const m=c.messages.find(x=>x.id===editingId);if(m){m.text=text;m.edited=true;m.at=Date.now()}editingId=null}else{const id=crypto.randomUUID();c.messages.push({id,mine:true,text,replyText:replyTo?.text||'',at:Date.now(),state:'sending'});deliverLater(c.id,id,SEND_MS);showTyping()}replyTo=null;$('#reply-banner').hidden=true;input.value='';save();render();if(state.sound){navigator.vibrate?.(18); playTone(480,0.1)}})});
$('#cancel-reply').onclick=()=>{replyTo=null;editingId=null;$('#reply-banner').hidden=true;input.value=''};
$('#search').oninput=e=>renderList(e.target.value);
$('#back').onclick=()=>shell.classList.remove('chat-open');
$('#new-chat').onclick=()=>openDialog('new-chat-dialog');
$('#create-chat').onclick=e=>{e.preventDefault();const name=$('#new-chat-name').value.trim();if(!name)return;const id=crypto.randomUUID();state.chats.unshift({id,name,type:$('#new-chat-type').value,status:$('#new-chat-type').value==='ai'?'AI contact':'New contact',muted:false,blocked:false,messages:[]});state.active=id;save();closeDialog('new-chat-dialog');$('#new-chat-name').value='';render();shell.classList.add('chat-open')};
$('#sound-toggle').onclick=()=>{state.sound=!state.sound;save();render();showToast(state.sound?'Sounds on':'Sounds off'); if(state.sound) playTone(520,0.08)};
$('#volume').oninput=e=>{state.volume=Number(e.target.value);save();render()};
$('#volume').value=state.volume;
$('#motion-toggle').onclick=()=>{state.reducedMotion=!state.reducedMotion;save();render();showToast(state.reducedMotion?'Reduced motion on':'Reduced motion off')};
$('#search-messages').onclick=()=>{const bar=$('#message-search-bar');bar.hidden=!bar.hidden;if(!bar.hidden)$('#message-search-input').focus()};
$('#close-message-search').onclick=()=>{$('#message-search-bar').hidden=true;$('#message-search-input').value='';renderMessages()};
$('#message-search-input').oninput=renderMessages;
$('#attach').onclick=()=>showToast('Attachment flow is intentionally disabled in this demo');
$('#chat-menu').onclick=()=>{const c=active();const d=$('#action-dialog');$('#action-dialog-content').innerHTML=`<h2>${esc(c.name)}</h2><div class="menu-grid"><button class="pill-btn control" data-menu="mute">${c.muted?'Unmute':'Mute'}</button><button class="pill-btn control" data-menu="block">${c.blocked?'Unblock':'Block'}</button><button class="pill-btn control" data-menu="report">Report</button><button class="pill-btn control" data-menu="clear">Clear chat</button></div><div class="dialog-actions"><button class="pill-btn control" data-menu="close">Close</button></div>`;$('#action-dialog-content').querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>{const a=b.dataset.menu;if(a==='mute')c.muted=!c.muted;if(a==='block')c.blocked=!c.blocked;if(a==='report')showToast('Demo report recorded locally only');if(a==='clear')c.messages=[];save();render();if(a!=='report')d.close()});openDialog('action-dialog')};
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#composer').requestSubmit()}});
// Keyboard navigation for conversation list (a11y improvement)
list.addEventListener('keydown',e=>{
  const rows=[...list.querySelectorAll('.chat-row')];
  if(!rows.length)return;
  const idx=rows.findIndex(r=>r===document.activeElement);
  if(e.key==='ArrowDown'){e.preventDefault();(rows[idx+1]||rows[0]).focus()}
  if(e.key==='ArrowUp'){e.preventDefault();(rows[idx-1]||rows.at(-1)).focus()}
  if(e.key==='Home'){e.preventDefault();rows[0].focus()}
  if(e.key==='End'){e.preventDefault();rows.at(-1).focus()}
});
// Keyboard navigation for message list (a11y improvement)
messages.addEventListener('keydown',e=>{
  const rows=[...messages.querySelectorAll('.message')];
  if(!rows.length)return;
  const idx=rows.findIndex(r=>r===document.activeElement||r.contains(document.activeElement));
  if(e.key==='ArrowDown'){e.preventDefault();(rows[idx+1]||rows[0]).focus()}
  if(e.key==='ArrowUp'){e.preventDefault();(rows[idx-1]||rows.at(-1)).focus()}
  if(e.key==='Home'){e.preventDefault();rows[0].focus()}
  if(e.key==='End'){e.preventDefault();rows.at(-1).focus()}
});
render();
