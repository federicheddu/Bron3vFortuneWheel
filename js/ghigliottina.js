(function(){
// Ghigliottina: mostra coppie di parole in ordine casuale; la parola corretta è la prima nella coppia originale,
// ma la posizione (sinistra/destra) viene randomizzata per il giocatore.
  const pairsWrap = document.getElementById('pairs');
  const feedback = document.getElementById('feedback');
  const accumList = document.getElementById('accumList');

  const PAIRS = [
    ['Scacchi','Dama'],
    ['Pantaloni','Gonna'],
    ['Minca','Nenno'],
    ['Maniglie','Amore'],
    ['Ferro','Pausini']
  ];

  function shuffle(a){ const b=a.slice(); for(let i=b.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [b[i],b[j]]=[b[j],b[i]] } return b }

  let queue = [];
  let idx = 0;
  let state = 'idle'; // idle | selected | animating
  let activeBtn = null;
  const earned = [];

  function start(){
    // queue holds objects with correct and wrong
    queue = shuffle(PAIRS.map(p=>({correct:p[0], wrong:p[1]})));
    idx = 0; earned.length = 0; accumList.innerHTML = ''; feedback.textContent = ''; finalShown = false; renderCurrent();
  }

  function renderCurrent(){
    pairsWrap.innerHTML = '';
    // ensure container has visible space
    try{ pairsWrap.style.minHeight = '140px'; }catch(e){}
    console.debug('ghigliottina: renderCurrent idx=', idx);
    activeBtn = null; state = 'idle';
    if(idx >= queue.length){ showFinal(); return; }
    const p = queue[idx];
    // randomize positions so correct is not always first
    const opts = shuffle([{text:p.correct, isCorrect:true},{text:p.wrong, isCorrect:false}]);
    const left = document.createElement('button'); left.className = 'pair-btn left'; left.type='button'; left.dataset.side='left'; left.dataset.correct = opts[0].isCorrect ? 'true' : 'false'; left.innerHTML = `<span class="word">${opts[0].text}</span>`;
    const right = document.createElement('button'); right.className = 'pair-btn right'; right.type='button'; right.dataset.side='right'; right.dataset.correct = opts[1].isCorrect ? 'true' : 'false'; right.innerHTML = `<span class="word">${opts[1].text}</span>`;
    left.addEventListener('click', ()=>onSelect(left));
    right.addEventListener('click', ()=>onSelect(right));
    pairsWrap.appendChild(left); pairsWrap.appendChild(right);
    feedback.textContent = `Coppia ${idx+1} di ${queue.length}. Seleziona e conferma la tua risposta.`;
  }

  function onSelect(btn){
    if(state === 'animating') return;
    if(state === 'idle'){
      // select
      activeBtn = btn; btn.classList.add('active'); state = 'selected'; feedback.textContent = 'Premi di nuovo per confermare';
    } else if(state === 'selected'){
      if(activeBtn === btn){
        // confirm
        confirmSelection(btn);
      } else {
        // switch selection
        if(activeBtn) activeBtn.classList.remove('active');
        activeBtn = btn; btn.classList.add('active'); feedback.textContent = 'Premi di nuovo per confermare';
      }
    }
  }

  function confirmSelection(btn){
    state = 'animating';
    const other = Array.from(pairsWrap.querySelectorAll('.pair-btn')).find(b=>b!==btn);
    // animate: selected vibrates then falls; other slides left
    btn.classList.add('vibrate');
    setTimeout(()=>{
      btn.classList.remove('vibrate');
      btn.classList.add('fall');
      if(other) other.classList.add('slide-left');
    }, 260);

    // show correct answer after selection regardless of choice, and accumulate it at bottom
    const correctWord = queue[idx].correct;
    setTimeout(()=>{
      addAccum(correctWord);
      const pickedCorrect = (btn.dataset.correct === 'true');
      if(pickedCorrect){
        feedback.textContent = `Hai indovinato: ${correctWord}`;
      } else {
        feedback.textContent = `Risposta errata. La parola giusta era: ${correctWord}`;
      }
    }, 520);

    // after animations, move to next
    setTimeout(()=>{
      idx += 1;
      if(idx < queue.length){ renderCurrent(); }
      else { showFinal(); }
    }, 1200);
  }

  function addAccum(word){
    earned.push(word);
    const el = document.createElement('div'); el.className = 'accum-item'; el.textContent = word;
    accumList.appendChild(el);
  }

  function showFinal(){
    // hide play area and show earned words centered
    const parent = document.querySelector('.ghigliottina-box');
    parent.innerHTML = '';
    const title = document.createElement('div'); title.className='final-title'; title.textContent = 'Risposte corrette';
    const wrap = document.createElement('div'); wrap.className='final-list';
    // create items
    if(earned.length === 0){ wrap.textContent = 'Nessuna risposta corretta'; }
    else{ earned.forEach(w=>{ const it = document.createElement('div'); it.className='accum-item'; it.textContent = w; wrap.appendChild(it); }); }
    // timer placeholder
    const timer = document.createElement('div'); timer.id = 'finalTimer'; timer.className = 'final-timer'; timer.textContent = 'Premi SPAZIO per iniziare il timer (60s)';
    parent.appendChild(title); parent.appendChild(wrap); parent.appendChild(timer);
    // apply automatic enlarge shortly after showing final list
    setTimeout(()=>{ try{ wrap.classList.add('enlarge'); }catch(e){} }, 300);
    finalShown = true;
  }

  // final display flag & timer state
  let finalShown = false;
  let finalTimer = null;
  let finalRemaining = 0;
  function startFinalCountdown(){
    if(!finalShown) return;
    if(finalTimer) return; // already running
    finalRemaining = 60;
    const timerEl = document.getElementById('finalTimer');
    if(timerEl) timerEl.textContent = `Tempo: ${finalRemaining}s`;
    finalTimer = setInterval(()=>{
      finalRemaining -= 1;
      if(timerEl) timerEl.textContent = `Tempo: ${finalRemaining}s`;
      if(finalRemaining <= 0){ clearInterval(finalTimer); finalTimer = null; if(timerEl) timerEl.textContent = 'Tempo scaduto'; }
    }, 1000);
  }

  // listen for Space to start final timer
  window.addEventListener('keydown', (e)=>{
    if(e.code === 'Space' || e.key === ' '){
      if(finalShown){ e.preventDefault(); startFinalCountdown(); }
    }
  });

  // init with safety: catch errors and show them in the UI
  try{
    start();
  }catch(err){
    console.error('Ghigliottina init error', err);
    if(pairsWrap) pairsWrap.textContent = 'Errore: ' + (err && err.message ? err.message : String(err));
  }
})();

// Background audio using local file for Ghigliottina
(function(){
  const bgAudioGh = document.getElementById('bgAudioGh');
  let bgStarted = false;
  function tryStartBg(){
    if(bgStarted) return; bgStarted = true;
    if(!bgAudioGh) return;
    const p = bgAudioGh.play();
    if(p && p.catch){
      p.catch(()=>{ try{ bgAudioGh.muted = true; bgAudioGh.play().catch(()=>{}); }catch(e){} });
    }
  }
  // attempt autoplay immediately
  tryStartBg();
  document.addEventListener('click', ()=>tryStartBg(), { once:true });
  window.addEventListener('keydown', (e)=>{ if(e.code==='Space' || e.key===' ') tryStartBg(); }, { once:true });

  const musicBtn = document.getElementById('musicToggleGh');
  if(musicBtn){
    musicBtn.addEventListener('click', (ev)=>{ ev.preventDefault(); tryStartBg(); setTimeout(()=>{
      try{
        if(bgAudioGh){ if(bgAudioGh.muted){ bgAudioGh.muted = false; musicBtn.textContent='🔈'; } else { bgAudioGh.muted = true; musicBtn.textContent='🔇'; } }
      }catch(e){}
    }, 200); });
  }
})();
