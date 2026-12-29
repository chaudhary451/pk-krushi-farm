(() => {
  const id = 'G-YHVYVX5SHX';
  const key = 'farm.analytics.v1';
  const banner = document.getElementById('visit-choice');
  const settings = document.getElementById('privacy-settings');
  let started = false;
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  function start() {
    if (started || location.hostname !== 'pkfarmhouse.netlify.app') return;
    window['ga-disable-' + id] = false;
    started = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_expires: 15552000
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function stop() {
    window['ga-disable-' + id] = true;
    for (const name of ['_ga', '_ga_' + id.slice(2)]) {
      document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    }
    if (started) location.reload();
  }
  function choose(value) {
    try { localStorage.setItem(key, value); } catch {}
    banner.hidden = true;
    if (value === 'allow') start();
    else stop();
  }
  settings.hidden = false;
  settings.onclick = () => {
    banner.hidden = !banner.hidden;
    if (!banner.hidden) document.getElementById('decline-stats').focus();
  };
  document.getElementById('allow-stats').onclick = () => choose('allow');
  document.getElementById('decline-stats').onclick = () => choose('decline');
  window.addEventListener('storage', e => {
    if (e.key === key && e.newValue !== 'allow' && started) stop();
  });
  if (choice === 'allow') start();
  else if (choice !== 'decline') banner.hidden = false;
})();
