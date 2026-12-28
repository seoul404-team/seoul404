import {it,expect} from "vitest";
import {availableDecor,decor,clock,periodOf} from "./decor";
import {arrange,fit,equip,depth,dimensions,displayItem,dragTarget,moveInRoom,modelY,stage} from "./room";
import {sheetStops,snapSheet} from "./sheet";
import {baseCopy} from "../data/copy";

it("한강을 포함해 7개 풍경과 서울 실시간 및 다섯 시간대를 제공한다",()=>{
 expect(decor[6]).toHaveLength(7);
 expect(decor[9]).toHaveLength(6);
 const kst=(h:number)=>new Date(Date.UTC(2026,11,27,h-9));
 for(const [hour,phase] of [[0,4],[3,4],[4,0],[6,1],[10,2],[17,3],[20,4],[23,4]]){
 expect(clock(kst(hour)).period).toBe(phase);
 expect(periodOf(["실시간"],kst(hour))).toBe(phase);
 expect(periodOf(["밤"],kst(hour))).toBe(4);
 }
 const saved=["한강","밤","세일러복","딸기 리본","헤링본"];
 expect(availableDecor(saved,48,()=>true,[1,2,3,4,5]).equipped).toEqual(saved);
 expect(equip(saved,"노란 우비")).toEqual(["한강","밤","딸기 리본","헤링본","노란 우비"]);
});
it("진열장 앞과 바닥에서 포포가 잘리지 않으며 저장 좌표가 유지된다",()=>{
 for(const x of [-50,60,215,365,521])for(const y of [-100,350,610]){
 const p=fit("포포",{x,y,direction:0});
 expect(p.x).toBeGreaterThanOrEqual(66);
 expect(p.x).toBeLessThanOrEqual(364);
 expect(p.y+66).toBeGreaterThanOrEqual(p.x<148||p.x>282?420:391);
 expect(p.y+66).toBeLessThanOrEqual(stage.height);
 const room=arrange([],{props:{포포:p},popoDirection:2});expect(room.props.포포).toEqual(p);
 }
});
it("선택할 수 있는 항목은 네 언어로 표시한다",()=>{
 const all=decor.flat();expect(new Set(all).size).toBe(all.length);
 for(const language of ["한국어","English","日本語","中文"])for(const name of all)expect(baseCopy(language).label(name)).toBeTruthy();
});

it("여러 가구가 있어도 새 소파는 바닥에 놓인다",()=>{
 const list=[...decor[2].filter(n=>n!=="민트 소파").slice(0,10),"민트 소파"];
 const p=arrange(list).props["민트 소파"];
 expect(p.y+34.5).toBeGreaterThanOrEqual(391);
});

it("망원경을 포함한 모든 가구가 벽과 허공에 뜨지 않는다",()=>{
 for(const n of decor[2])for(const x of [5,65,209,370,430])for(const y of [-500,98,290,800]){
   const p=fit(n,{x,y,direction:0});
   expect(p.y+dimensions(n)[1]/2).toBeGreaterThanOrEqual(391);
   expect(p.y+dimensions(n)[1]/2).toBeLessThanOrEqual(stage.height);
 }
});
it("앞쪽 발이 더 낮은 물체가 위에 오고 러그는 아래에 깔린다",()=>{
 expect(depth("망원경",399)>depth("포포",350)).toBe(true);
 expect(depth("망원경",345)<depth("포포",350)).toBe(true);
 expect(depth("원형 러그",450)<depth("망원경",345)).toBe(true);
});
it("시트와 무관한 고정 좌표에서 소품과 가구를 배치한다",()=>{
 const p={x:68,y:108,direction:0};
 expect(fit('머그컵',p,{},0).y).toBe(108);
 expect(fit('머그컵',p,{},2).y).toBeGreaterThanOrEqual(373);
 for(const name of ['포포','망원경','민트 소파','원형 러그']){
   const a=dragTarget(name,{x:180,y:1000,direction:0},{},0);
   const pos=displayItem(name,a,{});
   expect(pos.y).toBe(a.y);
   expect(pos.y+dimensions(name)[1]/2).toBeLessThanOrEqual(stage.height);
   expect(pos.y+dimensions(name)[1]/2).toBeGreaterThanOrEqual(stage.height-3);
 }
});
it("시트를 놓으면 카테고리만 표시, 중간, 최대 높이 중 하나에 고정한다",()=>{
 const stops=sheetStops(430,932,0);
 expect(stops).toEqual([100,446,742]);
 expect(snapSheet(stops,1,57)).toBe(1);
 expect(snapSheet(stops,1,-211)).toBe(0);
 expect(snapSheet(stops,1,171)).toBe(2);
 expect(snapSheet(stops,2,-189)).toBe(1);
 expect(snapSheet(stops,0,349)).toBe(1);
 expect(snapSheet(stops,0,741)).toBe(2);
 expect(sheetStops(390,844,34)[0]).toBe(134);
});
it("화면 크기가 달라도 맨 아래 놓은 가구가 보이고 좌표가 복원된다",()=>{
 for(const edge of [650,752,824,870])for(const name of decor[2]){
   const half=dimensions(name)[1]/2;
   const p=dragTarget(name,{x:197,y:modelY(name,edge-half,edge),direction:4},{},0);
   const restored=arrange([name],{props:{[name]:p},popoDirection:1});
   expect(restored.props[name]).toEqual(p);
   const bottom=displayItem(name,p,{},0,edge).y+half;
   expect(bottom).toBeGreaterThanOrEqual(edge-4);
   expect(bottom).toBeLessThanOrEqual(edge+1);
 }
});
it("테이블 위 물건은 테이블 이동 시 자리를 유지한다",()=>{
 const p={x:215,y:390,direction:0};
 const props={'원형 테이블':p,'머그컵':fit('머그컵',{...p,y:340},{'원형 테이블':p})};
 const next=moveInRoom({props,popoDirection:0},'원형 테이블',{...p,x:245,y:396},0);
 expect(next.props.머그컵.x).toBe(245);
 expect(next.props.머그컵.y-props.머그컵.y).toBe(6);
});
