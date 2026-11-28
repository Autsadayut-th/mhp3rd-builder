(function () {
  function t(key, vars) {
    return window.I18n ? window.I18n.t(key, vars) : key;
  }

  function renderDropItems(drops) {
    const { escapeHtml } = window.DomUtils;
    if (!drops || drops.length === 0) return '<span style="color:var(--color-text-muted);">-</span>';
    return `<div class="drop-list">${drops.map((d) => `
      <div class="drop-row">
        <span class="mat-name-wrap">
          ${d.iconPath ? `<img src="${escapeHtml(d.iconPath)}" alt="" class="mini-item-icon" loading="lazy">` : ''}
          <span>${escapeHtml(d.itemName)}${d.count > 1 ? ` x${d.count}` : ''}</span>
        </span>
        <strong style="color:var(--color-accent);">${d.chance}%</strong>
      </div>
    `).join('')}</div>`;
  }

  function renderMonsterDetail(m, panel) {
    const { escapeHtml } = window.DomUtils;
    if (!m) return;

    const iconHtml = m.iconPath
      ? `<img src="${escapeHtml(m.iconPath)}" alt="${escapeHtml(m.name)}" style="width:52px;height:52px;object-fit:contain;">`
      : '';

    const carvesHtml = (m.carves || []).length
      ? `<h3 class="detail-section-title">Carves / Break / Capture</h3>
         <div class="table-card" style="margin-bottom:14px;"><div class="table-wrap"><table>
           <thead><tr><th>${escapeHtml(t('monster.colLocation'))}</th><th>Low Rank</th><th>High Rank</th></tr></thead>
           <tbody>
             ${m.carves.map((c) => `
               <tr>
                 <td><strong>${escapeHtml(c.location)}</strong></td>
                 <td>${renderDropItems(c.low)}</td>
                 <td>${renderDropItems(c.high)}</td>
               </tr>
             `).join('')}
           </tbody>
         </table></div></div>`
      : '';

    const shiniesHtml = (m.shinies || []).length
      ? `<h3 class="detail-section-title">Shiny Drops</h3>
         <div class="table-card"><div class="table-wrap"><table>
           <thead><tr><th>${escapeHtml(t('monster.colCondition'))}</th><th>Low Rank</th><th>High Rank</th></tr></thead>
           <tbody>
             ${m.shinies.map((s) => `
               <tr>
                 <td><strong>${escapeHtml(s.action)}</strong></td>
                 <td>${renderDropItems(s.low)}</td>
                 <td>${renderDropItems(s.high)}</td>
               </tr>
             `).join('')}
           </tbody>
         </table></div></div>`
      : '';

    panel.innerHTML = `
      <div class="summary-header">
        <div class="mat-name-wrap" style="gap:12px;">
          ${iconHtml}
          <div>
            <h2>${escapeHtml(m.name)}</h2>
            <span class="meta-pill">${escapeHtml(m.category)} Monster</span>
          </div>
        </div>
      </div>
      ${carvesHtml}
      ${shiniesHtml}
    `;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const pills = document.getElementById('monsterCategoryPills');
    const countLabel = document.getElementById('monsterCountLabel');
    const searchInput = document.getElementById('monsterSearchInput');
    const resetBtn = document.getElementById('monsterResetBtn');
    const gridContainer = document.getElementById('monsterGridContainer');
    const detailPanel = document.getElementById('monsterDetailPanel');
    const searchSlot = document.getElementById('monsterSearchIconSlot');

    if (searchSlot && window.UiIcons) {
      searchSlot.outerHTML = window.UiIcons.getIcon('search');
    }

    let currentCategory = '';
    let debounceTimer = null;

    async function loadMonsters() {
      const { escapeHtml } = window.DomUtils;
      gridContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.loading'))}</div>`;

      try {
        const res = await window.MonsterApi.fetchMonsters({
          category: currentCategory,
          q: searchInput.value,
          limit: 100
        });
        const items = res.data || [];
        countLabel.textContent = t('monster.foundCount', { n: items.length });

        if (items.length === 0) {
          gridContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.notFound'))}</div>`;
          return;
        }

        const cardsHtml = items.map((m) => `
          <button type="button" class="monster-card-btn" data-monster-id="${m.id}">
            ${m.iconPath ? `<img src="${escapeHtml(m.iconPath)}" alt="${escapeHtml(m.name)}" loading="lazy">` : ''}
            <span class="monster-card-name">${escapeHtml(m.name)}</span>
            <span class="meta-pill">${escapeHtml(m.category)}</span>
          </button>
        `).join('');

        gridContainer.innerHTML = `<div class="monster-cards-grid">${cardsHtml}</div>`;

        const byId = new Map(items.map((m) => [String(m.id), m]));
        const cards = gridContainer.querySelectorAll('button[data-monster-id]');
        cards.forEach((btn) => {
          btn.addEventListener('click', () => {
            cards.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            renderMonsterDetail(byId.get(btn.getAttribute('data-monster-id')), detailPanel);
          });
        });

        if (cards.length > 0) {
          cards[0].classList.add('active');
          renderMonsterDetail(items[0], detailPanel);
        }
      } catch (err) {
        gridContainer.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
      }
    }

    pills.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-category]');
      if (!btn) return;
      pills.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-category') || '';
      loadMonsters();
    });

    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(loadMonsters, 180);
    });

    resetBtn.addEventListener('click', () => {
      currentCategory = '';
      searchInput.value = '';
      pills.querySelectorAll('.pill-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
      loadMonsters();
    });

    const urlQ = new URLSearchParams(window.location.search).get('q');
    if (urlQ) searchInput.value = urlQ;

    await loadMonsters();
    document.addEventListener('mh3rd:lang-change', loadMonsters);
  });
})();
