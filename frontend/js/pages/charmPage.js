(function () {
  const PAGE_SIZE = 30;
  const CHARM_STORAGE_KEY = 'mh3rd_selected_charm';

  function t(key, vars) {
    return window.I18n ? window.I18n.t(key, vars) : key;
  }

  function getRewardIconPath(rewardText) {
    const clean = String(rewardText || 'Empty').replace(/\s*x\d+$/i, '').trim() || 'Empty';
    return `assets/rewards/${encodeURIComponent(clean)}.png`;
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const tabSearch = document.getElementById('tabCharmSearch');
    const tabKelbi = document.getElementById('tabKelbiFinder');
    const searchView = document.getElementById('charmSearchView');
    const kelbiView = document.getElementById('kelbiFinderView');

    const skill1Filter = document.getElementById('charmSkill1Filter');
    const minPointsFilter = document.getElementById('charmMinPointsFilter');
    const skill2Filter = document.getElementById('charmSkill2Filter');
    const slotFilter = document.getElementById('charmSlotFilter');
    const rarityFilter = document.getElementById('charmRarityFilter');
    const tableFilter = document.getElementById('charmTableFilter');
    const resetBtn = document.getElementById('charmResetBtn');
    const countLabel = document.getElementById('charmCountLabel');
    const container = document.getElementById('charmListContainer');

    const kelbiSlotsGrid = document.getElementById('kelbiSlotsGrid');
    const kelbiResultsContainer = document.getElementById('kelbiResultsContainer');
    const kelbiResetBtn = document.getElementById('kelbiResetBtn');

    let currentPage = 1;
    let kelbiInitialized = false;

    function switchTab(mode) {
      const isKelbi = mode === 'kelbi';
      searchView.style.display = isKelbi ? 'none' : 'block';
      kelbiView.style.display = isKelbi ? 'block' : 'none';
      tabSearch.classList.toggle('active', !isKelbi);
      tabKelbi.classList.toggle('active', isKelbi);
      tabSearch.setAttribute('aria-selected', String(!isKelbi));
      tabKelbi.setAttribute('aria-selected', String(isKelbi));
      if (isKelbi && !kelbiInitialized) {
        kelbiInitialized = true;
        initKelbiFinder();
      }
    }

    tabSearch.addEventListener('click', () => switchTab('search'));
    tabKelbi.addEventListener('click', () => switchTab('kelbi'));

    async function loadCharms() {
      const { escapeHtml, formatSigned } = window.DomUtils;
      container.innerHTML = `<div class="status-banner">${escapeHtml(t('common.loading'))}</div>`;

      try {
        const res = await window.CharmApi.fetchCharms({
          skill: skill1Filter.value,
          minPoints: minPointsFilter.value,
          skill2: skill2Filter.value,
          slots: slotFilter.value,
          rarity: rarityFilter.value,
          table: tableFilter.value,
          page: currentPage,
          limit: PAGE_SIZE
        });

        const items = res.data || [];
        const meta = res.meta || { total: 0, page: 1, totalPages: 1 };
        countLabel.textContent = t('armor.foundCount', { n: meta.total.toLocaleString() });

        if (items.length === 0) {
          container.innerHTML = `<div class="status-banner">${escapeHtml(t('common.notFound'))}</div>`;
          return;
        }

        const rowsHtml = items.map((charm) => {
          const slotsHtml = window.UiIcons ? window.UiIcons.renderSlotPips(charm.slots) : charm.slots;
          const skillsHtml = (charm.skills || []).map((s) => {
            const cls = s.value > 0 ? 'pos' : s.value < 0 ? 'neg' : '';
            return `<span class="skill-chip ${cls}">${escapeHtml(s.name)} ${formatSigned(s.value)}</span>`;
          }).join('');
          const imgPath = `assets/talismans/${encodeURIComponent(charm.name)}.png`;

          return `
            <tr>
              <td>
                <div class="talisman-cell">
                  <img class="talisman-icon" src="${imgPath}" alt="${escapeHtml(charm.name)}" loading="lazy">
                  <strong>${escapeHtml(charm.name)}</strong>
                </div>
              </td>
              <td><div class="mini-skills">${skillsHtml || '-'}</div></td>
              <td>${slotsHtml}</td>
              <td><span class="meta-pill">Table ${charm.table}</span></td>
              <td>
                <button type="button" class="btn btn-secondary" data-equip-charm="${charm.id}" style="min-height:36px;padding:0 12px;font-size:0.86rem;">
                  ${escapeHtml(t('charm.equipBtn'))}
                </button>
              </td>
            </tr>
          `;
        }).join('');

        container.innerHTML = `
          <div class="table-card">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Talisman</th>
                    <th>${escapeHtml(t('charm.colSkills'))}</th>
                    <th>${escapeHtml(t('charm.colSlots'))}</th>
                    <th>Table</th>
                    <th>${escapeHtml(t('charm.colAction'))}</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div class="pagination-bar">
              <span style="color:var(--color-text-muted);font-size:0.88rem;">
                ${escapeHtml(t('armor.pageOf', { p: meta.page.toLocaleString(), tp: meta.totalPages.toLocaleString() }))}
              </span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-secondary" id="charmPrevBtn" ${meta.page <= 1 ? 'disabled' : ''}>${escapeHtml(t('common.prev'))}</button>
                <button type="button" class="btn btn-secondary" id="charmNextBtn" ${meta.page >= meta.totalPages ? 'disabled' : ''}>${escapeHtml(t('common.next'))}</button>
              </div>
            </div>
          </div>
        `;

        const byId = new Map(items.map((c) => [String(c.id), c]));
        container.querySelectorAll('button[data-equip-charm]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const charm = byId.get(btn.getAttribute('data-equip-charm'));
            if (!charm) return;
            localStorage.setItem(CHARM_STORAGE_KEY, JSON.stringify(charm));
            window.location.href = 'armor.html';
          });
        });

        const prevBtn = document.getElementById('charmPrevBtn');
        const nextBtn = document.getElementById('charmNextBtn');
        if (prevBtn) prevBtn.addEventListener('click', () => { currentPage -= 1; loadCharms(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { currentPage += 1; loadCharms(); });
      } catch (err) {
        container.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
      }
    }

    async function initKelbiFinder() {
      const { escapeHtml } = window.DomUtils;
      kelbiResultsContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.loading'))}</div>`;

      const slotSelects = [];

      async function queryKelbi() {
        const params = {};
        slotSelects.forEach((sel, idx) => {
          if (sel.value && sel.value !== 'Any') params[`r${idx + 1}`] = sel.value;
        });

        const res = await window.CharmApi.fetchKelbiRewards(params);
        const { items, tables } = res.data;

        const tableButtonsHtml = tables.map((tbl) =>
          `<button type="button" class="upgrade-chip-btn" data-use-table="${tbl}">${escapeHtml(t('charm.kelbiUseTable', { t: tbl }))}</button>`
        ).join('');

        const rowsHtml = items.map((row) => `
          <tr>
            <td><strong>Table ${row.table}</strong></td>
            <td>${row.seconds}s</td>
            <td>
              <div class="mini-skills">
                ${row.rewards.map((r) => `
                  <span class="skill-chip">
                    <img class="kelbi-reward-icon" src="${getRewardIconPath(r)}" alt="${escapeHtml(r)}" style="width:16px;height:16px;">
                    ${escapeHtml(r)}
                  </span>
                `).join('')}
              </div>
            </td>
          </tr>
        `).join('');

        kelbiResultsContainer.innerHTML = `
          <div class="summary-panel" style="position:static;margin-bottom:16px;">
            <div class="summary-header">
              <h2>${escapeHtml(t('charm.kelbiMatched'))} ${tables.length ? tables.map((tbl) => `Table ${tbl}`).join(', ') : '-'}</h2>
              <span class="meta-pill">${escapeHtml(t('charm.kelbiRows', { n: items.length }))}</span>
            </div>
            <div class="mini-skills">${tableButtonsHtml}</div>
          </div>
          ${items.length ? `<div class="table-card"><div class="table-wrap"><table><thead><tr><th>Table</th><th>${escapeHtml(t('charm.kelbiSeconds'))}</th><th>${escapeHtml(t('charm.kelbiRewards'))}</th></tr></thead><tbody>${rowsHtml}</tbody></table></div></div>` : ''}
        `;

        kelbiResultsContainer.querySelectorAll('button[data-use-table]').forEach((btn) => {
          btn.addEventListener('click', () => {
            tableFilter.value = btn.getAttribute('data-use-table');
            currentPage = 1;
            switchTab('search');
            loadCharms();
          });
        });
      }

      try {
        const initRes = await window.CharmApi.fetchKelbiRewards();
        const { slotOptions } = initRes.data;

        kelbiSlotsGrid.innerHTML = slotOptions.map((opts, idx) => {
          const optionsHtml = ['Any', ...opts].map((v) =>
            `<option value="${escapeHtml(v)}">${v === 'Any' ? escapeHtml(t('charm.kelbiAny')) : escapeHtml(v)}</option>`
          ).join('');
          return `
            <div class="kelbi-slot-card">
              <div class="kelbi-slot-head">
                <span>Reward ${idx + 1}</span>
                <img class="kelbi-reward-icon" id="kelbiIcon-${idx}" src="assets/rewards/Empty.png" alt="Reward ${idx + 1}">
              </div>
              <select id="kelbiSlot-${idx}" aria-label="Reward ${idx + 1}">${optionsHtml}</select>
            </div>
          `;
        }).join('');

        slotOptions.forEach((_, idx) => {
          const sel = document.getElementById(`kelbiSlot-${idx}`);
          const icon = document.getElementById(`kelbiIcon-${idx}`);
          slotSelects.push(sel);
          sel.addEventListener('change', () => {
            icon.src = getRewardIconPath(sel.value === 'Any' ? 'Empty' : sel.value);
            queryKelbi();
          });
        });

        kelbiResetBtn.addEventListener('click', () => {
          slotSelects.forEach((sel, idx) => {
            sel.value = 'Any';
            const icon = document.getElementById(`kelbiIcon-${idx}`);
            if (icon) icon.src = 'assets/rewards/Empty.png';
          });
          queryKelbi();
        });

        await queryKelbi();
        document.addEventListener('mh3rd:lang-change', queryKelbi);
      } catch (err) {
        kelbiResultsContainer.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
      }
    }

    try {
      const metaRes = await window.CharmApi.fetchCharmMeta();
      const meta = metaRes.data || {};

      (meta.skills || []).forEach((sk) => {
        const opt1 = document.createElement('option');
        opt1.value = sk;
        opt1.textContent = sk;
        skill1Filter.appendChild(opt1);

        const opt2 = document.createElement('option');
        opt2.value = sk;
        opt2.textContent = sk;
        skill2Filter.appendChild(opt2);
      });

      (meta.rarities || []).forEach((r) => {
        const opt = document.createElement('option');
        opt.value = r;
        opt.textContent = r;
        rarityFilter.appendChild(opt);
      });

      (meta.tables || []).forEach((t) => {
        const opt = document.createElement('option');
        opt.value = String(t);
        opt.textContent = `Table ${t}`;
        tableFilter.appendChild(opt);
      });

      const onFilter = () => {
        currentPage = 1;
        loadCharms();
      };

      [skill1Filter, minPointsFilter, skill2Filter, slotFilter, rarityFilter, tableFilter].forEach((el) => {
        el.addEventListener('change', onFilter);
      });

      resetBtn.addEventListener('click', () => {
        [skill1Filter, minPointsFilter, skill2Filter, slotFilter, rarityFilter, tableFilter].forEach((el) => {
          el.value = '';
        });
        currentPage = 1;
        loadCharms();
      });

      await loadCharms();
      document.addEventListener('mh3rd:lang-change', loadCharms);
    } catch (err) {
      const { escapeHtml } = window.DomUtils;
      container.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
    }
  });
})();
