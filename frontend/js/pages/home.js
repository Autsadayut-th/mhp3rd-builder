(function () {
  document.addEventListener('DOMContentLoaded', async () => {
    if (window.UiIcons) {
      const iconMap = {
        iconCardArmor: 'shield',
        iconCardWeapon: 'crest',
        iconCardCharm: 'accessory'
      };
      Object.entries(iconMap).forEach(([id, iconName]) => {
        const el = document.getElementById(id);
        if (el) el.outerHTML = window.UiIcons.getIcon(iconName);
      });
    }

    const armorsEl = document.getElementById('statTotalArmors');
    const weaponsEl = document.getElementById('statTotalWeapons');
    const charmsEl = document.getElementById('statTotalCharms');

    if (!armorsEl) return;

    try {
      const [armorMeta, weaponMeta, monsterMeta] = await Promise.all([
        window.ArmorApi ? window.ArmorApi.fetchArmorMeta() : Promise.resolve({ data: {} }),
        window.WeaponApi ? window.WeaponApi.fetchWeaponMeta() : Promise.resolve({ data: {} }),
        window.MonsterApi ? window.MonsterApi.fetchMonsterMeta() : Promise.resolve({ data: {} })
      ]);

      armorsEl.textContent = (armorMeta.data?.total ?? 952).toLocaleString();
      weaponsEl.textContent = (weaponMeta.data?.total ?? 987).toLocaleString();
      charmsEl.textContent = (monsterMeta.data?.total ?? 60).toLocaleString();
    } catch {
      armorsEl.textContent = '952';
      weaponsEl.textContent = '987';
      charmsEl.textContent = '60';
    }
  });
})();
