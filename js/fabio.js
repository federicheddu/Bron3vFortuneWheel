// "Quanto conosci Fabio?" quiz - milionario style
(() => {
  const intro = document.getElementById('intro');
  const questionBox = document.getElementById('questionBox');
  const answersWrap = document.getElementById('answers');
  const feedback = document.getElementById('feedback');

  const questions = [
    {
      q: 'Quale di queste cose non ha rubato Fabio?',
      a: ['Felpa da H&M','Sedia a rotelle','Tappeto','Consumazioni ad Ateneika']
    },{
      q: 'Quale di questi è stato il primo tutoraggio di Fabio?',
      a: ['VGD','FPW','PR1','DV','BD','ISW']
    },{
      q: 'Quale di questa affermazione è non vera?',
      a: ['Ha ricevuto un offerta economica per una prestazione sessuale','È andato a dare un esame in after ubriaco (e l\'ha passato)','È stato buttato fuori da Ateneika dopo essersi arrampicato in un palo','È andato a vedere più di 10 volte al cinema Frozen']
    }
  ];

  let qi = -1; // question index
  let shownAnswers = 0; // how many answers currently revealed
  let order = [];
  let activeEl = null;
  let state = 'intro'; // intro | question | revealing | ready | answered

  // --- WebAudio feedback for quiz events ---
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
      o.start(); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + time);
      o.stop(audioCtx.currentTime + time + 0.02);
    }catch(e){}
  }
  function playReveal(){ playTone(880, .06, 'sine', .06); }
  function playSelect(){ playTone(660, .08, 'square', .08); }
  function playConfirmCorrect(){ playTone(880, .12, 'sine', .12); setTimeout(()=>playTone(1320, .12, 'sine', .12), 80); }
  function playConfirmWrong(){ playTone(220, .18, 'sawtooth', .14); }
  // --- Background audio using local file ---
  const bgAudioEl = document.getElementById('bgAudioFabio');
  let bgStarted = false;

  function tryStartBgFabio(){
    if(bgStarted) return; bgStarted = true;
    if(!bgAudioEl) return;
    // Try to play unmuted first (user requested audible autoplay)
    const p = bgAudioEl.play();
    if(p && p.catch){
      p.catch(()=>{
        // Autoplay blocked: try muted play to enter a playing state (no overlay)
        try{
          bgAudioEl.muted = true;
          bgAudioEl.play().catch(()=>{});
        }catch(e){}
      });
    }
  }
  // attempt auto-start immediately
  tryStartBgFabio();
  // also start on first gesture if blocked
  document.addEventListener('click', ()=>tryStartBgFabio(), { once:true });
  window.addEventListener('keydown', (e)=>{ if(e.code==='Space' || e.key===' ') tryStartBgFabio(); }, { once:true });

  const musicBtn = document.getElementById('musicToggle');
  if(musicBtn){
    musicBtn.addEventListener('click', (ev)=>{ ev.preventDefault(); tryStartBgFabio(); setTimeout(()=>{
      try{
        if(bgAudioEl){ if(bgAudioEl.muted){ bgAudioEl.muted = false; musicBtn.textContent='🔈'; } else { bgAudioEl.muted = true; musicBtn.textContent='🔇'; } }
      }catch(e){}
    }, 200); });
  }

  // No overlay: we attempt autoplay and fallback to muted play only. User gestures (click/space) still attempt to start audio.

  function shuffle(arr){
    const a = arr.slice();
    for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] }
    return a;
  }

  function clearAnswers(){
    answersWrap.innerHTML = '';
    shownAnswers = 0;
    activeEl = null;
  }

  function showIntro(){
    intro.classList.remove('hidden');
    questionBox.classList.add('hidden');
    feedback.textContent = '';
    clearAnswers();
    state = 'intro';
  }

  function showNextQuestion(){
    qi += 1;
    if(qi >= questions.length){
      // end
      intro.textContent = 'Quiz terminato!';
      questionBox.classList.add('hidden');
      clearAnswers();
      state = 'done';
      return;
    }
    const item = questions[qi];
    intro.classList.add('hidden');
    questionBox.classList.remove('hidden');
    questionBox.textContent = item.q;
    // randomize order of answers but track correct (index 0)
    order = shuffle(item.a.map((t,i)=>({text:t, idx:i})));
    clearAnswers();
    // create answer elements hidden
    order.forEach((o, i) =>{
      const btn = document.createElement('div');
      btn.className = 'answer hidden';
      btn.dataset.idx = o.idx; // original index: 0 is correct
      btn.innerHTML = `<span>${String.fromCharCode(65+i)}. ${o.text}</span>`;
      // click to activate
      btn.addEventListener('click', ()=>onAnswerClick(btn));
      answersWrap.appendChild(btn);
    });
    shownAnswers = 0;
    state = 'question';
    feedback.textContent = '';
  }

  function revealNextAnswer(){
    const nodes = answersWrap.querySelectorAll('.answer');
    if(shownAnswers < nodes.length){
      nodes[shownAnswers].classList.remove('hidden');
      nodes[shownAnswers].classList.add('visible');
      // play reveal sound
      try{ playReveal(); }catch(e){}
      shownAnswers += 1;
      if(shownAnswers === nodes.length){
        state = 'ready';
      } else {
        state = 'revealing';
      }
    }
  }

  function onAnswerClick(el){
    if(state !== 'ready' && state !== 'question') return;
    // if no active, activate clicked
    if(!activeEl){
      el.classList.add('active'); activeEl = el;
      feedback.textContent = 'Clicca di nuovo per confermare';
      playSelect();
    } else if(activeEl === el){
      // confirm
      confirmAnswer(el);
    } else {
      // switch active
      activeEl.classList.remove('active');
      el.classList.add('active');
      activeEl = el;
      feedback.textContent = 'Clicca di nuovo per confermare';
      playSelect();
    }
  }

  function confirmAnswer(el){
    // check correctness: original index 0 is correct
    const idx = Number(el.dataset.idx);
    if(idx === 0){
      el.classList.add('correct');
      feedback.textContent = 'Risposta corretta!';
      playConfirmCorrect();
    } else {
      el.classList.add('wrong');
      // highlight correct answer
      const correct = answersWrap.querySelector('.answer[data-idx="0"]');
      if(correct) correct.classList.add('correct');
      feedback.textContent = 'Risposta sbagliata.';
      playConfirmWrong();
    }
    state = 'answered';
  }

  // handle Space: intro -> question -> reveal answers one by one -> ready
  window.addEventListener('keydown', (e)=>{
    if(e.code === 'Space' || e.key === ' '){
      e.preventDefault();
      if(state === 'intro'){
        showNextQuestion();
      } else if(state === 'question' || state === 'revealing'){
        // reveal next answer on each space
        revealNextAnswer();
      } else if(state === 'ready'){
        // do nothing (wait for clicks)
      } else if(state === 'answered'){
        // after answering, space moves to next question
        showNextQuestion();
      }
    }
  });

  // init
  showIntro();
})();
