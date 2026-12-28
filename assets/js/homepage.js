(() => {
  const root = document.documentElement;
  const header = document.querySelector('header');
  const menu = document.getElementById('menu');
  const theme = document.getElementById('theme');
  const links = Array.from(document.querySelectorAll('#site-nav a'));
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));

  theme.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    theme.setAttribute('aria-label', theme.title);
  });

  function setMenu(open) {
    header.classList.toggle('show-menu', open);
    menu.setAttribute('aria-expanded', String(open));
  }

  menu.addEventListener('click', () => setMenu(!header.classList.contains('show-menu')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && !theme.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('show-menu')) {
      setMenu(false);
      menu.focus();
    }
  });

  let current = -1;
  function updateNavigation() {
    let active = 0;
    const threshold = header.offsetHeight + 55;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) active = index;
    });

    // The last section may be too short to reach the sticky header.
    if (window.scrollY > 50 && window.innerHeight + window.scrollY >= root.scrollHeight - 3) {
      active = sections.length - 1;
    }
    if (active === current) return;
    if (current !== -1) links[current].removeAttribute('aria-current');
    links[active].setAttribute('aria-current', 'location');
    current = active;
  }

  document.body.classList.add('js');
  window.addEventListener('scroll', updateNavigation, { passive: true });
  window.addEventListener('resize', updateNavigation);
  updateNavigation();
})();
