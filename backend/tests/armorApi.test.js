const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { parseArmorCsv } = require('../src/utils/csvToJson');

describe('CSV parser', () => {
  it('parses rows, deduplicates identical lines, and extracts non-zero skills', () => {
    const sampleCsv = [
      'name,series,rank,class,type,slots,skill1_name,skill1_value,skill2_name,skill2_value,skill3_name,skill3_value,skill4_name,skill4_value,note',
      'Yukumo Hat,Yukumo,Low Rank,Blademaster/Gunner,Head,0,Expert,2,Protection,2,Whim,2,,,',
      'Yukumo Hat,Yukumo,Low Rank,Blademaster/Gunner,Head,0,Expert,2,Protection,2,Whim,2,,,'
    ].join('\n');

    const rows = parseArmorCsv(sampleCsv);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].type, 'head');
    assert.equal(rows[0].slots, 0);
    assert.deepEqual(rows[0].skills, [
      { name: 'Expert', value: 2 },
      { name: 'Protection', value: 2 },
      { name: 'Whim', value: 2 }
    ]);
  });
});

describe('MH3rd HTTP API and static server', () => {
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

  it('GET /api/health returns healthy status with CORS header', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.status, 'healthy');
  });

  it('GET /api/armors/meta returns 952 unique armors and 6 types including accessory', async () => {
    const res = await fetch(`${baseUrl}/api/armors/meta`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.total, 952);
    assert.ok(json.data.types.includes('accessory'));
  });

  it('GET /api/armors filters by type and query', async () => {
    const res = await fetch(`${baseUrl}/api/armors?type=head&q=yukumo&limit=10`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.ok(json.data.length >= 1);
    assert.ok(json.data.every((item) => item.type === 'head'));
  });

  it('GET /api/armors/:id returns item or 404 when missing', async () => {
    const foundRes = await fetch(`${baseUrl}/api/armors/1`);
    assert.equal(foundRes.status, 200);
    const foundJson = await foundRes.json();
    assert.equal(foundJson.data.id, 1);

    const missingRes = await fetch(`${baseUrl}/api/armors/999999`);
    assert.equal(missingRes.status, 404);
  });

  it('POST /api/armors/calculate-skills aggregates skills and slots', async () => {
    const res = await fetch(`${baseUrl}/api/armors/calculate-skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ armorIds: [1, 2, 3, 4, 5] })
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.data.selectedCount, 5);
    assert.equal(json.data.totalSlots, 3);
    const protection = json.data.skills.find((s) => s.name === 'Protection');
    assert.equal(protection.points, 10);
  });

  it('POST /api/armors/calculate-skills returns 400 for invalid input', async () => {
    const res = await fetch(`${baseUrl}/api/armors/calculate-skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ armorIds: 'invalid' })
    });
    assert.equal(res.status, 400);
  });

  it('serves frontend static pages and assets on the same port', async () => {
    const htmlRes = await fetch(`${baseUrl}/armor.html`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type'), /text\/html/);

    const cssRes = await fetch(`${baseUrl}/css/tokens.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type'), /text\/css/);

    const jsRes = await fetch(`${baseUrl}/js/api/armorApi.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type'), /javascript/);
  });
});
