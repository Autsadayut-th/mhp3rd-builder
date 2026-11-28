(function (global) {
  function fetchArmors(params = {}) {
    return global.HttpClient.requestJson(`/api/armors${global.HttpClient.buildQuery(params)}`);
  }

  function fetchArmorMeta() {
    return global.HttpClient.requestJson('/api/armors/meta');
  }

  function fetchDecorations(params = {}) {
    return global.HttpClient.requestJson(`/api/decorations${global.HttpClient.buildQuery(params)}`);
  }

  function fetchSkills() {
    return global.HttpClient.requestJson('/api/skills');
  }

  function calculateArmorSkills(armorIds, charmId = null, decorationIds = []) {
    return global.HttpClient.requestJson('/api/armors/calculate-skills', {
      method: 'POST',
      body: JSON.stringify({ armorIds, charmId, decorationIds })
    });
  }

  global.ArmorApi = {
    fetchArmors,
    fetchArmorMeta,
    fetchDecorations,
    fetchSkills,
    calculateArmorSkills
  };
})(window);
