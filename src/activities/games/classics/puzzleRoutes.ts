export const ROUTES=[
  {name:"Uçurtma parkı",marks:["🚀","🌟","🍎","🐶","🎈","🌸","⭐","🦋"],goal:[1,2,3,4,5,6,7,8,0]},
  {name:"Deniz feneri",marks:["⛵","🐚","🪸","🐠","🧭","🐬","⚓","🌊"],goal:[1,2,3,8,0,4,7,6,5]},
  {name:"Yıldız yolu",marks:["🌙","🛰️","🌞","🔭","🪐","🌎","☄️","🚀"],goal:[1,2,3,6,5,4,7,8,0]},
  {name:"Orman geçidi",marks:["🦊","🌲","🍄","🦉","🪶","🐾","🐝","🍯"],goal:[7,8,1,6,0,2,5,4,3]},
] as const;
export function canSlide(board:readonly number[],i:number){
  const gap=board.indexOf(0);
  return i>=0&&i<board.length&&Math.abs(gap%3-i%3)+Math.abs(Math.floor(gap/3)-Math.floor(i/3))===1;
}
export function scrambleRoute(level:number,pick=Math.random){
  const {goal}=ROUTES[(level-1)%ROUTES.length], board:number[]=[...goal];
  let previous=-1;
  const moves=7+Math.min(level-1,12)*2;
  for(let n=0;n<moves;n++){
    const gap=board.indexOf(0);
    const options=[gap-3,gap+3,gap-1,gap+1].filter(i=>i!==previous&&canSlide(board,i));
    const next=options[Math.floor(pick()*options.length)];
    [board[gap],board[next]]=[board[next],0];previous=gap;
  }
  // An odd walk shifts the blank to the other colour of the checkerboard.
  return board;
}
