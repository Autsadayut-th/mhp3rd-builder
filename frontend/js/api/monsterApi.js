(function (global) {
  function fetchMonsters(params = {}) {
    return global.HttpClient.requestJson(`/api/monsters${global.HttpClient.buildQuery(params)}`);
  }

  function fetchMonsterMeta() {
    return global.HttpClient.requestJson('/api/monsters/meta');
  }

  function fetchMonsterById(id) {
    return global.HttpClient.requestJson(`/api/monsters/${id}`);
  }

  global.MonsterApi = {
    fetchMonsters,
    fetchMonsterMeta,
    fetchMonsterById
  };
})(window);
