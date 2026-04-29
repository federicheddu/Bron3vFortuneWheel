// Lyrics player controller: load YouTube IFrame API, start on Space, stop at 64s
(() => {
  const VIDEO_ID = 'QnN6glKaWdE';
  const STOP_AT = 64; // seconds
  let player = null;
  let checkId = null;
  let apiReady = false;

  // inject YouTube IFrame API script
  function loadAPI(){
    if(window.YT && window.YT.Player){ apiReady = true; onYouTubeApiReady(); return; }
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  }

  window.onYouTubeIframeAPIReady = function(){ apiReady = true; onYouTubeApiReady(); };

  function onYouTubeApiReady(){
    // create player inside #player
    player = new YT.Player('player', {
      height: '390',
      width: '640',
      videoId: VIDEO_ID,
      playerVars: { 'autoplay': 0, 'controls': 1, 'rel': 0, 'modestbranding': 1, 'enablejsapi': 1 },
      events: {
        onStateChange: onStateChange
      }
    });
  }

  function onStateChange(e){
    // stop check when paused or ended
    const YT = window.YT;
    if(!YT) return;
    if(e.data === YT.PlayerState.PLAYING){
      startChecker();
    } else {
      stopChecker();
    }
  }

  function startChecker(){
    stopChecker();
    checkId = setInterval(()=>{
      if(!player || typeof player.getCurrentTime !== 'function') return;
      const t = player.getCurrentTime();
      if(t >= STOP_AT - 0.05){
        player.pauseVideo();
        stopChecker();
      }
    }, 200);
  }
  function stopChecker(){ if(checkId) { clearInterval(checkId); checkId = null; } }

  // handle space key to start playback (user gesture) and toggle pause
  window.addEventListener('keydown', (e)=>{
    if(e.code === 'Space' || e.key === ' '){
      // prevent page scrolling
      e.preventDefault();
      // play/pause toggle
      if(!apiReady || !player){
        // ensure API loaded and player created
        loadAPI();
        return;
      }
      const state = player.getPlayerState();
      const YT = window.YT;
      if(state === YT.PlayerState.PLAYING){
        player.pauseVideo();
      } else {
        // if current time already past STOP_AT, seek to 0 to allow play from start
        try{
          const now = player.getCurrentTime();
          if(now >= STOP_AT - 0.05) player.seekTo(0);
        }catch(err){/* ignore */}
        player.playVideo();
      }
    }
  });

  // bootstrap
  loadAPI();
})();
