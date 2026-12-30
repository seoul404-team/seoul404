import {useLayoutEffect,useMemo,useRef,useState} from "react";
import {baseCopy} from "../data/copy";
import {art,shipArt} from "../data/studio";
import {useGameStore,type Room} from "../../progress";
import {equippedIndex,itemGroup,slot,periodOf} from "../model/decor";
import {arrange,dimensions,displayItem,stage} from "../model/room";
import {RoomItem,type RoomEditor} from "./RoomItem";
import {RoomPopo} from "./RoomPopo";
import {useRoam} from "../hooks/useRoam";
import styles from "./Studio.module.scss";

// 첫 화면과 바닥 24종을 기지 번들에 포함한다. 바닥 선택은 별도 이미지 요청을 기다리지 않는다.
const roomArt = import.meta.glob<string>("/public/v8/studio/{3-15,3-21,4-*,6-3,6-34,13-1,13-3}.png", {
  eager: true, query: "?inline", import: "default",
});
function sceneArt(group: number, index: number) {
  const path = art(group, index);
  return roomArt["/public" + path] ?? path;
}

function Floor({ index }: { index: number }) {
  return <div className={styles.floor} data-floor={index}
    style={{ backgroundImage: "url(" + sceneArt(4, index) + ")" }} />;
}

export function useSeoulClock(){
 const [now,setNow]=useState(()=>new Date());
 useLayoutEffect(()=>{
  const tick=()=>setNow(new Date());
  const interval=window.setInterval(tick,15000);
  document.addEventListener("visibilitychange",tick);
  return ()=>{window.clearInterval(interval);document.removeEventListener("visibilitychange",tick)};
 },[]);
 return now;
}
export function BaseScene({ items, draft }: { items: string[]; draft?: Room }) {
  const now = useSeoulClock();
  return <Scene items={items} draft={draft} period={periodOf(items, now)} />;
}

type SceneProps={period:number;items:string[];mode?:"base"|"dress"|"furnish";draft?:Room;editor?:RoomEditor;layout?:{scale:number;edge:number}};
// 대사와 동작은 한 번의 상태 변경으로 같이 전환한다. 방의 저장 상태와 분리한다.
const motions = ["curious", "tilt", "hop", "purr", "bounce", "peek"] as const;
export function Scene({items,period,mode="base",draft,editor,layout}:SceneProps){
 const {state}=useGameStore();
 const {t,dialogue}=baseCopy(state.language);
 const {props,popoDirection}=useMemo(()=>draft??arrange(items,state.room),[draft,items,state.room]);
 const active=(g:number)=>items.find(n=>slot(n)===g);
 const index=(group:number)=>equippedIndex(items, group);
 const outfit=active(0),coat=active(10),dress=mode==="dress",ref=useRef<HTMLDivElement>(null);
 const measure=useRef<HTMLDivElement>(null);
 const walkLimit=useRef<HTMLSpanElement>(null);
 const [base,setBase]=useState({scale:1,edge:stage.height,walkDepth:stage.height});
 // 첫 묶음만 임의로 고르고, 모든 대사를 한 번씩 보여 준 뒤 순환한다.
 const [turn,setTurn]=useState(()=>Math.floor(Math.random()*dialogue.length/motions.length)*motions.length);
 const [speaking,setSpeaking]=useState(true);
 const talk=()=>{
   setTurn(previous=>previous+1);
   setSpeaking(true);
 };
 const motion=motions[turn%motions.length];
 useLayoutEffect(()=>{
   if(mode!=="base")return;
   const timer=window.setTimeout(()=>setSpeaking(false),2500);
   return ()=>window.clearTimeout(timer);
 },[turn,mode]);
 const {scale,edge}=layout??base;
 useLayoutEffect(()=>{
  const el=ref.current!;
  const guide=measure.current;
  const limit=walkLimit.current;
  if(!guide||!limit)return;
  const update=()=>{
   const factor=el.clientWidth/stage.width||1;
   const edge=Math.max(510,Math.floor(guide.clientHeight/factor));
   // 하단 복구 카드 위까지만 걷는다. 가구를 표시하는 방 크기는 유지한다.
   const walkDepth=limit.clientHeight?Math.floor(limit.clientHeight/factor):stage.height;
   setBase(prev=>prev.scale===factor&&prev.edge===edge&&prev.walkDepth===walkDepth?prev:{scale:factor,edge,walkDepth});
  };
  update();
  if(typeof ResizeObserver==="undefined")return;
  const observer=new ResizeObserver(update);
  observer.observe(el);observer.observe(guide);observer.observe(limit);return ()=>observer.disconnect();
 },[]);
 const frame=index(11),shelf=index(7),mat=index(8),floor=index(4),wall=index(3),view=index(6);
 const depth=mode==="base"?Math.max(500,...Object.entries(props).map(([n,p])=>
   Math.ceil(displayItem(n,p,props,shelf,edge).y+dimensions(n)[1]/2)+12)):edge;
 const shown=(i:number)=>!shelf||shelf===i+1;
 const home={x:props.포포?.x??215,y:props.포포?.y??363,direction:popoDirection};
 // 저장 위치가 낮아 기지 진입 때 방이 스크롤된 경우에는 그 위치까지 허용한다.
 const homeDepth=displayItem("포포",home,props,shelf,edge).y+dimensions("포포")[1]/2+12;
 const walkDepth=Math.min(depth,Math.max(homeDepth,base.walkDepth));
 return <div ref={ref} className={"rm-scene rm-"+mode+" "+styles.scene} data-period={period}
 data-reaction={mode==="base"&&speaking?motion:undefined}
 style={mode==="base"?{minHeight:Math.ceil(depth*scale)}:undefined}
 onClick={e=>{if(e.target===e.currentTarget&&!dress)editor?.select("")}}>
 <span className={styles.roomCount} role="status">{t("count",items.filter(i=>itemGroup(i)>=0).length)}</span>
 {mode==="base"&&<>
   <div className={styles.floorMeasure} ref={measure} aria-hidden="true"/>
   <span className={styles.floorMeasure} ref={walkLimit} aria-hidden="true"
     style={{height:"calc(100cqh - var(--reserve, 0px))"}}/>
 </>}
 <div className={styles.surface} style={{height:depth,transform:"translateX(-50%) scale("+scale+")"}}>
  <div className={styles.hull}>
   <div className={styles.ship} style={{backgroundImage:"url("+shipArt+")"}}/>
   {!wall&&active(4)&&<div className={styles.seam} style={{backgroundImage:"url("+shipArt+")"}}/>}
   {[0,1].map(i=>!shown(i)&&<div className={styles.empty} key={i} data-side={i} style={{backgroundImage:"url("+shipArt+")",height:active(4)?300:348}}/>)}
   {!!wall&&<div className={styles.wall} style={{backgroundImage:"url("+sceneArt(3,wall)+")"}}/>}
   <div key={view+"-"+period} className={styles.window} data-view={view} style={{backgroundImage:"url("+sceneArt(6,5*view+period)+")"}}>
    <i aria-hidden="true" className={styles.night} style={{backgroundImage:"url("+ (period===4?art(12,view):art(15,view*4+period)) +")"}}/>
   </div>
   <img className={styles.frame} alt="" src={sceneArt(13,frame)}/>
   <Floor index={floor}/>
   {[0,1].map(i=>shown(i)&&<img alt="" key={i} className={styles.shelf} data-side={i} src={art(8,mat+i*4)}/>)}

  </div>
  <div className="rm-stage" style={{top:0,width:stage.width,height:depth}}>
   <Resident key={mode==="base"?[home.x,home.y,home.direction].join("-"):mode} home={home} props={props}
     shelf={shelf} edge={edge} depth={walkDepth} mode={mode} editor={editor} coat={coat} outfit={outfit}
     speech={mode==="base"&&speaking?dialogue[turn%dialogue.length]:undefined} talk={talk} />
   {Object.entries(props).filter(([n])=>n!=="포포").map(([n,p])=><RoomItem props={props} shelf={shelf} edge={edge} name={n} position={p} key={n} editor={dress?undefined:editor}/>)}
  </div>
 </div>
 </div>
}

function Resident({home,props,shelf,edge,depth,mode,editor,coat,outfit,speech,talk}:{
  home:Room["props"][string]; props:Room["props"]; shelf:number; edge:number; depth:number;
  mode:SceneProps["mode"]; editor?:RoomEditor; coat?:string; outfit?:string; speech?:string; talk:()=>void;
}) {
  const {state}=useGameStore();
  const {t,label,directions}=baseCopy(state.language);
  const {position:roaming,action}=useRoam(home,props,shelf,edge,depth,mode!=="base"||speech!==undefined);
  const position=mode==="base"?roaming:home;
  const {x,direction}=position;
  const {y}=displayItem("포포",position,props,shelf,edge);
  const left=x>stage.width/2;
  const worn=[coat,outfit].filter(Boolean).map(n=>label(n!));
  return <>
    <RoomItem props={props} shelf={shelf} edge={edge} name="포포" onTalk={mode==="base"?talk:undefined}
      position={position} dress={mode==="dress"} active={mode==="dress" || editor?.selected==="포포"}
      editor={editor} description={[...worn,directions[direction]].join(" · ")}>
      <RoomPopo motion={mode==="base"?"home":"edit"} action={action} popoLabel={t("popo")}
        outfit={outfit} coat={coat} direction={direction} color={state.color} outfitLabel={worn.join(" · ")}/>
    </RoomItem>
    {speech!==undefined&&<button type="button" className={styles.speech} data-left={left}
      aria-label={t("talk")} onClick={talk}
      style={{left:left?undefined:x+30,right:left?stage.width-x+30:undefined,top:y-100}}>
      <span aria-live="polite" aria-atomic="true">{speech}</span>
      <img src="/v8/confirmed/bubble-tail.webp" alt=""/>
    </button>}
  </>;
}
