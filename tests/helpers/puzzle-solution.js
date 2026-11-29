// Golden reset solution, independent of the implementation's coupling matrix.
export const GEAR_TURNS=7;
export const RING_TURNS=[3,2,1,2,1,3];
export const SOLUTION=['slider',...Array(GEAR_TURNS).fill('gear'),'key','socket',
  ...RING_TURNS.flatMap((turns,index)=>Array(turns).fill(`ring:${index}`)),'seal'];
