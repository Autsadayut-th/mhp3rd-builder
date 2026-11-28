(function () {
  const SLOT_TYPES = [
    { key: 'head', i18n: 'armor.slotHead' },
    { key: 'chest', i18n: 'armor.slotChest' },
    { key: 'arms', i18n: 'armor.slotArms' },
    { key: 'waist', i18n: 'armor.slotWaist' },
    { key: 'legs', i18n: 'armor.slotLegs' },
    { key: 'accessory', i18n: 'armor.slotAccessory' }
  ];
  const CHARM_STORAGE_KEY = 'mh3rd_selected_charm';
  const DEC_STORAGE_KEY = 'mh3rd_selected_decorations';
  const decFilterState = { query: '', slots: 0 };

  function getEquippedCharm() {
    try {
      const raw = localStorage.getItem(CHARM_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function getEquippedDecorationIds() {
    try {
      const raw = localStorage.getItem(DEC_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveEquippedDecorationIds(ids) {
    localStorage.setItem(DEC_STORAGE_KEY, JSON.stringify(ids));
  }

  function t(key, vars) {
    return window.I18n ? window.I18n.t(key, vars) : key;
  }

  function renderArmorDetail(armor) {
    const { escapeHtml, formatSigned } = window.DomUtils;
    if (!armor) {
      return `<p class="empty-slot-hint">${escapeHtml(t('armor.notSelected'))}</p>`;
    }

    const slotPips = window.UiIcons ? window.UiIcons.renderSlotPips(armor.slots) : `สล็อต ${armor.slots}`;
    const iconPath = window.UiIcons ? window.UiIcons.getArmorIconPath(armor.type, armor.rarity) : null;
    const skillsHtml = (armor.skills || [])
      .map((s) => {
        const cls = s.value > 0 ? 'pos' : s.value < 0 ? 'neg' : '';
        return `<span class="skill-chip ${cls}">${escapeHtml(s.name)} ${formatSigned(s.value)}</span>`;
      })
      .join('');

    const defBadge = armor.defense !== undefined
      ? `<span class="meta-pill">Def ${armor.defense}</span>`
      : '';

    return `
      <div class="armor-detail-box">
        <div class="armor-meta-row">
          <span class="mat-name-wrap">
            ${iconPath ? `<img src="${escapeHtml(iconPath)}" alt="" class="equip-icon" loading="lazy">` : ''}
            <span>${escapeHtml(armor.series)} • ${escapeHtml(armor.rank)}</span>
          </span>
          ${slotPips}
        </div>
        <div class="armor-meta-row">
          <span class="meta-pill">${escapeHtml(armor.class)}</span>
          ${defBadge}
        </div>
        <div class="mini-skills">${skillsHtml || `<span class="empty-slot-hint">${escapeHtml(t('armor.noSkillPts'))}</span>`}</div>
        ${armor.note ? `<p class="armor-note">${escapeHtml(armor.note)}</p>` : ''}
      </div>
    `;
  }

  function renderEquippedCharmBox(charm) {
    const { escapeHtml, formatSigned } = window.DomUtils;
    if (!charm) {
      return `
        <div class="equipped-charm-box">
          <div class="equipped-charm-top">
            <span style="font-size:0.9rem;color:var(--color-text-secondary);">${escapeHtml(t('armor.talisman'))}</span>
            <a href="charm.html" style="font-size:0.84rem;color:var(--color-accent);">${escapeHtml(t('armor.pickCharm'))}</a>
          </div>
          <p class="empty-slot-hint">${escapeHtml(t('armor.noCharm'))}</p>
        </div>
      `;
    }
    const skillsHtml = (charm.skills || [])
      .map((s) => `<span class="skill-chip ${s.value > 0 ? 'pos' : 'neg'}">${escapeHtml(s.name)} ${formatSigned(s.value)}</span>`)
      .join('');
    return `
      <div class="equipped-charm-box">
        <div class="equipped-charm-top">
          <strong>${escapeHtml(charm.name)} (${charm.slots}S)</strong>
          <button type="button" id="clearCharmBtn" class="btn btn-ghost" style="min-height:30px;padding:0 10px;font-size:0.8rem;">${escapeHtml(t('armor.unequip'))}</button>
        </div>
        <div class="mini-skills">${skillsHtml}</div>
      </div>
    `;
  }

  /**
   * Filter and prioritize decorations that fit into remaining slots.
   */
  function filterDecorationsList(allDecorations, filterState, remainingSlots) {
    const query = (filterState.query || '').trim().toLowerCase();
    const slotReq = Number(filterState.slots || 0);
    return (allDecorations || [])
      .filter((d) => !slotReq || d.slots === slotReq)
      .filter((d) => {
        if (!query) return true;
        const skillText = (d.skills || []).map((s) => s.name).join(' ');
        return `${d.name} ${skillText}`.toLowerCase().includes(query);
      })
      .sort((a, b) => {
        const aFit = a.slots <= remainingSlots ? 1 : 0;
        const bFit = b.slots <= remainingSlots ? 1 : 0;
        return bFit - aFit;
      });
  }

  /**
   * Render scrollable decoration rows for the searchable picker.
   */
  function renderDecorationRows(allDecorations, filterState, remainingSlots) {
    const { escapeHtml, formatSigned } = window.DomUtils;
    const filtered = filterDecorationsList(allDecorations, filterState, remainingSlots);
    if (!filtered.length) {
      return `<p class="empty-slot-hint" style="padding:8px 4px;">${escapeHtml(t('armor.decNoMatch'))}</p>`;
    }

    const equipLabel = `+ ${t('armor.addDec')}`;
    return filtered.map((d) => {
      const canFit = d.slots <= remainingSlots;
      const skillChips = (d.skills || []).map((s) => {
        const cls = s.points > 0 ? 'pos' : s.points < 0 ? 'neg' : '';
        return `<span class="skill-chip ${cls}">${escapeHtml(s.name)} ${formatSigned(s.points)}</span>`;
      }).join('');

      return `
        <div class="dec-item${canFit ? '' : ' is-disabled'}">
          <div class="dec-item-main">
            ${d.iconPath ? `<img src="${escapeHtml(d.iconPath)}" alt="" class="mini-item-icon" loading="lazy">` : ''}
            <div class="dec-item-info">
              <div class="dec-item-name">
                <span>${escapeHtml(d.name)}</span>
                <span class="meta-pill">${d.slots}S</span>
              </div>
              <div class="dec-item-skills">${skillChips}</div>
            </div>
          </div>
          <button type="button" class="btn btn-secondary dec-item-add" data-add-dec="${d.id}" ${canFit ? '' : 'disabled'}>${escapeHtml(equipLabel)}</button>
        </div>
      `;
    }).join('');
  }

  function renderDecorationsBox(allDecorations, equippedDecorations, remainingSlots, setSkills) {
    const { escapeHtml, formatSigned } = window.DomUtils;
    const slotPillData = [
      { value: 0, label: t('armor.decSlotAll') },
      { value: 1, label: '1S' },
      { value: 2, label: '2S' },
      { value: 3, label: '3S' }
    ];
    const slotPillsHtml = slotPillData.map(({ value, label }) => `
      <button type="button" class="dec-slot-btn${decFilterState.slots === value ? ' active' : ''}" data-dec-slot="${value}">${escapeHtml(label)}</button>
    `).join('');

    const nearSkills = (setSkills || [])
      .filter((s) => s.points > 0 && s.points < 10 && !s.activeName)
      .slice(0, 6);
    const activeQuery = decFilterState.query.trim().toLowerCase();
    const suggestHtml = nearSkills.length
      ? `
        <div class="dec-suggest-row">
          <span class="dec-suggest-label">${escapeHtml(t('armor.decSuggest'))}</span>
          ${nearSkills.map((s) => {
            const isMatch = activeQuery && activeQuery === s.name.toLowerCase();
            return `<button type="button" class="dec-suggest-chip${isMatch ? ' active' : ''}" data-dec-skill="${escapeHtml(s.name)}">${escapeHtml(s.name)} ${formatSigned(s.points)}</button>`;
          }).join('')}
        </div>
      `
      : '';

    const equippedChips = equippedDecorations.map((d, idx) => `
      <span class="skill-chip">
        ${d.iconPath ? `<img src="${escapeHtml(d.iconPath)}" alt="" class="mini-item-icon" style="width:14px;height:14px;">` : ''}
        ${escapeHtml(d.name)} (${d.slots}S)
        <button type="button" data-remove-dec="${idx}" style="background:none;border:none;color:var(--color-danger);cursor:pointer;padding:0 2px;font-weight:bold;">×</button>
      </span>
    `).join('');

    const slotBadgeText = remainingSlots <= 0 ? t('armor.slotsFull') : t('armor.slotsFree', { n: remainingSlots });

    return `
      <div class="dec-picker-box">
        <div class="equipped-charm-top">
          <span style="font-size:0.9rem;color:var(--color-text-secondary);">${escapeHtml(t('armor.decorations'))}</span>
          <span class="meta-pill">${escapeHtml(slotBadgeText)}</span>
        </div>
        ${equippedChips ? `<div class="mini-skills" style="margin-top:6px;">${equippedChips}</div>` : ''}
        <div class="dec-controls-row">
          <input type="search" id="decSearchInput" value="${escapeHtml(decFilterState.query)}" placeholder="${escapeHtml(t('armor.decSearchPh'))}" aria-label="${escapeHtml(t('armor.decSearchPh'))}" autocomplete="off">
          <div class="dec-slot-pills">${slotPillsHtml}</div>
        </div>
        ${suggestHtml}
        <div id="decListContainer" class="dec-list">
          ${renderDecorationRows(allDecorations, decFilterState, remainingSlots)}
        </div>
      </div>
    `;
  }

  function renderResistancesRow(res, totalDef) {
    if (!res) return '';
    const els = [
      { key: 'fire', label: 'Fire', color: '#f87171' },
      { key: 'water', label: 'Water', color: '#38bdf8' },
      { key: 'thunder', label: 'Thunder', color: '#facc15' },
      { key: 'ice', label: 'Ice', color: '#a5f3fc' },
      { key: 'dragon', label: 'Dragon', color: '#c084fc' }
    ];
    return `
      <div class="res-row">
        <span class="res-pill"><strong>Def ${totalDef || 0}</strong></span>
        ${els.map((e) => `
          <span class="res-pill" title="${e.label} Resistance">
            <span style="color:${e.color};font-weight:600;">${e.label}</span>
            ${res[e.key] > 0 ? `+${res[e.key]}` : res[e.key]}
          </span>
        `).join('')}
      </div>
    `;
  }

  function renderTotalMaterials(armors) {
    const { escapeHtml } = window.DomUtils;
    const matMap = new Map();
    for (const a of armors || []) {
      for (const m of a.create || []) {
        const cur = matMap.get(m.name) || { name: m.name, count: 0, iconPath: m.iconPath };
        cur.count += m.count;
        matMap.set(m.name, cur);
      }
    }
    if (matMap.size === 0) return '';
    const rows = [...matMap.values()]
      .sort((a, b) => b.count - a.count)
      .map((m) => `
        <li>
          <span class="mat-name-wrap">
            ${m.iconPath ? `<img src="${escapeHtml(m.iconPath)}" alt="" class="mini-item-icon" loading="lazy">` : ''}
            <a class="mat-link" href="monster.html?q=${encodeURIComponent(m.name)}" title="${escapeHtml(t('common.findDrop', { name: m.name }))}">${escapeHtml(m.name)}</a>
          </span>
          <strong>x${m.count}</strong>
        </li>
      `).join('');
    return `<h3 class="detail-section-title">${escapeHtml(t('armor.craftTotal'))}</h3><ul class="detail-list">${rows}</ul>`;
  }

  function renderSummaryPanel(resultDiv, data, equippedCharm, allDecorations, handlers) {
    const { escapeHtml, formatSigned } = window.DomUtils;
    const isEn = window.I18n && window.I18n.getLang() === 'en';
    const charmHtml = renderEquippedCharmBox(equippedCharm);

    if (!data || (data.selectedCount === 0 && !data.charm && (!data.decorations || data.decorations.length === 0))) {
      resultDiv.innerHTML = `
        <div class="summary-header"><h2>${escapeHtml(t('armor.summaryTitle'))}</h2></div>
        ${charmHtml}
        <p class="empty-slot-hint">${escapeHtml(t('armor.summaryEmpty'))}</p>
      `;
      const clearBtn = document.getElementById('clearCharmBtn');
      if (clearBtn) clearBtn.addEventListener('click', handlers.onClearCharm);
      return;
    }

    const activeHtml = (data.activeSkills || []).length
      ? `<div class="active-skills-box">
           <div style="font-size:0.84rem;color:var(--color-accent);font-weight:600;margin-bottom:8px;">${escapeHtml(t('armor.activeSkills'))}</div>
           <div style="display:flex;flex-direction:column;gap:6px;">
             ${data.activeSkills.map((a) => {
               const descText = isEn ? (a.descriptionEn || a.description) : (a.description || a.descriptionEn);
               return `
               <div class="active-skill-row">
                 <div>
                   <span class="skill-chip ${a.type === 'positive' ? 'pos' : 'neg'}">
                     <strong>${escapeHtml(a.activeName)}</strong> (${formatSigned(a.points)})
                   </span>
                 </div>
                 ${descText ? `<div class="active-skill-desc">${escapeHtml(descText)}</div>` : ''}
               </div>`;
             }).join('')}
           </div>
         </div>`
      : '';

    const decBoxHtml = renderDecorationsBox(allDecorations, data.decorations || [], data.remainingSlots, data.skills || []);

    const rowsHtml = (data.skills || []).map((skill) => {
      const pts = skill.points;
      const isPositive = pts > 0;
      const isNegative = pts < 0;
      const absRatio = Math.min(100, Math.round((Math.abs(pts) / 15) * 100));

      let statusTag = '';
      if (skill.activeName) {
        statusTag = `<span class="skill-status-tag ${skill.activeType === 'positive' ? 'active' : 'warn'}">${escapeHtml(skill.activeName)}</span>`;
      } else if (pts >= 10) {
        statusTag = '<span class="skill-status-tag active">Active (10+)</span>';
      } else if (pts <= -10) {
        statusTag = '<span class="skill-status-tag warn">Penalty (-10)</span>';
      }

      const barClass = (skill.activeType === 'positive' || pts >= 10) ? 'active' : isNegative ? 'neg' : '';
      const ptsClass = isPositive ? 'pos' : isNegative ? 'neg' : '';

      return `
        <li class="skill-row">
          <div class="skill-row-top">
            <span><strong>${escapeHtml(skill.name)}</strong>${statusTag}</span>
            <span class="skill-points ${ptsClass}">${formatSigned(pts)}</span>
          </div>
          <div class="skill-bar-track" aria-hidden="true">
            <div class="skill-bar-fill ${barClass}" style="width:${absRatio}%;"></div>
          </div>
        </li>
      `;
    }).join('');

    resultDiv.innerHTML = `
      <div class="summary-header">
        <h2>${escapeHtml(t('armor.summaryTitle'))}</h2>
      </div>
      ${charmHtml}
      ${decBoxHtml}
      ${activeHtml}
      <div class="summary-metrics">
        <div class="metric-box">
          <span>${escapeHtml(t('armor.piecesDef'))}</span>
          <strong>${data.selectedCount}/6 • ${data.totalDefense || 0}</strong>
        </div>
        <div class="metric-box">
          <span>${escapeHtml(t('armor.slotsUsed'))}</span>
          <strong>${data.usedSlots || 0} / ${data.totalSlots}</strong>
        </div>
      </div>
      ${renderResistancesRow(data.resistances, data.totalDefense)}
      ${rowsHtml ? `<ul class="skill-summary-list">${rowsHtml}</ul>` : `<p class="empty-slot-hint">${escapeHtml(t('armor.noSkillPts'))}</p>`}
      ${renderTotalMaterials(data.armors)}
    `;

    const clearBtn = document.getElementById('clearCharmBtn');
    if (clearBtn) clearBtn.addEventListener('click', handlers.onClearCharm);

    const decSearchInput = document.getElementById('decSearchInput');
    const decListContainer = document.getElementById('decListContainer');
    const syncSuggestChips = () => {
      const q = decFilterState.query.trim().toLowerCase();
      resultDiv.querySelectorAll('.dec-suggest-chip[data-dec-skill]').forEach((chip) => {
        chip.classList.toggle('active', Boolean(q && q === chip.getAttribute('data-dec-skill').toLowerCase()));
      });
    };
    const refreshDecList = () => {
      if (decListContainer) {
        decListContainer.innerHTML = renderDecorationRows(allDecorations, decFilterState, data.remainingSlots);
      }
      syncSuggestChips();
    };

    if (decSearchInput) {
      decSearchInput.addEventListener('input', () => {
        decFilterState.query = decSearchInput.value;
        refreshDecList();
      });
    }

    resultDiv.querySelectorAll('.dec-slot-btn[data-dec-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        decFilterState.slots = Number(btn.getAttribute('data-dec-slot') || 0);
        resultDiv.querySelectorAll('.dec-slot-btn').forEach((b) => b.classList.toggle('active', b === btn));
        refreshDecList();
      });
    });

    resultDiv.querySelectorAll('.dec-suggest-chip[data-dec-skill]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const skillName = chip.getAttribute('data-dec-skill') || '';
        const isSame = decFilterState.query.trim().toLowerCase() === skillName.toLowerCase();
        decFilterState.query = isSame ? '' : skillName;
        if (decSearchInput) decSearchInput.value = decFilterState.query;
        refreshDecList();
      });
    });

    if (decListContainer) {
      decListContainer.addEventListener('click', (event) => {
        const addBtn = event.target.closest('button[data-add-dec]');
        if (!addBtn || addBtn.disabled) return;
        handlers.onAddDecoration(Number(addBtn.getAttribute('data-add-dec')));
      });
    }

    resultDiv.querySelectorAll('button[data-remove-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handlers.onRemoveDecoration(Number(btn.getAttribute('data-remove-dec')));
      });
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('armorSelectGrid');
    const resultDiv = document.getElementById('armorResult');
    const searchInput = document.getElementById('armorSearchInput');
    const rankFilter = document.getElementById('rankFilter');
    const classFilter = document.getElementById('classFilter');
    const resetBtn = document.getElementById('resetBuilderBtn');
    const searchIconSlot = document.getElementById('searchIconSlot');
    const fullSetSelect = document.getElementById('fullSetSeriesSelect');
    const applyFullSetBtn = document.getElementById('applyFullSetBtn');
    const copySetLinkBtn = document.getElementById('copySetLinkBtn');

    const tabBuilder = document.getElementById('tabBuilder');
    const tabCodex = document.getElementById('tabCodex');
    const tabSkills = document.getElementById('tabSkills');
    const builderView = document.getElementById('builderView');
    const codexView = document.getElementById('codexView');
    const skillsView = document.getElementById('skillsView');

    if (!grid) return;

    if (searchIconSlot && window.UiIcons) {
      searchIconSlot.outerHTML = window.UiIcons.getIcon('search');
    }

    function switchView(view) {
      builderView.style.display = view === 'builder' ? 'block' : 'none';
      codexView.style.display = view === 'codex' ? 'block' : 'none';
      if (skillsView) skillsView.style.display = view === 'skills' ? 'block' : 'none';

      tabBuilder.classList.toggle('active', view === 'builder');
      tabCodex.classList.toggle('active', view === 'codex');
      if (tabSkills) tabSkills.classList.toggle('active', view === 'skills');

      tabBuilder.setAttribute('aria-selected', String(view === 'builder'));
      tabCodex.setAttribute('aria-selected', String(view === 'codex'));
      if (tabSkills) tabSkills.setAttribute('aria-selected', String(view === 'skills'));

      if (view === 'codex') {
        document.dispatchEvent(new CustomEvent('mh3rd:codex-open'));
      } else if (view === 'skills') {
        document.dispatchEvent(new CustomEvent('mh3rd:skills-open'));
      }
    }

    tabBuilder.addEventListener('click', () => switchView('builder'));
    tabCodex.addEventListener('click', () => switchView('codex'));
    if (tabSkills) tabSkills.addEventListener('click', () => switchView('skills'));

    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'codex') {
      switchView('codex');
    } else if (params.get('view') === 'skills') {
      switchView('skills');
    }

    const armorById = new Map();
    const selectedBySlot = new Map();
    let allArmors = [];
    let allDecorations = [];

    function syncUrlParams() {
      const next = new URLSearchParams();
      SLOT_TYPES.forEach(({ key }) => {
        const val = selectedBySlot.get(key);
        if (val) next.set(key, String(val));
      });
      const qs = next.toString();
      const targetUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, '', targetUrl);
    }

    function populateFilters(meta) {
      (meta.ranks || []).forEach((rank) => {
        const opt = document.createElement('option');
        opt.value = rank;
        opt.textContent = rank;
        rankFilter.appendChild(opt);
      });
      (meta.classes || []).forEach((cls) => {
        const opt = document.createElement('option');
        opt.value = cls;
        opt.textContent = cls;
        classFilter.appendChild(opt);
      });
      if (fullSetSelect) {
        (meta.series || []).forEach((s) => {
          const opt = document.createElement('option');
          opt.value = s;
          opt.textContent = s;
          fullSetSelect.appendChild(opt);
        });
      }
    }

    function renderGridSkeleton() {
      const { escapeHtml } = window.DomUtils;
      const colsHtml = SLOT_TYPES.map(({ key, i18n }) => {
        const label = t(i18n);
        const iconPath = window.UiIcons ? window.UiIcons.getArmorIconPath(key) : null;
        const iconHtml = iconPath
          ? `<img src="${escapeHtml(iconPath)}" alt="" class="equip-icon" id="slotIcon-${key}">`
          : (window.UiIcons ? window.UiIcons.getIcon(key) : '');
        return `
          <div class="armor-col" id="col-${key}">
            <div class="armor-col-header">
              <label class="armor-col-label" for="select-${key}" id="slotLabel-${key}">${iconHtml}<span>${escapeHtml(label)}</span></label>
            </div>
            <select id="select-${key}" data-type="${key}">
              <option value="">${escapeHtml(t('armor.selectSlot', { label }))}</option>
            </select>
            <div class="armor-detail" id="detail-${key}">
              <p class="empty-slot-hint">${escapeHtml(t('armor.notSelected'))}</p>
            </div>
          </div>
        `;
      }).join('');

      grid.innerHTML = `<div class="armor-grid">${colsHtml}</div>`;
    }

    function populateSelectOptions() {
      const keyword = searchInput.value.trim().toLowerCase();
      const selectedRank = rankFilter.value;
      const selectedClass = classFilter.value;

      SLOT_TYPES.forEach(({ key }) => {
        const select = document.getElementById(`select-${key}`);
        if (!select) return;
        const currentSelectedId = selectedBySlot.get(key) || '';

        while (select.options.length > 1) select.remove(1);

        allArmors
          .filter((item) => item.type === key)
          .filter((item) => !selectedRank || item.rank === selectedRank)
          .filter((item) => !selectedClass || item.class === selectedClass)
          .filter((item) => {
            if (!keyword) return true;
            const text = [item.name, item.series, ...(item.skills || []).map((s) => s.name)].join(' ').toLowerCase();
            return text.includes(keyword);
          })
          .forEach((armor) => {
            const opt = document.createElement('option');
            opt.value = String(armor.id);
            opt.textContent = `${armor.name} (${armor.slots}S)`;
            if (String(armor.id) === String(currentSelectedId)) {
              opt.selected = true;
            }
            select.appendChild(opt);
          });
      });
    }

    function applySlotSelection(slotType, armorId) {
      const select = document.getElementById(`select-${slotType}`);
      const detailDiv = document.getElementById(`detail-${slotType}`);
      const colDiv = document.getElementById(`col-${slotType}`);
      const slotIcon = document.getElementById(`slotIcon-${slotType}`);
      if (armorId && armorById.has(String(armorId))) {
        const armor = armorById.get(String(armorId));
        selectedBySlot.set(slotType, String(armorId));
        if (select) select.value = String(armorId);
        if (detailDiv) detailDiv.innerHTML = renderArmorDetail(armor);
        if (colDiv) colDiv.classList.add('has-selection');
        if (slotIcon && window.UiIcons) slotIcon.src = window.UiIcons.getArmorIconPath(slotType, armor.rarity);
      } else {
        selectedBySlot.delete(slotType);
        if (select) select.value = '';
        if (detailDiv) detailDiv.innerHTML = renderArmorDetail(null);
        if (colDiv) colDiv.classList.remove('has-selection');
        if (slotIcon && window.UiIcons) slotIcon.src = window.UiIcons.getArmorIconPath(slotType);
      }
    }

    const panelHandlers = {
      onClearCharm: () => {
        localStorage.removeItem(CHARM_STORAGE_KEY);
        updateSkillSummary();
      },
      onAddDecoration: (decId) => {
        const ids = getEquippedDecorationIds();
        ids.push(decId);
        saveEquippedDecorationIds(ids);
        updateSkillSummary();
      },
      onRemoveDecoration: (idx) => {
        const ids = getEquippedDecorationIds();
        ids.splice(idx, 1);
        saveEquippedDecorationIds(ids);
        updateSkillSummary();
      }
    };

    async function updateSkillSummary() {
      const armorIds = [...selectedBySlot.values()].filter(Boolean).map(Number);
      const equippedCharm = getEquippedCharm();
      const charmId = equippedCharm ? equippedCharm.id : null;
      const decorationIds = getEquippedDecorationIds();

      if (armorIds.length === 0 && !charmId && decorationIds.length === 0) {
        renderSummaryPanel(resultDiv, null, null, allDecorations, panelHandlers);
        return;
      }

      try {
        const res = await window.ArmorApi.calculateArmorSkills(armorIds, charmId, decorationIds);
        renderSummaryPanel(resultDiv, res.data, res.data.charm || equippedCharm, allDecorations, panelHandlers);
      } catch (err) {
        const { escapeHtml } = window.DomUtils;
        resultDiv.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
      }
    }

    function resetSelections() {
      selectedBySlot.clear();
      localStorage.removeItem(CHARM_STORAGE_KEY);
      localStorage.removeItem(DEC_STORAGE_KEY);
      searchInput.value = '';
      rankFilter.value = '';
      classFilter.value = '';
      if (fullSetSelect) fullSetSelect.value = '';
      populateSelectOptions();
      SLOT_TYPES.forEach(({ key }) => applySlotSelection(key, null));
      syncUrlParams();
      renderSummaryPanel(resultDiv, null, null, allDecorations, panelHandlers);
      document.dispatchEvent(new CustomEvent('mh3rd:filters-reset'));
    }

    try {
      const [metaRes, armorsRes, decRes] = await Promise.all([
        window.ArmorApi.fetchArmorMeta(),
        window.ArmorApi.fetchArmors({ limit: 1000 }),
        window.ArmorApi.fetchDecorations({ limit: 200 }).catch(() => ({ data: [] }))
      ]);

      allArmors = armorsRes.data || [];
      allArmors.forEach((armor) => armorById.set(String(armor.id), armor));
      allDecorations = decRes.data || [];

      populateFilters(metaRes.data || {});
      renderGridSkeleton();
      populateSelectOptions();

      // Restore selections from URL query params
      SLOT_TYPES.forEach(({ key }) => {
        const idFromUrl = params.get(key);
        if (idFromUrl && armorById.has(idFromUrl)) {
          applySlotSelection(key, idFromUrl);
        }
      });
      updateSkillSummary();

      grid.addEventListener('change', (event) => {
        const target = event.target;
        if (!target.matches('select[data-type]')) return;
        const slotType = target.getAttribute('data-type');
        applySlotSelection(slotType, target.value);
        syncUrlParams();
        updateSkillSummary();
      });

      if (applyFullSetBtn && fullSetSelect) {
        applyFullSetBtn.addEventListener('click', () => {
          const seriesName = fullSetSelect.value;
          if (!seriesName) return;
          const selectedRank = rankFilter.value;
          const selectedClass = classFilter.value;

          ['head', 'chest', 'arms', 'waist', 'legs'].forEach((slotKey) => {
            const match = allArmors.find((a) =>
              a.type === slotKey &&
              a.series === seriesName &&
              (!selectedRank || a.rank === selectedRank) &&
              (!selectedClass || a.class === selectedClass)
            );
            applySlotSelection(slotKey, match ? match.id : null);
          });
          syncUrlParams();
          updateSkillSummary();
        });
      }

      if (copySetLinkBtn) {
        copySetLinkBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(window.location.href);
            copySetLinkBtn.textContent = t('armor.copiedLink');
            setTimeout(() => { copySetLinkBtn.textContent = t('armor.copyLink'); }, 1600);
          } catch {
            window.prompt(t('armor.copyPrompt'), window.location.href);
          }
        });
      }

      resetBtn.addEventListener('click', resetSelections);
      searchInput.addEventListener('input', populateSelectOptions);
      rankFilter.addEventListener('change', populateSelectOptions);
      classFilter.addEventListener('change', populateSelectOptions);
      document.addEventListener('mh3rd:lang-change', () => {
        SLOT_TYPES.forEach(({ key, i18n }) => {
          const label = t(i18n);
          const lblSpan = document.querySelector(`#slotLabel-${key} span`);
          if (lblSpan) lblSpan.textContent = label;
          const select = document.getElementById(`select-${key}`);
          if (select && select.options[0]) select.options[0].textContent = t('armor.selectSlot', { label });
          const id = selectedBySlot.get(key);
          const detailDiv = document.getElementById(`detail-${key}`);
          if (detailDiv) detailDiv.innerHTML = renderArmorDetail(id ? armorById.get(id) : null);
        });
        updateSkillSummary();
      });
    } catch (err) {
      const { escapeHtml } = window.DomUtils;
      grid.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
    }
  });
})();
