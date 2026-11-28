const associations = [
  ["🔑","🔒"],["⚽","🥅"],["🐝","🍯"],["🌧️","☂️"],["🖌️","🎨"],["🔨","🔩"],
] as const;
export const partnerCards = associations.map(([first])=>first);
export const partners = Object.fromEntries(associations) as Record<string,string>;
export function memoryDeck(pairs:readonly string[],related=false) {
  return pairs.flatMap((emoji,pair)=>[{emoji,pair},{emoji:related?partners[emoji]:emoji,pair}]);
}
