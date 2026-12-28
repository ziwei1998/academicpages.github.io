(() => {
  // Only measure the public site, never a local preview or a fork.
  if (location.origin !== 'https://wei-zi.com') return;

  const id = document.currentScript.dataset.measurementId;
  const key = 'wz-analytics';
  const disabled = 'ga-disable-' + id;
  const notice = document.getElementById('analytics-notice');
  const privacy = document.getElementById('privacy');
  const status = document.getElementById('analytics-status');
  const settings = document.getElementById('analytics-settings');

  // Site policy, not a legal lookup. Leave unlisted countries silent and off.
  const automatic = new Set(['US', 'AU']);
  const askFirst = new Set([
    'CN', 'GB', 'CH',
    // European Economic Area
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
    'DE', 'GR', 'HU', 'IS', 'IE', 'IT', 'LV', 'LI', 'LT', 'LU',
    'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'
  ]);

  const controller = new AbortController();
  let active = false;

  async function countryCode() {
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      // Only request the country code. Never store it or pass it to GA.
      const response = await fetch('https://get.geojs.io/v1/ip/country', {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer',
        cache: 'no-store', redirect: 'error'
      });
      if (!response.ok) return null;
      const code = (await response.text()).trim();
      return /^[A-Z]{2}$/.test(code) ? code : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function start() {
    if (window[disabled]) delete window[disabled];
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
      if (window[disabled]) return;
      const link = event.target.closest('.paper a[href]');
      if (!link || !['arxiv.org', 'doi.org'].includes(link.hostname)) return;
      const title = link.closest('.paper').querySelector('h4')?.textContent.trim();
      if (title) gtag('event', 'select_content', {
        content_type: 'publication',
        content_id: title.slice(0, 100)
      });
    });
  }

  function clearCookies() {
    for (const name of ['_ga', '_ga_' + id.slice(2)]) {
      document.cookie = name + '=; Max-Age=0; Path=/; Secure';
      document.cookie = name + '=; Max-Age=0; Path=/; Domain=wei-zi.com; Secure';
    }
  }

  function applyChoice(choice) {
    // An explicit decision always wins over a pending or late country response.
    controller.abort();
    notice.hidden = true;
    if (choice === 'allow') {
      start();
      status.textContent = 'Analytics is on by your choice.';
    } else {
      window[disabled] = true;
      clearCookies();
      status.textContent = 'Analytics is off by your choice.';
      // Reload only when the next page can honor this choice.
      if (active && readChoice() === 'decline') location.reload();
    }
  }

  function readChoice() {
    try { return localStorage.getItem(key); } catch { return 'unavailable'; }
  }

  if (window[disabled] || navigator.globalPrivacyControl || navigator.doNotTrack === '1') {
    status.textContent = 'Analytics is off because of your browser’s privacy settings.';
    clearCookies();
    return;
  }

  settings.hidden = false;
  for (const button of document.querySelectorAll('[data-analytics]')) {
    button.addEventListener('click', () => {
      const choice = button.dataset.analytics;
      try { localStorage.setItem(key, choice); } catch { /* Apply it to this page only. */ }
      applyChoice(choice);
      if (readChoice() !== choice) status.textContent += ' This browser could not save your choice.';
    });
  }
  document.getElementById('analytics-details').addEventListener('click', () => {
    privacy.open = true;
    privacy.querySelector('summary').focus();
    privacy.scrollIntoView({ block: 'center' });
  });
  privacy.addEventListener('toggle', () => {
    if (privacy.open) notice.hidden = true;
  });

  // Honor a change in another tab, including when this page was in the back/forward cache.
  window.addEventListener('storage', event => {
    if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
      applyChoice(readChoice());
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && readChoice() === 'decline') applyChoice('decline');
  });

  const saved = readChoice();
  if (saved === 'allow' || saved === 'decline') {
    applyChoice(saved);
  } else if (saved === null) {
    countryCode().then(code => {
      if (controller.signal.aborted) return;
      if (automatic.has(code)) {
        start();
        status.textContent = 'Analytics is on by default. You can turn it off here.';
      } else if (askFirst.has(code) && !privacy.open) {
        notice.hidden = false;
      }
    });
  }
})();
