import {useLayoutEffect,useMemo,useRef,useState} from "react";
import {baseCopy} from "../data/copy";
import {art,shipArt} from "../data/studio";
import {useGameStore,type Room} from "../../progress";
import {equippedIndex,itemGroup,slot,periodOf} from "../model/decor";
import {arrange,dimensions,displayItem,stage} from "../model/room";
import {RoomItem,type RoomEditor} from "./RoomItem";
import {RoomPopo} from "./RoomPopo";
import styles from "./Studio.module.scss";

// 첫 방문에서 마루·벽·창이 서로 다른 시점에 내려오는 것을 막는다.
const starterArt = import.meta.glob<string>("/public/v8/studio/{3-21,4-3,6-1,13-0}.png", {
  eager: true, query: "?inline", import: "default",
});
function sceneArt(group: number, index: number) {
  const path = art(group, index);
  return starterArt["/public" + path] ?? path;
}

// 새 마루가 로드될 때까지 이전 마루를 유지한다. 다른 마루를 고르면 이전 요청의
// img가 언마운트되므로 늦은 응답이 마지막 선택을 덮어쓰지 않는다.
function Floor({ index }: { index: number }) {
  const src = sceneArt(4, index);
  const [shown, setShown] = useState(src);
  return <div className={styles.floor} style={{ backgroundImage: "url(" + shown + ")" }}>
    {src !== shown && <img key={src} hidden alt="" src={src} onLoad={() => setShown(src)} />}
  </div>;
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
const reactions = [
  ["chat", "curious"], ["stroll", "tilt"], ["hello", "hop"],
  ["purr", "purr"], ["cheer", "bounce"], ["peek", "peek"],
] as const;
export function Scene({items,period,mode="base",draft,editor,layout}:SceneProps){
 const {state}=useGameStore();
 const {t,label,directions}=baseCopy(state.language);
 const {props,popoDirection}=useMemo(()=>draft??arrange(items,state.room),[draft,items,state.room]);
 const active=(g:number)=>items.find(n=>slot(n)===g);
 const index=(group:number)=>equippedIndex(items, group);
 const outfit=active(0),coat=active(10),dress=mode==="dress",ref=useRef<HTMLDivElement>(null);
 const measure=useRef<HTMLDivElement>(null);
 const [base,setBase]=useState({scale:1,edge:stage.height});
 const [turn,setTurn]=useState(0);
 const [speaking,setSpeaking]=useState(true);
 const talk=()=>{
   setTurn(previous=>previous+1);
   setSpeaking(true);
 };
 const [line,motion]=reactions[turn%reactions.length];
 useLayoutEffect(()=>{
   if(mode!=="base")return;
   const timer=window.setTimeout(()=>setSpeaking(false),2500);
   return ()=>window.clearTimeout(timer);
 },[turn,mode]);
 const {scale,edge}=layout??base;
 useLayoutEffect(()=>{
  const el=ref.current!;
  const guide=measure.current;
  if(!guide)return;
  const update=()=>{
   const factor=el.clientWidth/stage.width||1;
   const edge=Math.max(510,Math.floor(guide.clientHeight/factor));
   setBase(prev=>prev.scale===factor&&prev.edge===edge?prev:{scale:factor,edge});
  };
  update();
  if(typeof ResizeObserver==="undefined")return;
  const observer=new ResizeObserver(update);
  observer.observe(el);observer.observe(guide);return ()=>observer.disconnect();
 },[]);
 const frame=index(11),shelf=index(7),mat=index(8),floor=index(4),wall=index(3),view=index(6);
 const depth=mode==="base"?Math.max(500,...Object.entries(props).map(([n,p])=>
   Math.ceil(displayItem(n,p,props,shelf,edge).y+dimensions(n)[1]/2)+12)):edge;
 const shown=(i:number)=>!shelf||shelf===i+1;
 const catPosition=props.포포??{x:215,y:363,direction:0};
 const catScreen=displayItem("포포",catPosition,props,shelf,edge);
 const bubbleLeft=catPosition.x>stage.width/2;
 const cat=<RoomPopo motion={mode==="base"?"home":"edit"} popoLabel={t("popo")} outfit={outfit} coat={coat} direction={popoDirection} color={state.color} outfitLabel={[coat,outfit].filter(Boolean).map(n=>label(n!)).join(" · ")}/>;
 return <div ref={ref} className={"rm-scene rm-"+mode+" "+styles.scene} data-period={period}
 data-reaction={mode==="base"&&speaking?motion:undefined}
 style={mode==="base"?{minHeight:Math.ceil(depth*scale)}:undefined}
 onClick={e=>{if(e.target===e.currentTarget&&!dress)editor?.select("")}}>
 <span className={styles.roomCount} role="status">{t("count",items.filter(i=>itemGroup(i)>=0).length)}</span>
 {mode==="base"&&<div className={styles.floorMeasure} ref={measure} aria-hidden="true"/>}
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
   <RoomItem props={props} shelf={shelf} edge={edge} name="포포" onTalk={mode==="base"?talk:undefined} position={{x:props.포포?.x??215,y:props.포포?.y??363,direction:popoDirection}} dress={dress} active={dress || editor?.selected==="포포"} editor={editor} description={[coat,outfit].filter(Boolean).map(n=>label(n!)).concat(directions[popoDirection]).join(" · ")}>
    {cat}
   </RoomItem>
   {mode==="base"&&speaking&&<button type="button" className={styles.speech} data-left={bubbleLeft}
     aria-label={t("talk")} onClick={talk}
     style={{left:bubbleLeft?undefined:catPosition.x+30,right:bubbleLeft?stage.width-catPosition.x+30:undefined,
       top:catScreen.y-100}}>
     <span aria-live="polite" aria-atomic="true">{t(line)}</span>
     <img src="/v8/confirmed/bubble-tail.webp" alt=""/>
   </button>}
   {Object.entries(props).filter(([n])=>n!=="포포").map(([n,p])=><RoomItem props={props} shelf={shelf} edge={edge} name={n} position={p} key={n} editor={dress?undefined:editor}/>)}
  </div>
 </div>
 </div>
}
