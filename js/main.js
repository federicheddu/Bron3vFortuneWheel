// Small site interactions for the Minigiochi Hub
document.addEventListener('DOMContentLoaded',()=>{
  // Highlight active link on homepage cards (when on specific page, will mark home link if present)
  const path = location.pathname.split('/').pop();
  const cards = document.querySelectorAll('.card');
  cards.forEach(card=>{
    const href = card.getAttribute('href') || '';
    if(href === path){
      card.style.outline = '2px solid rgba(110,231,183,0.12)';
      card.style.boxShadow = '0 10px 30px rgba(6,20,32,0.7)';
    }
  });
});
