const { paginate } = require('../utils/pagination');

function createWeaponService(weaponRepository) {
  function listWeapons(filters = {}) {
    const {
      type = '',
      rarity = '',
      special = '',
      minSlots = '',
      q = '',
      page = 1,
      limit = 50
    } = filters;

    const normType = String(type).trim().toLowerCase();
    const normRarity = rarity !== '' ? Number.parseInt(rarity, 10) : null;
    const normSpecial = String(special).trim().toLowerCase();
    const normMinSlots = minSlots !== '' ? Number.parseInt(minSlots, 10) : null;
    const keyword = String(q).trim().toLowerCase();

    const filtered = weaponRepository.findAll().filter((w) => {
      if (normType && w.type.toLowerCase() !== normType) return false;
      if (normRarity !== null && !Number.isNaN(normRarity) && w.rarity !== normRarity) return false;
      if (normSpecial && !String(w.special || '').toLowerCase().includes(normSpecial)) return false;
      if (normMinSlots !== null && !Number.isNaN(normMinSlots) && w.slots < normMinSlots) return false;
      if (keyword) {
        const mats = [
          ...Object.keys(w.craft || {}),
          ...Object.keys(w.upgrade || {})
        ].filter((k) => k !== 'z');
        const haystack = [w.name, w.typeLabel, w.special, w.phial, w.shelling, ...mats]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      return true;
    });

    return paginate(filtered, page, limit, 1000);
  }

  function getWeaponById(id) {
    return weaponRepository.findById(id);
  }

  function getMetadata() {
    return weaponRepository.getMetadata();
  }

  function getSprites() {
    return weaponRepository.getSprites();
  }

  function getWeaponTree(id) {
    const current = weaponRepository.findById(id);
    if (!current) return null;

    const sameType = weaponRepository.findAll().filter((w) => w.type === current.type);
    const byName = new Map(sameType.map((w) => [w.name, w]));
    const parentOf = new Map();

    for (const w of sameType) {
      for (const childName of w.upgradesTo || []) {
        if (!parentOf.has(childName)) {
          parentOf.set(childName, w);
        }
      }
    }

    const ancestors = [];
    let cursor = parentOf.get(current.name);
    const visited = new Set([current.name]);
    while (cursor && !visited.has(cursor.name)) {
      visited.add(cursor.name);
      ancestors.unshift({ id: cursor.id, name: cursor.name, rarity: cursor.rarity, attack: cursor.attack });
      cursor = parentOf.get(cursor.name);
    }

    function buildBranch(weapon, depth = 0) {
      if (!weapon || depth > 5) return null;
      return {
        id: weapon.id,
        name: weapon.name,
        rarity: weapon.rarity,
        attack: weapon.attack,
        special: weapon.special,
        children: (weapon.upgradesTo || [])
          .map((childName) => buildBranch(byName.get(childName), depth + 1))
          .filter(Boolean)
      };
    }

    return {
      ancestors,
      current: { id: current.id, name: current.name, rarity: current.rarity, attack: current.attack },
      descendants: (current.upgradesTo || [])
        .map((childName) => buildBranch(byName.get(childName), 1))
        .filter(Boolean)
    };
  }

  return {
    listWeapons,
    getWeaponById,
    getMetadata,
    getSprites,
    getWeaponTree
  };
}

module.exports = { createWeaponService };
