export type Point={x:number;y:number};
const GATES = [
  {name:"Çayır Tüneli", gates:[{x:18,y:12},{x:4,y:8}],water:"#1e5f63"},
  {name:"Mercan Boğazı",gates:[{x:4,y:17},{x:18,y:5}],water:"#255171"},
  {name:"Ay Geçidi",gates:[{x:8,y:4},{x:16,y:19}],water:"#51416b"},
] as const;
export const snakeGrove=(apples:number)=>GATES[Math.floor(apples/3)%GATES.length];
export function portalExit(head:Point,apples:number):Point|null{
  const gates=snakeGrove(apples).gates;
  const side=gates.findIndex(p=>p.x===head.x&&p.y===head.y);
  return side<0?null:{...gates[1-side]};
}
export function nextFruit(snake:Point[],apples:number,pick=Math.random){
  const occupied=new Set([...snake,...snakeGrove(apples).gates].map(p=>p.y*24+p.x));
  const free=Array.from({length:576},(_,i)=>i).filter(i=>!occupied.has(i));
  if(!free.length)return null;
  const spot=free[Math.floor(pick()*free.length)];
  return {x:spot%24,y:Math.floor(spot/24)};
}
