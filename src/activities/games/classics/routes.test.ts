import { describe, expect, it } from "vitest";
import { ROUTES,canSlide,scrambleRoute } from "./puzzleRoutes";
import { snakeGrove,portalExit,nextFruit } from "./ports";
import { brickRoom } from "./brickRooms";
import { memoryDeck,partnerCards,partners } from "./cardPairs";
import { stackBonus } from "./stackBonus";

describe("Klasik oyunların yeni rotaları",()=>{
  it("her mozaik çözülmüş hedeften yasal ve tersine çevrilebilir tek sayıda hamleyle doğar",()=>{
    [1,2,3,4,5].forEach(level=>{
      const goal=ROUTES[(level-1)%ROUTES.length].goal;
      const board=scrambleRoute(level,()=>.375);
      expect(board).not.toEqual(goal);
      expect([...board].sort()).toEqual([...goal].sort());
      const queue=[board],seen=new Set([board.join("")]);let found=false;
      for(let pos=0;pos<queue.length&&!found;pos++){
        const state=queue[pos],gap=state.indexOf(0);
        for(const i of [gap-3,gap-1,gap+1,gap+3]){
          if(!canSlide(state,i))continue;
          const next=[...state];[next[i],next[gap]]=[0,next[i]];
          if(next.join("")===goal.join("")){found=true;break;}
          if(!seen.has(next.join(""))){seen.add(next.join(""));queue.push(next);}
        }
      }
      expect(found).toBe(true);
    });
  });
  it("karşılıklı kapılar yönü korur, yeni elmalar tünelde veya yılanın içinde belirmez",()=>{
    for(const n of [0,3,6]){
      const [entry,exit]=snakeGrove(n).gates;
      expect(portalExit(entry,n)).toEqual(exit);
      expect(portalExit(exit,n)).toEqual(entry);
      expect(portalExit({x:12,y:12},n)).toBeNull();
    }
    const all=Array.from({length:576},(_,i)=>({x:i%24,y:Math.floor(i/24)}));
    expect(nextFruit(all,0)).toBeNull();
    expect(nextFruit(all.slice(0,-1),0)).toEqual({x:23,y:23});
  });
  it("dört tuğla salonunda hedefler arasında topun geçebileceği farklı açıklıklar vardır",()=>{
    const halls=[1,2,3,4].map(brickRoom);
    expect(new Set(halls.map(h=>h.rows.join(""))).size).toBe(4);
    expect(halls[0].rows.join("")).toBe("1".repeat(60));
    halls.slice(1).forEach(h=>{expect(h.rows.join("")).toContain("0");expect(h.rows.join("")).toContain("2");});
    expect(brickRoom(5)).toBe(halls[0]);
  });
  it("eşini bul destesinde her ilişkili çift tek kez bulunur, eski desteler aynı görseli korur",()=>{
    const related=memoryDeck(partnerCards,true);
    expect(new Set(related.map(c=>c.emoji)).size).toBe(12);
    partnerCards.forEach((first,i)=>expect(related.filter(c=>c.pair===i).map(c=>c.emoji)).toEqual([first,partners[first]]));
    expect(memoryDeck(["🍎"])).toEqual([{pair:0,emoji:"🍎"},{pair:0,emoji:"🍎"}]);
  });
  it("kesintisiz satır zinciri ile boş tahta ayrı Tetris bonusları getirir",()=>{
    expect(stackBonus(1,0,1,false)).toEqual({streak:1,bonus:0});
    expect(stackBonus(2,1,2,false)).toEqual({streak:2,bonus:100});
    expect(stackBonus(1,3,2,true)).toEqual({streak:4,bonus:900});
    expect(stackBonus(0,4,2,true)).toEqual({streak:0,bonus:0});
  });
});
