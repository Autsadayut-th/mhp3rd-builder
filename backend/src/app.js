const http = require('node:http');
const path = require('node:path');
const defaultConfig = require('./config/env');
const { createArmorRepository } = require('./repositories/armorRepository');
const { createWeaponRepository } = require('./repositories/weaponRepository');
const { createCharmRepository } = require('./repositories/charmRepository');
const { createMonsterRepository } = require('./repositories/monsterRepository');
const { createDecorationRepository } = require('./repositories/decorationRepository');
const { createItemRepository } = require('./repositories/itemRepository');
const { createSkillRepository } = require('./repositories/skillRepository');
const { createArmorService } = require('./services/armorService');
const { createWeaponService } = require('./services/weaponService');
const { createCharmService } = require('./services/charmService');
const { createMonsterService } = require('./services/monsterService');
const { createDecorationService } = require('./services/decorationService');
const { createItemService } = require('./services/itemService');
const { createArmorController } = require('./controllers/armorController');
const { createWeaponController } = require('./controllers/weaponController');
const { createCharmController } = require('./controllers/charmController');
const { createResourceController } = require('./controllers/resourceController');
const { handleApiRoute } = require('./routes/armorRoutes');
const { setCorsHeaders, sendError, serveStaticFile } = require('./utils/httpHelpers');

function createApp(overrides = {}) {
  const config = { ...defaultConfig, ...overrides };

  const armorDataPath = overrides.armorDataPath || path.join(config.dataDir, 'armors.json');
  const weaponDataPath = overrides.weaponDataPath || path.join(config.dataDir, 'weapons.json');
  const charmDataPath = overrides.charmDataPath || path.join(config.dataDir, 'charms.json');
  const monsterDataPath = overrides.monsterDataPath || path.join(config.dataDir, 'monsters.json');
  const decorationDataPath = overrides.decorationDataPath || path.join(config.dataDir, 'decorations.json');
  const itemDataPath = overrides.itemDataPath || path.join(config.dataDir, 'items.json');
  const skillDataPath = overrides.skillDataPath || path.join(config.dataDir, 'skills.json');

  const armorRepository = overrides.armorRepository || createArmorRepository(armorDataPath);
  const weaponRepository = overrides.weaponRepository || createWeaponRepository(weaponDataPath);
  const charmRepository = overrides.charmRepository || createCharmRepository(charmDataPath);
  const monsterRepository = overrides.monsterRepository || createMonsterRepository(monsterDataPath);
  const decorationRepository = overrides.decorationRepository || createDecorationRepository(decorationDataPath);
  const itemRepository = overrides.itemRepository || createItemRepository(itemDataPath);
  const skillRepository = overrides.skillRepository || createSkillRepository(skillDataPath);

  const armorService = createArmorService(armorRepository, charmRepository, decorationRepository, skillRepository);
  const weaponService = createWeaponService(weaponRepository);
  const charmService = createCharmService(charmRepository);
  const monsterService = createMonsterService(monsterRepository);
  const decorationService = createDecorationService(decorationRepository);
  const itemService = createItemService(itemRepository);

  const controllers = {
    armor: createArmorController(armorService, config.corsOrigin),
    weapon: createWeaponController(weaponService, config.corsOrigin),
    charm: createCharmController(charmService, config.corsOrigin),
    skill: skillRepository,
    monster: createResourceController(monsterService, {
      notFoundMessage: 'Monster not found',
      listFn: 'listMonsters',
      getByIdFn: 'getMonsterById',
      mapFilters: (p) => ({ category: p.get('category') || '', q: p.get('q') || '', page: p.get('page') || '1', limit: p.get('limit') || '60' }),
      corsOrigin: config.corsOrigin
    }),
    decoration: createResourceController(decorationService, {
      notFoundMessage: 'Decoration not found',
      listFn: 'listDecorations',
      getByIdFn: 'getDecorationById',
      mapFilters: (p) => ({ skill: p.get('skill') || '', maxSlots: p.get('maxSlots') || '', q: p.get('q') || '', page: p.get('page') || '1', limit: p.get('limit') || '100' }),
      corsOrigin: config.corsOrigin
    }),
    item: createResourceController(itemService, {
      notFoundMessage: 'Item not found',
      listFn: 'listItems',
      getByIdFn: 'getItemById',
      mapFilters: (p) => ({ rarity: p.get('rarity') || '', q: p.get('q') || '', page: p.get('page') || '1', limit: p.get('limit') || '40' }),
      corsOrigin: config.corsOrigin
    })
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const method = req.method.toUpperCase();

      if (method === 'OPTIONS') {
        setCorsHeaders(res, config.corsOrigin);
        res.writeHead(204);
        res.end();
        return;
      }

      if (url.pathname.startsWith('/api/')) {
        const handled = await handleApiRoute(req, res, url, controllers, config.corsOrigin);
        if (!handled) {
          sendError(res, 404, `API endpoint not found: ${method} ${url.pathname}`, config.corsOrigin);
        }
        return;
      }

      if (method !== 'GET' && method !== 'HEAD') {
        sendError(res, 405, 'Method Not Allowed', config.corsOrigin);
        return;
      }

      serveStaticFile(req, res, config.frontendDir, url.pathname);
    } catch (err) {
      sendError(res, 500, err.message || 'Internal Server Error', config.corsOrigin);
    }
  });

  return {
    server,
    config,
    armorService,
    weaponService,
    charmService,
    monsterService,
    decorationService,
    itemService
  };
}

module.exports = { createApp };
