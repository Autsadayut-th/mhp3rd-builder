(function () {
  const PAGE_SIZE = 25;

  function formatSkillsBadges(skills) {
    const { escapeHtml, formatSigned } = window.DomUtils;
    if (!skills || skills.length === 0) return '-';
    return `<div class="mini-skills">${skills.map((s) => {
      const cls = s.value > 0 ? 'pos' : s.value < 0 ? 'neg' : '';
      return `<span class="skill-chip ${cls}">${escapeHtml(s.name)} ${formatSigned(s.value)}</span>`;
    }).join('')}</div>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('armorTables');
    const typePills = document.getElementById('codexTypePills');
    const rarityPills = document.getElementById('codexRarityPills');
    const countLabel = document.getElementById('codexCountLabel');
    const searchInput = document.getElementById('armorSearchInput');
    const rankFilter = document.getElementById('rankFilter');
    const classFilter = document.getElementById('classFilter');
    const skillsGuideContainer = document.getElementById('skillsGuideContainer');

    if (!container || !typePills) return;

    let currentType = '';
    let currentRarity = '';
    let currentPage = 1;
    let initialized = false;
    let skillsLoaded = false;
    let cachedSkills = [];
    let debounceTimer = null;

    function t(key, vars) {
    return window.I18n ? window.I18n.t(key, vars) : key;
  }

  function renderRarityPills() {
      if (!rarityPills) return;
      const sampleType = currentType || 'head';
      const buttons = [`<button type="button" class="pill-btn${currentRarity === '' ? ' active' : ''}" data-rarity="">${t('armor.allRarities')}</button>`];
      for (let r = 1; r <= 7; r += 1) {
        const iconPath = window.UiIcons ? window.UiIcons.getArmorIconPath(sampleType, r) : null;
        const imgHtml = iconPath ? `<img src="${iconPath}" alt="">` : '';
        const activeClass = String(currentRarity) === String(r) ? ' active' : '';
        buttons.push(`<button type="button" class="pill-btn${activeClass}" data-rarity="${r}">${imgHtml}Rare ${r}</button>`);
      }
      rarityPills.innerHTML = buttons.join('');
    }

    async function loadCodex() {
      const { escapeHtml } = window.DomUtils;
      container.innerHTML = `<div class="status-banner">${escapeHtml(t('common.loading'))}</div>`;

      try {
        const res = await window.ArmorApi.fetchArmors({
          type: currentType,
          rarity: currentRarity,
          rank: rankFilter ? rankFilter.value : '',
          class: classFilter ? classFilter.value : '',
          q: searchInput ? searchInput.value : '',
          page: currentPage,
          limit: PAGE_SIZE
        });

        const items = res.data || [];
        const meta = res.meta || { total: 0, page: 1, totalPages: 1 };
        if (countLabel) {
          countLabel.textContent = t('armor.foundCount', { n: meta.total });
        }

        if (items.length === 0) {
          container.innerHTML = `<div class="status-banner">${escapeHtml(t('common.notFound'))}</div>`;
          return;
        }

        const rowsHtml = items.map((armor) => {
          const slotsHtml = window.UiIcons ? window.UiIcons.renderSlotPips(armor.slots) : armor.slots;
          const iconPath = window.UiIcons ? window.UiIcons.getArmorIconPath(armor.type, armor.rarity) : null;
          return `
            <tr>
              <td>
                <span class="mat-name-wrap">
                  ${iconPath ? `<img src="${escapeHtml(iconPath)}" alt="" class="equip-icon" loading="lazy">` : ''}
                  <strong>${escapeHtml(armor.name)}</strong>
                </span>
              </td>
              <td>${escapeHtml(armor.series)}</td>
              <td><span class="meta-pill">${escapeHtml(armor.type)}</span></td>
              <td>${escapeHtml(armor.rank)}</td>
              <td>${escapeHtml(armor.class)}</td>
              <td>${slotsHtml}</td>
              <td>${formatSkillsBadges(armor.skills)}</td>
              <td>${escapeHtml(armor.note || '-')}</td>
            </tr>
          `;
        }).join('');

        container.innerHTML = `
          <div class="table-card">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>${escapeHtml(t('armor.colName'))}</th>
                    <th>${escapeHtml(t('armor.colSeries'))}</th>
                    <th>${escapeHtml(t('armor.colPart'))}</th>
                    <th>${escapeHtml(t('armor.colRank'))}</th>
                    <th>${escapeHtml(t('armor.colClass'))}</th>
                    <th>${escapeHtml(t('armor.colSlots'))}</th>
                    <th>${escapeHtml(t('armor.colSkills'))}</th>
                    <th>${escapeHtml(t('armor.colNote'))}</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div class="pagination-bar">
              <span style="color:var(--color-text-muted);font-size:0.88rem;">
                ${escapeHtml(t('armor.pageOf', { p: meta.page, tp: meta.totalPages }))}
              </span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-secondary" id="codexPrevBtn" ${meta.page <= 1 ? 'disabled' : ''}>${escapeHtml(t('common.prev'))}</button>
                <button type="button" class="btn btn-secondary" id="codexNextBtn" ${meta.page >= meta.totalPages ? 'disabled' : ''}>${escapeHtml(t('common.next'))}</button>
              </div>
            </div>
          </div>
        `;

        const prevBtn = document.getElementById('codexPrevBtn');
        const nextBtn = document.getElementById('codexNextBtn');
        if (prevBtn) prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage -= 1; loadCodex(); } });
        if (nextBtn) nextBtn.addEventListener('click', () => { if (currentPage < meta.totalPages) { currentPage += 1; loadCodex(); } });
      } catch (err) {
        container.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
      }
    }

    function renderSkillsGuide() {
      if (!skillsGuideContainer) return;
      const { escapeHtml, formatSigned } = window.DomUtils;
      const isEn = window.I18n && window.I18n.getLang() === 'en';
      const kw = (searchInput ? searchInput.value : '').trim().toLowerCase();

      const filtered = cachedSkills.filter((sk) => {
        if (!kw) return true;
        const text = [
          sk.name,
          sk.description,
          sk.descriptionEn,
          ...(sk.bounds || []).map((b) => `${b.activeName} ${b.description} ${b.descriptionEn}`)
        ].join(' ').toLowerCase();
        return text.includes(kw);
      });

      if (filtered.length === 0) {
        skillsGuideContainer.innerHTML = '<div class="status-banner">No matching skills found.</div>';
        return;
      }

      const rowsHtml = filtered.map((sk) => {
        const boundsHtml = (sk.bounds && sk.bounds.length)
          ? sk.bounds.map((b) => {
              const desc = isEn ? (b.descriptionEn || b.description) : (b.description || b.descriptionEn);
              return `
              <div class="active-skill-row" style="margin-bottom:4px;">
                <div>
                  <span class="skill-chip ${b.points > 0 ? 'pos' : 'neg'}">
                    ${formatSigned(b.points)} → <strong>${escapeHtml(b.activeName)}</strong>
                  </span>
                </div>
                ${desc ? `<div class="active-skill-desc">${escapeHtml(desc)}</div>` : ''}
              </div>`;
            }).join('')
          : `<div class="active-skill-desc">${escapeHtml((isEn ? sk.descriptionEn : sk.description) || '-')}</div>`;

        return `
          <tr>
            <td><strong>${escapeHtml(sk.name)}</strong></td>
            <td>${boundsHtml}</td>
          </tr>
        `;
      }).join('');

      skillsGuideContainer.innerHTML = `
        <div class="table-card">
          <div class="table-wrap">
            <table>
              <thead><tr><th style="width:190px;">${escapeHtml(t('skills.colTree'))}</th><th>${escapeHtml(t('skills.colEffect'))}</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    async function loadSkillsGuide() {
      if (!skillsGuideContainer) return;
      const { escapeHtml } = window.DomUtils;
      if (!skillsLoaded) {
        skillsGuideContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.loading'))}</div>`;
        try {
          const res = await window.ArmorApi.fetchSkills();
          cachedSkills = res.data || [];
          skillsLoaded = true;
        } catch (err) {
          skillsGuideContainer.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
          return;
        }
      }
      renderSkillsGuide();
    }

    renderRarityPills();

    typePills.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-type]');
      if (!btn) return;
      typePills.querySelectorAll('.pill-btn').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      currentType = btn.getAttribute('data-type') || '';
      currentPage = 1;
      renderRarityPills();
      loadCodex();
    });

    if (rarityPills) {
      rarityPills.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-rarity]');
        if (!btn) return;
        currentRarity = btn.getAttribute('data-rarity') || '';
        currentPage = 1;
        renderRarityPills();
        loadCodex();
      });
    }

    function onFilterChanged() {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (initialized) {
          currentPage = 1;
          loadCodex();
        }
        if (skillsLoaded) {
          renderSkillsGuide();
        }
      }, 180);
    }

    if (searchInput) searchInput.addEventListener('input', onFilterChanged);
    if (rankFilter) rankFilter.addEventListener('change', onFilterChanged);
    if (classFilter) classFilter.addEventListener('change', onFilterChanged);

    document.addEventListener('mh3rd:codex-open', () => {
      initialized = true;
      loadCodex();
    });

    document.addEventListener('mh3rd:skills-open', () => {
      loadSkillsGuide();
    });

    document.addEventListener('mh3rd:lang-change', () => {
      renderRarityPills();
      if (initialized) loadCodex();
      if (skillsLoaded) renderSkillsGuide();
    });

    document.addEventListener('mh3rd:filters-reset', () => {
      currentType = '';
      currentRarity = '';
      typePills.querySelectorAll('.pill-btn').forEach((el, i) => el.classList.toggle('active', i === 0));
      renderRarityPills();
      if (initialized) {
        currentPage = 1;
        loadCodex();
      }
      if (skillsLoaded) renderSkillsGuide();
    });

    if (new URLSearchParams(window.location.search).get('view') === 'codex') {
      initialized = true;
      loadCodex();
    } else if (new URLSearchParams(window.location.search).get('view') === 'skills') {
      loadSkillsGuide();
    }
  });
})();
