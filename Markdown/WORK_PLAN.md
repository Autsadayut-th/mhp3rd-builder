# แผนการทำงานโปรเจกต์ Monster Hunter 3rd PSP (`mh3rd`)

เอกสารฉบับนี้สรุปสถาปัตยกรรมเป้าหมายและแผนการพัฒนาเป็นระยะ (Phased Roadmap) เพื่อแยกโครงสร้าง **Backend** และ **Frontend** อย่างเป็นระบบ และรองรับการขยายข้อมูลเกมในอนาคต

---

## 1. สถานะปัจจุบันของโปรเจกต์ (Baseline)

- **โครงสร้างเดิม:** Static HTML/CSS/JS ทั้งหมดอยู่ใน Root (`index.html`, `armor.html`, `monster.html`, `style.css`, `armorSelectGrid.js`, `armorTable.js`)
- **ข้อมูลปัจจุบัน:** `src/data/Mh3rdata.json`
  - มี **957 แถว** (นามสกุล `.json` แต่เนื้อหาเป็น **CSV**)
  - ประเภท (`type`): `Head`, `Chest`, `Arms`, `Waist`, `Legs`, `Accessory`
  - ระดับ (`rank`): `Low Rank`, `High Rank`, `All Rank`
  - คลาส (`class`): `Blademaster/Gunner`, `Blademaster`, `Gunner`
- **จุดที่ต้องปรับปรุง:**
  - Frontend อ่านและ Parse CSV เองโดยตรง (ไม่เหมาะเมื่อข้อมูลเพิ่มขึ้น)
  - พบแถวข้อมูลซ้ำใน CSV (เช่น `Chain` ชุดที่ 1 ซ้ำ 2 รอบ) และ `Accessory` ยังไม่ถูกนำไปใช้ใน UI
  - เมนูนำทางมีลิงก์ที่ยังไม่มีไฟล์ (`home.html`, `weapon.html`, `quest.html`) และแท็ก `<header>` อยู่นอก `<body>`
  - `armorTable.js` ยังไม่ได้ถูกเชื่อมต่อใน `armor.html`

---

## 2. สถาปัตยกรรมเป้าหมาย (Target Architecture)

ใช้ **Layered Architecture + Repository Pattern** เพื่อแยกชั้นข้อมูลออกจาก Business Logic และ UI:

```text
mh3rd/
├── Markdown/                          # เอกสารกติกาและแผนงาน (แนะนำใส่ใน .gitignore เมื่อเริ่มใช้ Git)
│   ├── COMMANDS_CHEATSHEET.md
│   └── WORK_PLAN.md
├── backend/
│   ├── package.json
│   └── src/
│       ├── app.js                     # Express/HTTP app, CORS, Static, Error handler
│       ├── server.js                  # Entry point
│       ├── config/env.js              # PORT, DATA_DIR, CORS_ORIGIN
│       ├── data/                      # แยกไฟล์ตามหมวดหมู่ (armors, weapons, monsters, quests, skills)
│       ├── repositories/              # ชั้นอ่าน/Cache/Query ข้อมูล (อนาคตสลับเป็น SQLite/DB ได้ทันที)
│       ├── services/                  # Business Logic (Filter, Search, รวมแต้ม/คำนวณสกิล)
│       ├── controllers/               # รับ Request / Validate / ส่ง Response มาตรฐาน
│       ├── routes/                    # กำหนด API Endpoints
│       └── utils/                     # CSV Parser & Data Normalizer
│   └── tests/                         # Automated tests (node --test)
└── frontend/
    ├── index.html
    ├── armor.html
    ├── monster.html
    ├── css/style.css
    └── js/
        ├── config.js                  # API_BASE_URL
        ├── api/                       # เรียก Backend API (เช่น armorApi.js)
        ├── components/                # UI ร่วม (เช่น navbar.js)
        └── pages/                     # Logic ประจำหน้า (armorSelectGrid.js, armorTable.js)
```

---

## 3. แผนการทำงานทีละระยะ (Roadmap)

### Phase 1: แยกโครงสร้าง Backend & REST API
- [x] สร้างโครงสร้าง `backend/` (`config`, `data`, `repositories`, `services`, `controllers`, `routes`, `utils`, `tests`)
- [x] ย้าย/จัดเตรียมข้อมูล `Mh3rdata.json` เข้า `backend/src/data/` พร้อมทำความสะอาดข้อมูลซ้ำและ Parse เป็น Object + Cache ใน Memory (`armors.json` — 952 รายการ)
- [x] พัฒนา Endpoints พื้นฐาน:
  - `GET /api/health` — ตรวจสอบสถานะเซิร์ฟเวอร์
  - `GET /api/armors` — ดึงรายการชุดเกราะ (รองรับ query: `type`, `rank`, `class`, `q`, `page`, `limit`)
  - `GET /api/armors/meta` & `GET /api/armors/:id`
  - `POST /api/armors/calculate-skills` — รับชิ้นส่วนที่เลือกและคำนวณผลรวมแต้มสกิล (รองรับ `Accessory`)
- [x] เขียน Unit & API Tests ด้วย `node --test`

### Phase 2: แยกโครงสร้าง Frontend & เชื่อมต่อ API
- [x] ย้าย/สร้างไฟล์ HTML/CSS/JS เข้า `frontend/` และจัดหมวดหมู่ `css/`, `js/api/`, `js/components/`, `js/pages/`
- [x] ปรับ `armorSelectGrid.js` และ `armorTable.js` ให้ดึงข้อมูลผ่าน Backend API แทนการอ่านไฟล์ตรง
- [x] แก้ไข HTML พื้นฐาน (`<header>` เข้าใน `<body>`, ลิงก์ `home.html` → `index.html`, แยก Navbar เป็น Component กลาง)
- [x] ลบ/ทำความสะอาดไฟล์เก่าที่ Root หลังผู้ใช้ยืนยัน (ลบ `index.html`, `armor.html`, `monster.html`, `style.css`, `armorSelectGrid.js`, `armorTable.js`, `src/` แล้ว)

### Phase 3: ขยายฐานข้อมูลและฟีเจอร์เกม (Future Scaling)
- [x] เพิ่มไฟล์ข้อมูล `skills.json` (100 สาย) เพื่อแปลงแต้มสกิลรวมเป็น Active Skills (เช่น `+10 / +15 / -10`) และ `decorations.json` (164 เม็ด)
- [x] เพิ่มระบบ **เครื่องราง (Charms — 129,600 ชิ้น)** (`charm.html` + `/api/charms`) และเชื่อมเข้ากับระบบจัดเซตชุดเกราะ
- [x] เพิ่ม **อาวุธครบ 12 สาย (987 ชิ้น)** (`weapon.html` + `/api/weapons`)
- [x] เพิ่ม Domain **มอนสเตอร์ (60 ชนิด + Drop Rates)** (`monster.html` + `/api/monsters`) และ **ไอเทม (813 ชิ้น)** (`item.html` + `/api/items`)
- [ ] เพิ่ม Domain เควส (`quest.html` + `/api/quests`) และ Hitzone มอนสเตอร์เมื่อได้ข้อมูลเพิ่ม
- [ ] พิจารณาย้ายจากไฟล์ CSV/JSON ไปยัง **SQLite** ในชั้น Repository หากข้อมูลมีจำนวนมากหรือมีความสัมพันธ์ซับซ้อน

### Phase 4: คุณภาพโค้ดและ Git Workflow
- [ ] ตั้งค่า `.gitignore` (รวม `node_modules/`, `.env`, และ `Markdown/` หากไม่ต้องการเก็บใน Git)
- [ ] ตรวจสอบ Zero-Error Verification (Start Server + API Tests + Smoke Test หน้าเว็บ) ก่อนส่งมอบทุกครั้ง

---

## 4. ประเด็นที่ตัดสินใจแล้ว (Confirmed Decisions)

1. **Backend Framework:** **Node.js Native `http`** (Zero Dependency, ใช้ `node --test` ในตัว)
2. **รูปแบบไฟล์ข้อมูล:** แปลงจาก `Mh3rdata.json` เป็น `backend/src/data/armors.json` (952 รายการ ไม่ซ้ำ)
3. **การรันระบบ:** **แบบ A (Single-Port + CORS)** — Backend เสิร์ฟทั้ง `/api/*` และไฟล์ใน `frontend/` บนพอร์ต `3000` (พร้อมเปิด CORS เผื่อแยกพอร์ตในอนาคต)

---

## 5. บันทึกความคืบหน้า (Progress Log)

- **2026-11-28:** สร้างโฟลเดอร์ `Markdown/`, ย้าย `COMMANDS_CHEATSHEET.md` เข้ามาเก็บอย่างเป็นระบบ, วิเคราะห์ข้อมูล `Mh3rdata.json` (957 แถว) และจัดทำแผนการทำงานฉบับเริ่มต้น (`WORK_PLAN.md`)
- **2026-11-28 (Phase 1 & 2):** แยกโครงสร้าง `backend/` (Node.js Native Layered Architecture + Repository Pattern) และ `frontend/` (API Client + Shared Navbar + Armor Grid/Table), แปลงข้อมูลเป็น `armors.json` (952 รายการ), และเขียน Unit/API Tests ครบถ้วน
- **2026-11-28 (Cleanup):** ลบไฟล์เดิมที่ไม่ได้ใช้งานใน Root (`index.html`, `armor.html`, `monster.html`, `style.css`, `armorSelectGrid.js`, `armorTable.js`, `src/`) และปรับ `csvToJson.js` ให้รับ path ผ่าน CLI argument
- **2026-11-28 (UI/UX Redesign):** ออกแบบหน้า Frontend ใหม่ด้วย 3-Layer Design Tokens (`tokens.css` ธีม Yukumo Obsidian & Gold), SVG Icons, Hunter Hub (`index.html`), Armor Atelier 2 คอลัมน์ + Sticky Skill Summary + Paginated Codex (`armor.html`), และ Guild Monster Guide (`monster.html`)
- **2026-11-28 (Weapons & Charms Import):** นำเข้าข้อมูลจาก `mhp3db.github.io-main.zip` เป็น `weapons.json` (987 ชิ้น 12 ประเภท) และ `charms.json` (129,600 ชิ้น 12 ตาราง), สร้าง API `/api/weapons` และ `/api/charms`, สร้างหน้า `weapon.html` และ `charm.html` พร้อมระบบสวมใส่เครื่องรางร่วมกับชุดเกราะใน `armor.html`
- **2026-11-28 (Assets Extraction):** แตกไฟล์รูปภาพจาก `mhp3db.github.io-main.zip` เข้า `frontend/assets/` (อาวุธ 419 รูป, โน้ต HH 8 รูป, Sprite Sheets 14 รูป, โลโก้/ไอคอน 4 ไฟล์) และเชื่อมแสดงรูปพรีวิวอาวุธใน `weapon.html`
- **2026-11-28 (Sprite 360° Fix):** แก้การแสดงรูปอาวุธใน `weaponPage.js` และ `style.css` จาก `<img>` เป็น Sprite Frame `221×200px` พร้อมลากหมุนและปุ่มหมุน 360° อัตโนมัติ
- **2026-11-28 (All 6 MHP3DB Extensions):** เพิ่มไอคอนวัตถุดิบ 521 ชิ้น (`sprites.json`), ไอคอนโน้ต HH, ตารางกระสุน Bowgun, ผัง Weapon Upgrade Tree (`/api/weapons/:id/tree`), หน้าคำนวณดาเมจเปรียบเทียบ A vs B (`calculator.html`), และ Kelbi Horn Table Finder (`kelbiRewards.json` + `/api/charms/kelbi-rewards` ใน `charm.html`)
- **2026-11-28 (Calculator Removal):** นำหน้าคำนวณดาเมจ (`calculator.html`, `calculatorPage.js`) เมนูและปุ่มเชื่อมโยงที่เกี่ยวข้องออกตามคำยืนยันของผู้ใช้ (คงระบบรวมสกิลชุดเกราะเดิมไว้ครบถ้วน)
- **2026-11-28 (Sticky Panel Fix):** ปรับ `.summary-panel` ใน `style.css` ให้จำกัดความสูง `calc(100vh - 104px)` และเลื่อนภายในตัวการ์ดเอง (`overflow-y: auto`) เพื่อล็อกการ์ดฝั่งขวาให้อยู่กับที่ขณะเลื่อนตารางฝั่งซ้าย
- **2026-11-28 (Split-Pane Viewport):** เพิ่ม `body.split-page` ใน `weapon.html` และ `style.css` ล็อกหัวเว็บ/ตัวกรอง/การ์ดขวาให้อยู่กับที่ตั้งแต่วินาทีแรก และเลื่อนเฉพาะตารางอาวุธฝั่งซ้ายพร้อม Sticky Table Header บนหน้าจอ Desktop (`>= 1025px`)
- **2026-11-28 (Revert Split-Pane):** ย้อนกลับเอา `body.split-page` ออกตามคำสั่งผู้ใช้ กลับมาใช้ Layout หน้าเว็บปกติคู่กับ Sticky `.summary-panel` (`max-height: calc(100vh - 104px)`)
- **2026-11-28 (Full-Height Panel):** นำ `max-height` และ Scrollbar ภายใน `.summary-panel` ออกเพื่อให้การ์ดฝั่งขวายาวเต็มเนื้อหาแบบเดิมตามคำสั่งผู้ใช้
- **2026-11-28 (MHP3DB-master Full Import):** นำเข้าข้อมูลมอนสเตอร์ 60 ชนิด (`monsters.json`), สกิล 100 สาย (`skills.json`), เพชรเจาะรู 164 เม็ด (`decorations.json`), ไอเทม 813 ชิ้น (`items.json`), อัปเกรดค่า Defense/Res ให้ชุดเกราะ 892/952 ชิ้น, และไอคอน 1,013 รูป พร้อมหน้า `monster.html`, `item.html` และระบบใส่เพชร + Active Skills ใน `armor.html`
- **2026-11-28 (UI/UX Elevation):** เพิ่ม `favicon.ico` + โลโก้ในเครื่อง (`index.html`), เมนูพับได้บนมือถือ + Footer กลาง (`navbar.js`), ไอคอนเกราะตาม Rarity + ปุ่มใส่ครบเซต + แชร์ลิงก์ URL + วัตถุดิบรวม (`armor.html`), ไฮไลต์แถวที่เลือก + Auto-select ตัวแรก (`weapon/monster/item`), และลิงก์เชื่อมวัตถุดิบไปค้นหามอนสเตอร์ที่ดรอป (`monster.html?q=...`)
- **2026-11-28 (Skill Descriptions & Filter Icons):** เติมคำอธิบายภาษาไทยครบทั้ง 100 สายสกิล (206 ระดับ) ใน `skills.json`, เพิ่มแท็บ "คู่มือสกิล (100)" + คำอธิบายสกิลใน `armor.html`, และใส่ไอคอนอาวุธ 12 สาย + ไอคอนชิ้นส่วนเกราะและ Rarity 1–7 ลงในปุ่ม Filter ของ `weapon.html` และ `armor.html`
- **2026-11-28 (Custom Brand & TH/EN i18n):** สร้าง SVG Favicon (`favicon.svg`) และโลโก้กิลด์ใหม่ (`guild-logo.png`) ลบไฟล์แบรนด์เดิมของ mhp3db ออก, เพิ่มระบบสลับภาษา `TH | EN` (`translations.js` + `navbar.js`), และเพิ่มคำอธิบายสกิลภาษาอังกฤษ (`descriptionEn`) ครบ 100 สาย
- **2026-11-28 (Icon-Only Weapons & Complete i18n):** ปรับปุ่มกรอง 12 สายอาวุธ (`GS..Bow`) เป็นไอคอนล้วน (`.pill-icon-only`) พร้อม Tooltip และเก็บกวาดข้อความภาษาไทยที่ค้างใน JS ทั้งหมดเข้า `translations.js` ครบ 100%
- **2026-11-28 (Searchable Decoration Picker):** เปลี่ยน `<select id="decSelect">` ใน `armorSelectGrid.js` เป็น Searchable Decoration Picker พร้อมช่องค้นหาชื่อเพชร/สกิล, ปุ่มกรองสล็อต `All/1S/2S/3S`, ชิปแนะนำสกิลที่ใกล้ครบ 10 แต้ม (`0 < pts < 10`), รายการเพชรแบบเลื่อนพร้อมไอคอนและปุ่ม `+ ใส่`/`+ Equip` ในคลิกเดียว, รองรับภาษา `TH | EN` ครบใน `translations.js` และสไตล์ใน `style.css`
