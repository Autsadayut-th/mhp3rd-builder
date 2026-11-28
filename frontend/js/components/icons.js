(function (global) {
  const ICONS = {
    crest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l7 4v6c0 5-3.2 8.5-7 10-3.8-1.5-7-5-7-10V6l7-4z"/><path d="M9 11l3 3 3-3"/><path d="M12 7v7"/></svg>',
    head: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 14a7 7 0 0 1 14 0v4H5v-4z"/><path d="M9 14v4M15 14v4M12 4v3"/></svg>',
    chest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4l5 3 5-3 3 4-2 4v8H6v-8L4 8l3-4z"/><path d="M12 7v13"/></svg>',
    arms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 5h6l3 5-2 9H7L5 11l1-6z"/><path d="M15 10l4 2-1 6-4 1"/></svg>',
    waist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="14" height="4" rx="1"/><path d="M6 9l-2 10h6l2-6 2 6h6L18 9"/></svg>',
    legs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h4l-1 10 1 6H6l1-6V4zM13 4h4l1 10-1 6h-5l1-6V4z"/></svg>',
    accessory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="6"/><path d="M9 5l3-2 3 2-1 3h-4L9 5z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/></svg>',
    table: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/></svg>',
    monster: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9l3-5 5 3 5-3 3 5-2 9-6 3-6-3-2-9z"/><path d="M9 12h.01M15 12h.01"/></svg>'
  };

  const ARMOR_PREFIX = {
    head: 'hlm',
    chest: 'plt',
    arms: 'arm',
    waist: 'wst',
    legs: 'leg',
    accessory: 'tln'
  };

  const WEAPON_PREFIX = {
    GS: 'gs',
    LS: 'ls',
    SnS: 'sns',
    DB: 'ds',
    Hammer: 'hm',
    HH: 'hh',
    Lance: 'lc',
    GL: 'gl',
    SA: 'sa',
    LBG: 'lbg',
    HBG: 'hbg',
    Bow: 'bow'
  };

  function clampRarity(rarity) {
    const r = Number(rarity) || 1;
    return Math.max(1, Math.min(7, r));
  }

  function getArmorIconPath(type, rarity = null) {
    const prefix = ARMOR_PREFIX[String(type || '').toLowerCase()];
    if (!prefix) return null;
    if (rarity === null || rarity === undefined || rarity === '') {
      return `assets/icons/equipment/${prefix}.png`;
    }
    return `assets/icons/equipment/${prefix}_rare${clampRarity(rarity)}.png`;
  }

  function getWeaponIconPath(type, rarity = null) {
    const prefix = WEAPON_PREFIX[type];
    if (!prefix) return null;
    if (rarity === null || rarity === undefined || rarity === '') {
      return `assets/icons/equipment/${prefix}.png`;
    }
    return `assets/icons/equipment/${prefix}_rare${clampRarity(rarity)}.png`;
  }

  function getIcon(name, className = 'icon-svg') {
    const svg = ICONS[name] || ICONS.crest;
    return `<span class="${className}">${svg}</span>`;
  }

  function renderSlotPips(slots) {
    const count = Math.max(0, Math.min(3, Number(slots) || 0));
    const label = global.I18n ? global.I18n.t('common.slotsCount', { n: count }) : `${count} slots`;
    const pips = [];
    for (let i = 0; i < 3; i += 1) {
      pips.push(`<span class="slot-pip ${i < count ? 'filled' : 'empty'}" aria-hidden="true"></span>`);
    }
    return `<span class="slot-pips" title="${label}">${pips.join('')}<span class="sr-only">${label}</span></span>`;
  }

  global.UiIcons = { getIcon, renderSlotPips, getArmorIconPath, getWeaponIconPath };
})(window);
