import { CONTINENTS } from '../data/continents.js';
import { DUNGEONS } from '../data/dungeons.js';

export function regionAt(x,z) {
  return Object.values(CONTINENTS).find(c => Math.hypot(x-c.cx,z-c.cz) <= c.radius)?.id;
}

// Use the same requirements for docks, portals, walking and the travel menu.
export function restriction(id,p) {
  if (id === 'rus') return '';
  if (id === 'ice') return p.peaceStep >= 1 ? '' : 'Получите Грамоту перемирия у Всеволода после освобождения священника';
  if (id === 'gold') return p.peaceStep >= 5 ? '' : 'Верните договор Рагнара Всеволоду и завершите переговоры';
  if (id==='sky' || id==='devil') {
    if (p.shipStep<5 && !p.devilDefeated) return 'Постройте «Ковчег Небес» с Архипом';
    if (id==='devil' && !p.godGiftWings && !p.devilDefeated && !p.devilPartsDefeated)
      return 'Пройдите испытания у Престола на Небесных Островах и получите крылья';
    return '';
  }
  return 'За пределами суши';
}

export function dungeonLock(d,p) {
  return restriction(d.continent,p) ||
    ((p.devilPartsDefeated||0)<(d.requiresDevilPart||0) ? 'Сначала победите часть '+d.requiresDevilPart+' Души Дьявола' : '');
}

// Three story pages, eleven four-page dungeons and the three-page Sun Temple.
export const bossPages = d => d?.id==='dungeon_sun_temple'?1:2;
export const pageLabel = d => (2+bossPages(d))+' листа';

export function migrateJourney(p) {
  if (p.devilDefeated) p.devilPartsDefeated=3;
  p.portals = [...new Set([...(p.portals || []), ...p.clearedDungeons,
    ...DUNGEONS.filter(d=>p.dungeonMinibosses.some(key=>key.startsWith(d.id+'_'))).map(d=>d.id)])];
  // Old saves only recorded the highest altar index. Do not infer completion
  // from that number unless the guardian has already been defeated.
  if (!p.altars) {
    p.altars = p.soulRestored || p.skyEchoKilled ? [1,2,3] : [];
    p.legacyAltars = Math.max(0, Math.min(3, (p.skyQuestStep || 0)-1));
  }
  p.skyQuestStep = p.skyEchoKilled || p.soulRestored ? 5 : p.skyQuestStep ? p.altars.length+1 : 0;
}
