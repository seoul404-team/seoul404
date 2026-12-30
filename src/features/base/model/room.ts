import type { Placement, Room } from "../../progress";
import { decor, equippedIndex, isPlaceCard, itemGroup, numberOf, slot } from "./decor";

export const sprites: Record<string, string> = {
  자물쇠: "lock",
  "돈까스 접시": "cutlet",
  케이블카: "cable",
  "계단 블록": "stairs",
  "호떡 쿠션": "hotteok",
  "한강 라면": "ramen",
  드론: "drone",
  신호등: "signal",
  책장: "books",
  따릉이: "bike",
  "OX 팻말": "ox",
  쇼핑백: "bag",
  달고나: "dalgona",
  포장마차: "stall",
  "소원 동전": "coin",
  교통카드: "card",
  ...Object.fromEntries(decor[1].filter(isPlaceCard).map(name => [name, "place"])),
  ...Object.fromEntries(decor[2].map(name => [name, "studio"])),
};

export const directions = [
  "정면",
  "왼쪽 앞",
  "왼쪽",
  "왼쪽 뒤",
  "뒷면",
  "오른쪽 뒤",
  "오른쪽",
  "오른쪽 앞",
];
export const nextDirection = (direction: number) => (direction + 1) % directions.length;

function validDirection(direction?: number) {
  return direction !== undefined && Number.isInteger(direction) && directions[direction] ? direction : 0;
}

import { furnitureSprite } from "../data/catalogArt";
import { illustratedProp } from "../data/interiorArt";
import { extraProps } from "../data/cozyProps";
import { catalogGroup, furnitureArtIds } from "../data/catalog";
const sizes:Record<string,number[]>={"5-0":[60,69],"5-1":[33,51],"5-2":[33,51],"5-3":[48,66],"5-4":[45,57],"5-5":[42,36],"5-6":[54,39],"5-7":[51,36],"5-8":[42,51],"5-9":[48,30],"5-10":[63,69],"5-11":[60,54],"5-12":[57,57],"5-13":[60,45],"5-14":[51,42],"5-15":[51,51],"5-16":[21,42],"5-17":[54,48],"5-18":[45,51],"5-19":[24,42],"5-20":[156,60],"5-21":[156,60],"5-22":[96,36],"5-23":[51,48],"5-24":[57,42],"5-25":[69,54],"5-26":[42,48],"5-27":[51,51],"5-28":[63,51],"5-29":[51,51],"5-30":[42,60],"5-31":[66,42],"5-32":[69,60],"5-33":[75,66],"5-34":[66,54],"5-35":[57,51],"5-36":[57,48],"5-37":[54,51],"5-38":[48,48],"5-39":[39,54],"2-0":[93,63],"2-1":[78,96],"2-2":[96,69],"2-3":[117,75],"2-4":[84,75],"2-5":[84,90],"2-6":[78,51],"2-7":[120,96],"2-8":[93,105],"2-9":[90,78],"2-10":[90,54],"2-11":[108,90],"2-12":[108,102],"2-13":[96,111],"2-14":[87,96],"2-15":[63,96],"2-16":[63,75],"2-17":[45,105],"2-18":[69,69],"2-19":[45,81],"2-20":[36,117],"2-21":[69,75],"2-22":[54,69],"2-23":[117,66],"2-24":[90,78],"2-25":[63,60],"2-26":[66,105],"2-27":[78,96],"2-28":[63,87],"2-29":[66,75],"11-0":[78,42],"11-1":[78,42],"11-2":[78,42],"11-3":[78,42],"11-4":[78,42],"11-5":[78,42]};
export const stage={width:430,height:824};
export const roomDot = 3;

// 그림의 좌상단만 창틀·마루와 같은 격자에 맞춘다. 저장 좌표와 드래그 기준은 중심점 그대로다.
export function pixelOffset(center: number, size: number, origin: number) {
  return Math.round((center - size / 2 - origin) / roomDot) * roomDot + origin - center;
}

export function sampleSize(name: string) {
  if (isPlaceCard(name)) return { width: 54, height: 54, src: undefined };
  // 긴 러그의 무늬와 술은 한 칸용으로 다시 그린 도트를 쓴다.
  if (name === "원형 러그") return { width: 78, height: 30, src: "/v8/studio/thumb-5-20.png" };
  if (name === "체크 러그") return { width: 80, height: 32, src: "/v8/studio/thumb-5-21.png" };
  const [w, h] = dimensions(name);
  // 방 배치 크기는 유지하고, 목록에서만 한 칸 안에 들어가는 정수 배율을 선택한다.
  const preferred = itemGroup(name) === 5 ? roomDot : 2;
  const dot = Math.max(1, Math.min(preferred, Math.floor(86 * roomDot / Math.max(w, h))));
  return { width: (w / roomDot) * dot, height: (h / roomDot) * dot, src: undefined };
}
// Preserve the old wall and back row coordinates. Only the new foreground
// varies with the screen's aspect ratio, never with the open drawer height.
function floorY(feet:number, from:number, to:number) {
 return feet<=480 ? feet : 480+(feet-480)*(to-480)/(from-480);
}
export function modelY(n:string,y:number,edge:number) {
 const half=dimensions(n)[1]/2;
 return floorY(y+half,edge,stage.height)-half;
}
export const dimensions=(name:string)=>{
 if(isPlaceCard(name))return [54,54];
 const group=itemGroup(name),position=numberOf(name);
 const index=group===2?furnitureArtIds[position]:position;
 if(group===2&&index>=30){const {width,height}=furnitureSprite(index-30);return [width,height]}
 if(group===5&&index>=40){const {width,height}=illustratedProp(index-40);return [width,height]}
 return name==="포포"?[132,132]:sizes[group+"-"+index]??[72,72];
};
const limit=(x:number,l:number,h:number)=>Math.max(l,Math.min(x,h));
export const isRug=(n:string)=>itemGroup(n)===5&&[20,21,22].includes(numberOf(n));

export const onWall=(n:string)=>isPlaceCard(n)||itemGroup(n)===5&&(numberOf(n)>=40?extraProps[numberOf(n)-40]?.placement==="wall":[3,25,26,27,28,29,32,33].includes(numberOf(n)));
const portable=(n:string)=>itemGroup(n)===5&&!isRug(n)&&!onWall(n)&&(numberOf(n)>=40?extraProps[numberOf(n)-40]?.placement==="desk":![9,23,24].includes(numberOf(n)));
const surfaces:Record<string,number>={"원형 테이블":.12,"원목 책상":.26,"협탁":.28,"철제 작업대":.43,"소반":.24,"LP 수납장":.21};
function surfaceRatio(n:string){
 if(Object.hasOwn(surfaces,n))return surfaces[n];
 if(itemGroup(n)!==2)return undefined;
 const index=furnitureArtIds[numberOf(n)];
 // Dots from the top to the usable work surface, including raised mirrors and shelves.
 const top:Record<number,number>={48:12,49:3,50:3,51:18,52:9,53:22,54:4,55:4,56:3,57:4,58:3,59:4,87:3,88:11,89:9,90:4,91:4,92:6};
 if(top[index]!==undefined)return top[index]*3/dimensions(n)[1];
 const group=catalogGroup(2,numberOf(n));
 return group==="책상"?.26:group==="테이블"?.2:undefined;
}
function anchors(n:string,p:Placement,props:Room["props"],shelf:number,size=dimensions(n)){
 if(!portable(n))return [];
 const [w,h]=size;
 const points:Placement[]=[];
 if(w<=63&&h<=60)for(const [i,cx] of [68,362].entries()){
   if(shelf&&shelf!==i+1||Math.abs(p.x-cx)>34)continue;
   const margin=Math.max(0,(64-w)/2);
   for(const y of [126,186,246,306,366])points.push({...p,x:Math.round(limit(p.x,cx-margin,cx+margin)),y:Math.floor(y-h/2)});
 }
 for(const [key,pos] of Object.entries(props)){
   const ratio=surfaceRatio(key);if(ratio===undefined)continue;
   const [a,b]=dimensions(key);
   if(w>a+3||Math.abs(p.x-pos.x)>a/2)continue;
   const offset=Math.max(0,(a-w)/2);
   points.push({...p,x:Math.round(limit(p.x,pos.x-offset,pos.x+offset)),y:Math.round(pos.y-b*(.5-ratio)-h/2)});
 }
 return points;
}
export function fit(name:string,p:Placement,props:Room["props"]={},shelf=0):Placement{
 return fitWithSize(name,p,props,shelf,dimensions(name));
}
function fitWithSize(name:string,p:Placement,props:Room["props"],shelf:number,size:number[]):Placement{
 const [w,h]=size;
 const round=(n:number)=>Math.round(n/3)*3;
 const x=limit(round(p.x-215)+215,215-3*Math.floor((213-w/2)/3),215+3*Math.floor((213-w/2)/3));
 const direction=validDirection(p.direction);
 const candidates=anchors(name,{x,y:p.y,direction},props,shelf,size)
    .filter(point=>Math.abs(point.y-p.y)<=23).sort((a,b)=>Math.abs(a.y-p.y)-Math.abs(b.y-p.y));
 if(candidates.length)return candidates[0];
 const wall=onWall(name);
 const min=wall?85+h/2:floorMin(name,x,shelf,w,h);
 const max=(wall?362:stage.height)-h/2;
 const y=limit(round(p.y),3*Math.ceil(min/3),3*Math.floor(max/3));
 return {x:Math.round(x),y,direction};
}
export const constrain=(p:Placement)=>fit("빈백",p);

// 기존 배치 순서대로 후보를 만들고, 빈자리를 찾으면 나머지 계산을 생략한다.
function* positions(poses:number[][], floor:boolean, h:number) {
 yield* poses;
 for(let k=0;k<(floor?207:132);k++)yield floor
   ?[17+(k%23)*18,474-Math.floor(k/23)*9-h/2]
   :[40+(k%11)*35,105+Math.floor(k/11)*31];
 if(floor)for(let k=0;k<9*13;k++)yield [23+(k%13)*32,510+Math.floor(k/13)*39-h/2];
}

// 진열장이 없는 쪽은 창틀 바깥 두 열, 진열장이 있는 쪽은 선반 높이에 맞춘다.
function framePositions(shelf: number) {
 const positions: number[][] = [];
 for (let row = 0; row < 4; row++) {
   const y = 120 + row * 60;
   if (shelf === 2 || shelf === 3) positions.push([92, y], [32, y]);
   if (shelf === 1 || shelf === 3) positions.push([338, y], [398, y]);
 }
 for (const y of [159, 219, 279, 339]) {
   if (shelf === 0 || shelf === 1) positions.push([68, y]);
   if (shelf === 0 || shelf === 2) positions.push([362, y]);
 }
 return positions;
}

export function arrange(items:string[],saved?:Room):Room {
 const props:Room["props"]={};
 const movable=items.filter(n=>[1,2,5].includes(itemGroup(n)));
 const shelf=equippedIndex(items, 7);
 for(const n of [...movable,"포포"].sort((a,b)=>Number(portable(a))-Number(portable(b)))){
 const p=saved?.props?.[n];
 if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){
   const oldAnchor=portable(n)&&p.y+dimensions(n)[1]/2<390
    ?anchors(n,p,props,shelf).filter(a=>Math.abs(a.y-p.y)<52).sort((a,b)=>Math.abs(a.y-p.y)-Math.abs(b.y-p.y))[0]:undefined;
   props[n]=fit(n,oldAnchor??p,props,shelf);
 }
 }
 for(const n of movable){
 if(props[n])continue;
 const g=itemGroup(n);
 const size=dimensions(n),[w,h]=size;
 const wall=onWall(n),rug=isRug(n),frame=isPlaceCard(n);
 const poses=frame?framePositions(shelf):rug?[[215,440],[125,435],[310,435]]:wall?[[84,163],[351,151],[129,282],[287,288]]:[[113,439-h/2],[317,439-h/2],[50,465-h/2],[380,465-h/2],[153,470-h/2],[277,470-h/2],[215,420-h/2]];
 // Floor furniture must start on the deck, even when the room is crowded.
 const floor=g===2||g===5&&!wall;
 const direction=items.includes("flip:"+n)?4:0;
 const others=Object.entries(props);
 if(!props.포포)others.push(["포포",{x:215,y:363,direction:0}]);
 const bounds=others.map(([key,pos])=>{
   const [a,b]=dimensions(key);
   return {pos, sameLayer:rug===isRug(key), dx:(a+w)/2+3, dy:(b+h)/2+3, weight:key==="포포"||frame&&isPlaceCard(key)?6:1};
 });
 // 가구 때문에 빈자리를 다시 찾을 때도 창을 피해 배치한다.
 if(frame)bounds.push({pos:{x:215,y:184,direction:0},sameLayer:true,dx:93+w/2,dy:93+h/2,weight:3});
 const cost=(p:Placement)=>{
   let score=0;
   for(const {pos,sameLayer,dx,dy,weight} of bounds){
     if(pos.x===p.x&&pos.y===p.y)score+=10000;
     if(!sameLayer)continue;
     const overlapX=Math.max(0,dx-Math.abs(p.x-pos.x));
     const overlapY=Math.max(0,dy-Math.abs(p.y-pos.y));
     score+=overlapX*overlapY/(w*h)*weight;
   }
   if(floor&&(p.x<112||p.x>318)&&p.y+h/2<414)score+=.25;
   return score;
 };
 let min=Infinity;
 for(const [x,y] of positions(poses,floor,h)){
   const point=fitWithSize(n,{x,y,direction},{},shelf,size);
   const score=cost(point);
   if(score<min){props[n]=point;min=score}
   if(!score)break;
 }
 }
 return {props,popoDirection:validDirection(saved?.popoDirection)};
}
export function equip(items:string[],name:string){
 if(items.includes(name))return items;
 const g=slot(name);
 return [...([1,2,5].includes(g)?items:items.filter(n=>slot(n)!==g)),name];
}
export const toolbarCenter=({x,y}:Placement)=>({x:limit(x,95,335),y:y<190?y+70:y-70});

function floorMin(n:string,x:number,shelf:number,w:number,h:number){
 const byShelf=((shelf===0||shelf===1)&&x-w*.37<104)||((shelf===0||shelf===2)&&x+w*.37>326);
 const baseline=byShelf?414:391;
 if(n==="포포")return x<148||x>282?354:333;
 return Math.ceil((baseline+(isRug(n)?h/2:-h/2))/3)*3;
}
export const depth=(n:string,y:number)=>isRug(n)?1:onWall(n)?3:Math.round((y+dimensions(n)[1]/2)*4)+20+(itemGroup(n)===5?1:0);
export function snap(room:Room,n:string,p:Placement,shelf=0){
 return fit(n,p,room.props,shelf);
}
export function moveInRoom(room:Room,n:string,p:Placement,shelf:number){
 const props={...room.props},old=props[n];
 const next=fit(n,p,props,shelf);
 props[n]=next;
 if(old&&surfaceRatio(n)!==undefined){
   for(const [key,child] of Object.entries(room.props)){
     const anchor=anchors(key,child,{[n]:old},3).find(a=>Math.abs(a.y-child.y)<=2);
     if(anchor)props[key]=fit(key,{...child,x:child.x+next.x-old.x,y:child.y+next.y-old.y},props,shelf);
   }
 }
 return {...room,props};
}

export function displayItem(n:string,p:Placement,props:Room["props"],_shelf=0,edge=stage.height){
 const y=p.y;
 let feet=y+dimensions(n)[1]/2;
 let z=depth(n,y);
 if(portable(n))for(const [key,pos] of Object.entries(props)){
   if(surfaceRatio(key)===undefined)continue;
   const point=anchors(n,p,{[key]:pos},3).find(a=>Math.abs(a.y-p.y)<=2);
   if(point){
     z=depth(key,pos.y)+1;
     feet=pos.y+dimensions(key)[1]/2;
     break;
   }
 }
 return {y:Math.round(y+floorY(feet,stage.height,edge)-feet),z};
}
export function dragTarget(n:string,p:Placement,props:Room["props"],shelf:number){
 if(portable(n))for(const [key,pos] of Object.entries(props)){
   if(surfaceRatio(key)===undefined)continue;
     const anchor=anchors(n,p,{[key]:pos},3).find(a=>Math.abs(a.y-p.y)<18);
   if(anchor)return anchor;
 }
 return fit(n,p,props,shelf);
}
