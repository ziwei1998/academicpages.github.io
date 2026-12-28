(() => {
  // Only measure the public site, never a local preview or a fork.
  if (location.origin !== 'https://wei-zi.com') return;

  const id = document.currentScript.dataset.measurementId;
  const key = 'wz-analytics';
  const notice = document.getElementById('analytics-notice');
  const privacy = document.getElementById('privacy');
  const details = document.getElementById('analytics-details');
  const info = document.getElementById('analytics-info');
  let active = false;

  function start() {
    if (active) return;
    active = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false });
    gtag('js', new Date());

    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.appendChild(tag);

    // Enhanced measurement records outbound URLs. Group alternate links by paper here.
    document.getElementById('publications').addEventListener('click', event => {
      const link = event.target.closest('.paper a[href]');
      if (!link || !['arxiv.org', 'doi.org'].includes(link.hostname)) return;
      const title = link.closest('.paper').querySelector('h4')?.textContent.trim();
      if (title) gtag('event', 'select_content', {
        content_type: 'publication',
        content_id: title.slice(0, 100)
      });
    });
  }

  function setDetails(show) {
    info.hidden = !show;
    details.setAttribute('aria-expanded', String(show));
  }

  function choose(choice) {
    try { localStorage.setItem(key, choice); } catch { /* Use this page only. */ }
    notice.hidden = true;
    if (choice === 'allow') {
      start();
    } else if (active) {
      // Stop existing listeners and clear the cookies for this stream on withdrawal.
      window['ga-disable-' + id] = true;
      for (const name of ['_ga', '_ga_' + id.slice(2)]) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure';
        document.cookie = name + '=; Max-Age=0; Path=/; Domain=wei-zi.com; Secure';
      }
      location.reload();
    }
  }

  privacy.hidden = false;
  privacy.addEventListener('click', () => {
    notice.hidden = false;
    setDetails(true);
    details.focus({ preventScroll: true });
  });
  details.addEventListener('click', () => setDetails(info.hidden));
  document.getElementById('analytics-allow').addEventListener('click', () => choose('allow'));
  document.getElementById('analytics-decline').addEventListener('click', () => choose('decline'));

  let saved;
  try { saved = localStorage.getItem(key); } catch { /* No stored preference. */ }
  if (saved === 'allow') start();
  else if (saved !== 'decline') notice.hidden = false;
})();
