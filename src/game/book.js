const entries = [
  ['Следы странника','Подсвечивает закрытые сундуки в радиусе 24 м.'],
  ['Память стихий','Урон камней [R] увеличен на 20%.'],
  ['Две души','Активный спутник поддерживает четвёртый удар серии.'],
  ['Последний щит','При падении ниже 35% здоровья поглощает до 20% максимального здоровья раз в 45 с.'],
  ['Украденное мгновение','Точное уклонение замедляет врагов на 1,5 с.'],
  ['Гнездо руны','Выбери одно усиление. Его можно сменить в журнале.'],
  ['Отражение','Третий удар повторяется с силой 40%.'],
  ['Возвращение','Переживи смертельный удар с 40% здоровья один раз за поход в подземелье.'],
  ['Союз Света и Пепла','При 50 ед. проклятия или в тёмной форме свет поражает цель повторно с силой 50%.'],
  ['Свет и Пепел','Нажми [8]. Путь Света даёт лечение и защиту, Пепел усиливает вампиризм. Обложка продлевает форму на 6 с.']
];

export function reveal(g,prev) {
  const n=Math.floor(g.player.pagesCount/5);
  if (!n || n<=Math.floor(prev/5)) return;
  const panel=document.createElement('div');
  panel.className='book-unlock';
  panel.setAttribute('role','status');
  panel.textContent='📖 '+n*5+' / 50 · '+entries[n-1].join(' — ');
  document.querySelector('.book-unlock')?.remove();
  document.body.append(panel);
  setTimeout(()=>panel.remove(),4700);
}

export function renderBook(g,body,refresh) {
  const list=document.createElement('div');
  list.className='book-powers';
  entries.forEach(([name,desc],i)=>{
    const need=(i+1)*5;
    const row=document.createElement('div');
    row.className=g.player.pagesCount>=need ? 'earned' : '';
    row.textContent=need+' · '+name+' — '+desc;
    list.append(row);
    if (need!==30 || g.player.pagesCount<need) return;
    for (const [id,label] of [['force','Сила +16'],['ward','Защита +6%'],['time','Перезарядка −8%']]) {
      const btn=document.createElement('button');
      btn.className='modern-btn';
      btn.textContent=label;
      btn.disabled=g.progress.bookRune===id;
      btn.onclick=()=>{g.progress.bookRune=id;g.saveGame();refresh();};
      list.append(btn);
    }
  });
  body.append(list);
}

export function chestTrace(g) {
  if (g.player.pagesCount<5 || g.activeDungeon || g.traceAt>g.elapsed) return;
  g.traceAt=g.elapsed+2;
  for (const c of g.world.chests) {
    if (!c.opened && c.pos.distanceTo(g.player.pos)<24) {
      g.spawnShockwave(c.pos,2,0xffcf56);
      g.spawnFloatingText(c.pos,'✦ Тайник','crit');
    }
  }
}
