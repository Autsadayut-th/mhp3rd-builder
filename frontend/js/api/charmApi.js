(function (global) {
  function fetchCharms(params = {}) {
    return global.HttpClient.requestJson(`/api/charms${global.HttpClient.buildQuery(params)}`);
  }

  function fetchCharmMeta() {
    return global.HttpClient.requestJson('/api/charms/meta');
  }

  function fetchKelbiRewards(params = {}) {
    return global.HttpClient.requestJson(`/api/charms/kelbi-rewards${global.HttpClient.buildQuery(params)}`);
  }

  global.CharmApi = {
    fetchCharms,
    fetchCharmMeta,
    fetchKelbiRewards
  };
})(window);
