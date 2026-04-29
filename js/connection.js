// Connection game: find groups of 4 words
(function(){
  const groups = [
    {desc: 'Per quanto tempo?', words: ['LUSTRO','MINUTO','SEMESTRE','SETTIMANA']},
    {desc: 'Almeno 6 mesi in Australia', words: ['BOOMERANG','CANGURO','FEDERICHEDDU','KYLIE MINOGUE']},
    {desc: 'Può esserlo un pomodoro', words: ['PELATO','SAN MARZANO','SECCO','VERDE']},
    {desc: "Titoli di canzoni di Wicked tradotti in italiano con google translate", words: ['CARO VECCHIO MERDONE','MERAVIGLIOSO','PER SEMPRE','POPOLARE']}
  ];

  // flatten pool and shuffle
  const pool = groups.reduce((acc,g)=>acc.concat(g.words), []);
  function shuffle(a){ const b=a.slice(); for(let i=b.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [b[i],b[j]]=[b[j],b[i]] } return b }
  const shuffled = shuffle(pool);

  const grid = document.getElementById('connGrid');
  const feedback = document.getElementById('connFeedback');
  const desc = document.getElementById('connDesc');
  const foundArea = document.getElementById('foundArea');
  const clearBtn = document.getElementById('clearSel');

  let selected = [];
  const foundGroups = new Set();

  function render(){
    grid.innerHTML = '';
    shuffled.forEach(w => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'conn-word';
      btn.textContent = w;
      btn.dataset.word = w;
      btn.addEventListener('click', ()=>onPick(btn));
      grid.appendChild(btn);
    });
  }

  function onPick(btn){
    if(btn.classList.contains('found')) return;
    const w = btn.dataset.word;
    const idx = selected.indexOf(w);
    if(idx >= 0){
      // unselect
      selected.splice(idx,1);
      btn.classList.remove('selected');
      updateFeedback();
      return;
    }
    if(selected.length >= 4) return; // don't allow more than 4
    selected.push(w);
    btn.classList.add('selected');
    updateFeedback();
    if(selected.length === 4) checkSelection();
  }

  function updateFeedback(){
    if(selected.length === 0) feedback.textContent = '';
    else feedback.textContent = `Selezionate: ${selected.length} / 4`;
  }

  function checkSelection(){
    // compare selected set against groups (order independent)
    const sset = new Set(selected.map(x=>x.toUpperCase()));
    let matched = -1;
    for(let i=0;i<groups.length;i++){
      if(foundGroups.has(i)) continue;
      const gset = new Set(groups[i].words.map(x=>x.toUpperCase()));
      if(gset.size === sset.size && Array.from(gset).every(v=>sset.has(v))){ matched = i; break; }
    }
    if(matched >= 0){
      revealGroup(matched);
    } else {
      // wrong: flash and clear selections
      feedback.textContent = 'Sbagliato — riprova!';
      flashWrong();
      setTimeout(()=>{ clearSelection(); }, 900);
    }
  }

  function revealGroup(i){
    foundGroups.add(i);
    // remove buttons from grid and collect their DOM nodes
    const words = groups[i].words.map(x=>x.toUpperCase());
    const buttons = Array.from(grid.querySelectorAll('.conn-word'));
    const moved = [];
    buttons.forEach(b=>{
      const w = b.dataset.word.toUpperCase();
      if(words.includes(w)){
        // detach from grid
        b.classList.remove('selected');
        b.classList.remove('wrong');
        b.classList.add('found');
        b.disabled = true;
        if(b.parentNode) b.parentNode.removeChild(b);
        moved.push(w);
      }
    });

    // create a block in foundArea with the description above the words
    const groupBlock = document.createElement('div');
    groupBlock.className = 'found-group';
    const d = document.createElement('div');
    d.className = 'conn-desc found-desc';
    d.textContent = groups[i].desc;
    const wordsWrap = document.createElement('div');
    wordsWrap.className = 'found-words';
    // use original order from groups[i].words
    groups[i].words.forEach(orig => {
      const badge = document.createElement('div');
      badge.className = 'accum-item';
      badge.textContent = orig;
      wordsWrap.appendChild(badge);
    });
    // append description first, then words
    groupBlock.appendChild(d);
    groupBlock.appendChild(wordsWrap);
    foundArea.appendChild(groupBlock);

    // show brief feedback
    feedback.textContent = 'Gruppo trovato!';
    // keep description element (not used for per-group now)
    desc.classList.add('hidden');
    selected = [];
  }

  function clearSelection(){
    selected = [];
    Array.from(grid.querySelectorAll('.conn-word.selected')).forEach(b=>b.classList.remove('selected'));
    updateFeedback();
  }

  function flashWrong(){
    Array.from(grid.querySelectorAll('.conn-word.selected')).forEach(b=>b.classList.add('wrong'));
    setTimeout(()=>{ Array.from(grid.querySelectorAll('.conn-word.wrong')).forEach(b=>b.classList.remove('wrong')); }, 700);
  }

  clearBtn.addEventListener('click', (e)=>{ e.preventDefault(); clearSelection(); });

  // init render
  render();
  updateFeedback();

})();
