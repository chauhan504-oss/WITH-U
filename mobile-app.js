
/* Tinder-like bottom navigation and returning-member discovery flow */
(() => {
  const navMarkup = '<nav class="withu-bottom-nav" aria-label="Main navigation"><button type="button" data-wu-tab="discover" aria-current="page"><span class="wu-nav-icon">⌕</span><span>Discover</span></button><button type="button" data-wu-tab="matches"><span class="wu-nav-icon">♡</span><span>Matches</span></button><button type="button" data-wu-tab="profile"><span class="wu-nav-icon">◉</span><span>Profile</span></button></nav>';
  const updateActive = () => {
    const nav = document.querySelector('.withu-bottom-nav');
    if (!nav) return;
    const matches = document.getElementById('matches-screen');
    const chat = document.getElementById('chat-screen');
    const home = document.querySelector('.member-home');
    let active = 'profile';
    if (home?.classList.contains('discover-mode')) active = (matches && !matches.hidden) || (chat && !chat.hidden) ? 'matches' : 'discover';
    nav.querySelectorAll('[data-wu-tab]').forEach(button => {
      if (button.dataset.wuTab === active) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
  };
  const mount = () => {
    const home = document.querySelector('.member-home');
    if (!home) return;
    if (!home.querySelector('.withu-bottom-nav')) home.insertAdjacentHTML('beforeend',navMarkup);
    const nav = home.querySelector('.withu-bottom-nav');
    if (!nav.dataset.bound) {
      nav.dataset.bound = 'true';
      nav.addEventListener('click',event => {
        const button = event.target.closest('[data-wu-tab]');
        if (!button) return;
        const tab = button.dataset.wuTab;
        if (tab === 'discover') {
          document.getElementById('matches-screen')?.setAttribute('hidden','');
          document.getElementById('chat-screen')?.setAttribute('hidden','');
          document.getElementById('discover-results')?.removeAttribute('hidden');
          document.getElementById('open-discover')?.click();
        } else if (tab === 'matches') {
          document.getElementById('chat-screen')?.setAttribute('hidden','');
          document.getElementById('open-matches')?.click();
        } else {
          document.getElementById('matches-screen')?.setAttribute('hidden','');
          document.getElementById('chat-screen')?.setAttribute('hidden','');
          document.getElementById('back-to-profile')?.click();
        }
        setTimeout(updateActive,120);
      });
    }
    if (!home.dataset.wuMounted) {
      home.dataset.wuMounted = 'true';
      const photoCount = Number((document.getElementById('photo-count')?.textContent || '').match(/\d+/)?.[0] || 0);
      if (photoCount >= 3) setTimeout(() => {
        if (document.querySelector('.member-home') === home && !home.classList.contains('discover-mode')) document.getElementById('open-discover')?.click();
      },350);
    }
    updateActive();
  };
  const observer = new MutationObserver(() => { mount(); updateActive(); });
  observer.observe(document.querySelector('main') || document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
  document.addEventListener('click',event => {
    if (event.target.closest('#open-matches,#back-to-matches,#back-to-discover,#back-to-profile,#open-discover')) setTimeout(updateActive,100);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mount); else mount();
})();
