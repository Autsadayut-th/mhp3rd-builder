const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

describe('Monsters, Items, Decorations, and Active Skills APIs', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    server = app.server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/monsters/meta and /api/monsters return 60 monsters and filter by drop item', async () => {
    const metaRes = await fetch(`${baseUrl}/api/monsters/meta`);
    assert.equal(metaRes.status, 200);
    const metaJson = await metaRes.json();
    assert.equal(metaJson.data.total, 60);

    const listRes = await fetch(`${baseUrl}/api/monsters?category=Large&q=Rathalos`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.ok(listJson.data.length >= 1);
    assert.ok(listJson.data.some((m) => m.name === 'Rathalos'));

    const missingRes = await fetch(`${baseUrl}/api/monsters/999999`);
    assert.equal(missingRes.status, 404);
  });

  it('GET /api/decorations/meta and /api/decorations return 164 decorations', async () => {
    const metaRes = await fetch(`${baseUrl}/api/decorations/meta`);
    assert.equal(metaRes.status, 200);
    const metaJson = await metaRes.json();
    assert.equal(metaJson.data.total, 164);

    const listRes = await fetch(`${baseUrl}/api/decorations?maxSlots=1&skill=Attack`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.ok(listJson.data.length >= 1);
    assert.ok(listJson.data.every((d) => d.slots <= 1));
  });

  it('GET /api/items/meta and /api/items return 813 items', async () => {
    const metaRes = await fetch(`${baseUrl}/api/items/meta`);
    assert.equal(metaRes.status, 200);
    const metaJson = await metaRes.json();
    assert.equal(metaJson.data.total, 813);

    const listRes = await fetch(`${baseUrl}/api/items?q=Rathalos`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.ok(listJson.data.length >= 1);
  });

  it('GET /api/skills returns 100 skill trees with descriptions and GET /api/armors?rarity filters', async () => {
    const res = await fetch(`${baseUrl}/api/skills`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.data.length, 100);
    assert.ok(json.data.every((s) => typeof s.description === 'string' && s.description.length > 0));
    assert.ok(json.data.every((s) => typeof s.descriptionEn === 'string' && s.descriptionEn.length > 0));

    const armorRareRes = await fetch(`${baseUrl}/api/armors?rarity=1&limit=10`);
    assert.equal(armorRareRes.status, 200);
    const armorRareJson = await armorRareRes.json();
    assert.ok(armorRareJson.data.length >= 1);
    assert.ok(armorRareJson.data.every((a) => Number(a.rarity) === 1));
  });

  it('POST /api/armors/calculate-skills resolves activeSkills, defense, resistances, and decorations', async () => {
    const res = await fetch(`${baseUrl}/api/armors/calculate-skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        armorIds: [1, 2, 3, 4, 5],
        charmId: 1,
        decorationIds: [1, 1]
      })
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.decorations.length, 2);
    assert.ok(json.data.usedSlots >= 2);
    assert.ok(json.data.totalDefense >= 0);
    assert.ok(Array.isArray(json.data.activeSkills));
    assert.ok(json.data.activeSkills.some((s) => s.skillName === 'Protection'));
  });

  it('serves monster.html, item.html, and icon assets', async () => {
    const monsterRes = await fetch(`${baseUrl}/monster.html`);
    assert.equal(monsterRes.status, 200);

    const itemRes = await fetch(`${baseUrl}/item.html`);
    assert.equal(itemRes.status, 200);

    const mIconRes = await fetch(`${baseUrl}/assets/icons/monsters/Jinouga.png`);
    assert.equal(mIconRes.status, 200);

    const elIconRes = await fetch(`${baseUrl}/assets/icons/elements/thunder.png`);
    assert.equal(elIconRes.status, 200);

    const eqIconRes = await fetch(`${baseUrl}/assets/icons/equipment/arm_rare1.png`);
    assert.equal(eqIconRes.status, 200);

    const gsIconRes = await fetch(`${baseUrl}/assets/icons/equipment/gs.png`);
    assert.equal(gsIconRes.status, 200);

    const favRes = await fetch(`${baseUrl}/assets/favicon.svg`);
    assert.equal(favRes.status, 200);
    assert.match(favRes.headers.get('content-type'), /image\/svg\+xml/);

    const logoRes = await fetch(`${baseUrl}/assets/guild-logo.png`);
    assert.equal(logoRes.status, 200);
    assert.match(logoRes.headers.get('content-type'), /image\/png/);

    const i18nRes = await fetch(`${baseUrl}/js/i18n/translations.js`);
    assert.equal(i18nRes.status, 200);
  });
});
