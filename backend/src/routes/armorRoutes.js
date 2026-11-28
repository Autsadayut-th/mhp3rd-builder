const { sendJson } = require('../utils/httpHelpers');

function matchResourceRoute(pathname, prefix, controller, req, res, url) {
  if (pathname === `${prefix}/meta`) {
    controller.getMetadata(req, res);
    return true;
  }
  if (pathname === prefix) {
    controller.getList(req, res, url);
    return true;
  }
  const idMatch = pathname.match(new RegExp(`^${prefix}/(\\d+)$`));
  if (idMatch) {
    controller.getById(req, res, idMatch[1]);
    return true;
  }
  return false;
}

/**
 * Match and dispatch /api/* routes. Returns true if a route handled the request.
 */
async function handleApiRoute(req, res, url, controllers, corsOrigin = '*') {
  const { pathname } = url;
  const method = req.method.toUpperCase();

  if (pathname === '/api/health' && method === 'GET') {
    sendJson(res, 200, { ok: true, data: { status: 'healthy', timestamp: new Date().toISOString() } }, corsOrigin);
    return true;
  }

  if (pathname === '/api/armors/calculate-skills' && method === 'POST') {
    await controllers.armor.calculateSkills(req, res);
    return true;
  }

  if (method !== 'GET') return false;

  if (pathname === '/api/skills' && controllers.skill) {
    sendJson(res, 200, { ok: true, data: controllers.skill.findAll() }, corsOrigin);
    return true;
  }

  if (matchResourceRoute(pathname, '/api/armors', {
    getMetadata: controllers.armor.getArmorMetadata,
    getList: controllers.armor.getArmors,
    getById: controllers.armor.getArmorById
  }, req, res, url)) return true;

  if (controllers.weapon) {
    if (pathname === '/api/weapons/sprites') {
      controllers.weapon.getWeaponSprites(req, res);
      return true;
    }
    const treeMatch = pathname.match(/^\/api\/weapons\/(\d+)\/tree$/);
    if (treeMatch) {
      controllers.weapon.getWeaponTree(req, res, treeMatch[1]);
      return true;
    }
    if (matchResourceRoute(pathname, '/api/weapons', {
      getMetadata: controllers.weapon.getWeaponMetadata,
      getList: controllers.weapon.getWeapons,
      getById: controllers.weapon.getWeaponById
    }, req, res, url)) return true;
  }

  if (controllers.charm) {
    if (pathname === '/api/charms/kelbi-rewards') {
      controllers.charm.getKelbiRewards(req, res, url);
      return true;
    }
    if (matchResourceRoute(pathname, '/api/charms', {
      getMetadata: controllers.charm.getCharmMetadata,
      getList: controllers.charm.getCharms,
      getById: controllers.charm.getCharmById
    }, req, res, url)) return true;
  }

  if (controllers.monster && matchResourceRoute(pathname, '/api/monsters', controllers.monster, req, res, url)) return true;
  if (controllers.decoration && matchResourceRoute(pathname, '/api/decorations', controllers.decoration, req, res, url)) return true;
  if (controllers.item && matchResourceRoute(pathname, '/api/items', controllers.item, req, res, url)) return true;

  return false;
}

module.exports = { handleApiRoute };
