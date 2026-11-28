export function stackBonus(cleared:number,streak:number,level:number,empty:boolean){
  if(!cleared)return {streak:0,bonus:0};
  const next=streak+1;
  return {streak:next,bonus:((next-1)*50+(empty?300:0))*level};
}
