import {initialState, transition, hint, loot} from "./engine.js";
export function mountPuzzle(root, {state=initialState(), control=true, gm=false, onAction, onShare}={}) {
  let s=state, allowed=control, x=-22,y=32,zoom=1,drag=null, audio;
  root.classList.add("wfrp-puzzle");
  root.innerHTML=`
    <div class="toolbar"><button data-view="front">Przód</button><button data-view="right">Prawo</button><button data-view="back">Tył</button><button data-view="left">Lewo</button><button data-view="top">Góra</button><button data-view="bottom">Spód</button></div>
    <div class="stage"><div class="cube">
    <div class="face front"><span class="ornament">✧</span><button class="mechanism slot" data-action="socket" aria-label="Rombowe gniazdo"><span>◇</span></button></div>
    <div class="face right"><span class="ornament">☾</span><button class="mechanism gear hidden" data-action="gear" aria-label="Koło zębate">⚙</button></div>
    <div class="face back"><span class="ornament">✥</span><button class="mechanism hidden" data-action="key" aria-label="Metalowy element">◆</button></div>
    <div class="face left"><span class="ornament">☥</span></div>
    <div class="face bottom"><span class="ornament">✦</span><button class="slider" data-action="slider" aria-label="Przesuń ornament">≋ ◈ ≋</button></div>
    <div class="face top"><span class="ornament">✺</span><div class="rings hidden"><button class="ring" data-action="ring:0" aria-label="Pierścień zewnętrzny"></button><button class="ring" data-action="ring:1" aria-label="Pierścień środkowy"></button><button class="ring" data-action="ring:2" aria-label="Pierścień wewnętrzny"></button><span class="marker">▼</span><button class="seal" data-action="seal" aria-label="Pieczęć">✧</button></div></div>
    </div></div>
    <div class="inventory"></div><div class="message" aria-live="polite">Obróć skrzynkę. Przyjrzyj się jej powierzchni.</div>
    <div class="loot hidden"></div>
    <div class="toolbar gm-tools hidden"><button data-gm="hint">Wskazówka</button><button data-gm="force">Otwórz</button><button data-gm="break">Rozbij</button><button data-gm="reset">Reset</button><button data-gm="share">Udostępnij graczowi</button></div>`;
  const q=(sel)=>root.querySelector(sel), cube=q(".cube"), stage=q(".stage");
  const paintView=()=>cube.style.transform="scale("+zoom+") rotateX("+x+"deg) rotateY("+y+"deg)";
  const message=t=>q(".message").textContent=t;
  function sound(ok){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type="triangle";o.frequency.setValueAtTime(ok?330:90,audio.currentTime);o.frequency.exponentialRampToValueAtTime(ok?110:45,audio.currentTime+.12);g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.17);}catch{}}
  function render(next=s,can=allowed){
    const was=s.opened;s=next;allowed=can;
    cube.classList.toggle("open",s.opened);
    q(".slider").classList.toggle("released",s.slider);
    q(".gear").classList.toggle("hidden",!s.slider);
    q(".gear").style.transform="rotate("+s.gear*90+"deg)";
    q('[data-action="key"]').classList.toggle("hidden",s.gear!==3||s.key!=="hidden");
    q(".slot").classList.toggle("glow",s.key==="inserted");
    q(".slot span").textContent=s.key==="inserted"?"◆":"◇";
    q(".rings").classList.toggle("hidden",s.key!=="inserted");
    q(".top").classList.toggle("glow",s.key==="inserted");
    root.querySelectorAll(".ring").forEach((el,i)=>el.style.transform="rotate("+s.rings[i]*90+"deg)");
    q(".inventory").textContent=s.key==="held"?"Przedmiot: ◆ mosiężny romb — kliknij odpowiednie gniazdo.": "";
    q(".loot").classList.toggle("hidden",!s.opened);
    q(".loot").innerHTML=loot.map((name,i)=>s.taken.includes(i)?"<div>—</div>":'<button data-action="take:'+i+'"><span>'+["♧","⚱","⚱","⚱","⚱","♜"][i]+'</span>'+name+'</button>').join("");
    q(".gm-tools").classList.toggle("hidden",!gm);
    root.querySelectorAll("[data-action]").forEach(el=>el.disabled=!allowed|| (s.opened&&!el.dataset.action.startsWith("take:")));
    if(!was&&s.opened)message("Zatrzaski ustępują. Skrzynka jest otwarta.");
    if(!allowed)message("Obserwujesz pracę innego gracza.");
  }
  function perform(a){if(!allowed)return;const next=transition(s,a);sound(next!==s);if(next===s){message("Mechanizm stawia opór.");return;}message(a==="key"?"Znalazłeś metalowy element.":"Mechanizm odpowiada cichym kliknięciem.");if(onAction)onAction(a);else render(next);}
  root.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||!root.contains(b))return;
    if(b.dataset.view){[x,y]=({front:[0,0],right:[0,-90],back:[0,180],left:[0,90],top:[-90,0],bottom:[90,0]})[b.dataset.view];paintView();}
    if(b.dataset.action)perform(b.dataset.action);
    if(b.dataset.gm==="hint")message(hint(s));
    else if(b.dataset.gm==="share")onShare?.();
    else if(b.dataset.gm){if(["reset","break"].includes(b.dataset.gm)&&!window.confirm("Potwierdzić działanie MG?"))return;if(onAction)onAction(b.dataset.gm);else render(transition(s,b.dataset.gm,true));}
  });
  stage.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;drag=[e.clientX,e.clientY,x,y];stage.setPointerCapture(e.pointerId);});
  stage.addEventListener("pointermove",e=>{if(!drag)return;y=drag[3]+(e.clientX-drag[0])*.65;x=Math.max(-180,Math.min(180,drag[2]-(e.clientY-drag[1])*.65));paintView();});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(event,()=>drag=null);
  stage.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(.6,Math.min(1.45,zoom-e.deltaY*.001));paintView();},{passive:false});
  paintView();render();
  return {render,destroy(){audio?.close();root.replaceChildren();}};
}
