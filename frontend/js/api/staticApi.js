(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document && root.fetch && root.APP_CONFIG && root.APP_CONFIG.STATIC_API) {
    const dataBaseUrl = new URL(root.APP_CONFIG.DATA_BASE_URL || 'data/', root.document.baseURI);
    root.StaticApi = api.createStaticApi(async (fileName) => {
      const response = await root.fetch(new URL(fileName, dataBaseUrl));
      if (!response.ok) throw new Error(`Failed to load ${fileName}: HTTP ${response.status}`);
      return response.json();
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function createStaticApi(loadData) {
    const cache = new Map();

    function data(fileName) {
      if (!cache.has(fileName)) cache.set(fileName, Promise.resolve().then(() => loadData(fileName)));
      return cache.get(fileName);
    }

    function success(value, meta) {
      const response = { ok: true, data: value };
      if (meta) response.meta = meta;
      return response;
    }

    function failure(error) {
      return { ok: false, error };
    }

    function paginate(items, params, defaultLimit, maxLimit) {
      const requestedLimit = Number.parseInt(params.get('limit') || String(defaultLimit), 10);
      const limit = Number.isNaN(requestedLimit) || requestedLimit <= 0
        ? Math.min(items.length || 1, maxLimit)
        : Math.min(requestedLimit, maxLimit);
      const requestedPage = Number.parseInt(params.get('page') || '1', 10);
      const page = Number.isNaN(requestedPage) || requestedPage < 1 ? 1 : requestedPage;
      const totalPages = Math.max(1, Math.ceil(items.length / limit));
      return {
        items: items.slice((page - 1) * limit, page * limit),
        meta: { total: items.length, page, limit, totalPages }
      };
    }

    function text(params, key) {
      return (params.get(key) || '').trim().toLowerCase();
    }

    function number(params, key) {
      const value = params.get(key);
      if (!value) return null;
      const parsed = Number.parseInt(value, 10);
      return Number.isNaN(parsed) ? null : parsed;
    }

    function findById(items, id) {
      return items.find((item) => String(item.id) === String(id));
    }

    function armorMetadata(armors) {
      const types = new Set();
      const ranks = new Set();
      const classes = new Set();
      const series = new Set();
      for (const armor of armors) {
        if (armor.type) types.add(armor.type);
        if (armor.rank) ranks.add(armor.rank);
        if (armor.class) classes.add(armor.class);
        if (armor.series) series.add(armor.series);
      }
      return { total: armors.length, types: [...types], ranks: [...ranks], classes: [...classes], series: [...series].sort() };
    }

    function weaponMetadata(weapons) {
      const types = new Map();
      const rarities = new Set();
      const specials = new Set();
      for (const weapon of weapons) {
        if (!types.has(weapon.type)) types.set(weapon.type, { key: weapon.type, label: weapon.typeLabel, count: 0 });
        types.get(weapon.type).count += 1;
        rarities.add(weapon.rarity);
        if (weapon.special) specials.add(weapon.special.split(' ')[0]);
      }
      return {
        total: weapons.length,
        types: [...types.values()],
        rarities: [...rarities].sort((a, b) => a - b),
        specials: [...specials].sort()
      };
    }

    function charmMetadata(charms) {
      const names = new Set();
      const tables = new Set();
      const skills = new Set();
      for (const charm of charms) {
        if (charm.name) names.add(charm.name);
        if (charm.table) tables.add(charm.table);
        for (const skill of charm.skills || []) {
          if (skill.name) skills.add(skill.name);
        }
      }
      return {
        total: charms.length,
        rarities: [...names],
        tables: [...tables].sort((a, b) => a - b),
        skills: [...skills].sort((a, b) => a.localeCompare(b))
      };
    }

    function monsterMetadata(monsters) {
      const large = monsters.filter((monster) => monster.category === 'Large').length;
      const small = monsters.filter((monster) => monster.category === 'Small').length;
      return { total: monsters.length, categories: ['Large', 'Small'], counts: { Large: large, Small: small } };
    }

    function decorationMetadata(decorations) {
      const skills = new Set();
      const slots = new Set();
      for (const decoration of decorations) {
        slots.add(decoration.slots);
        for (const skill of decoration.skills || []) {
          if (skill.points > 0) skills.add(skill.name);
        }
      }
      return {
        total: decorations.length,
        slots: [...slots].sort((a, b) => a - b),
        skills: [...skills].sort((a, b) => a.localeCompare(b))
      };
    }

    function itemMetadata(items) {
      return {
        total: items.length,
        rarities: [...new Set(items.map((item) => item.rarity))].sort((a, b) => a - b)
      };
    }

    function listArmors(armors, params) {
      const type = text(params, 'type');
      const rank = text(params, 'rank');
      const className = text(params, 'class');
      const series = text(params, 'series');
      const rarity = number(params, 'rarity');
      const query = text(params, 'q');
      const filtered = armors.filter((armor) => {
        if (type && armor.type.toLowerCase() !== type) return false;
        if (rank && armor.rank.toLowerCase() !== rank) return false;
        if (className && !armor.class.toLowerCase().includes(className)) return false;
        if (series && armor.series.toLowerCase() !== series) return false;
        if (rarity !== null && Number(armor.rarity || 1) !== rarity) return false;
        if (query) {
          const haystack = [armor.name, armor.series, ...(armor.skills || []).map((skill) => skill.name)].join(' ').toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      });
      return paginate(filtered, params, 1000, 1000);
    }

    function listWeapons(weapons, params) {
      const type = text(params, 'type');
      const rarity = number(params, 'rarity');
      const special = text(params, 'special');
      const minSlots = number(params, 'minSlots');
      const query = text(params, 'q');
      const filtered = weapons.filter((weapon) => {
        if (type && weapon.type.toLowerCase() !== type) return false;
        if (rarity !== null && weapon.rarity !== rarity) return false;
        if (special && !String(weapon.special || '').toLowerCase().includes(special)) return false;
        if (minSlots !== null && weapon.slots < minSlots) return false;
        if (query) {
          const materials = [
            ...Object.keys(weapon.craft || {}),
            ...Object.keys(weapon.upgrade || {})
          ].filter((key) => key !== 'z');
          const haystack = [weapon.name, weapon.typeLabel, weapon.special, weapon.phial, weapon.shelling, ...materials]
            .filter(Boolean).join(' ').toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      });
      return paginate(filtered, params, 50, 1000);
    }

    function listCharms(charms, params) {
      const skill = text(params, 'skill');
      const skill2 = text(params, 'skill2');
      const minPoints = number(params, 'minPoints');
      const slots = number(params, 'slots');
      const table = number(params, 'table');
      const rarity = text(params, 'rarity');
      const query = text(params, 'q');
      const filtered = charms.filter((charm) => {
        if (rarity && charm.name.toLowerCase() !== rarity) return false;
        if (slots !== null && charm.slots < slots) return false;
        if (table !== null && charm.table !== table) return false;
        if (skill) {
          const match = (charm.skills || []).find((entry) => entry.name.toLowerCase() === skill);
          if (!match || (minPoints !== null && match.value < minPoints)) return false;
        }
        if (skill2 && !(charm.skills || []).some((entry) => entry.name.toLowerCase() === skill2)) return false;
        if (query) {
          const content = [charm.name, ...(charm.skills || []).map((entry) => `${entry.name} ${entry.value}`)].join(' ').toLowerCase();
          if (!content.includes(query)) return false;
        }
        return true;
      });
      return paginate(filtered, params, 30, 100);
    }

    function listMonsters(monsters, params) {
      const category = text(params, 'category');
      const query = text(params, 'q');
      const filtered = monsters.filter((monster) => {
        if (category && monster.category.toLowerCase() !== category) return false;
        if (query) {
          const drops = [
            ...(monster.carves || []).flatMap((carve) => [...(carve.baby || []), ...(carve.low || []), ...(carve.high || [])].map((drop) => drop.itemName)),
            ...(monster.shinies || []).flatMap((shiny) => [...(shiny.low || []), ...(shiny.high || [])].map((drop) => drop.itemName))
          ];
          if (![monster.name, monster.category, ...drops].join(' ').toLowerCase().includes(query)) return false;
        }
        return true;
      });
      return paginate(filtered, params, 60, 200);
    }

    function listDecorations(decorations, params) {
      const skill = text(params, 'skill');
      const maxSlots = number(params, 'maxSlots');
      const query = text(params, 'q');
      const filtered = decorations.filter((decoration) => {
        if (maxSlots !== null && decoration.slots > maxSlots) return false;
        if (skill && !(decoration.skills || []).some((entry) => entry.points > 0 && entry.name.toLowerCase() === skill)) return false;
        if (query && ![decoration.name, ...(decoration.skills || []).map((entry) => entry.name)].join(' ').toLowerCase().includes(query)) return false;
        return true;
      });
      return paginate(filtered, params, 100, 200);
    }

    function listItems(items, params) {
      const rarity = number(params, 'rarity');
      const query = text(params, 'q');
      const filtered = items.filter((item) => {
        if (rarity !== null && item.rarity !== rarity) return false;
        return !query || item.name.toLowerCase().includes(query);
      });
      return paginate(filtered, params, 40, 100);
    }

    function weaponTree(weapons, id) {
      const current = findById(weapons, id);
      if (!current) return null;
      const sameType = weapons.filter((weapon) => weapon.type === current.type);
      const byName = new Map(sameType.map((weapon) => [weapon.name, weapon]));
      const parentOf = new Map();
      for (const weapon of sameType) {
        for (const childName of weapon.upgradesTo || []) {
          if (!parentOf.has(childName)) parentOf.set(childName, weapon);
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

      function buildBranch(weapon, depth) {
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
        descendants: (current.upgradesTo || []).map((name) => buildBranch(byName.get(name), 1)).filter(Boolean)
      };
    }

    function kelbiRewards(rows, params) {
      const slotOptions = Array.from({ length: 10 }, (_, index) => {
        const values = new Set();
        for (const row of rows) values.add(row.rewards[index] || 'Empty');
        return [...values].sort((a, b) => a.localeCompare(b));
      });
      const items = rows.filter((row) =>
        Array.from({ length: 10 }, (_, index) => params.get(`r${index + 1}`) || 'Any')
          .every((expected, index) => !expected || expected === 'Any' || (row.rewards[index] || 'Empty') === expected)
      );
      return {
        items,
        tables: [...new Set(items.map((row) => row.table))].sort((a, b) => a - b),
        slotOptions
      };
    }

    function normalizeSkill(name, skillData) {
      const trimmed = String(name || '').trim();
      if (!trimmed) return '';
      const lower = trimmed.toLowerCase();
      if (skillData.aliases && skillData.aliases[lower]) return skillData.aliases[lower];
      const skill = (skillData.skills || []).find((entry) => entry.name.toLowerCase() === lower);
      return skill ? skill.name : trimmed;
    }

    function resolveActiveSkill(name, points, skillData) {
      const canonical = normalizeSkill(name, skillData);
      const definition = (skillData.skills || []).find((entry) => entry.name.toLowerCase() === canonical.toLowerCase());
      if (!definition || !Array.isArray(definition.bounds)) return null;
      if (points >= 10) {
        const positive = definition.bounds.filter((bound) => bound.points > 0 && points >= bound.points).sort((a, b) => b.points - a.points)[0];
        if (positive) return { activeName: positive.activeName, type: 'positive', description: positive.description || '', descriptionEn: positive.descriptionEn || '' };
      }
      if (points <= -10) {
        const negative = definition.bounds.filter((bound) => bound.points < 0 && points <= bound.points).sort((a, b) => a.points - b.points)[0];
        if (negative) return { activeName: negative.activeName, type: 'negative', description: negative.description || '', descriptionEn: negative.descriptionEn || '' };
      }
      return null;
    }

    async function calculateArmorSkills(body) {
      if (!Array.isArray(body.armorIds)) return failure('armorIds must be an array');
      const [armors, charms, decorations, skillData] = await Promise.all([
        data('armors.json'), data('charms.json'), data('decorations.json'), data('skills.json')
      ]);
      const ids = body.armorIds.map(Number).filter((value) => Number.isInteger(value) && value > 0);
      const selectedArmors = armors.filter((armor) => ids.includes(Number(armor.id)));
      const selectedCharm = body.charmId ? findById(charms, body.charmId) || null : null;
      const selectedDecorations = Array.isArray(body.decorationIds)
        ? body.decorationIds.map((id) => findById(decorations, id)).filter(Boolean)
        : [];
      const skillTotals = new Map();
      let totalSlots = 0;
      let usedSlots = 0;
      let totalDefense = 0;
      const resistances = { fire: 0, water: 0, thunder: 0, ice: 0, dragon: 0 };

      function addSkill(name, points) {
        if (!name || !points) return;
        const canonical = normalizeSkill(name, skillData);
        skillTotals.set(canonical, (skillTotals.get(canonical) || 0) + points);
      }

      for (const armor of selectedArmors) {
        totalSlots += armor.slots || 0;
        totalDefense += armor.defense || 0;
        for (const element of Object.keys(resistances)) resistances[element] += armor[`${element}Res`] || 0;
        for (const skill of armor.skills || []) addSkill(skill.name, skill.value);
      }
      if (selectedCharm) {
        totalSlots += selectedCharm.slots || 0;
        for (const skill of selectedCharm.skills || []) addSkill(skill.name, skill.value);
      }
      for (const decoration of selectedDecorations) {
        usedSlots += decoration.slots || 1;
        for (const skill of decoration.skills || []) addSkill(skill.name, skill.points);
      }

      const skills = [...skillTotals.entries()].map(([name, points]) => {
        const active = resolveActiveSkill(name, points, skillData);
        return {
          name,
          points,
          activeName: active ? active.activeName : null,
          activeType: active ? active.type : null,
          description: active ? active.description : null,
          descriptionEn: active ? active.descriptionEn : null
        };
      }).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
      const activeSkills = skills.filter((skill) => skill.activeName).map((skill) => ({
        skillName: skill.name,
        activeName: skill.activeName,
        points: skill.points,
        type: skill.activeType,
        description: skill.description,
        descriptionEn: skill.descriptionEn
      }));

      return success({
        selectedCount: selectedArmors.length,
        charm: selectedCharm,
        decorations: selectedDecorations,
        totalSlots,
        usedSlots,
        remainingSlots: totalSlots - usedSlots,
        totalDefense,
        resistances,
        activeSkills,
        skills
      });
    }

    async function request(path, options = {}) {
      const url = new URL(path, 'https://mh3rd-static.invalid');
      const method = (options.method || 'GET').toUpperCase();
      const params = url.searchParams;
      const pathname = url.pathname;
      const resource = pathname.match(/^\/api\/(armors|weapons|charms|monsters|decorations|items)(?:\/(.*))?$/);

      if (pathname === '/api/health') return success({ status: 'healthy' });
      if (pathname === '/api/armors/calculate-skills' && method === 'POST') {
        try {
          return await calculateArmorSkills(JSON.parse(options.body || '{}'));
        } catch (error) {
          return failure(error.message || 'Failed to calculate skills');
        }
      }
      if (method !== 'GET') return failure('Method Not Allowed');
      if (pathname === '/api/skills') return success((await data('skills.json')).skills || []);

      if (!resource) return failure(`API endpoint not found: ${method} ${pathname}`);
      const [, name, action] = resource;
      if (name === 'weapons' && action === 'sprites') return success(await data('sprites.json'));
      if (name === 'charms' && action === 'kelbi-rewards') return success(kelbiRewards(await data('kelbiRewards.json'), params));

      const fileNames = { armors: 'armors.json', weapons: 'weapons.json', charms: 'charms.json', monsters: 'monsters.json', decorations: 'decorations.json', items: 'items.json' };
      const items = await data(fileNames[name]);
      if (action === 'meta') {
        if (name === 'armors') return success(armorMetadata(items));
        if (name === 'weapons') return success(weaponMetadata(items));
        if (name === 'charms') return success(charmMetadata(items));
        if (name === 'monsters') return success(monsterMetadata(items));
        if (name === 'decorations') return success(decorationMetadata(items));
        if (name === 'items') return success(itemMetadata(items));
      }
      if (action && name === 'weapons' && /^\d+\/tree$/.test(action)) {
        const tree = weaponTree(items, action.split('/')[0]);
        return tree ? success(tree) : failure('Weapon not found');
      }
      if (action && /^\d+$/.test(action)) {
        const item = findById(items, action);
        const resourceNames = {
          armors: 'Armor',
          weapons: 'Weapon',
          charms: 'Charm',
          monsters: 'Monster',
          decorations: 'Decoration',
          items: 'Item'
        };
        return item ? success(item) : failure(`${resourceNames[name]} not found`);
      }
      if (action) return failure(`API endpoint not found: ${method} ${pathname}`);

      const listFunctions = {
        armors: listArmors,
        weapons: listWeapons,
        charms: listCharms,
        monsters: listMonsters,
        decorations: listDecorations,
        items: listItems
      };
      const filtered = listFunctions[name](items, params);
      return success(filtered.items, filtered.meta);
    }

    return { request };
  }

  return { createStaticApi };
});
