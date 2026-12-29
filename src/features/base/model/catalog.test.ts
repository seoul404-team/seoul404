import { expect, it } from "vitest";
import { baseFurnitureIds, catalogGroup, extraFurniture, extraWalls, floorGroups, furnitureGroups, wallGroups } from "../data/catalog";
import { furnitureSprite, wallpaperArt } from "../data/catalogArt";
import { art, sets, studioLabel } from "../data/studio";
import { propGroups } from "../data/cozyProps";
import { arrange, dimensions, fit, pixelOffset, roomDot, sampleSize, stage } from "./room";
import { artwork, availableDecor, tabs } from "./decor";

it("실외 가구를 저장한 방에서는 해당 물건과 방향만 제외한다", () => {
  const retired = ["벤치","가로등","지하철 좌석","편의점 탁자","포차 의자","붕어빵 수레",
    "성수 소다 가판대","네 컷 사진 부스","캡슐 뽑기 기계","달밤 한옥 평상","한강 라면 조리기","골목 공중전화"];
  const kept = ["망원경","오락기","포포의 캣타워"];
  const { owned, equipped } = availableDecor([...retired, ...retired.map(id=>"flip:"+id), ...kept],0,()=>false);
  for(const name of retired) expect(owned.has(name)).toBe(false);
  expect(equipped).toEqual(kept);
  expect(kept.map(artwork)).toEqual(["/v8/studio/2-1.png","/v8/studio/2-26.png","/v8/studio/2-104.png"]);
  const saved=arrange(kept);
  const old={...saved,props:{...saved.props,"성수 소다 가판대":{x:215,y:390,direction:4}}};
  expect(arrange(equipped,old)).toEqual(saved);
});

it("추가 벽지 그림 주소를 CSS 배경에 안전하게 사용한다", () => {
  for (const [i] of extraWalls.entries()) {
    for (const sample of [false, true]) {
      const src = wallpaperArt(i, sample);
      expect(src).toBe(`/v8/studio/3-${i+18}.png`);
      expect(src).not.toMatch(/[()'"\s]/);
      expect(src).toBe(art(3,i+18));
    }
  }
});

it("꾸미기 탭 순서와 벽지 및 가구 분류를 유지한다", () => {
  expect(tabs).toEqual([2,5,3,4,11,6,9,7,1]);
  expect(sets[3]).toHaveLength(60);
  expect(sets[4]).toHaveLength(24);
  expect(sets[5]).toHaveLength(80);
  expect(sets[2]).toHaveLength(98);
  for(const [tab,groups] of [[2,furnitureGroups],[3,wallGroups],[4,floorGroups],[5,propGroups]] as const){
    const names=sets[tab].map(id=>studioLabel(id,0));
    expect(new Set(names).size).toBe(sets[tab].length);
    for(let i=0;i<sets[tab].length;i++){
      expect(names[i]).toBeTruthy();
      expect(groups).toContain(catalogGroup(tab,i));
    }
  }
  expect(new Set(sets.flat()).size).toBe(sets.flat().length);
});
it("새 벽지와 가구는 서로 다른 미리보기와 배치 크기를 가진다", () => {
  expect(new Set(extraWalls.map((_,i)=>wallpaperArt(i))).size).toBe(extraWalls.length);
  expect(new Set(extraFurniture.map((_,i)=>furnitureSprite(extraFurniture[i].artId-30).src)).size).toBe(extraFurniture.length);
  for(const [i,item] of extraFurniture.entries()){
    const sprite=furnitureSprite(item.artId-30);
    expect(art(2,i+baseFurnitureIds.length)).toBe(sprite.src);
    expect(dimensions(item.name)).toEqual([sprite.width,sprite.height]);
    expect(sprite.width).toBeGreaterThan(0);
    expect(sprite.height).toBeGreaterThan(0);
  }
});

it("가구와 소품은 방 격자를 유지하고 목록에서는 정수 배율로 한 칸에 들어간다", () => {
  for (const group of [2, 5]) {
    for (const name of sets[group]) {
      const [w, h] = dimensions(name);
      const preview = sampleSize(name);
      expect(w % roomDot).toBe(0);
      expect(h % roomDot).toBe(0);
      if (preview.src) {
        expect(["원형 러그", "체크 러그"]).toContain(name);
        expect(preview.src).toBe(artwork(name).replace("/studio/", "/studio/thumb-"));
        expect(preview.width % 2).toBe(0);
        expect(preview.height % 2).toBe(0);
      } else {
        const dot = preview.width / (w / roomDot);
        expect([1, 2, 3]).toContain(dot);
        expect(preview.height).toBe(h / roomDot * dot);
      }
      expect(Math.max(preview.width, preview.height)).toBeLessThanOrEqual(86);
      for (const [center, size, origin] of [[215, w, stage.width / 2], [378, h, 391], [421.25, h, 391]]) {
        const offset = pixelOffset(center, size, origin);
        expect(Number.isInteger((center + offset - origin) / roomDot)).toBe(true);
        expect(Math.abs(offset + size / 2)).toBeLessThanOrEqual(roomDot / 2);
      }
    }
  }
});

it("따로 축소하던 작은 소품도 원래 도트 크기로 양쪽 진열장에 놓을 수 있다", () => {
  for (const i of [46, 50, 55, 57, 61, 68, 70, 78, 79]) {
    const name = sets[5][i];
    const [w, h] = dimensions(name);
    expect(w).toBeLessThanOrEqual(63);
    expect(h).toBeLessThanOrEqual(60);
    for (const x of [68, 362]) {
      const p = fit(name, { x, y: 126 - h / 2, direction: 0 });
      expect(p.y).toBe(Math.floor(126 - h / 2));
    }
  }
});
