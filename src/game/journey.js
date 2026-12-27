import { CONTINENTS } from '../data/continents.js';
import { DUNGEONS } from '../data/dungeons.js';

export function regionAt(x,z) {
  return Object.values(CONTINENTS).find(c => Math.hypot(x-c.cx,z-c.cz) <= c.radius)?.id;
}

// Strict 15-hour campaign gating across all 4 Continents + Sky Islands!
export function restriction(id,p) {
  if (id === 'rus') return '';
  const cleared = (p.clearedDungeons || []).length;
  const dragons = (p.defeatedDragons || []).length;
  if (id === 'ice') {
    if ((p.peaceStep || 0) < 1) return 'Получите Грамоту перемирия у Всеволода после освобождения священника';
    if (cleared < 2) return `Сначала пройдите хотя бы 2 подземелья Руси (${cleared}/2), чтобы окрепнуть для Северограда`;
    return '';
  }
  if (id === 'gold') {
    if ((p.peaceStep || 0) < 5) return 'Верните договор Рагнара Всеволоду и завершите примирение I и II Королевств';
    if (cleared < 4) return `Сначала зачистите 4 подземелья Руси и Северограда (${cleared}/4)`;
    return '';
  }
  if (id==='sky' || id==='devil') {
    if ((p.shipStep || 0) < 5 && !p.devilDefeated) return 'Постройте «Ковчег Небес» с Архипом и Аскеладом';
    if (cleared < 6 && !p.devilDefeated) return `Сначала пройдите 6 подземелий Трёх Королевств (${cleared}/6)`;
    if (id==='devil' && !p.godGiftWings && !p.devilDefeated && !p.devilPartsDefeated)
      return 'Пройдите испытания у Престола на Небесных Островах и получите Крылья Бога';
    if (id==='devil' && dragons < 4 && !p.devilDefeated)
      return `Победите минимум 4 Древних Драконов (${dragons}/4), прежде чем спускаться в Пекло Ада`;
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
