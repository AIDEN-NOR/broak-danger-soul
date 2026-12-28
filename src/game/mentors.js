import * as THREE from 'three';
import {createVillagerModel,createBlacksmithModel,createScientistModel,createDragonBossModel} from '../entities/models.js';
import {restriction} from './journey.js';

export const mentors={
  hermit:{name:'Отшельник',place:'Изба',region:'rus',teach:{magic:5}},
  blacksmith:{name:'Добрыня',place:'Западный замок',region:'rus',teach:{crafting:10}},
  captain:{name:'Капитан Мирон',place:'Княжий форт',region:'rus',teach:{melee:10,guard:5}},
  hunter:{name:'Охотница Рада',place:'Лес у мастерской',region:'rus',teach:{ranged:10}},
  jarl:{name:'Ярл Рагнар',place:'Североград',region:'ice',teach:{guard:15,melee:15}},
  iceSmith:{name:'Бьёрн',place:'Североград',region:'ice',teach:{crafting:15}},
  guardErik:{name:'Страж Эрик',place:'Североград',region:'ice',teach:{ranged:15}},
  mage:{name:'Архимаг Искра',place:'Солнцеград',region:'gold',teach:{magic:15}},
  elder:{name:'Древний дракон Орм',place:'Солнцеград',region:'gold',teach:{dragon:20}},
  archangelGod:{name:'Первый Писец',place:'Небесный престол',region:'sky',teach:{melee:20,guard:20,ranged:20,magic:20,crafting:20}}
};
export function buildMentors(g){
  const newcomers=[
    ['captain',createBlacksmithModel,18,231,0xffcb71],
    ['hunter',createVillagerModel,32,31,0x68ffaf],
    ['mage',createScientistModel,742,8,0x99acff],
    ['elder',createDragonBossModel,704,30,0xff8655]
  ];
  for(const [id,make,x,z,color] of newcomers){
    const actor=g[id]=make(g.models,id==='captain'?'guard':undefined);
    actor.root.position.set(x,g.getGroundY(x,z),z);
    if(id==='elder')actor.root.scale.setScalar(.52);
    const seal=new THREE.Mesh(new THREE.OctahedronGeometry(.2),new THREE.MeshBasicMaterial({color}));
    seal.position.y=id==='elder'?7:3.3;
    actor.root.add(seal);
    g.scene.add(actor.root);
    g.world.animatedProps.push(t=>{
      seal.rotation.y=t*1.6;
      actor.animateDragon?.(t);
    });
  }
}
export function nearbyMentor(g) {
  if(g.activeDungeon || g.airshipFlight || !g.started || g.player.dead)return null;
  let best=null,dist=7;
  for(const [id,m] of Object.entries(mentors)){
    const root=g[id]?.root;
    if(!root?.visible || restriction(m.region,g.progress))continue;
    const d=root.position.distanceTo(g.player.pos);
    if(d<dist){best=id;dist=d;}
  }
  return best;
}
export function trial(g,id,skill,level){
  const p=g.progress;
  const cleared=x=>p.clearedDungeons.includes(x);
  if(id==='archangelGod'&&!p.godGiftWings)return 'Получите крылья у Престола';
  if(id==='elder'&&!cleared('dungeon_dragon_nest'))return 'Пройдите Гнездо Дракона (VII)';
  if(level<15)return '';
  const goals={
    melee:[cleared('dungeon_cursed_forge'),'Пройдите Кузницу Проклятого Железа (IV)'],
    guard:[cleared('dungeon_frost_tomb'),'Пройдите ледяную гробницу (VI)'],
    ranged:[cleared('dungeon_wolf_lair'),'Пройдите логово волков (II)'],
    magic:[cleared('dungeon_sun_temple'),'Пройдите архив Солнца (IX)'],
    crafting:[g.player.inventory.includes('craft_dragon_armor') || g.player.inventory.includes('craft_dragon_armor_enchanted'),'Выкуйте драконью броню'],
    dragon:[p.defeatedDragons.length>=8,'Победите восемь драконов']
  };
  return goals[skill][0]?'':goals[skill][1];
}
export function direct(g,id){
  const actor=g[id],m=mentors[id];
  if(g.activeDungeon||!actor?.root.visible||restriction(m.region,g.progress))return;
  const {x,z}=actor.root.position;
  g.ui.shopModal.classList.add('hidden');
  g.modalOpen=false;
  g.sagaSys.setGuideTarget({chapter:'mentor',label:m.name,x,z});
  g.saveGame();
}
