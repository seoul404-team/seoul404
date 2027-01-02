import { games, starsPerItem, type Game } from "../../games";
import { sets, art } from "../data/studio";
export const categories = ["액세서리","기념품","가구","벽지","바닥","소품","창밖","진열장","소재","시간","의상","창틀"];
// 도감과 같은 스테이지 순서. 막차 잡기(3-3)와 야장 먹방(5-3)은 장소 없이 물건만 있다.
export const souvenirs = new Map<string, Game>();
for (const game of games) {
  if (game.place) souvenirs.set(game.place, game);
  souvenirs.set(game.item, game);
}
export const isPlaceCard = (name: string) => souvenirs.get(name)?.place === name;
export const decor = sets.map((group,i)=>i===1?[...souvenirs.keys()]:group);
export const tabs = [2,5,3,4,11,6,9,7,1];
const byName = new Map<string, { group: number; index: number }>();
decor.forEach((items, group) => items.forEach((name, index) => {
  if (!byName.has(name)) byName.set(name, { group, index });
}));
export const itemGroup = (name:string)=>byName.get(name)?.group??-1;
export const slot = (n:string)=>n==="한복"?10:itemGroup(n);
export const numberOf = (name:string)=>byName.get(name)?.index??-1;
export function equippedIndex(items: string[], group: number) {
  const equipped = items.find(name => slot(name) === group);
  return equipped ? Math.max(0, numberOf(equipped)) : 0;
}
export const artwork = (name:string)=>art(itemGroup(name),numberOf(name));
export const starTiers=12;
export function chapterFor(name:string){
 const g=itemGroup(name),i=numberOf(name);
 if(g===6)return i;
 if(g===0&&i>=15)return i-14;
 return 0;
}
export function availableDecor(saved:string[],stars:number,cleared:(code:string)=>boolean,stamps:number[]=[],unlocked=false){
 const kit=(name:string)=>{const chapter=chapterFor(name);return chapter===6?stamps.length===5:!chapter||stamps.includes(chapter)};
 const owned=new Set(unlocked?decor.flat():[...decor[0].filter((n,i)=>i>starTiers?kit(n):stars>=i*starsPerItem),...decor.slice(2).flat().filter(kit)]);
 for (const [name, game] of souvenirs) if (cleared(game.code)) owned.add(name);
 const equipped=[...new Set(saved.filter(n=>owned.has(n)))];
 for(const n of [...equipped])if(saved.includes("flip:"+n))equipped.push("flip:"+n);
 return {owned,equipped};
}
export function clock(date=new Date()){
 const h=(date.getUTCHours()+9)%24;
 return {period:h<4?4:h<6?0:h<10?1:h<17?2:h<20?3:4,text:String(h).padStart(2,"0")+":"+String(date.getUTCMinutes()).padStart(2,"0")};
}
export const periodOf=(items:string[],date=new Date())=>{
 const selected=numberOf(items.find(n=>itemGroup(n)===9)??"");
 return selected>0?selected-1:clock(date).period;
};
