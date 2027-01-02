import { LineIcon } from "../../../shared/ui/LineIcon";
import { NewBadge } from "../../../shared/ui/NewBadge";
import { Star } from "../../../shared/ui/Star";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { href, paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { chapters, games, starsPerItem } from "../../games";
import { useAfterLocalSave, useGameStore } from "../../progress";
import { baseCopy } from "../data/copy";
import { art, shipArt } from "../data/studio";
import { catalogGroup, floorGroups, furnitureGroups, groupLabel, wallGroups } from "../data/catalog";
import { propGroups } from "../data/cozyProps";
import { wallpaperArt } from "../data/catalogArt";
import { roomSetup } from "../model/starterRoom";
import { availableDecor, equippedIndex, chapterFor, decor, isPlaceCard, itemGroup, numberOf, souvenirs, starTiers, tabs, slot, clock, periodOf } from "../model/decor";
import { dimensions, arrange, equip, nextDirection, moveInRoom, snap, sprites, displayItem, stage, sampleSize } from "../model/room";
import { sheetStops, snapSheet, type SheetStep } from "../model/sheet";
import { RoomSprite, type RoomEditor } from "../ui/RoomItem";
import { RoomPopo } from "../ui/RoomPopo";
import { RoomShare } from "../ui/RoomShare";
import { Scene, useSeoulClock } from "../ui/Scene";
import styles from "../ui/Studio.module.scss";

const Thumb = memo(function Thumb({name,period,view,material,frame}: {material:number;frame:number;name:string;period:number;view:number}) {
  const g=slot(name), i=numberOf(name);
  if(g===0||g===10)return <RoomPopo popoLabel="" direction={0} outfit={g===0?name:undefined} coat={g===10?name:undefined} color={0}/>;
  if ([1,2,5].includes(g)) {
    const {width, height, src} = sampleSize(name);
    return <span className={styles.sample} style={{width,height}}>
      {src ? <img alt="" src={src} width={width} height={height} loading="lazy" draggable={false}/> : <RoomSprite name={name} preview/>}
    </span>;
  }
  if(g===9 && i===0)return (
    <span className={styles.scenic} data-han={view===0} data-live="true" aria-hidden="true"
      style={{backgroundImage:"url("+art(6,view*5+2)+")"}}>
      <span className={styles.liveNight} style={{backgroundImage:"url("+art(6,view*5+4)+")"}}/>
    </span>
  );
  if(g===9)return <span className={styles.scenic} data-han={view===0} style={{backgroundImage:"url("+art(6,view*5+i-1)+")"}}/>;
  if(g===4)return <img alt="" src={art(14,i)}/>;
  if(g===3&&i>=18)return <span className={styles.wallSample} style={{backgroundImage:"url("+wallpaperArt(i-18,true)+")"}}/>;
  if(g===11)return <span className={styles.frameSample} aria-hidden="true">
    <span className={styles.previewGlass} style={{backgroundImage:"url("+art(6,view*5+period)+")"}}/>
    <img alt="" src={art(13,i)}/>
  </span>;
  if(g===6)return <span className={styles.scenic} data-han={i===0} style={{backgroundImage:"url("+art(6,i*5+period)+")"}}/>;
  if(g===7)return <span className={styles.roomPreview} aria-hidden="true">
    <span className={styles.previewGlass} style={{backgroundImage:"url("+art(6,view*5+period)+")"}}/>
    <img className={styles.previewFrame} alt="" src={art(13,frame)}/>
    {[0,1].map(side=>(i===0||i===side+1)&&<img key={side} data-side={side} className={styles.previewShelf} alt="" src={art(8,material+4*side)}/>)}
  </span>;
  if(g===8)return <span className={styles.materialPreview} aria-hidden="true"><img alt="" src={art(8,i)}/></span>;
  if(g===3&&i===0)return <span className={styles.panelSample} style={{backgroundImage:"url("+shipArt+")"}}/>;
  return <img alt="" src={art(g,i)} />;
});

type ItemChoicesProps = {
  options: readonly string[];
  owned: ReadonlySet<string>;
  items: readonly string[];
  label: (name: string) => string;
  material: number;
  frame: number;
  period: number;
  view: number;
  earnedCode?: string;
};

// 방 안의 좌표는 목록의 선택·잠금 상태와 별개다.
const ItemChoices = memo(function ItemChoices({ options, owned, items, label, material, frame, period, view, earnedCode }: ItemChoicesProps) {
  return options.map(name => {
    const group = itemGroup(name);
    const index = numberOf(name);
    const locked = !owned.has(name);
    const checked = items.includes(name) ||
      (index === 0 && [3, 4, 6, 7, 8, 9, 11].includes(group) && !items.some(item => itemGroup(item) === group));
    const chapter = locked ? chapterFor(name) : 0;
    const itemLabel = label(name);
    // 게임을 깨고 바로 넘어왔을 때 그 게임에서 받은 카드를 표시한다.
    const fresh = !locked && !!earnedCode && souvenirs.get(name)?.code === earnedCode;
    return (
      <button key={name} value={name} aria-label={itemLabel} aria-pressed={checked} data-group={group} data-locked={locked} data-new={fresh || undefined}>
        {fresh && <NewBadge className={styles.fresh} />}
        <span className={styles.thumb}>
          <Thumb material={material} frame={frame} name={name} period={period} view={view}/>
          {locked && <i/>}
          {checked && <b/>}
        </span>
        <span>{itemLabel}</span>
        {locked && group === 0 && index <= starTiers && <small className={styles.need}><Star size={16} alt="★" /> {index * starsPerItem}</small>}
        {chapter > 0 && <small>{chapter === 6 ? "100%" : "Ch." + chapter}</small>}
      </button>
    );
  });
});

export function Customize() {
  const store = useGameStore();
  // 모드가 바뀌면 다른 방의 미저장 배치와 실행 취소 기록을 가져오지 않는다.
  return <RoomEditorPage key={store.openAll ? "free" : "explore"} store={store} />;
}

function RoomEditorPage({ store }: { store: ReturnType<typeof useGameStore> }) {
  const { state, update, cleared, stars, stamps, openAll, unlocked } = store;
  const copy = baseCopy(state.language);
  const hero = useRef<HTMLDivElement>(null);
  const { t, label } = copy;
  const nav = useNavigate();
  const afterSave = useAfterLocalSave();
  const { state: incoming } = useLocation();
  const { next: discoveryOrigin } = useDiscoveryHistory();
  // 카드 화면에서 왔으면 기지에서 그 화면으로 이어서 돌아갈 수 있게 판 번호를 넘긴다.
  const baseState = incoming?.run ? { run: incoming.run } : undefined;
  // 드래그나 화면 크기 변경으로는 저장된 방과 보유 목록이 바뀌지 않는다.
  const { owned, equipped, room: layout } = useMemo(() => roomSetup(state, stars, cleared, stamps, openAll, unlocked), [state, openAll]);
  const earned = availableDecor([], stars, cleared, stamps).owned;
  const reward = [...decor[0],...decor[1]].find(n => incoming?.item === n && owned.has(n));
  // 첫 편집 전까지는 뒤늦게 도착한 방문 기록도 기지와 같이 반영한다.
  const initial = useMemo(() => {
    // 게임에서 받은 장소 사진도 물건과 함께 방에 놓아 둘 다 체크된 채로 보인다.
    const photo = reward && souvenirs.get(reward)?.code === incoming?.earned ? souvenirs.get(reward)?.place : undefined;
    const placed = photo && owned.has(photo) ? equip(equipped,photo) : equipped;
    const saved = reward ? equip(placed,reward) : equipped;
    return {items:saved.filter(n=>itemGroup(n)>=0),room:reward ? arrange(saved,layout) : layout};
  }, [equipped, owned, reward, layout, incoming?.earned]);
  type Draft = typeof initial;
  type Pause = {
    openAll:boolean; draft:Draft; past:Draft[]; future:Draft[]; tab:number; sub:string;
    selected:string; sheet:SheetStep; top:number; left:number;
  };
  const [resume] = useState<Pause | undefined>(() => incoming?.pause?.openAll === openAll ? incoming.pause : undefined);
  const [edited, setDraft] = useState<Draft | undefined>(resume?.draft);
  const draft = edited ?? initial;
  const [past,setPast] = useState<Draft[]>(resume?.past ?? []);
  const [future,setFuture] = useState<Draft[]>(resume?.future ?? []);
  const [tab,setTab] = useState<number>(() => {
    if (resume) return resume.tab;
    if (reward) return slot(reward);
    return incoming?.tab === 0 || tabs.includes(incoming?.tab) ? incoming.tab : 2;
  });
  const [sub,setSub] = useState(resume?.sub ?? "");
  // 종류 목록은 버튼 아래로 내려오고, 고르거나 바깥을 누르면 닫힌다. 아래가 좁으면 방 위로 연다.
  const [picking,setPicking] = useState<CSSProperties | null>(null);
  const kind = useRef<HTMLButtonElement>(null);
  const kinds = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!picking) return;
    const outside = (e: PointerEvent) => {
      if (![kind, kinds].some(ref => ref.current?.contains(e.target as Node))) setPicking(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPicking(null);
      kind.current?.focus();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [picking]);
  function pickKind() {
    if (picking) return setPicking(null);
    const pane = drawer.current!, { offsetTop, offsetLeft, offsetWidth, offsetHeight } = kind.current!;
    const height = pane.parentElement!.clientHeight;
    const top = pane.offsetTop + offsetTop;
    const below = height - top - offsetHeight - 18;
    // 버튼과 같은 너비로 오른쪽 끝을 맞춘다. 이름이 길면 왼쪽으로만 넓어진다.
    const place = { right: pane.clientWidth - offsetLeft - offsetWidth, minWidth: offsetWidth };
    setPicking(below >= 220 ? { ...place, top: top + offsetHeight + 6, maxHeight: below } : { ...place, bottom: height - top + 6, maxHeight: top - 80 });
  }
  const closet=tab===0||tab===10;
  const now=useSeoulClock();
  const [selected,setSelected] = useState(resume?.selected ?? reward ?? "");
  const [info,setInfo] = useState("");
  const drawer=useRef<HTMLElement>(null);
  const [sheet,setSheet]=useState<SheetStep>(resume?.sheet ?? 1);
  const [dragHeight,setDragHeight]=useState<number|null>(null);
  const [viewport,setViewport]=useState({width:430,height:932,safe:0});
  useLayoutEffect(()=>{
    const pane=drawer.current!;
    const root=pane.parentElement!;
    function measure(){
      const width=root.clientWidth, height=root.clientHeight;
      if(!width||!height)return;
      const safe=parseFloat(getComputedStyle(pane).paddingBottom)||0;
      setViewport(prev=>prev.width===width&&prev.height===height&&prev.safe===safe?prev:{width,height,safe});
      handle.current=null;
      setDragHeight(null);
    }
    measure();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);
    observer.observe(root);
    return ()=>observer.disconnect();
  },[]);
  const stops=sheetStops(viewport.width,viewport.height,viewport.safe);
  const scale=Math.min(viewport.width/stage.width,(viewport.height-stops[1]+8)/430);
  const edge=Math.max(510,Math.floor((viewport.height-stops[0]-8)/scale));
  const fold=sheet===0;
  const [dragging,setDragging] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const previousItem = useRef<{top:number;name:string} | null>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (info) {
      dismiss.current?.focus({preventScroll:true});
    } else if (previousItem.current && list.current) {
      const {top,name} = previousItem.current;
      list.current.scrollTop = top;
      Array.from(list.current.querySelectorAll("button")).find(b=>b.value===name)?.focus({preventScroll:true});
      previousItem.current = null;
    }
  }, [info]);
  useLayoutEffect(() => {
    if (!resume) return;
    if (list.current) list.current.scrollTop = resume.top;
    if (chips.current) chips.current.scrollLeft = resume.left;
  }, [resume]);

  const locked = info && !owned.has(info);
  const prize = locked && souvenirs.get(info);
  const chapter = locked ? chapterFor(info) : 0;
  const area = chapter > 0 && chapter <= chapters.length ? chapter : undefined;
  const rows = area ? games.filter(g => g.chapter === area) : games;
  const starGoal = locked && !prize && !chapter && itemGroup(info) === 0 ? numberOf(info) * starsPerItem : 0;
  const target = prize || (starGoal && games.find(g => store.canPlay(g.code) && !cleared(g.code, 3)));
  const direct = target && store.canPlay(target.code) ? target.code : undefined;

  async function visitGames() {
    const pause: Pause = { openAll, draft, past, future, tab, sub, selected, sheet,
      top:previousItem.current?.top ?? list.current?.scrollTop ?? 0, left:chips.current?.scrollLeft ?? 0 };
    // 저장한 방은 그대로 두고 현재 꾸미기 방문 기록에만 임시 편집본을 둔다.
    await nav(paths.customize, { replace:true, state:{ ...incoming, pause } });
    await nav(direct ? href.tutorial(direct) : paths.gameList, {
      state:{ discoveryOrigin, chapter:prize ? prize.chapter : area },
    });
  }
  const handle = useRef<{pointer:number;y:number;start:number;prior:SheetStep}|null>(null);
  const pan=useRef<{id:number;start:number;offset:number;drag:boolean}|null>(null);
  const moved=useRef(false);
  const beforeDrag = useRef<Draft|null>(null);
  const {items,room}=draft;
  // 게임을 깨고 바로 넘어오면 방금 받은 기념품만 체크한다. 전부터 놓여 있던 것은 누르거나 방에서 고른 뒤에 체크한다.
  const [touched,setTouched] = useState<readonly string[]>([]);
  const touch=(name:string)=>setTouched(list=>list.includes(name)?list:[...list,name]);
  const checkedItems=useMemo(()=>incoming?.earned ? items.filter(name=>itemGroup(name)!==1 || !equipped.includes(name) ||
    touched.includes(name) || souvenirs.get(name)?.code===incoming.earned) : items,[items,equipped,touched,incoming?.earned]);
  const shelf=equippedIndex(items, 7);
  function release(pointer:number, y?:number){
    const grip=handle.current;
    if(!grip||grip.pointer!==pointer)return;
    if(y!==undefined)setSheet(snapSheet(stops,grip.prior,grip.y-y));
    handle.current=null;
    setDragHeight(null);
  }
  function reveal(name:string, nextRoom:typeof room){
    const p=nextRoom.props[name];
    if(!p)return;
    const feet=displayItem(name,p,nextRoom.props,shelf,edge).y+dimensions(name)[1]/2;
    if(feet*scale>viewport.height-stops[1]-3)setSheet(0);
    else if(sheet===2)setSheet(1);
  }

  function record(old: Draft) {
    setPast(p=>[...p.slice(-39),old]);
    setFuture([]);
  }
  function history(undo: boolean) {
    const next=(undo?past:future).at(-1);
    if (!next) return;
    (undo?setPast:setFuture)(p=>p.slice(0,-1));
    (undo?setFuture:setPast)(p=>[...p,draft]);
    setSelected("");
    setDraft(next);
  }
  function previewDefaultRoom() {
    const starter = roomSetup({ equipped: [] }, stars, cleared, stamps, openAll, unlocked);
    const worn = openAll ? [] : items.filter(name => slot(name) === 0 || slot(name) === 10);
    record(draft);
    setSelected("");
    setDraft({ items: [...starter.equipped, ...worn], room: starter.room });
    setSheet(1);
  }
  function description(name:string) {
    const game=souvenirs.get(name);
    // 기록 없이 열린 아이템에는 받았다거나 별을 모았다고 적지 않는다.
    if(unlocked && !earned.has(name)) return t("free");
    if(game) return t(owned.has(name)?"reward":"earn",game.code+" "+label(game.name));
    const chapter=chapterFor(name);
    if(chapter && !owned.has(name)) return chapter===6?t("finale"):t("kit",label(chapters[chapter-1]));
    if(itemGroup(name)===0 && numberOf(name)<=starTiers){
      const cost=numberOf(name)*starsPerItem;
      return cost===0?t("first"):t(owned.has(name)?"worn":"need",cost);
    }
    return t(itemGroup(name)===2?"furniture":"free");
  }
  function change(next:string[]) {
    record(draft);
    const nextRoom=arrange(next,room);
    const added=next.find(n=>!items.includes(n));
    if(added)reveal(added,nextRoom);
    setDraft({items:next,room:nextRoom});
  }
  function choose(name:string) {
    if(!owned.has(name)) {
      previousItem.current = {name,top:list.current?.scrollTop ?? 0};
      return setInfo(name);
    }
    // 선택된 바닥을 다시 눌러도 은색 기본 바닥으로 바뀌지 않게 한다.
    if(slot(name)===4 && equippedIndex(items,4)===numberOf(name))return;
    if([6,9].includes(slot(name))&&items.includes(name))return;
    touch(name);
    if(items.includes(name) && !checkedItems.includes(name)) return setSelected(name);
    if(items.includes(name)) return editor.remove(name);
    setSelected([1,2,5].includes(itemGroup(name))?name:"");
    change(equip(items,name));
  }
  const editor:RoomEditor={
    selected,
    select(name) {
      setSelected(name);
      if(!name) return;
      touch(name);
      if(name!=="포포" && room.props[name]&&!beforeDrag.current) {setTab(itemGroup(name));setSub("")}
    },
    drag(active){
      beforeDrag.current=active?draft:null;
      setDragging(active);
    },
    drop(name){
      setDraft((d=initial)=>{
        const pos=d.room.props[name];
        if(!pos) return d;
        return {...d,room:{...d.room,props:{...d.room.props,[name]:snap(d.room,name,pos,shelf)}}};
      });
    },
    move(name,position){
      if(!beforeDrag.current) record(draft);
      else if(beforeDrag.current===draft) record(beforeDrag.current);
      reveal(name,{...room,props:{...room.props,[name]:position}});
      setDraft((d=initial)=>({...d,room:moveInRoom(d.room,name,position,shelf)}));
    },
    turn(name){
      const p=room.props[name];
      if(p && name!=="포포"){
        const half=sprites[name]==="studio" || itemGroup(name)===5;
        editor.move(name,{...p,direction:half?(p.direction+4)%8:nextDirection(p.direction)});
      }else{
        record(draft);
        setDraft({items,room:{...room,popoDirection:name==="포포-왼쪽"?(room.popoDirection+7)%8:nextDirection(room.popoDirection)}});
      }
    },
    remove(name){change(items.filter(i=>i!==name));setSelected("")},
    info:setInfo,
  };
  const collapsed=fold;
  const period=periodOf(items,now),live=!items.some(n=>slot(n)===9&&numberOf(n)>0);
  const material=equippedIndex(items, 8);
  const frame=equippedIndex(items, 11);
  const view=equippedIndex(items, 6);
  const groups:readonly string[]=tab===1?["장소","물건"]:tab===2?furnitureGroups:tab===3?wallGroups:tab===4?floorGroups:tab===5?propGroups:[];
  const languageIndex=({ko:0,en:1,ja:2,"zh-Hans":3} as Record<string,number>)[copy.lang]??0;
  const options=useMemo(()=>{
    const allOptions=tab===10?["한복",...decor[10]]:tab===0?decor[0].filter(n=>n!=="한복"):tab===7?[...decor[7],...decor[8]]:decor[tab];
    if (tab === 1) {
      // 방금 깬 게임의 카드는 목록 맨 앞에 둔다. 다시 깬 게임도 같고, NEW만 처음 받을 때 붙는다.
      const front = (name: string) => Number(!!incoming?.earned && souvenirs.get(name)?.code === incoming.earned);
      return allOptions.filter(name => !sub || sub === (isPlaceCard(name) ? "장소" : "물건"))
        .sort((a, b) => front(b) - front(a));
    }
    return allOptions.filter(n=>!sub||catalogGroup(tab,numberOf(n))===sub)
      .sort((a,b)=>groups.length?groups.indexOf(catalogGroup(tab,numberOf(a)))-groups.indexOf(catalogGroup(tab,numberOf(b))):0);
  },[tab,sub,incoming?.earned]);
  const groupName=(g:string)=>tab===1 ? label(g) : groupLabel(g,languageIndex);
  function go(g:number){setPicking(null);previousItem.current=null;setInfo("");setTab(g);setSub("");setSelected("");if(fold)setSheet(1)}
  const title=(i:number)=>i===0?t("accessories"):copy.tabs[i];
  return (
    <div lang={copy.lang} className={"rm-custom "+styles.editor} data-closet={closet} data-folded={fold} data-dragging={dragging}>
      <div className="rm-hero" ref={hero}>
        <Scene period={period} items={items} draft={room} mode={closet?"dress":"furnish"} editor={editor} layout={{edge,scale}}/>
        {!closet && !dragging && !locked && <RoomShare lang={copy.lang} surface={()=>hero.current?.querySelector<HTMLElement>("."+styles.surface)} />}
        <div className="rm-tools">
          <Link to={paths.base} state={baseState} replace aria-label={t("cancel")}><span>{t("cancel")}</span></Link>
          <div className={styles.modes}>
          <button aria-pressed={!closet} onClick={()=>{if(closet)go(2)}}>{t("roomMode")}</button>
          <button aria-pressed={closet} onClick={()=>{if(!closet)go(10)}}>{t("closet")}</button>
          </div>
          <button aria-label={copy.save} onClick={()=>{update({equipped:items,room});afterSave(()=>nav(paths.base,{replace:true,state:baseState}))}}><span>{copy.save}</span></button>
        </div>

      </div>
      <section ref={drawer} className={styles.drawer} data-sliding={dragHeight!==null} style={{height:dragHeight??stops[sheet]}}
        onKeyDown={e=>{if(locked && e.key==="Escape")setInfo("")}}>
        {locked ? <button ref={dismiss} className={styles.itemBack} onClick={()=>{setInfo("");if(fold)setSheet(1)}}>
          <LineIcon name="chevron-left" size={24}/>{t("itemList")}
        </button> : <div className={styles.history} data-empty={!past.length&&!future.length}>
          {[true,false].map(undo=><button key={String(undo)} disabled={!(undo?past:future).length} aria-label={t(undo?"undo":"redo")} onClick={()=>history(undo)}>
            <span style={{display:"grid",transform:undo?"":"scaleX(-1)"}}><LineIcon name="undo" /></span>
          </button>)}
        </div>}
        <button className={styles.handle} aria-label={t(collapsed?"expand":"collapse")} aria-expanded={!collapsed}
          onPointerDown={e=>{
            if(e.button!==0||handle.current)return;
            setSelected("");
            const pane=e.currentTarget.parentElement!;
            handle.current={pointer:e.pointerId,y:e.clientY,start:pane.getBoundingClientRect().height,prior:sheet};
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e=>{
            const grip=handle.current;
            if(grip?.pointer===e.pointerId)setDragHeight(Math.min(stops[2],Math.max(stops[0],grip.start+grip.y-e.clientY)));
          }}
          onPointerUp={e=>release(e.pointerId,e.clientY)}
          onPointerCancel={e=>release(e.pointerId)}
          onLostPointerCapture={e=>release(e.pointerId)}
          onKeyDown={e=>{
            if(e.key==="ArrowDown"||e.key==="ArrowUp"){
              e.preventDefault();
              setSheet(e.key==="ArrowDown"?(sheet===2?1:0):(sheet===0?1:2));
            }
          }}
          onClick={e=>{if(e.detail===0)setSheet(fold?1:0)}}><i/></button>
        {closet&&<button className={styles.recenter} onClick={()=>editor.turn("포포")}><LineIcon name="rotate" size={16} />{t("rotate")}</button>}
        <div ref={chips} className={styles.chips} key={String(closet)}
          onPointerDown={e=>{
            moved.current=false;
            if(e.button!==0||e.isPrimary===false||e.currentTarget.scrollWidth<=e.currentTarget.clientWidth)return;
            const el=e.currentTarget;
            el.scrollTo({left:el.scrollLeft,behavior:"instant"});
            pan.current={id:e.pointerId,start:e.clientX,offset:el.scrollLeft,drag:false};
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={e=>{
            const p=pan.current;
            if(!p||p.id!==e.pointerId)return;
            const dx=e.clientX-p.start;
            if(!p.drag&&Math.abs(dx)<5)return;
            p.drag=moved.current=true;
            e.currentTarget.dataset.panning="true";
            e.currentTarget.scrollLeft=p.offset-dx;
          }}
          onLostPointerCapture={e=>{
            if(pan.current?.id!==e.pointerId)return;
            pan.current=null;
            delete e.currentTarget.dataset.panning;
          }}
          onClickCapture={e=>{
            if(moved.current&&e.detail!==0){e.preventDefault();e.stopPropagation()}
            moved.current=false;
          }}
          onWheel={e=>{ if(Math.abs(e.deltaY)>Math.abs(e.deltaX)) e.currentTarget.scrollLeft+=e.deltaY; }}>
          {(closet?[10,0]:tabs).map(i=><button key={i} aria-pressed={tab===i} onClick={e=>{
            go(i);
            e.currentTarget.scrollIntoView?.({behavior:"smooth",inline:"center",block:"nearest"});
          }}>{title(i)}</button>)}
        </div>

        {(!collapsed||dragHeight!==null)&&(locked ?
          <section className={styles.unlockDetail} aria-label={label(info)}>
            <div className={styles.unlockItem}>
              <span className={styles.thumb} aria-hidden="true">
                <Thumb name={info} material={material} frame={frame} period={period} view={view}/>
              </span>
              <div>
                <h2>{label(info)}
                  {chapter > 0 && <small>{rows.filter(g => cleared(g.code)).length} / {rows.length}</small>}
                  {starGoal > 0 && <small>★ {stars} / {starGoal}</small>}
                </h2>
                <p>{description(info)}</p>
              </div>
            </div>
            <p>{t("draftHint")}</p>
            <div className={styles.unlockActions}>
              <button className="v-btn" onClick={visitGames}>{area ? t("areaGames",label(chapters[area-1])) : t("go")}</button>
            </div>
          </section> : <>
          <div className={styles.meta}>
            <strong>{title(tab)} {options.length}</strong>
            {tab===9&&<small>{live?t("seoulTime")+" "+clock(now).text+" · ":""}{label(decor[9][period+1])}</small>}
            {closet&&items.some(n=>slot(n)===tab)&&<button onClick={()=>change(items.filter(n=>slot(n)!==tab))}>{t("bare")}</button>}
            {!!groups.length&&<button ref={kind} className={styles.kind} data-picked={!!sub} aria-expanded={!!picking} aria-controls="item-kinds" onClick={pickKind}>
              <span>{groupName(sub||"전체")}</span><LineIcon name="chevron-down" size={16}/>
            </button>}
            {!closet&&<button type="button" className={styles.resetRoom} onClick={previewDefaultRoom}>
              <LineIcon name="rotate" size={16}/>{t("defaultRoom")}
            </button>}
          </div>
          <div ref={list} className={styles.options} data-pairs={[6,7,9,11].includes(tab)&&options.length>4} data-time={tab===9} key={tab+"-"+sub}
            onClick={event => {
              const button = (event.target as Element).closest<HTMLButtonElement>("button[value]");
              if (button) choose(button.value);
            }}>
            <ItemChoices options={options} owned={owned} items={checkedItems} label={label}
              material={material} frame={frame} period={period} view={view} earnedCode={incoming?.fresh ? incoming.earned : undefined}/>
            {!options.length && <p>{copy.tips[tab]}</p>}
          </div>

        </>)}
      </section>
      {picking&&!locked&&!!groups.length&&<div ref={kinds} id="item-kinds" role="group" className={styles.kinds} style={picking} aria-label={title(tab)+" "+t("kind")}>
        {["전체",...groups].map(g=><button key={g} aria-pressed={(sub||"전체")===g}
          onClick={()=>{setSub(g==="전체"?"":g);setPicking(null);kind.current?.focus()}}>{groupName(g)}</button>)}
      </div>}
      {info && !locked && <Dialog label={label(info)} close={()=>setInfo("")}>
        <h2>{label(info)}</h2><p>{description(info)}</p>
        <button className="v-btn" onClick={()=>setInfo("")}>{t("ok")}</button>
      </Dialog>}
    </div>
  );
}
