// L'intesa vincente - simple timer game
(() => {
  const DURATION = 90; // seconds
  const timerEl = document.getElementById('timer');
  const wordBox = document.getElementById('wordBox');
  const scoreEl = document.getElementById('score');
  const promptEl = document.getElementById('prompt');
  const btnYes = document.getElementById('btnYes');
  const btnNo = document.getElementById('btnNo');

  // words list - replace/extend as needed
  // Words to guess (uppercased). Note: an offensive word provided was replaced with a neutral alternative.
  // Words to guess (uppercased). Offensive term replaced with a neutral alternative.
  const words = [
    'TUTOR','OMOSESSUALE','SPRITZ','LODE','YUUMI','BATCAVERNA','GIAPPONE','GIOCOMIX','BRIA','MANICHINO','MAURO','PERDESALI','LEGO','PRESTITO','CHATGPT','PELATO'
  ];

  let score = 0;
  let running = false;
  let timerId = null;
  let remaining = DURATION;
  let currentWord = '';
  let sessionStarted = false; // true once the session timer has been started at least once
  let state = 'idle'; // idle | running | paused

  // --- WebAudio feedback ---
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;
  function ensureAudio(){ if(!audioCtx && AudioCtx) audioCtx = new AudioCtx(); }
  function playTone(freq, time = 0.12, type = 'sine', gainVal = 0.12){
    try{
      ensureAudio(); if(!audioCtx) return;
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.type = type; o.frequency.value = freq; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(gainVal, audioCtx.currentTime + 0.01);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + time);
      o.stop(audioCtx.currentTime + time + 0.02);
    }catch(e){/* ignore audio errors */}
  }
  function playSpace(){ playTone(880, .06, 'sine', .08); }
  function playTimeUp(){ playTone(160, .5, 'sawtooth', .18); playTone(240, .45, 'sine', .12); }
  function playCorrect(){ playTone(880, .12, 'sine', .14); setTimeout(()=>playTone(1320, .12, 'sine', .12), 80); }
  function playWrong(){ playTone(220, .18, 'sawtooth', .14); }

  function pad(n){ return n.toString().padStart(2,'0'); }
  function formatTime(sec){ const m = Math.floor(sec/60); const s = sec%60; return `${pad(m)}:${pad(s)}`; }

  function pickWord(){
    if(words.length === 0) return '--';
    const i = Math.floor(Math.random()*words.length);
    return words[i];
  }

  function render(){
    timerEl.textContent = formatTime(remaining);
    wordBox.textContent = currentWord || '--';
    scoreEl.textContent = String(score);
  }

  function tick(){
    remaining -= 1;
    if(remaining < 0) remaining = 0;
    render();
    if(remaining <= 0){
      // time's up
      playTimeUp();
      stopDueToTimeout();
    }
  }

  function startRound(){
    // start or restart: start session timer only once; do not reset remaining on subsequent rounds
    if(!sessionStarted){
      remaining = DURATION;
      sessionStarted = true;
    }
    // pick a word if none is currently set (new round)
    if(!currentWord){
      currentWord = pickWord();
    }
    render();
    running = true; state = 'running';
    // hide prompt
    promptEl.classList.add('hidden');
    if(timerId) clearInterval(timerId);
    timerId = setInterval(tick, 1000);
  }

  function pauseRound(){
    // stop timer and show prompt asking if word guessed
    if(timerId) clearInterval(timerId);
    timerId = null;
    running = false; state = 'paused';
    promptEl.classList.remove('hidden');
  }

  function resumeRound(){
    // resume the current round without resetting the remaining time
    if(state !== 'paused') return;
    if(remaining <= 0) return; // can't resume expired round
    // when resuming from pause, start a new word to guess and resume timer
    if(!currentWord) currentWord = pickWord();
    promptEl.classList.add('hidden');
    if(timerId) clearInterval(timerId);
    timerId = setInterval(tick, 1000);
    running = true; state = 'running';
  }

  function stopDueToTimeout(){
    if(timerId) clearInterval(timerId);
    timerId = null;
    running = false; state = 'paused';
    // show prompt
    promptEl.classList.remove('hidden');
  }

  // UI actions
  btnYes.addEventListener('click', ()=>{
    // increment score
    score += 1;
    scoreEl.textContent = String(score);
    // hide prompt; remain in idle/paused until space pressed to start next
    promptEl.classList.add('hidden');
    state = 'idle';
    // clear current word so next start picks a new one; do not reset the session timer
    currentWord = '';
    render();
    playCorrect();
  });

  btnNo.addEventListener('click', ()=>{
    // no increment
    promptEl.classList.add('hidden');
    state = 'idle';
    // clear current word so next start picks a new one; do not reset the session timer
    currentWord = '';
    render();
    playWrong();
  });

  // Handle Space key: start / pause / resume as described
  window.addEventListener('keydown', (e)=>{
    if(e.code === 'Space' || e.key === ' '){
      e.preventDefault();
      playSpace();
      if(state === 'idle'){
        startRound();
      } else if(state === 'running'){
        // stop timer and ask
        pauseRound();
      } else if(state === 'paused'){
        // Resume the current round without resetting the timer
        // (user requested: non resettare il timer)
        resumeRound();
      }
    }
  });

  // Background audio for Intesa
  const bgAudioInt = document.getElementById('bgAudioIntesa');
  let bgIntStarted = false;
  function tryStartBgInt(){
    if(bgIntStarted) return; bgIntStarted = true;
    if(!bgAudioInt) return;
    const p = bgAudioInt.play();
    if(p && p.catch){
      p.catch(()=>{ try{ bgAudioInt.muted = true; bgAudioInt.play().catch(()=>{}); }catch(e){} });
    }
  }
  tryStartBgInt();
  document.addEventListener('click', ()=>tryStartBgInt(), { once:true });
  window.addEventListener('keydown', (e)=>{ if(e.code==='Space' || e.key===' ') tryStartBgInt(); }, { once:true });

  const musicBtnInt = document.getElementById('musicToggleIntesa');
  if(musicBtnInt){
    musicBtnInt.addEventListener('click', (ev)=>{ ev.preventDefault(); tryStartBgInt(); setTimeout(()=>{
      try{
        if(bgAudioInt){ if(bgAudioInt.muted){ bgAudioInt.muted = false; musicBtnInt.textContent='🔈'; } else { bgAudioInt.muted = true; musicBtnInt.textContent='🔇'; } }
      }catch(e){}
    }, 200); });
  }

  // initial render
  render();
})();
