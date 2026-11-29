export const GEAR_POSITIONS=12, GEAR_UNLOCK_POSITION=7, RING_POSITIONS=4;
// Each control drives this mixed set, including itself. The matrix is invertible mod 4.
export const RING_LINKS=Object.freeze([[0,2,5],[0,1,4],[1,2,3],[0,3],[2,4,5],[1,3,5]].map(row=>Object.freeze(row)));
export const RING_COUNT=RING_LINKS.length;
const START_RINGS=[1,2,3,2,1,1], VERSION=2;
export const initialState = () => ({ version:VERSION, slider: false, gear: 0, key: "hidden", rings: [...START_RINGS], opened: false, taken: [], alerted: false });
export function normalizeState(s){
  if(s.version===VERSION&&s.rings.length===RING_COUNT)return s;
  return {...s,version:VERSION,gear:s.version===VERSION?s.gear:(s.gear*3)%GEAR_POSITIONS,
    rings:Array.from({length:RING_COUNT},(_,i)=>s.rings[i]??START_RINGS[i])};
}
export const loot = ["Sakiewka z kośćmi","Popiół","Glina","Olej","Płatki kwiatów","Czarna urna"];
export function transition(s, action, gm = false) {
  s=normalizeState(s);
  const n = {...s, rings:[...s.rings], taken:[...s.taken]};
  if (gm && action === "reset") return initialState();
  if (gm && action === "force") return {...n, opened:true};
  if (gm && action === "break") return {...n, opened:true, taken:[...new Set([...n.taken,0,1,2,3,4])]};
  // Taking loot is handled by actual inventory documents, never by puzzle clicks.
  if (s.opened) return s;
  if(action==="slider" && !s.slider) n.slider=true;
  else if(action==="gear" && s.slider && s.key==="hidden") n.gear=(s.gear+1)%GEAR_POSITIONS;
  else if(action==="key" && s.slider && s.gear===GEAR_UNLOCK_POSITION && s.key==="hidden") n.key="held";
  else if(action==="socket" && s.key==="held") n.key="inserted";
  else if(/^ring:[0-5]$/.test(action) && s.key==="inserted") {
    for(const i of RING_LINKS[+action.at(-1)])n.rings[i]=(n.rings[i]+1)%RING_POSITIONS;
  }
  else if(action==="seal" && s.key==="inserted" && s.rings.every(x=>x===0)) n.opened=true;
  else return s;
  return n;
}
export function hint(s) {
  s=normalizeState(s);
  if(s.opened) return "Odbierz skrzynię przez wiadomość na czacie. Konsekwencję uruchamia dopiero wyjęcie urny z pojemnika w ekwipunku.";
  if(!s.slider) return "Przyjrzyj się ornamentom na spodzie.";
  if(s.key==="hidden") return "Koło po prawej ma 12 pozycji. Od położenia początkowego wykonaj 7 kroków po 30 stopni. Na przeciwległej, lewej ściance odsłoni się romb do zabrania.";
  if(s.key==="held") return "Poszukaj gniazda w kształcie rombu.";
  if(s.rings.some(Boolean)) return "Sześć pierścieni ma pomieszane zależności. Numerując od zewnątrz: 1 porusza 1,3,6; 2: 1,2,5; 3: 2,3,4; 4: 1,4; 5: 3,5,6; 6: 2,4,6. Rozwiązanie od resetu: 3,2,1,2,1,3 kliknięcia odpowiednich pierścieni.";
  return "Naciśnij środkową pieczęć.";
}
