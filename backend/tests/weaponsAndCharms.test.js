const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { parseCharmSkill } = require('../src/utils/importMhp3db');

describe('MHP3DB importer helpers', () => {
  it('parses positive and negative charm skill strings', () => {
    assert.deepEqual(parseCharmSkill('Artillery 3'), { name: 'Artillery', value: 3 });
    assert.deepEqual(parseCharmSkill('Poison -5'), { name: 'Poison', value: -5 });
    assert.equal(parseCharmSkill(''), null);
  });
});

describe('Weapons and Charms APIs', () => {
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

  it('GET /api/weapons/meta returns 987 weapons across 12 weapon types', async () => {
    const res = await fetch(`${baseUrl}/api/weapons/meta`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.total, 987);
    assert.equal(json.data.types.length, 12);
  });

  it('GET /api/weapons filters by type and query and GET /api/weapons/:id works', async () => {
    const res = await fetch(`${baseUrl}/api/weapons?type=GS&q=yukumo&limit=10`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.ok(json.data.length >= 1);
    assert.ok(json.data.every((w) => w.type === 'GS'));

    const detailRes = await fetch(`${baseUrl}/api/weapons/${json.data[0].id}`);
    assert.equal(detailRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/api/weapons/999999`);
    assert.equal(missingRes.status, 404);
  });

  it('GET /api/charms/meta returns 129600 charms and 12 tables', async () => {
    const res = await fetch(`${baseUrl}/api/charms/meta`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.total, 129600);
    assert.equal(json.data.tables.length, 12);
  });

  it('GET /api/charms filters by skill, minPoints, and table with pagination', async () => {
    const res = await fetch(`${baseUrl}/api/charms?skill=Artillery&minPoints=3&table=1&limit=10`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.length, 10);
    assert.ok(json.data.every((c) => c.table === 1));
    assert.ok(json.data.every((c) => c.skills.some((s) => s.name === 'Artillery' && s.value >= 3)));
  });

  it('POST /api/armors/calculate-skills combines armorIds and charmId', async () => {
    const res = await fetch(`${baseUrl}/api/armors/calculate-skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ armorIds: [1], charmId: 1 })
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.selectedCount, 1);
    assert.equal(json.data.charm.id, 1);
    assert.ok(json.data.skills.some((s) => s.name === 'Gunnery'));
  });

  it('serves weapon.html, charm.html, spritesheets, notes, and reward images', async () => {
    const weaponRes = await fetch(`${baseUrl}/weapon.html`);
    assert.equal(weaponRes.status, 200);

    const charmRes = await fetch(`${baseUrl}/charm.html`);
    assert.equal(charmRes.status, 200);

    const imgRes = await fetch(`${baseUrl}/assets/talismans/Common%20Talisman.png`);
    assert.equal(imgRes.status, 200);
    assert.match(imgRes.headers.get('content-type'), /image\/png/);

    const weaponImgRes = await fetch(`${baseUrl}/assets/weapons/GS/0.png`);
    assert.equal(weaponImgRes.status, 200);
    assert.match(weaponImgRes.headers.get('content-type'), /image\/png/);

    const noteImgRes = await fetch(`${baseUrl}/assets/notes/note_W.png`);
    assert.equal(noteImgRes.status, 200);

    const spriteImgRes = await fetch(`${baseUrl}/assets/spritesheets/PAL_0.png`);
    assert.equal(spriteImgRes.status, 200);

    const rewardImgRes = await fetch(`${baseUrl}/assets/rewards/Kelbi%20Horn.png`);
    assert.equal(rewardImgRes.status, 200);
  });

  it('GET /api/weapons/sprites and /api/weapons/:id/tree work', async () => {
    const spritesRes = await fetch(`${baseUrl}/api/weapons/sprites`);
    assert.equal(spritesRes.status, 200);
    const spritesJson = await spritesRes.json();
    assert.equal(spritesJson.ok, true);
    assert.ok(spritesJson.data['Wyvern Fang']);

    const treeRes = await fetch(`${baseUrl}/api/weapons/2/tree`);
    assert.equal(treeRes.status, 200);
    const treeJson = await treeRes.json();
    assert.equal(treeJson.ok, true);
    assert.ok(Array.isArray(treeJson.data.ancestors));
    assert.ok(Array.isArray(treeJson.data.descendants));
  });

  it('GET /api/charms/kelbi-rewards returns slotOptions and filters by rewards', async () => {
    const res = await fetch(`${baseUrl}/api/charms/kelbi-rewards?r1=Kelbi%20Horn%20x1`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.slotOptions.length, 10);
    assert.ok(json.data.items.length >= 1);
    assert.ok(json.data.items.every((r) => r.rewards[0] === 'Kelbi Horn x1'));
  });
});
