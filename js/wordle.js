// Simple Wordle-like game (target: LAUREA)
(() => {
  const TARGET = 'LAUREA';
  const LEN = TARGET.length;
  const MAX_ATTEMPTS = 6;
  const grid = document.getElementById('grid');
  const form = document.getElementById('wordleForm');
  const input = document.getElementById('guessWord');
  const message = document.getElementById('wordleMessage');
  const resetBtn = document.getElementById('resetBtn');

  let attempt = 0;
  let finished = false;

  // initialize grid
  function buildGrid(){
    grid.innerHTML = '';
    for(let r=0;r<MAX_ATTEMPTS;r++){
      const row = document.createElement('div');
      row.className = 'wordle-row';
      for(let c=0;c<LEN;c++){
        const t = document.createElement('div');
        t.className = 'tile';
        t.dataset.r = r; t.dataset.c = c;
        row.appendChild(t);
      }
      grid.appendChild(row);
    }
  }

  // simple WebAudio for feedback
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;
  function ensureAudio(){ if(!audioCtx && AudioCtx) audioCtx = new AudioCtx(); }
  function playTone(freq, time=.12, type='sine'){
    try{
      ensureAudio(); if(!audioCtx) return;
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.type = type; o.frequency.value = freq; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.12, audioCtx.currentTime+0.01);
      o.start(); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime+time); o.stop(audioCtx.currentTime+time+0.02);
    }catch(e){}
  }
  function playSuccess(){ playTone(880,.12); playTone(1320,.12); }
  function playFail(){ playTone(160,.2,'sawtooth'); }
  function playReveal(){ playTone(780,.06); }

  function showMessage(text, type){
    message.textContent = text;
    message.className = 'message' + (type? ' ' + type : '');
  }

  // --- Popup utility ---
  function showPopup(title, text){
    // remove existing
    hidePopup();
    const overlay = document.createElement('div');
    overlay.className = 'popup-overlay';
    overlay.tabIndex = -1;
    const pop = document.createElement('div');
    pop.className = 'popup';
    const emoji = document.createElement('div'); emoji.className='emoji'; emoji.textContent = '🥃';
    const h = document.createElement('h3'); h.textContent = title;
    const p = document.createElement('p'); p.textContent = text || '';
    const btn = document.createElement('button'); btn.className='btn'; btn.textContent='OK';
    btn.addEventListener('click', hidePopup);
    overlay.addEventListener('click', (e)=>{ if(e.target === overlay) hidePopup(); });
    pop.appendChild(emoji); pop.appendChild(h); pop.appendChild(p); pop.appendChild(btn);
    overlay.appendChild(pop);
    document.body.appendChild(overlay);
    // focus button for keyboard
    btn.focus();
    // keyboard to close
    function onKey(e){ if(e.key==='Escape' || e.key==='Enter'){ hidePopup(); } }
    overlay._onKey = onKey;
    window.addEventListener('keydown', onKey);
  }

  function hidePopup(){
    const existing = document.querySelector('.popup-overlay');
    if(existing){
      const onKey = existing._onKey;
      existing.remove();
      if(onKey) window.removeEventListener('keydown', onKey);
    }
  }

  function normalize(s){ return s.trim().toUpperCase(); }

  // evaluate a guess and reveal tiles
  function evaluate(guess){
    const target = TARGET.split('');
    const g = guess.split('');
    // First pass: mark corrects
    const result = Array(LEN).fill('absent');
    const used = Array(LEN).fill(false);
    for(let i=0;i<LEN;i++){
      if(g[i] === target[i]){ result[i] = 'correct'; used[i] = true; }
    }
    // Second pass: present
    for(let i=0;i<LEN;i++){
      if(result[i] === 'correct') continue;
      for(let j=0;j<LEN;j++){
        if(!used[j] && g[i] === target[j]){ result[i] = 'present'; used[j] = true; break; }
      }
    }
    // apply to grid with animation
    const row = grid.children[attempt];
    for(let i=0;i<LEN;i++){
      const tile = row.children[i];
      tile.textContent = g[i];
      // stagger reveal
      setTimeout(((t,res)=>()=>{
        t.classList.add('reveal');
        t.classList.add(res);
        playReveal();
      })(tile,result[i]), i * 220);
    }

    // check win
    const win = result.every(r => r==='correct');
    attempt++;
    if(win){
      setTimeout(()=>{
        showMessage('Complimenti! Hai indovinato 🎉','success');
        playSuccess();
        finished = true;
      }, LEN*220 + 160);
    } else if(attempt >= MAX_ATTEMPTS){
      setTimeout(()=>{
        showMessage(`Hai esaurito i tentativi. Parola: ${TARGET}`,'warn');
        // show FABIO BEVE popup on final failure
        playFail();
        showPopup('FABIO BEVE', 'Non è andata bene questa volta.');
        finished = true;
      }, LEN*220 + 160);
    } else {
      setTimeout(()=> showMessage(`Tentativo ${attempt} di ${MAX_ATTEMPTS}`), LEN*220 + 80);
    }
  }

  form.addEventListener('submit', (ev)=>{
    ev.preventDefault(); if(finished) return;
    const raw = normalize(input.value);
    if(raw.length !== LEN){ showMessage(`Inserisci esattamente ${LEN} lettere`, 'warn'); return; }
    if(!/^[A-Z]+$/.test(raw)){ showMessage('Solo lettere A-Z', 'warn'); return; }
    // reveal guess
    showMessage('');
    evaluate(raw);
    input.value = '';
  });

  resetBtn.addEventListener('click', ()=>{
    attempt = 0; finished = false; showMessage(''); buildGrid(); input.value=''; input.focus();
  });

  // keyboard support for TV remotes: allow typing and Enter
  input.addEventListener('keydown', (e)=>{
    if(e.key === 'Enter'){
      e.preventDefault(); form.requestSubmit();
    }
  });

  // init
  buildGrid(); showMessage(`Tentativo ${attempt} di ${MAX_ATTEMPTS}`);
})();
