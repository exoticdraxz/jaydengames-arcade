/* JaydenGames shared profile, achievements and accessible settings. No save keys used by games are modified. */
(() => {
  'use strict';
  const KEY='jaydengames.profile.v1', SETTINGS='jaydengames.settings.v1', LEADERBOARD='jaydengames.leaderboards.v1';
  const ENABLE_REMOTE_LEADERBOARD=false; // Local-only by default; no remote score uploads.
  const $=(s,r=document)=>r.querySelector(s);
  const safe=(key,def)=>{try{return Object.assign({},def,JSON.parse(localStorage.getItem(key)||'{}'))}catch(_){return {...def}}};
  const profile=safe(KEY,{name:'Player 1',avatar:'🎮',xp:0,unlocked:[]});
  const settings=safe(SETTINGS,{master:80,music:65,sfx:85});
  const achievements=[
    ['first-play','🕹️','First Steps','Play a game on the arcade.'],
    ['token-collector','🎟️','Token Collector','Earn your first 100 Arcade Tokens.'],
    ['big-wallet','💎','Big Wallet','Earn 500 Arcade Tokens in total.'],
    ['arcade-veteran','🏆','Arcade Veteran','Play 10 arcade rounds.']
  ];
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(profile));localStorage.setItem(SETTINGS,JSON.stringify(settings))}catch(_){}};
  const total=()=>window.JGArcade?.pass?.get?.()?.totalEarned||0;
  const plays=()=>window.JGArcade?.pass?.get?.()?.plays||0;
  function refresh(){
    const earned=total(),count=plays();
    if(count>0)unlock('first-play');
    if(earned>=100)unlock('token-collector');
    if(earned>=500)unlock('big-wallet');
    if(count>=10)unlock('arcade-veteran');
    profile.xp=Math.max(profile.xp||0,count*10+Math.floor(earned/5));save();
    const chip=$('.jg-profile-chip');if(chip){const level=Math.floor(profile.xp/100)+1;chip.innerHTML='<span class="jg-avatar">'+profile.avatar+'</span><span>'+escapeHTML(profile.name)+'</span><span>Lv '+level+'</span><span class="jg-xp"><i style="width:'+(profile.xp%100)+'%"></i></span>'}
  }
  function escapeHTML(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
  function unlock(id){if(!profile.unlocked.includes(id)){profile.unlocked.push(id);save()}}
  function modal(title,body){
    const back=document.createElement('div');back.className='jg-modal-backdrop';back.innerHTML='<section class="jg-modal" role="dialog" aria-modal="true" aria-label="'+title+'"><h2>'+title+'</h2>'+body+'<div class="jg-modal-actions"><button type="button" data-close>Close</button></div></section>';
    back.addEventListener('click',e=>{if(e.target===back||e.target.closest('[data-close]'))back.remove()});document.body.appendChild(back);return back;
  }
  function profileModal(){
    const b=modal('Player Profile','<label for="jg-name">Player name</label><input id="jg-name" type="text" maxlength="20" value="'+escapeHTML(profile.name)+'"><label for="jg-avatar">Avatar (choose an emoji)</label><input id="jg-avatar" type="text" maxlength="4" value="'+escapeHTML(profile.avatar)+'"><p>XP: '+profile.xp+' · Level '+(Math.floor(profile.xp/100)+1)+'</p><h3>Achievements</h3><div class="jg-achievements">'+achievements.map(a=>'<div class="jg-achievement '+(profile.unlocked.includes(a[0])?'':'locked')+'"><b>'+a[1]+' '+a[2]+'</b><small>'+a[3]+'</small></div>').join('')+'</div>');
    $('[data-close]',b).insertAdjacentHTML('beforebegin','<button type="button" id="jg-save-profile">Save profile</button>');
    $('#jg-save-profile',b).addEventListener('click',()=>{profile.name=$('#jg-name',b).value.trim().slice(0,20)||'Player 1';profile.avatar=$('#jg-avatar',b).value.trim()||'🎮';save();b.remove();refresh()});
  }
  function leaderboardData(){try{return JSON.parse(localStorage.getItem(LEADERBOARD)||'{}')}catch(_){return {}}}
  function recordScore(game,score){const n=Number(score);if(!/^(snake|ttt|memory|reaction|zomb|tycoon|sneak|hideandseek)$/.test(game)||!Number.isFinite(n)||n<0||n>1000000)return false;const all=leaderboardData(),rows=Array.isArray(all[game])?all[game]:[];rows.push({name:profile.name,avatar:profile.avatar,score:n,at:Date.now()});const low=['memory','reaction'].includes(game);rows.sort((a,b)=>low?a.score-b.score:b.score-a.score);all[game]=rows.slice(0,10);try{localStorage.setItem(LEADERBOARD,JSON.stringify(all));return true}catch(_){return false}}
  function leaderboardModal(){const all=leaderboardData(),names={snake:'Neon Snake',ttt:'Tic-Tac-Toe',memory:'Memory Match',reaction:'Reaction Rush',zomb:'Zomb.io',tycoon:'RESELL TYCOON',sneak:'Sneak & Yeet',hideandseek:'GMOD Hide & Seek'};const body=Object.keys(names).map(k=>'<h3>'+names[k]+'</h3>'+(all[k]?.length?'<ol>'+all[k].map(r=>'<li>'+escapeHTML(r.avatar||'🎮')+' '+escapeHTML(r.name||'Player')+' — <b>'+Number(r.score).toLocaleString()+'</b></li>').join('')+'</ol>':'<p>No scores saved yet.</p>')).join('');modal('Local Leaderboards',body+'<p>Scores stay on this device. Remote leaderboard: '+(ENABLE_REMOTE_LEADERBOARD?'enabled':'disabled')+'.');}
  function settingsModal(){
    const fields=[['master','Master'],['music','Music'],['sfx','SFX']];
    const b=modal('Arcade Settings',fields.map(([k,n])=>'<label for="jg-'+k+'">'+n+' volume: <output id="jg-'+k+'-value">'+settings[k]+'%</output></label><input id="jg-'+k+'" type="range" min="0" max="100" value="'+settings[k]+'">').join('')+'<p>Master volume controls the shared arcade audio mute. Music and SFX levels are saved for games that support separate channel volume.</p>');
    fields.forEach(([k])=>$('#jg-'+k,b).addEventListener('input',e=>{settings[k]=+e.target.value;$('#jg-'+k+'-value',b).textContent=settings[k]+'%';save();if(k==='master'&&window.__jgAudio?.set)window.__jgAudio.set(settings.master===0)}));
  }
  function mount(){
    if($('.jg-tools'))return;
    const root=$('#cabinet')||document.querySelector('main')||document.body;
    const bar=document.createElement('nav');bar.className='jg-tools';bar.setAttribute('aria-label','Player tools');
    bar.innerHTML='<div class="jg-profile-chip"><span class="jg-avatar">🎮</span><span>Player 1</span></div><button type="button" data-profile>Profile &amp; Awards</button><button type="button" data-leaderboard>Leaderboards</button><button type="button" data-settings>Settings</button>';
    bar.querySelector('[data-profile]').addEventListener('click',profileModal);bar.querySelector('[data-leaderboard]').addEventListener('click',leaderboardModal);bar.querySelector('[data-settings]').addEventListener('click',settingsModal);
    root.prepend(bar);refresh();
  }
  window.addEventListener('jg-tokens',refresh);window.addEventListener('storage',e=>{if(e.key===KEY||e.key===SETTINGS)refresh()});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
  const observer=new MutationObserver(()=>{if(!$('.jg-tools'))mount()});observer.observe(document.documentElement,{childList:true,subtree:true});
  window.JGProfile={refresh,settings:()=>({...settings}),profile:()=>({...profile})};
  window.JGLeaderboard={record:recordScore,get:leaderboardData,remoteEnabled:ENABLE_REMOTE_LEADERBOARD};
})();
