(function () {
  const PAGE_SIZE = 30;

  function t(key, vars) {
    return window.I18n ? window.I18n.t(key, vars) : key;
  }

  function renderItemDetail(item, panel) {
    const { escapeHtml } = window.DomUtils;
    if (!item) return;

    const uses = item.uses || {};
    const armorUses = Array.isArray(uses.armors) ? uses.armors.length : 0;
    const weaponUses = Array.isArray(uses.weapons) ? uses.weapons.length : 0;
    const decUses = Array.isArray(uses.decorations) ? uses.decorations.length : 0;

    panel.innerHTML = `
      <div class="summary-header">
        <div class="mat-name-wrap" style="gap:10px;">
          ${item.iconPath ? `<img src="${escapeHtml(item.iconPath)}" alt="" style="width:32px;height:32px;object-fit:contain;">` : ''}
          <h2>${escapeHtml(item.name)}</h2>
        </div>
        <span class="meta-pill">Rarity ${item.rarity}</span>
      </div>
      <div class="summary-metrics">
        <div class="metric-box"><span>${escapeHtml(t('item.gameId'))}</span><strong>#${item.id}</strong></div>
        <div class="metric-box"><span>${escapeHtml(t('item.sellPrice'))}</span><strong>${item.value.toLocaleString()}z</strong></div>
      </div>
      <h3 class="detail-section-title">${escapeHtml(t('item.usesTitle'))}</h3>
      <ul class="detail-list">
        <li><span>Armors</span><strong>${armorUses}</strong></li>
        <li><span>Weapons</span><strong>${weaponUses}</strong></li>
        <li><span>Decorations</span><strong>${decUses}</strong></li>
      </ul>
      <div style="margin-top:14px;">
        <a href="monster.html?q=${encodeURIComponent(item.name)}" class="btn btn-secondary" style="width:100%;">
          ${escapeHtml(t('item.findMonsterBtn'))}
        </a>
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const searchInput = document.getElementById('itemSearchInput');
    const rarityFilter = document.getElementById('itemRarityFilter');
    const resetBtn = document.getElementById('itemResetBtn');
    const countLabel = document.getElementById('itemCountLabel');
    const listContainer = document.getElementById('itemListContainer');
    const detailPanel = document.getElementById('itemDetailPanel');
    const searchSlot = document.getElementById('itemSearchIconSlot');

    if (searchSlot && window.UiIcons) {
      searchSlot.outerHTML = window.UiIcons.getIcon('search');
    }

    let currentPage = 1;
    let debounceTimer = null;

    async function loadItems() {
      const { escapeHtml } = window.DomUtils;
      listContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.loading'))}</div>`;

      try {
        const res = await window.ItemApi.fetchItems({
          rarity: rarityFilter.value,
          q: searchInput.value,
          page: currentPage,
          limit: PAGE_SIZE
        });
        const items = res.data || [];
        const meta = res.meta || { total: 0, page: 1, totalPages: 1 };
        countLabel.textContent = t('armor.foundCount', { n: meta.total.toLocaleString() });

        if (items.length === 0) {
          listContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.notFound'))}</div>`;
          return;
        }

        const rowsHtml = items.map((it) => `
          <tr data-item-id="${it.id}" style="cursor:pointer;">
            <td>
              <span class="mat-name-wrap">
                ${it.iconPath ? `<img src="${escapeHtml(it.iconPath)}" alt="" class="mini-item-icon" loading="lazy">` : ''}
                <strong>${escapeHtml(it.name)}</strong>
              </span>
            </td>
            <td><span class="meta-pill">Rarity ${it.rarity}</span></td>
            <td>${it.value.toLocaleString()}z</td>
          </tr>
        `).join('');

        listContainer.innerHTML = `
          <div class="table-card">
            <div class="table-wrap">
              <table>
                <thead><tr><th>${escapeHtml(t('item.colItem'))}</th><th>Rarity</th><th>${escapeHtml(t('item.colPrice'))}</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div class="pagination-bar">
              <span style="color:var(--color-text-muted);font-size:0.88rem;">${escapeHtml(t('armor.pageOf', { p: meta.page, tp: meta.totalPages }))}</span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-secondary" id="itemPrevBtn" ${meta.page <= 1 ? 'disabled' : ''}>${escapeHtml(t('common.prev'))}</button>
                <button type="button" class="btn btn-secondary" id="itemNextBtn" ${meta.page >= meta.totalPages ? 'disabled' : ''}>${escapeHtml(t('common.next'))}</button>
              </div>
            </div>
          </div>
        `;

        const byId = new Map(items.map((it) => [String(it.id), it]));
        const rows = listContainer.querySelectorAll('tr[data-item-id]');
        rows.forEach((row) => {
          row.addEventListener('click', () => {
            rows.forEach((r) => r.classList.remove('active-row'));
            row.classList.add('active-row');
            renderItemDetail(byId.get(row.getAttribute('data-item-id')), detailPanel);
          });
        });

        if (rows.length > 0) {
          rows[0].classList.add('active-row');
          renderItemDetail(items[0], detailPanel);
        }

        const prevBtn = document.getElementById('itemPrevBtn');
        const nextBtn = document.getElementById('itemNextBtn');
        if (prevBtn) prevBtn.addEventListener('click', () => { currentPage -= 1; loadItems(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { currentPage += 1; loadItems(); });
      } catch (err) {
        listContainer.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
      }
    }

    try {
      const metaRes = await window.ItemApi.fetchItemMeta();
      (metaRes.data?.rarities || []).forEach((r) => {
        const opt = document.createElement('option');
        opt.value = String(r);
        opt.textContent = `Rarity ${r}`;
        rarityFilter.appendChild(opt);
      });

      searchInput.addEventListener('input', () => {
        currentPage = 1;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(loadItems, 180);
      });
      rarityFilter.addEventListener('change', () => {
        currentPage = 1;
        loadItems();
      });
      resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        rarityFilter.value = '';
        currentPage = 1;
        loadItems();
      });

      await loadItems();
      document.addEventListener('mh3rd:lang-change', loadItems);
    } catch (err) {
      const { escapeHtml } = window.DomUtils;
      listContainer.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
    }
  });
})();
