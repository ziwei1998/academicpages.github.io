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

  // Regional defaults are estimates. Never persist a guess as a visitor's choice.
  const autoZones = {
    US: new Set([
      'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
      'America/Phoenix', 'America/Detroit', 'America/Boise', 'America/Anchorage',
      'America/Indianapolis', 'America/Louisville', 'Pacific/Honolulu'
    ]),
    AU: new Set([
      'Australia/Adelaide', 'Australia/Brisbane', 'Australia/Darwin', 'Australia/Hobart',
      'Australia/Melbourne', 'Australia/Perth', 'Australia/Sydney'
    ])
  };
  const edges = {
    US: new Set('ATL BOS BWI CLT DAL DEN DFW DTW EWR HNL IAD IAH LAS LAX LGA MIA MSP ORD PDX PHL PHX SEA SFO SJC STL'.split(' ')),
    AU: new Set(['ADL', 'BNE', 'MEL', 'PER', 'SYD'])
  };

  let decided = false;
  let pending;

  async function canStartByDefault() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const region = new Intl.Locale(navigator.language).region;
    if (!autoZones[region]?.has(zone)) return false;

    // Check this site's own serving node. Do not send a visitor to a geolocation service.
    pending = new AbortController();
    const timer = setTimeout(() => pending.abort(), 3000);
    try {
      const response = await fetch('/favicon.svg', {
        method: 'HEAD', mode: 'same-origin', credentials: 'omit', redirect: 'error',
        cache: 'no-store', referrerPolicy: 'no-referrer', signal: pending.signal
      });
      if (!response.ok || pending.signal.aborted) return false;
      const node = response.headers.get('X-Served-By') || '';
      const match = /^cache-[a-z0-9-]+-([A-Z]{3})$/.exec(node.trim());
      return Boolean(match && edges[region].has(match[1]));
    } finally {
      clearTimeout(timer);
    }
  }

  async function regionalDefault() {
    // Fail closed: a timeout, error, mismatch or unknown region always requires opt-in.
    const automatic = await canStartByDefault().catch(() => false);
    if (decided) return;
    const choice = readChoice();
    if (choice === 'allow' || choice === 'decline') {
      applyChoice(choice);
    } else if (automatic && choice === null && !privacy.open) {
      start();
      status.textContent = 'Analytics is on by default. You can turn it off here.';
    } else {
      notice.hidden = privacy.open;
    }
  }

  let active = false;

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
    decided = true;
    pending?.abort();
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
    regionalDefault();
  } else {
    notice.hidden = false;
  }
})();
