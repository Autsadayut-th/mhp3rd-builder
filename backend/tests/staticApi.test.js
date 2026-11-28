const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createApp } = require('../src/app');
const { createStaticApi } = require('../../frontend/js/api/staticApi');

const dataDir = path.join(__dirname, '..', 'src', 'data');
const staticApi = createStaticApi((fileName) =>
  JSON.parse(fs.readFileSync(path.join(dataDir, fileName), 'utf8'))
);

describe('GitHub Pages static API', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = createApp().server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  async function expectSameResponse(endpoint, options = {}) {
    const [staticResult, liveResult] = await Promise.all([
      staticApi.request(endpoint, options),
      fetch(`${baseUrl}${endpoint}`, options).then((response) => response.json())
    ]);
    assert.deepEqual(staticResult, liveResult, endpoint);
  }

  it('matches catalog filters and metadata from the Node API', async () => {
    await expectSameResponse('/api/armors?type=head&q=yukumo&limit=10');
    await expectSameResponse('/api/armors/meta');
    await expectSameResponse('/api/skills');
    await expectSameResponse('/api/weapons/meta');
    await expectSameResponse('/api/weapons/sprites');
    await expectSameResponse('/api/weapons/1/tree');
    await expectSameResponse('/api/charms/meta');
    await expectSameResponse('/api/charms?skill=Expert&minPoints=3&table=1&page=2&limit=5');
    await expectSameResponse('/api/monsters/meta');
    await expectSameResponse('/api/monsters?category=Large&q=Scale');
    await expectSameResponse('/api/decorations/meta');
    await expectSameResponse('/api/items?rarity=4&q=Book');
    await expectSameResponse('/api/items/meta');
    await expectSameResponse('/api/decorations?skill=Stun&maxSlots=2');
    await expectSameResponse('/api/charms/kelbi-rewards?r1=Kelbi+Horn+x1');
  });

  it('matches armor skill calculations and missing-resource responses', async () => {
    await expectSameResponse('/api/armors/calculate-skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ armorIds: [1, 2, 3, 4, 5], charmId: 1, decorationIds: [1, 2] })
    });
    await expectSameResponse('/api/weapons/999999');
  });
});
