import { games, starsPerItem } from "../../games";
import { sets, art } from "../data/studio";
export const categories = ["액세서리","기념품","가구","벽지","바닥","소품","창밖","진열장","소재","시간","의상","창틀"];
export const decor = sets.map((group,i)=>i===1?games.map(g=>g.item):group);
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
export function availableDecor(saved:string[],stars:number,cleared:(code:string)=>boolean,stamps:number[]=[]){
 const unlocked=(name:string)=>{const chapter=chapterFor(name);return chapter===6?stamps.length===5:!chapter||stamps.includes(chapter)};
 const owned=new Set([...decor[0].filter((n,i)=>i>starTiers?unlocked(n):stars>=i*starsPerItem),...games.filter(g=>cleared(g.code)).map(g=>g.item),...decor.slice(2).flat().filter(unlocked)]);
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
