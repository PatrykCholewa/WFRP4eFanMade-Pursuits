export const initialState = () => ({ slider: false, gear: 0, key: "hidden", rings: [1,3,2], opened: false, taken: [], alerted: false });
export const loot = ["Sakiewka z kośćmi","Popiół","Glina","Olej","Płatki kwiatów","Czarna urna"];
export function transition(s, action, gm = false) {
  const n = {...s, rings:[...s.rings], taken:[...s.taken]};
  if (gm && action === "reset") return initialState();
  if (gm && action === "force") return {...n, opened:true};
  if (gm && action === "break") return {...n, opened:true, taken:[...new Set([...n.taken,0,1,2,3,4])], alerted:true};
  if (s.opened) {
    const m = /^take:([0-5])$/.exec(action);
    if (!m || s.taken.includes(+m[1])) return s;
    n.taken.push(+m[1]); if (+m[1]===5) n.alerted=true;
    return n;
  }
  if(action==="slider" && !s.slider) n.slider=true;
  else if(action==="gear" && s.slider && s.gear<3) n.gear++;
  else if(action==="key" && s.gear===3 && s.key==="hidden") n.key="held";
  else if(action==="socket" && s.key==="held") n.key="inserted";
  else if(/^ring:[0-2]$/.test(action) && s.key==="inserted") {const i=+action.at(-1); n.rings[i]=(n.rings[i]+1)%4;}
  else if(action==="seal" && s.key==="inserted" && s.rings.every(x=>x===0)) n.opened=true;
  else return s;
  return n;
}
export function hint(s) {
  if(s.opened) return "Urna pozostaje osobnym przedmiotem.";
  if(!s.slider) return "Przyjrzyj się ornamentom na spodzie.";
  if(s.gear<3) return "Obracaj odsłonięte koło, aż zwolni zatrzask.";
  if(s.key==="hidden") return "Sprawdź tylną ściankę.";
  if(s.key==="held") return "Poszukaj gniazda w kształcie rombu.";
  if(s.rings.some(Boolean)) return "Połącz promienie wszystkich pierścieni ze znacznikiem u góry.";
  return "Naciśnij środkową pieczęć.";
}
