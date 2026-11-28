(function (global) {
  function fetchWeapons(params = {}) {
    return global.HttpClient.requestJson(`/api/weapons${global.HttpClient.buildQuery(params)}`);
  }

  function fetchWeaponMeta() {
    return global.HttpClient.requestJson('/api/weapons/meta');
  }

  function fetchWeaponById(id) {
    return global.HttpClient.requestJson(`/api/weapons/${id}`);
  }

  function fetchWeaponSprites() {
    return global.HttpClient.requestJson('/api/weapons/sprites');
  }

  function fetchWeaponTree(id) {
    return global.HttpClient.requestJson(`/api/weapons/${id}/tree`);
  }

  global.WeaponApi = {
    fetchWeapons,
    fetchWeaponMeta,
    fetchWeaponById,
    fetchWeaponSprites,
    fetchWeaponTree
  };
})(window);
