const { sendJson, sendError } = require('../utils/httpHelpers');

function createWeaponController(weaponService, corsOrigin = '*') {
  function getWeapons(req, res, url) {
    const params = url.searchParams;
    const result = weaponService.listWeapons({
      type: params.get('type') || '',
      rarity: params.get('rarity') || '',
      special: params.get('special') || '',
      minSlots: params.get('minSlots') || '',
      q: params.get('q') || '',
      page: params.get('page') || '1',
      limit: params.get('limit') || '50'
    });
    sendJson(res, 200, { ok: true, data: result.items, meta: result.meta }, corsOrigin);
  }

  function getWeaponMetadata(req, res) {
    sendJson(res, 200, { ok: true, data: weaponService.getMetadata() }, corsOrigin);
  }

  function getWeaponById(req, res, id) {
    const weapon = weaponService.getWeaponById(id);
    if (!weapon) {
      sendError(res, 404, 'Weapon not found', corsOrigin);
      return;
    }
    sendJson(res, 200, { ok: true, data: weapon }, corsOrigin);
  }

  function getWeaponSprites(req, res) {
    sendJson(res, 200, { ok: true, data: weaponService.getSprites() }, corsOrigin);
  }

  function getWeaponTree(req, res, id) {
    const tree = weaponService.getWeaponTree(id);
    if (!tree) {
      sendError(res, 404, 'Weapon not found', corsOrigin);
      return;
    }
    sendJson(res, 200, { ok: true, data: tree }, corsOrigin);
  }

  return { getWeapons, getWeaponMetadata, getWeaponById, getWeaponSprites, getWeaponTree };
}

module.exports = { createWeaponController };
