// Sarabanda - quiz musicale
(function(){
  const tracks = [
    {title: "Sk8er Boi — Avril Lavigne", src: 'music/sk8terboy.mp3'},
    {title: "Abracadabra — Lady Gaga", src: 'music/abracadabra.mp3'},
    {title: "Vivo Per Lei — Boccelli", src: 'music/vivoperlei.mp3'},
    {title: "Tagliatelle di Nonna Pina — Zecchino d'Oro", src: 'music/tagliatelle.mp3'}
  ];

  const MAX_SECONDS = 30;
  const audio = document.getElementById('sarabandaAudio');
  const playBtn = document.getElementById('playPause');
  const restartBtn = document.getElementById('restart');
  const nextBtn = document.getElementById('nextTrack');
  const revealBtn = document.getElementById('revealBtn');
  const titleEl = document.getElementById('trackTitle');
  const counterEl = document.getElementById('trackCounter');
  const timerEl = document.getElementById('timerDisplay');

  let idx = 0;
  let playedMs = 0; // how many ms played in current track
  let startMs = null; // timestamp when current play started
  let limitTimeout = null;
  let uiInterval = null;

  function loadTrack(i){
    if(i < 0) i = 0; if(i >= tracks.length) i = tracks.length -1;
    idx = i;
    playedMs = 0; startMs = null;
    clearTimers();
    audio.src = tracks[idx].src;
    audio.load();
    // hide the title (solution) until revealed
    titleEl.textContent = '--';
    titleEl.classList.add('hidden');
    titleEl.dataset.answer = tracks[idx].title;
    counterEl.textContent = `Traccia ${idx+1} di ${tracks.length}`;
    updateTimerDisplay();
    updatePlayButton();
  }

  function clearTimers(){
    if(limitTimeout) { clearTimeout(limitTimeout); limitTimeout = null; }
    if(uiInterval) { clearInterval(uiInterval); uiInterval = null; }
  }

  function updateTimerDisplay(){
    const remainingMs = Math.max(0, MAX_SECONDS*1000 - playedMs - (startMs ? (Date.now()-startMs) : 0));
    const s = Math.ceil(remainingMs/1000);
    timerEl.textContent = `Tempo rimanente: ${s}s`;
  }

  function updatePlayButton(){
    if(!playBtn) return;
    if(audio.paused) playBtn.textContent = 'Play'; else playBtn.textContent = 'Pausa';
  }

  function stopDueToLimit(){
    // pause and reset start timestamp, keep playedMs at MAX
    if(!audio.paused) audio.pause();
    if(startMs) {
      playedMs += (Date.now() - startMs);
      startMs = null;
    }
    playedMs = Math.min(playedMs, MAX_SECONDS*1000);
    clearTimers();
    updateTimerDisplay();
    updatePlayButton();
  }

  function scheduleLimit(){
    clearTimers();
    const remain = Math.max(0, MAX_SECONDS*1000 - playedMs);
    if(remain <= 0){ stopDueToLimit(); return; }
    limitTimeout = setTimeout(()=>{ stopDueToLimit(); }, remain);
    uiInterval = setInterval(updateTimerDisplay, 250);
  }

  function play(){
    if(!audio.src) loadTrack(idx);
    // if already at limit, restart
    if(playedMs >= MAX_SECONDS*1000){ audio.currentTime = 0; playedMs = 0; }
    audio.play().then(()=>{
      startMs = Date.now();
      scheduleLimit();
      updatePlayButton();
    }).catch(()=>{
      // ignore play errors (autoplay policies) — user can still press play
      updatePlayButton();
    });
  }

  function pause(){
    if(!audio) return;
    if(!audio.paused){
      audio.pause();
      if(startMs){ playedMs += (Date.now() - startMs); startMs = null; }
    }
    clearTimers();
    updatePlayButton();
    updateTimerDisplay();
  }

  function restart(){
    // restart current track from 0
    audio.currentTime = 0;
    playedMs = 0; startMs = null;
    clearTimers();
    // start playback immediately
    play();
  }

  function nextTrack(){
    pause();
    idx = Math.min(tracks.length-1, idx+1);
    loadTrack(idx);
  }

  // Wire controls
  if(playBtn) playBtn.addEventListener('click', ()=>{
    if(audio.paused) play(); else pause();
  });
  if(restartBtn) restartBtn.addEventListener('click', ()=>{ restart(); });
  if(nextBtn) nextBtn.addEventListener('click', ()=>{ nextTrack(); });

  // audio ended event (natural end) -> stop timers
  audio.addEventListener('ended', ()=>{ stopDueToLimit(); });

  function revealTitle(){
    if(!titleEl) return;
    const ans = titleEl.dataset && titleEl.dataset.answer ? titleEl.dataset.answer : tracks[idx] ? tracks[idx].title : '--';
    titleEl.textContent = ans;
    titleEl.classList.remove('hidden');
  }

  // init
  loadTrack(0);

  // Wire reveal button
  if(revealBtn) revealBtn.addEventListener('click', ()=>{ revealTitle(); });

  // keyboard shortcuts: Space toggles play/pause, R restarts, N next
  window.addEventListener('keydown',(e)=>{
    if(e.code === 'Space' || e.key === ' '){ e.preventDefault(); if(audio.paused) play(); else pause(); }
    if(e.key === 'r' || e.key === 'R'){ e.preventDefault(); restart(); }
    if(e.key === 'n' || e.key === 'N'){ e.preventDefault(); nextTrack(); }
    if(e.key === 'v' || e.key === 'V'){ e.preventDefault(); revealTitle(); }
  });

})();
