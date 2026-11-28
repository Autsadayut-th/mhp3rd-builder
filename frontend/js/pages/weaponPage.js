(function () {
  const PAGE_SIZE = 20;
  const SHARP_COLORS = ['sharp-red', 'sharp-orange', 'sharp-yellow', 'sharp-green', 'sharp-blue', 'sharp-white'];
  let activeSpinTimer = null;
  let spriteMap = {};

  function t(key, vars) {
    return window.I18n ? window.I18n.t(key, vars) : key;
  }

  function stopWeaponSpin() {
    if (activeSpinTimer) {
      clearInterval(activeSpinTimer);
      activeSpinTimer = null;
    }
  }

  function renderNoteIcons(seq) {
    const { escapeHtml } = window.DomUtils;
    const chars = String(seq || '').split('').filter((c) => /[WPRBGCYO]/.test(c));
    if (chars.length === 0) return escapeHtml(seq);
    return `<span class="note-icons">${chars.map((ch) =>
      `<img class="note-icon" src="assets/notes/note_${ch}.png" alt="${ch}" title="Note ${ch}">`
    ).join('')}</span>`;
  }

  function renderMaterialWithSprite(name) {
    const { escapeHtml } = window.DomUtils;
    const sp = spriteMap[name];
    const iconHtml = sp
      ? `<span class="item-sprite" style="background-image:url('assets/spritesheets/${sp.sheet}.png');background-position:-${sp.x}px -${sp.y}px;" aria-hidden="true"></span>`
      : '';
    return `<span class="mat-name-wrap">${iconHtml}<a class="mat-link" href="monster.html?q=${encodeURIComponent(name)}" title="${escapeHtml(t('common.findDrop', { name }))}">${escapeHtml(name)}</a></span>`;
  }

  function renderSharpnessBar(levels) {
    if (!Array.isArray(levels) || levels.length === 0) return '';
    const total = Math.max(100, levels.reduce((acc, n) => acc + n, 0));
    const segments = levels.map((val, idx) => {
      if (!val) return '';
      const pct = ((val / total) * 100).toFixed(2);
      const cls = SHARP_COLORS[idx] || 'sharp-white';
      return `<span class="${cls}" style="width:${pct}%"></span>`;
    }).join('');
    return `<div class="sharpness-bar">${segments}</div>`;
  }

  function renderMaterialList(title, obj) {
    const { escapeHtml } = window.DomUtils;
    if (!obj) return '';
    const entries = Object.entries(obj);
    if (entries.length === 0) return '';
    const rows = entries.map(([name, qty]) => {
      const labelHtml = name === 'z' ? escapeHtml(t('common.zennyCost')) : renderMaterialWithSprite(name);
      const val = name === 'z' ? `${qty.toLocaleString()}z` : `x${qty}`;
      return `<li>${labelHtml}<strong>${escapeHtml(val)}</strong></li>`;
    }).join('');
    return `<h3 class="detail-section-title">${escapeHtml(title)}</h3><ul class="detail-list">${rows}</ul>`;
  }

  function renderAmmoTable(ammo) {
    const { escapeHtml } = window.DomUtils;
    if (!ammo) return '';
    const rows = Object.entries(ammo).map(([name, val]) => {
      const caps = Array.isArray(val) ? val.join(' / ') : String(val);
      return `<tr><td>${renderMaterialWithSprite(name)}</td><td><strong>${escapeHtml(caps)}</strong></td></tr>`;
    }).join('');
    return `
      <h3 class="detail-section-title">${escapeHtml(t('weapon.ammoTitle'))}</h3>
      <table class="ammo-table">
        <thead><tr><th>${escapeHtml(t('weapon.ammoType'))}</th><th>${escapeHtml(t('weapon.ammoCap'))}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function renderDescendantBranch(nodes) {
    const { escapeHtml } = window.DomUtils;
    if (!nodes || nodes.length === 0) return '';
    return `<div class="tree-branch">${nodes.map((node) => `
      <div>
        <button type="button" class="upgrade-chip-btn" data-jump-id="${node.id}">
          ${escapeHtml(node.name)} <span style="opacity:0.75;margin-left:4px;">(${node.attack})</span>
        </button>
        ${renderDescendantBranch(node.children)}
      </div>
    `).join('')}</div>`;
  }

  function initWeaponSpriteViewer(panel, imageUrl) {
    stopWeaponSpin();
    const box = panel.querySelector('#weaponPreviewBox');
    const stage = panel.querySelector('#weaponSpriteStage');
    const spinBtn = panel.querySelector('#weaponSpinBtn');
    const hintEl = panel.querySelector('#weaponPreviewHint');
    if (!box || !stage || !spinBtn) return;

    const img = new Image();
    img.onload = () => {
      const frameCount = Math.max(1, Math.floor(img.naturalHeight / 200));
      let frame = 0;

      function applyFrame(nextFrame) {
        frame = ((nextFrame % frameCount) + frameCount) % frameCount;
        stage.style.backgroundPosition = `0px -${frame * 200}px`;
      }

      stage.style.backgroundImage = `url("${imageUrl}")`;
      applyFrame(0);
      if (hintEl) hintEl.textContent = t('weapon.dragHint', { n: frameCount });

      let dragging = false;
      let startX = 0;

      stage.addEventListener('pointerdown', (e) => {
        dragging = true;
        startX = e.clientX;
        stage.setPointerCapture(e.pointerId);
      });

      stage.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) >= 6) {
          applyFrame(frame + (dx < 0 ? 1 : -1));
          startX = e.clientX;
        }
      });

      stage.addEventListener('pointerup', () => { dragging = false; });
      stage.addEventListener('pointercancel', () => { dragging = false; });

      spinBtn.addEventListener('click', () => {
        if (activeSpinTimer) {
          stopWeaponSpin();
          spinBtn.textContent = t('weapon.spinStart');
        } else {
          activeSpinTimer = setInterval(() => applyFrame(frame + 1), 65);
          spinBtn.textContent = t('weapon.spinStop');
        }
      });
    };
    img.onerror = () => {
      box.style.display = 'none';
    };
    img.src = imageUrl;
  }

  async function renderWeaponDetail(w, panel, onSelectWeaponById) {
    const { escapeHtml, formatSigned } = window.DomUtils;
    stopWeaponSpin();
    if (!w) {
      panel.innerHTML = `
        <div class="summary-header"><h2>${escapeHtml(t('weapon.detailTitle'))}</h2></div>
        <p class="empty-slot-hint">${escapeHtml(t('weapon.detailEmpty'))}</p>
      `;
      return;
    }

    const slotsHtml = window.UiIcons ? window.UiIcons.renderSlotPips(w.slots) : w.slots;

    let extraHtml = '';
    if (w.sharpness) {
      extraHtml += `
        <h3 class="detail-section-title">Sharpness (+0 / +1)</h3>
        <div class="sharpness-wrap">
          <div style="display:flex;align-items:center;gap:8px;"><span style="font-size:0.8rem;color:var(--color-text-muted);width:26px;">+0</span>${renderSharpnessBar(w.sharpness['+0'])}</div>
          <div style="display:flex;align-items:center;gap:8px;"><span style="font-size:0.8rem;color:var(--color-text-muted);width:26px;">+1</span>${renderSharpnessBar(w.sharpness['+1'])}</div>
        </div>
      `;
    }
    if (w.shelling) extraHtml += `<p style="margin:10px 0 0;"><strong>Shelling:</strong> ${escapeHtml(w.shelling)}</p>`;
    if (w.phial) extraHtml += `<p style="margin:10px 0 0;"><strong>Phial:</strong> ${escapeHtml(w.phial)}</p>`;
    if (w.notes) extraHtml += `<p style="margin:10px 0 0;display:flex;align-items:center;gap:8px;"><strong>Notes:</strong> ${renderNoteIcons(w.notes)}</p>`;
    if (w.songs) {
      const songRows = Object.entries(w.songs).map(([seq, eff]) =>
        `<li>${renderNoteIcons(seq)}<strong>${escapeHtml(eff)}</strong></li>`
      ).join('');
      extraHtml += `<h3 class="detail-section-title">Melody Songs</h3><ul class="detail-list">${songRows}</ul>`;
    }
    if (w.arcShot || w.charge || w.coatings) {
      extraHtml += `<h3 class="detail-section-title">Bow Specs</h3><ul class="detail-list">`;
      if (w.arcShot) extraHtml += `<li><span>Arc Shot</span><strong>${escapeHtml(w.arcShot)}</strong></li>`;
      if (w.charge) extraHtml += `<li><span>Charge</span><strong>${escapeHtml(w.charge.join(' → '))}</strong></li>`;
      if (w.coatings) extraHtml += `<li><span>Coatings</span><strong>${escapeHtml(w.coatings.join(', '))}</strong></li>`;
      extraHtml += `</ul>`;
    }
    if (w.reload || w.recoil || w.drift) {
      extraHtml += `<h3 class="detail-section-title">Bowgun Specs</h3><ul class="detail-list">`;
      if (w.reload) extraHtml += `<li><span>Reload</span><strong>${escapeHtml(w.reload)}</strong></li>`;
      if (w.recoil) extraHtml += `<li><span>Recoil</span><strong>${escapeHtml(w.recoil)}</strong></li>`;
      if (w.drift) extraHtml += `<li><span>Deviation</span><strong>${escapeHtml(w.drift)}</strong></li>`;
      if (w.crouchFire) extraHtml += `<li><span>Crouch Fire</span><strong>${escapeHtml(w.crouchFire.join(', '))}</strong></li>`;
      if (w.rapidFire) {
        const rfText = w.rapidFire.map((r) => `${r[0]} (x${r[1]}, ${r[2]})`).join(', ');
        extraHtml += `<li><span>Rapid Fire</span><strong>${escapeHtml(rfText)}</strong></li>`;
      }
      extraHtml += `</ul>`;
    }
    if (w.ammo) {
      extraHtml += renderAmmoTable(w.ammo);
    }

    const previewHtml = w.previewImage
      ? `<div class="weapon-preview-box" id="weaponPreviewBox">
           <div class="weapon-sprite-stage" id="weaponSpriteStage" role="img" aria-label="360 preview of ${escapeHtml(w.name)}"></div>
           <div class="weapon-preview-controls">
             <span id="weaponPreviewHint">${escapeHtml(t('weapon.loadingPreview'))}</span>
             <button type="button" id="weaponSpinBtn" class="btn btn-secondary" style="min-height:32px;padding:0 12px;font-size:0.82rem;">${escapeHtml(t('weapon.spinStart'))}</button>
           </div>
         </div>`
      : '';

    const iconPath = window.UiIcons ? window.UiIcons.getWeaponIconPath(w.type, w.rarity) : null;

    panel.innerHTML = `
      <div class="summary-header">
        <div class="mat-name-wrap" style="gap:10px;">
          ${iconPath ? `<img src="${escapeHtml(iconPath)}" alt="" class="equip-icon" style="width:28px;height:28px;">` : ''}
          <h2>${escapeHtml(w.name)}</h2>
        </div>
        <span class="meta-pill">Rarity ${w.rarity}</span>
      </div>
      ${previewHtml}
      <div class="summary-metrics">
        <div class="metric-box"><span>${escapeHtml(t('weapon.attackLabel'))}</span><strong>${w.attack}</strong></div>
        <div class="metric-box"><span>${escapeHtml(t('weapon.affSlotsLabel'))}</span><strong>${formatSigned(w.affinity)}% • ${w.slots}S</strong></div>
      </div>
      <div class="armor-meta-row">
        <span class="meta-pill">${escapeHtml(w.typeLabel)}</span>
        ${w.special ? `<span class="skill-chip pos">${escapeHtml(w.special)}</span>` : '<span class="meta-pill">Raw / No Element</span>'}
        ${slotsHtml}
      </div>
      ${extraHtml}
      <h3 class="detail-section-title">${escapeHtml(t('weapon.treeTitle'))}</h3>
      <div class="tree-box" id="weaponTreeBox"><span class="empty-slot-hint">Loading...</span></div>
      ${renderMaterialList(t('weapon.craftTitle'), w.craft)}
      ${renderMaterialList(t('weapon.upgradeTitle'), w.upgrade)}
    `;

    if (w.previewImage) {
      initWeaponSpriteViewer(panel, `assets/weapons/${w.previewImage}`);
    }

    try {
      const treeRes = await window.WeaponApi.fetchWeaponTree(w.id);
      const tree = treeRes.data;
      const treeBox = panel.querySelector('#weaponTreeBox');
      if (!treeBox) return;

      const ancestorsHtml = tree.ancestors.length
        ? tree.ancestors.map((a) => `<button type="button" class="upgrade-chip-btn" data-jump-id="${a.id}">${escapeHtml(a.name)}</button><span>→</span>`).join('')
        : '';

      const descendantsHtml = tree.descendants.length
        ? renderDescendantBranch(tree.descendants)
        : `<p class="empty-slot-hint" style="margin-top:4px;">${escapeHtml(t('weapon.treeFinal'))}</p>`;

      treeBox.innerHTML = `
        <div class="tree-ancestors">
          ${ancestorsHtml}
          <span class="meta-pill" style="border-color:var(--color-accent);color:var(--color-accent);font-weight:600;">${escapeHtml(tree.current.name)}</span>
        </div>
        ${descendantsHtml}
      `;

      treeBox.querySelectorAll('button[data-jump-id]').forEach((btn) => {
        btn.addEventListener('click', () => onSelectWeaponById(btn.getAttribute('data-jump-id')));
      });
    } catch {
      const treeBox = panel.querySelector('#weaponTreeBox');
      if (treeBox) treeBox.innerHTML = `<span class="empty-slot-hint">${escapeHtml(t('weapon.treeEmpty'))}</span>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const typePills = document.getElementById('weaponTypePills');
    const rarityPills = document.getElementById('weaponRarityPills');
    const countLabel = document.getElementById('weaponCountLabel');
    const searchInput = document.getElementById('weaponSearchInput');
    const specialFilter = document.getElementById('weaponSpecialFilter');
    const slotFilter = document.getElementById('weaponSlotFilter');
    const resetBtn = document.getElementById('weaponResetBtn');
    const listContainer = document.getElementById('weaponListContainer');
    const detailPanel = document.getElementById('weaponDetailPanel');
    const searchIconSlot = document.getElementById('weaponSearchIconSlot');

    if (searchIconSlot && window.UiIcons) {
      searchIconSlot.outerHTML = window.UiIcons.getIcon('search');
    }

    let currentType = '';
    let currentRarity = '';
    let currentPage = 1;
    let debounceTimer = null;

    function renderWeaponRarityPills() {
      if (!rarityPills) return;
      const { escapeHtml } = window.DomUtils;
      const sampleType = currentType || 'GS';
      const buttons = [`<button type="button" class="pill-btn${currentRarity === '' ? ' active' : ''}" data-rarity="">${escapeHtml(t('armor.allRarities'))}</button>`];
      for (let r = 1; r <= 7; r += 1) {
        const iconPath = window.UiIcons ? window.UiIcons.getWeaponIconPath(sampleType, r) : null;
        const imgHtml = iconPath ? `<img src="${iconPath}" alt="">` : '';
        const activeClass = String(currentRarity) === String(r) ? ' active' : '';
        buttons.push(`<button type="button" class="pill-btn${activeClass}" data-rarity="${r}">${imgHtml}Rare ${r}</button>`);
      }
      rarityPills.innerHTML = buttons.join('');
    }

    async function selectWeaponById(id) {
      try {
        const res = await window.WeaponApi.fetchWeaponById(id);
        if (res.data) {
          renderWeaponDetail(res.data, detailPanel, selectWeaponById);
        }
      } catch (err) {
        console.error(err);
      }
    }

    async function loadWeapons() {
      const { escapeHtml, formatSigned } = window.DomUtils;
      listContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.loading'))}</div>`;

      try {
        const res = await window.WeaponApi.fetchWeapons({
          type: currentType,
          rarity: currentRarity,
          special: specialFilter.value,
          minSlots: slotFilter.value,
          q: searchInput.value,
          page: currentPage,
          limit: PAGE_SIZE
        });

        const items = res.data || [];
        const meta = res.meta || { total: 0, page: 1, totalPages: 1 };
        countLabel.textContent = t('weapon.foundCount', { n: meta.total });

        if (items.length === 0) {
          listContainer.innerHTML = `<div class="status-banner">${escapeHtml(t('common.notFound'))}</div>`;
          return;
        }

        const rowsHtml = items.map((w) => {
          const slotsHtml = window.UiIcons ? window.UiIcons.renderSlotPips(w.slots) : w.slots;
          const wIconPath = window.UiIcons ? window.UiIcons.getWeaponIconPath(w.type, w.rarity) : null;
          const sharpHtml = w.sharpness
            ? `<div class="sharpness-wrap">${renderSharpnessBar(w.sharpness['+0'])}${renderSharpnessBar(w.sharpness['+1'])}</div>`
            : w.notes
              ? renderNoteIcons(w.notes)
              : `<span class="meta-pill">${escapeHtml(w.arcShot || w.reload || '-')}</span>`;

          return `
            <tr data-weapon-id="${w.id}" style="cursor:pointer;">
              <td>
                <div class="mat-name-wrap" style="gap:10px;">
                  ${wIconPath ? `<img src="${escapeHtml(wIconPath)}" alt="" class="equip-icon" loading="lazy">` : ''}
                  <div>
                    <strong>${escapeHtml(w.name)}</strong>
                    <div style="font-size:0.8rem;color:var(--color-text-muted);">${escapeHtml(w.type)} • Rarity ${w.rarity}</div>
                  </div>
                </div>
              </td>
              <td><strong>${w.attack}</strong></td>
              <td>${formatSigned(w.affinity)}%</td>
              <td>${w.special ? `<span class="skill-chip pos">${escapeHtml(w.special)}</span>` : '-'}</td>
              <td>${sharpHtml}</td>
              <td>${slotsHtml}</td>
            </tr>
          `;
        }).join('');

        listContainer.innerHTML = `
          <div class="table-card">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>${escapeHtml(t('weapon.colName'))}</th>
                    <th>Attack</th>
                    <th>Aff.</th>
                    <th>${escapeHtml(t('weapon.colElement'))}</th>
                    <th>${escapeHtml(t('weapon.colSharpness'))}</th>
                    <th>${escapeHtml(t('weapon.colSlots'))}</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div class="pagination-bar">
              <span style="color:var(--color-text-muted);font-size:0.88rem;">${escapeHtml(t('armor.pageOf', { p: meta.page, tp: meta.totalPages }))}</span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-secondary" id="weaponPrevBtn" ${meta.page <= 1 ? 'disabled' : ''}>${escapeHtml(t('common.prev'))}</button>
                <button type="button" class="btn btn-secondary" id="weaponNextBtn" ${meta.page >= meta.totalPages ? 'disabled' : ''}>${escapeHtml(t('common.next'))}</button>
              </div>
            </div>
          </div>
        `;

        const byId = new Map(items.map((w) => [String(w.id), w]));
        const rows = listContainer.querySelectorAll('tr[data-weapon-id]');
        rows.forEach((row) => {
          row.addEventListener('click', () => {
            rows.forEach((r) => r.classList.remove('active-row'));
            row.classList.add('active-row');
            const weapon = byId.get(row.getAttribute('data-weapon-id'));
            renderWeaponDetail(weapon, detailPanel, selectWeaponById);
          });
        });

        if (rows.length > 0) {
          rows[0].classList.add('active-row');
          renderWeaponDetail(items[0], detailPanel, selectWeaponById);
        }

        const prevBtn = document.getElementById('weaponPrevBtn');
        const nextBtn = document.getElementById('weaponNextBtn');
        if (prevBtn) prevBtn.addEventListener('click', () => { currentPage -= 1; loadWeapons(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { currentPage += 1; loadWeapons(); });
      } catch (err) {
        listContainer.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
      }
    }

    try {
      const [metaRes, spritesRes] = await Promise.all([
        window.WeaponApi.fetchWeaponMeta(),
        window.WeaponApi.fetchWeaponSprites().catch(() => ({ data: {} }))
      ]);
      spriteMap = spritesRes.data || {};
      const meta = metaRes.data || {};

      (meta.types || []).forEach((wt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const iconPath = window.UiIcons ? window.UiIcons.getWeaponIconPath(wt.key) : null;
        btn.className = iconPath ? 'pill-btn pill-icon-only' : 'pill-btn';
        btn.setAttribute('data-type', wt.key);
        btn.title = `${wt.label} (${wt.count})`;
        btn.setAttribute('aria-label', `${wt.label} (${wt.count})`);
        btn.innerHTML = iconPath ? `<img src="${iconPath}" alt="${wt.key}">` : `<span>${wt.key} (${wt.count})</span>`;
        typePills.appendChild(btn);
      });

      renderWeaponRarityPills();

      (meta.specials || []).forEach((sp) => {
        const opt = document.createElement('option');
        opt.value = sp;
        opt.textContent = sp;
        specialFilter.appendChild(opt);
      });

      typePills.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-type]');
        if (!btn) return;
        typePills.querySelectorAll('.pill-btn').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        currentType = btn.getAttribute('data-type') || '';
        currentPage = 1;
        renderWeaponRarityPills();
        loadWeapons();
      });

      if (rarityPills) {
        rarityPills.addEventListener('click', (event) => {
          const btn = event.target.closest('button[data-rarity]');
          if (!btn) return;
          currentRarity = btn.getAttribute('data-rarity') || '';
          currentPage = 1;
          renderWeaponRarityPills();
          loadWeapons();
        });
      }

      function onFilterChange() {
        currentPage = 1;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(loadWeapons, 180);
      }

      searchInput.addEventListener('input', onFilterChange);
      specialFilter.addEventListener('change', onFilterChange);
      slotFilter.addEventListener('change', onFilterChange);

      resetBtn.addEventListener('click', () => {
        currentType = '';
        currentRarity = '';
        currentPage = 1;
        searchInput.value = '';
        specialFilter.value = '';
        slotFilter.value = '';
        typePills.querySelectorAll('.pill-btn').forEach((el, i) => el.classList.toggle('active', i === 0));
        renderWeaponRarityPills();
        loadWeapons();
      });

      await loadWeapons();
      document.addEventListener('mh3rd:lang-change', () => {
        renderWeaponRarityPills();
        loadWeapons();
      });
    } catch (err) {
      const { escapeHtml } = window.DomUtils;
      listContainer.innerHTML = `<div class="error-banner">${escapeHtml(t('common.error', { msg: err.message }))}</div>`;
    }
  });
})();
