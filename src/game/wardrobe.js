import {createHeroModel} from '../entities/models.js';
import {dressScribe} from '../entities/scribe.js';
import {ITEMS} from '../data/gameData.js';
import {workshop,transact} from './economy.js';

// Only sell categories which are also supported in the live world.
const categories=['wings','pets'];
export function purchase(g,product){
  const w=workshop(g.player),{category,id,priceDemo:price}=product;
  if(!categories.includes(category)||!Number.isSafeInteger(price)||price<=0||
     !(g.player.gold>=price)||w.ownedLooks.includes(id))return false;
  return transact(g,set=>{
    set(g.player,'gold',g.player.gold-price);
    set(w,'ownedLooks',[...w.ownedLooks,id]);
    set(w.look,category,id);
  });
}
function apply(g,parts,dispose){
  const w=workshop(g.player);
  g.appearance??={};
  for(const category of categories){
    const old=g.appearance[category],id=w.look[category];
    if(old?.def.id===id)continue;
    if(old){old.root.removeFromParent();dispose(old.root);delete g.appearance[category]}
    if(!id||!w.ownedLooks.includes(id))continue;
    const def=parts[category];
    if(!def.catalog.some(item=>item.id===id))continue;
    const instance=def.create(id);
    g.appearance[category]=instance;
    if(category==='pets')instance.root.position.copy(g.player.pos);
    def.parent.add(instance.root);
  }
}
export async function wear(g){
  if(!g.player.workshop?.ownedLooks?.length)return;
  const [pets,wings,shared]=await Promise.all([
    import('../visuals/pets/cosmeticPets.js'),import('../visuals/wings/cosmeticWings.js'),import('../visuals/shared/pbrUtils.js')
  ]);
  apply(g,{
    pets:{catalog:pets.PETS_CATALOG,create:pets.createCosmeticPet,parent:g.scene},
    wings:{catalog:wings.WINGS_CATALOG,create:wings.createCosmeticWings,parent:g.hero.root}
  },shared.disposeObject3D);
}
export function tickLooks(g,dt){
  const {pets,wings}=g.appearance;
  if(pets){
    pets.root.visible=g.hero.root.visible;
    pets.update(dt,g.elapsed,g.player.pos,g.player.yaw);
  }
  if(wings){
    wings.setState(g.wingFlightSys?.flying?'flight':g.player.mounted?'folded':'glide');
    wings.update(dt,g.elapsed);
  }
}
export async function fitting(g){
  if(g.fitting)return;
  g.fitting=true;
  const note=document.getElementById('market-note');
  note.textContent='Готовим примерочную…';
  let handle,overlay;
  function close(){
    g.fitting=false;
    g.ui.shopModal.inert=false;
    g.openShop(null,'store');
  }
  try{
    const ui=await import('../store/visuals/cosmeticStoreUI.js');
    const products=ui.DEMO_STORE_PRODUCTS.filter(p=>categories.includes(p.category)&&Number.isSafeInteger(p.priceDemo)&&p.priceDemo>0);
    const w=workshop(g.player);
    if(!products.length)throw Error('Нет товаров');
    const submit=prod=>{
      const p=products.find(v=>v.id===prod.id);
      if(!p||!g.fitting)return;
      const owned=w.ownedLooks.includes(p.id);
      const ok=owned?transact(g,set=>set(w.look,p.category,w.look[p.category]===p.id?null:p.id)):purchase(g,p);
      if(!ok){overlay.querySelector('.lv-subtitle').textContent='Покупка отменена · проверь золото и сохранение';return}
      handle.close();
      wear(g).catch(console.warn);
      note.textContent=p.name+' · '+(owned?(w.look[p.category]?'Надето':'Снято'):'Куплено и надето за '+p.priceDemo+' зол.');
    };
    if(!g.previewHero){
      const hero=createHeroModel(g.models);
      g.previewDress=dressScribe(hero,g.models.scribe);
      hero.root.scale.setScalar(.82);
      hero.playAnim('Idle');
      g.previewHero=hero;
    }
    const hero=g.previewHero;
    hero.setWeaponVisual(ITEMS[g.player.equipped.weapon]?.visual||'staff',0xffc15a);
    hero.setArmorVisual?.(g.player.equipped.relic,g.player.equipped.weapon);
    g.previewDress?.(g.player,1);
    handle=ui.openCosmeticStore({products,previewHero:hero,goldBalance:g.player.gold,ownedItems:w.ownedLooks,equippedItems:w.look,
      onPurchase:submit,onEquip:submit,onClose:close});
    g.fitting=handle;
    g.ui.shopModal.inert=true;
    overlay=[...document.querySelectorAll('.lv-overlay')].at(-1);
    overlay.querySelector('.lv-subtitle').textContent='✦ Золото · '+g.player.gold+'   ·   Облики не меняют характеристики';
    overlay.querySelector('.lv-card')?.click();
  }catch(e){
    console.warn(e);
    if(handle)handle.close();else close();
    note.textContent='Не удалось открыть примерочную';
  }
}
