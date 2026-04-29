// L'ubriaco della fortuna - semplice versione finale round
(() => {
  const PHRASE = 'Hai le punte rovinate';
  const NORMALIZED = PHRASE.toLowerCase();
  const phraseBox = document.getElementById('phraseBox');
  const guessForm = document.getElementById('guessForm');
  const guessInput = document.getElementById('guessInput');
  const messageEl = document.getElementById('message');
  const alphabetWrap = document.getElementById('alphabetWrap');
  const alphabetEl = document.getElementById('alphabet');
  const attemptsEl = document.getElementById('attempts');

  // state: revealed letters set
  const revealed = new Set();
  let wrongAttempts = 0;

  function renderPhrase() {
    phraseBox.innerHTML = '';
    const words = PHRASE.split(' ');
    words.forEach((word, wi) => {
      const wordSpan = document.createElement('span');
      wordSpan.className = 'phrase-word';
      for (const ch of word) {
        const span = document.createElement('span');
        span.className = 'phrase-letter';
        const lower = ch.toLowerCase();
        span.textContent = revealed.has(lower) ? ch : '_';
        if (revealed.has(lower)) span.classList.add('revealed');
        wordSpan.appendChild(span);
      }
      phraseBox.appendChild(wordSpan);
    });
  }

  // suppress in-page popup messages for TV mode (no popups)
  function showMessage(text, type) {
    // intentionally blank to avoid transient popups on the wheel
    messageEl.textContent = '';
    messageEl.className = 'message';
  }

  function checkWin() {
    for (const ch of NORMALIZED) {
      if (ch === ' ') continue;
      if (!revealed.has(ch)) return false;
    }
    return true;
  }

  function createAlphabet() {
    alphabetEl.innerHTML = '';
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    letters.forEach(l => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'letter-btn';
      btn.textContent = l;
      btn.dataset.letter = l.toLowerCase();
      btn.addEventListener('click', onLetterPick);
      alphabetEl.appendChild(btn);
    });
  }

  // --- Simple WebAudio feedback ---
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;
  function ensureAudio() { if (!audioCtx && AudioCtx) audioCtx = new AudioCtx(); }
  function playTone(freq, time = 0.12, type = 'sine'){
    try{
      ensureAudio();
      if (!audioCtx) return;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type; o.frequency.value = freq;
      o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, audioCtx.currentTime + 0.01);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + time);
      o.stop(audioCtx.currentTime + time + 0.02);
    }catch(e){/* ignore */}
  }
  function playReveal(){ playTone(880, .06, 'sine'); }
  function playCorrect(){ playTone(880, .18, 'sine'); playTone(1320, .18, 'sine'); }
  function playWrong(){ playTone(160, .22, 'sawtooth'); }

  function onLetterPick(e) {
    const btn = e.currentTarget;
    if (btn.classList.contains('disabled')) return;
    const letter = btn.dataset.letter;
    btn.classList.add('disabled');
    // reveal if in phrase
    if (NORMALIZED.includes(letter)) {
      for (let i = 0; i < NORMALIZED.length; i++) {
        if (NORMALIZED[i] === letter) revealed.add(letter);
      }
      renderPhrase();
      // animate revealed letter elements
      const spans = phraseBox.querySelectorAll('.phrase-letter');
      spans.forEach(sp => { if (sp.textContent.toLowerCase() === letter) sp.classList.add('revealed'); });
      playReveal();
      showMessage(`Lettera "${letter.toUpperCase()}" trovata!`, 'success');
      // keep alphabet always visible
      if (checkWin()) {
        showMessage('Complimenti! Hai indovinato la frase 🎉', 'success');
        phraseBox.classList.add('celebrate');
        playCorrect();
        guessInput.disabled = true;
      }
    } else {
      showMessage(`Lettera "${letter.toUpperCase()}" non presente.`, 'warn');
      playWrong();
      // keep alphabet always visible
    }
  }

  // handle full-phrase guess
  guessForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const guess = guessInput.value.trim().toLowerCase();
    if (!guess) return;
    if (guess === NORMALIZED) {
      // reveal all
      for (const ch of NORMALIZED) if (ch !== ' ') revealed.add(ch);
      renderPhrase();
      showMessage('Hai indovinato! 🎉', 'success');
      phraseBox.classList.add('celebrate');
      playCorrect();
      guessInput.disabled = true;
      // keep alphabet always visible
    } else {
      // wrong full guess: increment attempts (no popups or Fabio references)
      wrongAttempts += 1;
      updateAttempts();
      playWrong();
    }
    guessInput.value = '';
  });

  function updateAttempts(){
    attemptsEl.textContent = `Tentativi sbagliati: ${wrongAttempts} ` + ' '.repeat(2);
  }

  // init
  renderPhrase();
  createAlphabet();
  updateAttempts();
})();
