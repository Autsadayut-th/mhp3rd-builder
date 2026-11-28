(function () {
  const NAV_ITEMS = [
    { key: 'home', i18n: 'nav.home', label: 'หน้าแรก', href: 'index.html' },
    { key: 'armor', i18n: 'nav.armor', label: 'ชุดเกราะ', href: 'armor.html' },
    { key: 'weapon', i18n: 'nav.weapon', label: 'อาวุธ', href: 'weapon.html' },
    { key: 'charm', i18n: 'nav.charm', label: 'เครื่องราง', href: 'charm.html' },
    { key: 'monster', i18n: 'nav.monster', label: 'มอนสเตอร์', href: 'monster.html' },
    { key: 'item', i18n: 'nav.item', label: 'ไอเทม', href: 'item.html' }
  ];

  const MENU_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

  function translate(key, fallback) {
    return window.I18n ? window.I18n.t(key) : fallback;
  }

  function renderNavbarAndFooter() {
    const host = document.getElementById('appHeader');
    const lang = window.I18n ? window.I18n.getLang() : 'th';

    if (host) {
      const activePage = host.getAttribute('data-page') || '';
      const emblem = window.UiIcons ? window.UiIcons.getIcon('crest', 'brand-emblem') : '';

      const linksHtml = NAV_ITEMS.map((item) => {
        const isActive = item.key === activePage;
        const activeAttr = isActive ? ' class="active" aria-current="page"' : '';
        return `<li><a href="${item.href}"${activeAttr}>${translate(item.i18n, item.label)}</a></li>`;
      }).join('');

      host.innerHTML = `
        <header class="main-header">
          <div class="header-content">
            <div class="header-top-row">
              <a href="index.html" class="brand-link">
                ${emblem}
                <span class="brand-text">
                  <span class="logo">MH3rd Compendium</span>
                  <span class="brand-sub">${translate('brand.sub', 'Yukumo Guild Atelier')}</span>
                </span>
              </a>
              <div style="display:flex;align-items:center;gap:8px;">
                <button type="button" class="lang-toggle-btn mobile-only-lang" id="langToggleMobile" aria-label="Switch Language">
                  ${lang === 'en' ? 'EN' : 'TH'}
                </button>
                <button type="button" class="nav-toggle-btn" id="navToggleBtn" aria-expanded="false" aria-controls="primaryNav" aria-label="Toggle Menu">
                  ${MENU_SVG}
                </button>
              </div>
            </div>
            <nav id="primaryNav" class="primary-nav" aria-label="Main Navigation">
              <ul class="nav-menu">
                ${linksHtml}
                <li class="desktop-only-lang">
                  <button type="button" class="lang-toggle-btn" id="langToggleDesktop" aria-label="Switch Language">
                    <span class="${lang === 'th' ? 'lang-active' : ''}">TH</span>
                    <span style="opacity:0.4;">|</span>
                    <span class="${lang === 'en' ? 'lang-active' : ''}">EN</span>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </header>
      `;

      const toggleBtn = document.getElementById('navToggleBtn');
      const navEl = document.getElementById('primaryNav');
      if (toggleBtn && navEl) {
        toggleBtn.addEventListener('click', () => {
          const isOpen = navEl.classList.toggle('open');
          toggleBtn.setAttribute('aria-expanded', String(isOpen));
        });
      }

      const handleLangSwitch = () => {
        if (!window.I18n) return;
        const next = window.I18n.getLang() === 'th' ? 'en' : 'th';
        window.I18n.setLang(next);
      };

      const dBtn = document.getElementById('langToggleDesktop');
      const mBtn = document.getElementById('langToggleMobile');
      if (dBtn) dBtn.addEventListener('click', handleLangSwitch);
      if (mBtn) mBtn.addEventListener('click', handleLangSwitch);
    }

    let footer = document.getElementById('appFooter');
    if (!footer) {
      footer = document.createElement('footer');
      footer.id = 'appFooter';
      footer.className = 'site-footer';
      document.body.appendChild(footer);
    }
    footer.innerHTML = `
      <div class="footer-inner">
        <span>${translate('footer.left', 'Monster Hunter Portable 3rd • Yukumo Guild Atelier')}</span>
        <span>${translate('footer.right', '952 ชุดเกราะ • 987 อาวุธ • 60 มอนสเตอร์ • 164 เพชร • 813 ไอเทม • 129,600 เครื่องราง')}</span>
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', renderNavbarAndFooter);
  document.addEventListener('mh3rd:lang-change', renderNavbarAndFooter);
})();
