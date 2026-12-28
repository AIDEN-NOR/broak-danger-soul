/**
 * DialoguePortraitSystem (v2.7)
 * Automatically displays a framed character portrait inside the Dialogue Modal
 * (loads Colab AI portraits from ./assets/portraits/ when present, with crisp stylized crest fallback!).
 */
const PORTRAIT_MAP = [
  { match: /отшельник/i, file: 'portrait_hermit.png', emoji: '🧙‍♂️', bg: 'linear-gradient(135deg,#2a2138,#4a2c1c)' },
  { match: /морвэн|малгор|разоритель/i, file: 'portrait_devil.png', emoji: '🌋', bg: 'linear-gradient(135deg,#3d0c14,#1a0509)' },
  { match: /аскелад|пират|торвальд/i, file: 'portrait_askeladd.png', emoji: '🏴‍☠️', bg: 'linear-gradient(135deg,#1d2638,#4d1522)' },
  { match: /хранител|первый писец|леван/i, file: 'portrait_god.png', emoji: '🕊️', bg: 'linear-gradient(135deg,#2d456b,#7a5c1f)' },
  { match: /всеволод|король|ярл|рагнар|святослав|император/i, file: null, emoji: '👑', bg: 'linear-gradient(135deg,#332915,#1b2436)' },
  { match: /савва|торговец|кузнец|добрыня|архип/i, file: null, emoji: '⚒️', bg: 'linear-gradient(135deg,#243430,#3b2b1d)' },
  { match: /эйдран|бран|лира/i, file: null, emoji: '⚡', bg: 'linear-gradient(135deg,#152a3d,#2b2042)' }
];

export class DialoguePortraitSystem {
  constructor() {
    this.mount();
  }

  mount() {
    const row = document.querySelector('#dialogue-modal .dialogue-speaker-row') || document.getElementById('dialogue-speaker')?.parentElement;
    if (!row || document.getElementById('dialogue-portrait-box')) return;
    const box = document.createElement('div');
    box.id = 'dialogue-portrait-box';
    box.style.cssText = 'width:68px;height:68px;border-radius:10px;border:2px solid #b89456;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:32px;box-shadow:0 4px 14px rgba(0,0,0,0.55);margin-right:12px;';
    row.style.display = 'flex';
    row.style.alignItems = 'center';
    row.insertBefore(box, row.firstChild);

    const spEl = document.getElementById('dialogue-speaker');
    if (spEl) {
      const obs = new MutationObserver(() => refresh());
      obs.observe(spEl, { childList: true, characterData: true, subtree: true });
      // Defer portrait requests until a dialogue is actually displayed.
      const modal = document.getElementById('dialogue-modal');
      const refresh = () => {
        if (!modal?.classList.contains('hidden')) this.updateForSpeaker(spEl.textContent || '');
      };
      if (modal) obs.observe(modal, { attributes:true, attributeFilter:['class'] });
      refresh();
    }
  }

  updateForSpeaker(name) {
    const box = document.getElementById('dialogue-portrait-box');
    if (!box) return;
    const entry = PORTRAIT_MAP.find((p) => p.match.test(name)) || { file: null, emoji: '🛡️', bg: 'linear-gradient(135deg,#1e293b,#0f172a)' };
    box.style.background = entry.bg;
    if (entry.file) {
      box.innerHTML = `<img src="./assets/portraits/${entry.file}" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.parentElement.textContent='${entry.emoji}'" />`;
    } else {
      box.textContent = entry.emoji;
    }
  }
}
