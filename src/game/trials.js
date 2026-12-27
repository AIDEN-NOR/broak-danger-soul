import * as THREE from 'three';

// Each pair is [regulars, elites]. The two lieutenants and final boss
// spawn separately so that changing an encounter never changes page totals.
function plan(room,kind,first,guards1,third,guards2) {
  return {room,kind,waves:[first,[guards1],third,[guards2],[[0,0]]]};
}
const plans = [
  plan(0,'torch', [[3,0]], [1,0], [[3,0],[2,1]], [2,0]),
  plan(2,'den', [[3,0],[3,0],[2,1]], [2,0], [[4,0],[2,1]], [0,1]),
  plan(0,'steps', [[0,0]], [0,1], [[1,2],[4,0]], [3,0]),
  plan(2,'forge', [[2,1],[3,1]], [0,2], [[2,1]], [2,1]),
  plan(2,'stars', [[0,2]], [3,0], [[0,0]], [0,2]),
  plan(0,'frost', [[2,0],[2,1]], [1,1], [[3,1],[2,0],[0,2]], [0,1]),
  plan(2,'eggs', [[2,2]], [2,1], [[3,0],[0,3]], [1,1]),
  plan(0,'amber', [[0,0]], [0,2], [[4,1],[0,3]], [1,2]),
  plan(2,'sun', [[2,1],[1,2],[0,2]], [3,1], [[0,2]], [2,2]),
  plan(2,'pact', [[3,1],[2,2]], [0,3], [[0,0]], [2,2]),
  plan(0,'relay', [[2,1],[0,2]], [1,2], [[2,2],[0,3]], [2,2]),
  plan(2,'throne', [[2,2],[3,1]], [0,3], [[0,2]], [1,3])
];
// Short crypts merge the sanctuary fight with the second lieutenant.
// Longer routes have a separate encounter before the throne.
for (const index of [1,3,8]) {
  const {waves} = plans[index-1];
  const [reinforcements] = waves.splice(2,1);
  waves[2].push(...reinforcements);
}
plans[5].waves.splice(4,0,[[2,1]]);
plans[8].waves.splice(4,0,[[0,2],[2,1]]);
plans[9].waves.splice(4,0,[[2,2],[1,2]]);
plans[11].waves.splice(4,0,[[2,2],[0,4]]);
export const encounter = ad => plans[ad.def.index-1];
// Existing runs keep their original seal, including its partially solved sequence.
function objective(ad) {
  return ad.puzzle.kind ?? ({11:'steps',12:'stars'}[ad.def.index] || encounter(ad).kind);
}
export function roomCount(def) {
  const count = encounter({def}).waves.length;
  return count+(count===4 ? ' зала' : ' залов');
}
const sequence = [1,0,2,1];
const circuit = [0,2,1,0];
const manual = ['torch','forge','stars','amber','eggs','pact','relay','throne'];

export function buildTrial(ad) {
  const {room} = encounter(ad), kind=objective(ad);
  if (room!==ad.roomIndex || ad.nodes || ad.puzzle.done) return;
  const points = kind==='pact' ? [[-6,0],[6,0]] : kind==='den' ? [[0,0]] : [[-8,1],[0,-8],[8,1]];
  ad.nodes = points.map(([x,z])=>{
    const group = new THREE.Group();
    group.position.set(x,ad.baseY,ad.rooms[room].z+z);
    const mat = new THREE.MeshBasicMaterial({color:0xffcd66});
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6,2.9,48),mat);
    ring.rotation.x = -Math.PI/2;
    ring.position.y = 0.16;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.65),mat);
    gem.scale.y = 1.65;
    gem.position.y = 1.6;
    group.add(ring,gem);
    ad.group.add(group);
    return {group,gem,mat};
  });
}

function near(game) {
  const p = game.player.pos;
  return game.activeDungeon.nodes?.findIndex(({group})=>
    Math.hypot(group.position.x-p.x,group.position.z-p.z)<2.9) ?? -1;
}

export function prompt(game) {
  const ad = game.activeDungeon;
  const i = near(game);
  const kind = objective(ad);
  if (ad.puzzle.done || i<0 || !manual.includes(kind)) return '';
  if (kind==='relay') return i===[0,2][ad.puzzle.used.length] ? (i===0?'Взять искру':'Зажечь маяк') : '';
  if (kind==='throne' && (!ad.puzzle.used.includes(i))) {
    if (i===1) return ad.puzzle.used.length===2 && !game.enemies.some(e=>e.isDungeonEnemy && e.alive) ? 'Разрушить печать трона' : '';
    return 'Разбить оковы';
  }
  if (kind==='pact') return i ? 'Отдать 30% текущего здоровья за +35% урона боссу' : 'Восстановить всё здоровье';
  if (kind==='amber') return 'Переключить кристалл и соседей';
  if (kind==='stars') return 'Коснуться звезды';
  if (ad.puzzle.used.includes(i)) return '';
  return kind==='eggs' ? 'Разбить яйцо' : kind==='forge' ? 'Закрыть клапан' : 'Зажечь огонь';
}

function finish(game) {
  const ad = game.activeDungeon;
  ad.puzzle.done = true;
  ad.nodes.forEach(n=>n.group.visible=false);
  game.showBanner('Печать снята · '+(game.enemies.some(e=>e.alive)?'Добейте стражу':'Путь свободен'));
  game.advanceDungeon();
  game.saveGame();
}

export function useTrial(game) {
  if (!prompt(game)) return false;
  const ad = game.activeDungeon, q = ad.puzzle, i = near(game);
  const kind = objective(ad);
  if (kind==='pact') {
    q.wrath = i===1;
    game.player.hp = q.wrath ? Math.ceil(game.player.hp*0.7) : game.player.maxHp;
    finish(game);
    return true;
  }
  if (kind==='stars' && i!==sequence[q.used.length]) {
    q.used = [];
    game.showBanner('Созвездие погасло · начните с дальней звезды');
  } else if (kind==='amber') {
    for (let j=0;j<3;j++) if (Math.abs(i-j)<=1)
      q.used = q.used.includes(j) ? q.used.filter(v=>v!==j) : [...q.used,j];
  } else q.used.push(i);
  if (kind==='relay' && q.used.length===1) q.charge=7;
  if (q.used.length===(kind==='stars'?4:kind==='relay'?2:3)) finish(game);
  else game.saveGame();
  return true;
}

export function tickTrial(game,dt) {
  const ad = game.activeDungeon, q = ad.puzzle;
  if (!ad.nodes || q.done || game.player.dead) return;
  const {room} = encounter(ad), kind=objective(ad);
  const i = near(game);
  const inside = Math.abs(game.player.pos.z-ad.rooms[room].z)<14;
  const before = q.time;
  if (kind==='relay' && q.used.length) {
    q.charge=Math.max(0,q.charge-dt);
    if (!q.charge) {
      q.used=[];
      game.showBanner('Искра погасла · вернитесь к левому камню');
      game.saveGame();
    }
  }
  if (inside) q.time += dt;
  const sun = Math.floor(q.time/4)%3;
  const target = kind==='steps' ? circuit[q.used.length] : kind==='sun' ? sun : -1;
  ad.nodes.forEach(({mat,gem},j)=>{
    const lit = kind!=='stars' && kind!=='steps' && q.used.includes(j);
    mat.color.setHex(lit ? 0x56ff96 : target>=0 ? (j===target ? 0xffe072 : 0x48588a)
      : kind==='pact' ? (j ? 0xff4222 : 0x44ffbb) : kind==='amber' ? 0xa45528 : 0x80eaff);
    gem.rotation.y += dt*1.8;
    gem.position.y = 1.65+0.22*Math.sin(q.time*3+j);
    gem.visible = !(lit && kind==='eggs');
  });
  if (!inside) return;
  if (kind==='steps' && i===target) {
    q.used.push(i);
    if (q.used.length===4) return finish(game);
  }
  if ((kind==='den' && i===0) || (kind==='sun' && i===target)) {
    q.charge += dt;
    if (q.charge>=8) return finish(game);
  }
  if (kind==='eggs' && q.time>=15) return finish(game);
  if (kind==='frost' && q.time>=18) return finish(game);
  if ((kind==='forge' || (kind==='frost' && i<0)) && Math.floor(before/3)!==Math.floor(q.time/3)) {
    const {x,z} = game.player.pos;
    game.spawnTelegraph(x,z,3.8,1.35,Math.ceil(game.player.maxHp*0.18),kind==='forge'?'Выброс пара':'Ледяной шип');
  }
}

export function hint(ad) {
  const {room,waves} = encounter(ad), kind=objective(ad);
  const q = ad.puzzle;
  if (ad.cleared) return 'Войдите в дальний портал [E]';
  if (q.done || room!==ad.roomIndex)
    return 'Победите стражу · волна '+(ad.waveIndex+1)+'/'+waves[ad.roomIndex].length;
  const progress = q.used.length+'/3';
  return {
    torch:'Зажгите три огня [E] · '+progress,
    den:'Удерживайте круг · '+Math.floor(q.charge)+'/8 с',
    steps:'Ступайте в золотые круги · '+q.used.length+'/4',
    forge:'Уклоняйтесь от пара и закройте клапаны [E] · '+progress,
    stars:'Звёзды от входа [E] · ↑ ← → ↑ · '+q.used.length+'/4',
    frost:'Проживите '+Math.ceil(18-q.time)+' с · в кругах шипы не появляются',
    eggs:'Разбейте яйца [E] · '+Math.ceil(15-q.time)+' с · стражей родится '+(3-q.used.length),
    amber:'Сделайте все камни зелёными [E] · меняются и соседи',
    sun:'Следуйте за золотым кругом · '+Math.floor(q.charge)+'/8 с',
    pact:'Выберите дар [E] · зелёный — лечение, алый — ярость',
    relay:q.used.length?'Доставьте искру к правому камню [E] · '+Math.ceil(q.charge)+' с':'Возьмите искру у левого камня [E]',
    throne:q.used.length<2?'Разбейте боковые оковы [E] · '+q.used.length+'/2':'Победите стражей и разрушьте дальнюю печать [E]'
  }[kind];
}
