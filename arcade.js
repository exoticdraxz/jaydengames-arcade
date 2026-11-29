/* JaydenGames Arcade Pass: shared token wallet + the four mini-games.
   Used by the homepage and the in-shop Arcade Cabinet in RESELL TYCOON. */
(function () {
  'use strict';
  const KEY = 'jaydengames.arcadePass.v1', DAILY_CAP = 600;
  const today = () => new Date().toISOString().slice(0, 10);
  function load() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { d = {}; }
    const n = (v, def = 0) => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : def);
    const b = d.best || {};
    const out = {
      tokens: Math.min(n(d.tokens), 1e7), totalEarned: n(d.totalEarned), spent: n(d.spent),
      best: { snake: n(b.snake), tttWins: n(b.tttWins), memoryMoves: n(b.memoryMoves), reactionMs: n(b.reactionMs) },
      day: typeof d.day === 'string' ? d.day : today(), earnedToday: n(d.earnedToday), plays: n(d.plays)
    };
    if (out.day !== today()) { out.day = today(); out.earnedToday = 0; }
    return out;
  }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* storage blocked */ } }
  function emit(d, delta, reason) { try { window.dispatchEvent(new CustomEvent('jg-tokens', { detail: { tokens: d.tokens, delta, reason } })); } catch (e) { /* old browser */ } }
  const pass = {
    key: KEY, cap: DAILY_CAP,
    get: load,
    tokens: () => load().tokens,
    award(amount, reason) {
      const d = load(); const room = Math.max(0, DAILY_CAP - d.earnedToday);
      const got = Math.max(0, Math.min(Math.floor(amount), room));
      d.tokens += got; d.totalEarned += got; d.earnedToday += got; store(d); emit(d, got, reason);
      return { got, capped: got < amount, tokens: d.tokens };
    },
    spend(n) { const d = load(); n = Math.floor(n); if (n <= 0 || d.tokens < n) return false; d.tokens -= n; d.spent += n; store(d); emit(d, -n, 'spend'); return true; },
    best(field, value, lowerIsBetter) {
      const d = load(), cur = d.best[field] || 0;
      const better = lowerIsBetter ? (!cur || value < cur) : value > cur;
      if (better) { d.best[field] = value; store(d); }
      return better;
    },
    count(field) { const d = load(); d.best[field] = (d.best[field] || 0) + 1; d.plays++; store(d); return d.best[field]; },
    played() { const d = load(); d.plays++; store(d); }
  };
  window.addEventListener('storage', e => { if (e.key === KEY) emit(load(), 0, 'sync'); });

  /* ---------- helpers ---------- */
  const h = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html != null) el.innerHTML = html; return el; };
  function rewardToast(root, text, opts) {
    if (opts && opts.onReward) return;
    const t = h('div', 'jg-toast', text); root.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2200); setTimeout(() => t.remove(), 2700);
  }
  function give(root, opts, game, amount, why) {
    const r = pass.award(amount, game);
    const msg = r.got > 0 ? `🎟️ +${r.got} Arcade Tokens · ${why}` : '🎟️ Daily token cap reached. Come back tomorrow.';
    if (opts && opts.onReward) opts.onReward({ game, got: r.got, tokens: r.tokens, why, msg });
    rewardToast(root, msg, opts);
    return r.got;
  }
  const TITLES = { snake: '🐍 Neon Snake', ttt: '❎ Tic-Tac-Toe', memory: '🧠 Memory Match', reaction: '⚡ Reaction Rush' };

  /* ---------- Neon Snake ---------- */
  function snake(root, opts) {
    let arena='classic',skin='cyan';
    const skins={cyan:['#35e7ff','#168ca5'],pink:['#ff3dbb','#a92c87'],lime:['#b8ff3b','#5b9e24'],gold:['#ffd23f','#b77d18']};
    root.innerHTML='<p class="muted">Arrow keys, WASD, swipe, D-pad or controller. Collect power-ups and beat your high score.</p>'+
      '<div class="jg-seg"><label>Arena <select data-arena><option value="classic">Classic Open</option><option value="maze">Maze Walls</option><option value="portal">Portal Edges</option><option value="moving">Moving Barriers</option></select></label>'+
      '<label>Skin <select data-skin><option value="cyan">Neon Cyan</option><option value="pink">Hot Pink</option><option value="lime">Lime</option><option value="gold">Gold</option></select></label></div>'+
      '<div class="score" data-r="score">Score: 0 · Best: '+pass.get().best.snake+'</div>'+
      '<canvas width="400" height="320" class="jg-canvas" aria-label="Snake board"></canvas>'+
      '<p class="muted" data-r="power">Power-ups: 🛡 Shield · 🐌 Slow-Mo · 🧲 Food Magnet · ✖2 Double Score</p>'+
      '<div class="jg-dpad" aria-label="Direction pad"><button data-d="up">▲</button><button data-d="left">◀</button><button data-d="down">▼</button><button data-d="right">▶</button></div><button class="action" data-r="restart">Restart</button>';
    const c=root.querySelector('canvas'),ctx=c.getContext('2d'),label=root.querySelector('[data-r=score]'),powerLabel=root.querySelector('[data-r=power]');
    const size=20,cols=20,rows=16,DIRS={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
    let timer=null,raf=0,body,dir,next,food,bonus,score,started,dead,shield,slowTicks,magnet,doubleTicks,foods,barrierX;
    const obstacles=()=>arena==='maze'?Array.from({length:12},(_,i)=>({x:4+(i%4)*4,y:2+Math.floor(i/4)*4})):arena==='moving'?[{x:barrierX,y:7},{x:barrierX,y:8}]:[];
    function place(){let tries=0;do{const range=magnet?4:cols;food={x:magnet?Math.max(0,Math.min(cols-1,body[0].x+Math.floor(Math.random()*range)-Math.floor(range/2))):Math.floor(Math.random()*cols),y:magnet?Math.max(0,Math.min(rows-1,body[0].y+Math.floor(Math.random()*range)-Math.floor(range/2))):Math.floor(Math.random()*rows)};tries++}while((body.some(p=>p.x===food.x&&p.y===food.y)||obstacles().some(p=>p.x===food.x&&p.y===food.y))&&tries<100)}
    function placeBonus(){const types=['shield','slow','magnet','double'];let p;do{p={x:Math.floor(Math.random()*cols),y:Math.floor(Math.random()*rows),type:types[Math.floor(Math.random()*types.length)]}}while(body.some(q=>q.x===p.x&&q.y===p.y));bonus=p}
    function reset(){clearInterval(timer);timer=null;body=[{x:8,y:8},{x:7,y:8},{x:6,y:8}];dir={x:1,y:0};next=dir;score=0;started=false;dead=false;shield=false;slowTicks=0;magnet=false;doubleTicks=0;foods=0;barrierX=9;bonus=null;place();label.textContent='Score: 0 · Best: '+pass.get().best.snake;draw();banner('PRESS A DIRECTION')}
    function draw(){ctx.fillStyle='#07101c';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#10213a';ctx.beginPath();for(let x=0;x<=cols;x++){ctx.moveTo(x*size,0);ctx.lineTo(x*size,c.height)}for(let y=0;y<=rows;y++){ctx.moveTo(0,y*size);ctx.lineTo(c.width,y*size)}ctx.stroke();
      obstacles().forEach(p=>{ctx.fillStyle='#53657f';ctx.fillRect(p.x*size,p.y*size,size,size)});
      ctx.fillStyle='#ff3dbb';ctx.fillRect(food.x*size+4,food.y*size+4,12,12);
      if(bonus){ctx.fillStyle=({shield:'#35e7ff',slow:'#a9b6c9',magnet:'#ff8bd8',double:'#ffd23f'})[bonus.type];ctx.beginPath();ctx.arc(bonus.x*size+10,bonus.y*size+10,8,0,Math.PI*2);ctx.fill()}
      body.forEach((p,i)=>{ctx.fillStyle=i?skins[skin][1]:skins[skin][0];ctx.fillRect(p.x*size+2,p.y*size+2,16,16)});
      if(shield){ctx.strokeStyle='#35e7ff';ctx.lineWidth=3;ctx.strokeRect(body[0].x*size+1,body[0].y*size+1,18,18)}
    }
    function banner(t){ctx.fillStyle='rgba(0,0,0,.58)';ctx.fillRect(0,130,c.width,44);ctx.fillStyle='#fff';ctx.font='900 22px system-ui,Arial';ctx.textAlign='center';ctx.fillText(t,c.width/2,160);ctx.textAlign='left'}
    function over(win){dead=true;clearInterval(timer);timer=null;draw();banner(win?'YOU WIN!':'GAME OVER · Restart');pass.played();const nb=score>0&&pass.best('snake',score);let tk=score>=5?Math.max(10,Math.min(50,score*2)):0;if(nb&&score>=5)tk=Math.min(60,tk+10);label.textContent='Score: '+score+' · Best: '+pass.get().best.snake+(nb?' · NEW BEST!':'');if(tk)give(root,opts,'snake',tk,nb?'New Snake best: '+score:'Snake score '+score);opts.onEnd?.('snake',score)}
    function tick(){if(slowTicks>0){slowTicks--;if(slowTicks%2===0)return}dir=next;let hd={x:body[0].x+dir.x,y:body[0].y+dir.y};if(arena==='portal'){hd.x=(hd.x+cols)%cols;hd.y=(hd.y+rows)%rows}
      const hitEdge=hd.x<0||hd.y<0||hd.x>=cols||hd.y>=rows,hitBody=body.some((p,i)=>(i<body.length-1)&&p.x===hd.x&&p.y===hd.y),hitWall=obstacles().some(p=>p.x===hd.x&&p.y===hd.y);
      if(hitEdge||hitBody||hitWall){if(shield){shield=false;if(hitEdge){hd.x=(hd.x+cols)%cols;hd.y=(hd.y+rows)%rows}else if(hitWall){const obs=obstacles().find(p=>p.x===hd.x&&p.y===hd.y);if(obs)hd={x:hd.x+dir.x,y:hd.y+dir.y}}}else return over(false)}
      body.unshift(hd);if(hd.x===food.x&&hd.y===food.y){score+=doubleTicks>0?2:1;if(doubleTicks>0)doubleTicks--;foods++;if(foods%4===0)placeBonus();place()}else body.pop();
      if(bonus&&hd.x===bonus.x&&hd.y===bonus.y){if(bonus.type==='shield')shield=true;if(bonus.type==='slow')slowTicks=18;if(bonus.type==='magnet'){magnet=true;place()}if(bonus.type==='double')doubleTicks=3;powerLabel.textContent='Power-up: '+bonus.type.toUpperCase()+' activated';bonus=null}
      if(arena==='moving'&&Math.random()<.3)barrierX=barrierX===9?10:9;
      label.textContent='Score: '+score+' · Best: '+pass.get().best.snake+(shield?' · 🛡':'')+(doubleTicks?' · x2':'');draw();
    }
    function steer(name){if(dead)return;const d=DIRS[name];if(!d||d.x===-dir.x&&d.y===-dir.y)return;next=d;if(!started){started=true;timer=setInterval(()=>{if(!document.hidden)tick()},125)}}
    const KEYS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
    function key(e){const k=KEYS[e.key];if(!k||!root.isConnected||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||''))return;e.preventDefault();steer(k)}
    document.addEventListener('keydown',key);root.querySelectorAll('[data-d]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();steer(b.dataset.d)}));
    root.querySelector('[data-r=restart]').onclick=reset;root.querySelector('[data-arena]').onchange=e=>{arena=e.target.value;reset()};root.querySelector('[data-skin]').onchange=e=>{skin=e.target.value;draw()};
    let sx=0,sy=0;c.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY},{passive:true});c.addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;steer(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'))},{passive:true});
    let prevA=false;function poll(){raf=requestAnimationFrame(poll);const p=(navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[])[0];if(!p)return;const bt=i=>!!(p.buttons[i]&&p.buttons[i].pressed),ax=p.axes[0]||0,ay=p.axes[1]||0;if(bt(12)||ay<-.6)steer('up');else if(bt(13)||ay>.6)steer('down');else if(bt(14)||ax<-.6)steer('left');else if(bt(15)||ax>.6)steer('right');const a=bt(0);if(a&&!prevA&&dead)reset();prevA=a}
    poll();reset();return()=>{clearInterval(timer);cancelAnimationFrame(raf);document.removeEventListener('keydown',key)};
  }

  /* ---------- Tic-Tac-Toe (vs CPU or 2 players) ---------- */
  function ttt(root, opts) {
    const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    let mode = opts.tttMode || 'cpu', difficulty = 'medium', board, turn, over, cpuT = null;
    root.innerHTML = `<div class="jg-seg" role="group" aria-label="Mode"><button data-m="cpu">🤖 vs CPU</button><button data-m="pvp">👥 2 players</button></div>
      <div class="jg-seg" role="group" aria-label="CPU difficulty"><button data-diff="easy">Easy</button><button data-diff="medium">Medium</button><button data-diff="hard">Hard</button></div><p class="muted" data-r="status"></p><div class="board"></div><button class="action" data-r="again">Play again</button>
      <p class="muted jg-note">CPU win rewards: Easy +5 · Medium +15 · Hard +30 Arcade Tokens. A draw earns +10.</p>`;
    const st = root.querySelector('[data-r=status]'), b = root.querySelector('.board');
    const winner = bd => { for (const l of LINES) if (bd[l[0]] && l.every(n => bd[n] === bd[l[0]])) return bd[l[0]]; return bd.every(Boolean) ? 'draw' : null; };
    function cpuMove() {
      const empty = board.map((v, i) => v ? -1 : i).filter(i => i >= 0);
      const tryWin = who => { for (const i of empty) { const t = board.slice(); t[i] = who; if (winner(t) === who) return i; } return -1; };
      let m = -1;
      if (difficulty === 'easy') {
        m = empty[Math.floor(Math.random() * empty.length)];
      } else if (difficulty === 'hard') {
        const scoreMove = (bd, who, depth) => {
          const result = winner(bd);
          if (result === 'O') return 10 - depth;
          if (result === 'X') return depth - 10;
          if (result === 'draw') return 0;
          const choices = bd.map((v,i)=>v ? -1 : i).filter(i=>i>=0);
          const scores = choices.map(i => { const next=bd.slice(); next[i]=who; return scoreMove(next, who==='O'?'X':'O', depth+1); });
          return who === 'O' ? Math.max(...scores) : Math.min(...scores);
        };
        let best = -Infinity;
        for (const i of empty) { const next=board.slice(); next[i]='O'; const value=scoreMove(next,'X',0); if(value>best){best=value;m=i;} }
      } else {
        m = tryWin('O'); if (m < 0) m = tryWin('X');
        if (m < 0 && Math.random() < 0.18) m = empty[Math.floor(Math.random() * empty.length)];
        if (m < 0 && !board[4]) m = 4;
        if (m < 0) { const corners = [0, 2, 6, 8].filter(i => !board[i]); if (corners.length) m = corners[Math.floor(Math.random() * corners.length)]; }
        if (m < 0) m = empty[Math.floor(Math.random() * empty.length)];
      }
      play(m);
    }
    function finish(w) {
      over = true; pass.played();
      if (w === 'draw') { st.textContent = "It's a draw!"; if (mode === 'cpu') give(root, opts, 'ttt', 10, 'Draw vs CPU'); }
      else if (mode === 'cpu' && w === 'X') { st.textContent = 'You beat the CPU! 🎉'; pass.count('tttWins'); give(root, opts, 'ttt', ({ easy: 5, medium: 15, hard: 30 })[difficulty], 'Beat the CPU · ' + difficulty); }
      else if (mode === 'cpu') st.textContent = 'The CPU wins. Run it back.';
      else st.textContent = w + ' wins! 🎉';
      opts.onEnd?.('ttt', w);
    }
    function play(i) {
      if (over || board[i]) return; board[i] = turn; const w = winner(board);
      if (w) { render(); return finish(w); }
      turn = turn === 'X' ? 'O' : 'X'; st.textContent = mode === 'cpu' ? (turn === 'X' ? 'Your turn (X)' : 'CPU is thinking…') : turn + "'s turn"; render();
      if (mode === 'cpu' && turn === 'O') cpuT = setTimeout(cpuMove, 420);
    }
    function render() {
      b.innerHTML = ''; board.forEach((v, i) => {
        const x = document.createElement('button'); x.className = 'cell'; x.textContent = v; x.setAttribute('aria-label', `Square ${i + 1}${v ? ': ' + v : ''}`);
        x.onclick = () => { if (mode === 'cpu' && turn === 'O') return; play(i); const n = b.children[i]; if (n) n.focus(); }; b.appendChild(x);
      });
    }
    function reset() {
      clearTimeout(cpuT); board = Array(9).fill(''); turn = 'X'; over = false; st.textContent = mode === 'cpu' ? 'You are X. Go first.' : 'X goes first';
      root.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x.dataset.m === mode));
      root.querySelectorAll('[data-diff]').forEach(x => x.classList.toggle('on', x.dataset.diff === difficulty)); render();
    }
    root.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { mode = x.dataset.m; reset(); });
    root.querySelectorAll('[data-diff]').forEach(x => x.onclick = () => { difficulty = x.dataset.diff; reset(); });
    root.querySelector('[data-r=again]').onclick = reset; reset();
    return () => clearTimeout(cpuT);
  }

  /* ---------- Memory Match ---------- */
  function memory(root, opts) {
    const decks={Emoji:['🚀','🎧','👾','⭐','🎮','💎','🔥','🛸','🌈','🍀','🧩','⚡','🪐','🎯','🦊','🐸','🍉','🎲'],Sneakers:['👟','👞','🥾','🥿','👠','🩴','🧦','🎒','🧢','🧥','👕','🛍️','👟','👞','🥾','🥿','👠','🩴'],Zombies:['🧟','🧠','🧪','🧛','🦇','🕸️','🪦','🧟‍♂️','🧟','🧠','🧪','🧛','🦇','🕸️','🪦','🧟‍♂️','🧟','🧠'],Arcade:['🕹️','👾','🎮','🏆','🪙','💾','🎲','🎯','🕹️','👾','🎮','🏆','🪙','💾','🎲','🎯','🕹️','👾']};
    let timer=null,clock=null,gridSize=4,theme='Emoji',timed=false,left=0;
    const timeKey='jaydengames.memory.bestTimes.v1';
    function start(size){
      gridSize=size||gridSize;clearTimeout(timer);clearInterval(clock);
      const pairCount=gridSize*gridSize/2,timeLimit=gridSize===6?120:60,pool=decks[theme],chosen=pool.slice(0,pairCount),deck=[...chosen,...chosen].sort(()=>Math.random()-.5);
      let flipped=[],matched=0,lock=false,moves=0,ended=false;left=timeLimit;
      let times={};try{times=JSON.parse(localStorage.getItem(timeKey))||{}}catch(e){}
      const bestTime=times[gridSize+':'+theme]||0,best=pass.get().best.memoryMoves;
      root.innerHTML='<p class="muted">Match the pairs. Pick a deck and board size, or try the timed challenge.</p>'+
        '<div class="jg-seg"><button data-size="4">4 × 4</button><button data-size="6">6 × 6</button></div>'+
        '<div class="jg-seg">'+Object.keys(decks).map(k=>'<button data-theme="'+k+'">'+k+'</button>').join('')+'</div>'+
        '<div class="jg-seg"><button data-timed="1">'+(timed?'⏱ Timed Challenge: ON':'⏱ Timed Challenge: OFF')+'</button></div>'+
        '<div class="score" data-r="score">Moves: 0 · Pairs: 0/'+pairCount+(best?' · Best moves: '+best:'')+(timed?' · Time: '+left+'s':'')+'</div>'+
        '<div class="muted" data-r="record">'+(bestTime?'Best time: '+bestTime+'s':'No time record yet.')+'</div>'+
        '<div class="memory" style="--memory-cols:'+gridSize+'"></div><button class="action" data-r="restart">Restart</button>';
      const board=root.querySelector('.memory'),score=root.querySelector('[data-r=score]');
      board.style.gridTemplateColumns='repeat('+gridSize+', minmax(0, 1fr))';board.style.maxWidth=gridSize===6?'420px':'300px';
      root.querySelectorAll('[data-size]').forEach(x=>{x.classList.toggle('on',+x.dataset.size===gridSize);x.onclick=()=>start(+x.dataset.size)});
      root.querySelectorAll('[data-theme]').forEach(x=>{x.classList.toggle('on',x.dataset.theme===theme);x.onclick=()=>{theme=x.dataset.theme;start(gridSize)}});
      root.querySelector('[data-timed]').onclick=()=>{timed=!timed;start(gridSize)};
      root.querySelector('[data-r=restart]').onclick=()=>start(gridSize);
      function showScore(){score.textContent='Moves: '+moves+' · Pairs: '+matched+'/'+pairCount+(timed?' · Time: '+left+'s':'')}
      if(timed)clock=setInterval(()=>{if(ended)return;left--;showScore();if(left<=0){ended=true;lock=true;clearInterval(clock);score.textContent='TIME UP · '+moves+' moves · '+matched+'/'+pairCount+' pairs';pass.played();opts.onEnd?.('memory-timeout',moves)}},1000);
      deck.forEach((symbol,index)=>{
        const card=document.createElement('button');card.className='mem';card.textContent='?';card.setAttribute('aria-label','Hidden card');card.style.aspectRatio='1';card.style.minWidth='0';card.style.height=gridSize===6?'auto':'58px';card.style.fontSize=gridSize===6?'clamp(1rem,3vw,1.5rem)':'1.7rem';
        card.onclick=()=>{
          if(ended||lock||card.classList.contains('done')||flipped.includes(index))return;
          card.textContent=symbol;card.setAttribute('aria-label',symbol);flipped.push(index);
          if(flipped.length===2){moves++;lock=true;const pair=flipped.slice();
            if(deck[pair[0]]===deck[pair[1]]){pair.forEach(n=>board.children[n].classList.add('done'));matched++;lock=false;flipped=[]}
            else{timer=setTimeout(()=>{pair.forEach(n=>{board.children[n].textContent='?';board.children[n].setAttribute('aria-label','Hidden card')});flipped=[];lock=false},650)}
            showScore();
            if(matched===pairCount){ended=true;clearInterval(clock);const isBest=pass.best('memoryMoves',moves,true);pass.played();const elapsed=timeLimit-left,ratio=moves/pairCount,tk=ratio<=1.5?60:ratio<=2?45:ratio<=2.5?30:15;
              if(timed){if(!times[gridSize+':'+theme]||elapsed<times[gridSize+':'+theme]){times[gridSize+':'+theme]=elapsed;try{localStorage.setItem(timeKey,JSON.stringify(times))}catch(e){}}}
              score.textContent+=' · '+(isBest?'NEW BEST MOVES!':'YOU WON!');const rec=root.querySelector('[data-r=record]');if(rec&&timed)rec.textContent='Completed in '+elapsed+'s · Best: '+(times[gridSize+':'+theme]||elapsed)+'s';
              give(root,opts,'memory',tk,theme+' '+gridSize+'x'+gridSize+' cleared in '+moves+' moves');opts.onEnd?.('memory',moves);
            }
          }
        };board.appendChild(card);
      });
    }
    start(4);return()=>{clearTimeout(timer);clearInterval(clock)};
  }

  /* ---------- Reaction Rush ---------- */
  function reaction(root,opts){
    let mode='color',timer=null,phase='idle',start=0,falseStarts=0;
    const historyKey='jaydengames.reaction.history.v1';let history=[];try{history=JSON.parse(localStorage.getItem(historyKey))||[]}catch(e){}
    const best=pass.get().best.reactionMs;
    root.innerHTML='<p class="muted">Choose a signal mode. Early taps count as false starts. Your best times are saved on this device.</p>'+
      '<div class="jg-seg"><button data-mode="color">Color Change</button><button data-mode="audio">Audio Cue</button><button data-mode="trap">Don’t Tap Trap</button></div>'+
      '<button class="action bigbtn" data-r="btn">Start round</button><div class="score" data-r="res">'+(best?'Best: '+best+' ms':'Your best is your next best!')+'</div>'+
      '<div class="muted" data-r="false">False starts: 0</div><div class="muted" data-r="history">Recent: '+(history.slice(0,5).join(' ms · ')||'No times yet')+'</div>';
    const btn=root.querySelector('[data-r=btn]'),res=root.querySelector('[data-r=res]'),falseEl=root.querySelector('[data-r=false]'),histEl=root.querySelector('[data-r=history]');
    function reset(){clearTimeout(timer);phase='idle';btn.textContent='Start round';btn.style.background=''}
    function audioCue(){try{const C=window.AudioContext||window.webkitAudioContext,a=new C(),o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.value=.08;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.18);o.onended=()=>a.close()}catch(e){}}
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;root.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('on',x===b));reset()});
    function early(){falseStarts++;falseEl.textContent='False starts: '+falseStarts+' · wait and retry';res.textContent='Too soon! False start penalty.';reset()}
    function ready(){phase='ready';start=performance.now();btn.textContent=mode==='audio'?'🔊 TAP NOW!':'TAP NOW!';btn.style.background='#20b86a';if(mode==='audio')audioCue()}
    btn.onclick=()=>{
      if(phase==='idle'){phase='waiting';btn.textContent=mode==='audio'?'Listen for the cue…':'Wait for the signal…';btn.style.background='#725078';timer=setTimeout(()=>{if(mode==='trap'){phase='trap';btn.textContent='DON’T TAP!';btn.style.background='#c43b55';timer=setTimeout(ready,450)}else ready()},1200+Math.random()*2800)}
      else if(phase==='waiting'||phase==='trap')early();
      else if(phase==='ready'){const ms=Math.round(performance.now()-start);reset();const nb=pass.best('reactionMs',ms,true);pass.played();history.unshift(ms);history=history.slice(0,5);try{localStorage.setItem(historyKey,JSON.stringify(history))}catch(e){}
        res.textContent='Reaction: '+ms+' ms'+(nb?' · NEW BEST!':'');histEl.textContent='Recent: '+history.join(' ms · ')+' ms';const tk=ms<220?15:ms<300?10:ms<400?5:0;if(tk)give(root,opts,'reaction',tk,mode+' mode · '+ms+' ms');opts.onEnd?.('reaction',ms)}
    };
    return()=>clearTimeout(timer);
  }

  const GAMES = { snake, ttt, memory, reaction };
  function mount(name, container, opts) {
    opts = opts || {}; const fn = GAMES[name]; if (!fn) return () => {};
    const root = h('div', 'jg-game jg-' + name); container.replaceChildren(root);
    let stop = fn(root, opts) || (() => {});
    return () => { try { stop(); } catch (e) { /* ignore */ } stop = () => {}; };
  }
  window.JGArcade = { pass, mount, titles: TITLES, games: Object.keys(GAMES) };
})();
