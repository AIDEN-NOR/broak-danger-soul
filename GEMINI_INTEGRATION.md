# GEMINI_INTEGRATION.md — Инструкция подключения визуальных систем для Codex

Все новые визуальные модули полностью изолированы в `src/visuals/`, `src/store/visuals/` и `assets/models/cosmetics/`. Ни один файл из зоны Codex (`src/game/`, `src/data/`, `src/systems/`, `src/engine/`, `src/entities/`, `src/world/`, `index.html`, `styles.css`, `src/main.js`) не изменялся.

## 1. Единая точка импорта
```js
import {
  loadScribeHeroV2,
  applyModularArmorSet,
  updateModularArmorEffects,
  createWeaponMesh,
  setWeaponEnhancement,
  removeWeaponEnhancement,
  updateWeaponEffects,
  createCosmeticWings,
  createCosmeticPet,
  createCosmeticMount,
  buildDungeonDecorLayer,
  openCosmeticStore,
  DEMO_STORE_PRODUCTS
} from './src/visuals/visualIntegration.js';
```

## 2. Подключение заточки оружия (+0…+15) в `src/game/game.js`
1. После смены оружия или уровня заточки (`this.player.enhancements.weapon`):
   ```js
   setWeaponEnhancement(this.hero.weaponMesh, this.player.enhancements?.weapon || 0);
   ```
2. В основном цикле `update(dt)`:
   ```js
   updateWeaponEffects(dt);
   ```
3. При снятии оружия или сбросе:
   ```js
   removeWeaponEnhancement(this.hero.weaponMesh);
   ```

## 3. Подключение магазина «Лавка Вечности» (`openCosmeticStore`)
Добавьте кнопку открытия магазина в HUD и вызовите:
```js
openCosmeticStore({
  products: catalogFromCodex || DEMO_STORE_PRODUCTS,
  ownedItems: this.player.ownedCosmetics || [],
  equippedItems: this.player.equippedCosmetics || {},
  onPurchase: (product) => this.handleCosmeticPurchase(product),
  onEquip: (product) => this.handleCosmeticEquip(product),
  onClose: () => { this.modalOpen = false; }
});
```
*(Магазин лениво загружает `assets/models/cosmetics/scribe_hero_v2.glb` при открытии и полностью освобождает GPU-ресурсы через `disposeObject3D` при закрытии.)*

## 4. Подключение модульных комплектов брони, крыльев, питомцев и маунтов
- **Броня (10 комплектов × 4 редкости):** `applyModularArmorSet(this.hero.root, setId, rarity)` + `updateModularArmorEffects(this.hero.root, this.elapsed)` в `update()`.
- **Крылья (8 моделей, 5 состояний):**
  ```js
  const wings = createCosmeticWings('wings_stardust');
  this.hero.root.add(wings.root);
  // В update: wings.setState(isFlying ? 'flight' : isGliding ? 'glide' : 'folded');
  // wings.update(dt, this.elapsed);
  ```
- **Питомцы (10 моделей):**
  ```js
  const pet = createCosmeticPet('pet_star_whale');
  this.scene.add(pet.root);
  // В update: pet.update(dt, this.elapsed, this.player.pos, this.player.yaw);
  ```
- **Ездовые (6 моделей с `riderSocket`):**
  ```js
  const mount = createCosmeticMount('mount_young_dragon');
  this.scene.add(mount.root);
  // В update: mount.setMode(moving ? 'gallop' : 'idle'); mount.update(dt, this.elapsed);
  ```

## 5. Подключение декора 12 подземелий в `src/world/dungeonBuilder.js`
Внутри `buildDungeonInstance(dungeonDef, ...)`, без изменения координат мобов и проходов:
```js
const decor = buildDungeonDecorLayer(dungeonDef.id, rooms, baseY);
group.add(decor.group);
animated.push((t) => decor.update(0.016, t));
```
