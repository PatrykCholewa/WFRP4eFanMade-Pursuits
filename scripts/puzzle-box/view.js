import {initialState, transition, hint, normalizeState, GEAR_POSITIONS, GEAR_UNLOCK_POSITION, RING_POSITIONS, RING_COUNT} from "./engine.js";
export function mountPuzzle(root, {state=initialState(), control=true, gm=false, reward=null, onAction, onShare}={}) {
  state=normalizeState(state);
  let s=state, allowed=control, x=state.opened ? -90 : -22,y=state.opened ? 0 : 32,zoom=state.opened ? .46 : 1,drag=null, audio;
  let gearAngle=s.gear*360/GEAR_POSITIONS,ringAngles=s.rings.map(value=>value*360/RING_POSITIONS);
  root.classList.add("wfrp-puzzle");
  root.innerHTML=`
    <div class="toolbar view-controls"><button data-view="front">Przód</button><button data-view="right">Prawo</button><button data-view="back">Tył</button><button data-view="left">Lewo</button><button data-view="top">Góra</button><button data-view="bottom">Spód</button><button class="net-view hidden" data-view="net">Widok siatki</button></div>
    <div class="stage"><div class="cube">
    <div class="flap front-flap"><div class="face front"><span class="ornament">✧</span><button class="mechanism slot" data-action="socket" aria-label="Rombowe gniazdo"><span>◇</span></button></div></div>
    <div class="flap right-flap"><div class="face right"><span class="ornament">☾</span><button class="mechanism gear hidden" data-action="gear" aria-label="Koło zębate">⚙</button></div></div>
    <div class="flap back-flap"><div class="face back"><span class="ornament">✥</span></div>
      <div class="flap lid-flap"><div class="face top"><span class="ornament">✺</span><div class="rings hidden">${Array.from({length:RING_COUNT},(_,i)=>`<button class="ring" data-action="ring:${i}" aria-label="Pierścień ${i+1}" style="--ring-size:${196-i*26}px"></button>`).join("")}<span class="marker">▼</span><button class="seal" data-action="seal" aria-label="Pieczęć">✧</button></div></div></div>
    </div>
    <div class="flap left-flap"><div class="face left"><span class="ornament">☥</span><button class="mechanism hidden" data-action="key" aria-label="Zamknięty zatrzask">▰</button></div></div>
    <div class="face bottom"><span class="ornament">✦</span><button class="slider" data-action="slider" aria-label="Ruchomy ornament">≋ ◈ ≋</button></div>
    </div></div>
    <div class="inventory"></div><div class="message" aria-live="polite"></div>
    <div class="loot hidden"></div>
    <div class="toolbar gm-tools hidden"><button data-gm="hint">Wskazówka</button><button data-gm="force">Otwórz</button><button data-gm="break">Rozbij</button><button data-gm="reset">Reset</button><button data-gm="share">Udostępnij graczowi</button></div>`;
  const q=(sel)=>root.querySelector(sel), cube=q(".cube"), stage=q(".stage");
  const paintView=()=>cube.style.transform=(s.opened?"translateY("+115*zoom+"px) ":"")+"scale("+zoom+") rotateX("+x+"deg) rotateY("+y+"deg)";
  const message=t=>q(".message").textContent=t;
  function sound(ok){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type="triangle";o.frequency.setValueAtTime(ok?330:90,audio.currentTime);o.frequency.exponentialRampToValueAtTime(ok?110:45,audio.currentTime+.12);g.gain.setValueAtTime(.055,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.17);}catch{}}
  function render(next=s,can=allowed,nextReward=reward){
    next=normalizeState(next);
    if(s.slider&&!next.slider){gearAngle=next.gear*360/GEAR_POSITIONS;ringAngles=next.rings.map(value=>value*360/RING_POSITIONS);}
    else{
      gearAngle+=((next.gear-s.gear+GEAR_POSITIONS)%GEAR_POSITIONS)*360/GEAR_POSITIONS;
      ringAngles=ringAngles.map((angle,i)=>angle+((next.rings[i]-s.rings[i]+RING_POSITIONS)%RING_POSITIONS)*360/RING_POSITIONS);
    }
    const was=s.opened,wasAllowed=allowed;s=next;allowed=can;reward=nextReward;
    cube.classList.toggle("open",s.opened);
    stage.classList.toggle("unfolded",s.opened);
    q(".net-view").classList.toggle("hidden",!s.opened);
    root.querySelectorAll(".view-controls [data-view]:not(.net-view)").forEach(el=>el.classList.toggle("hidden",s.opened));
    if(was!==s.opened){[x,y,zoom]=s.opened?[-90,0,.46]:[-22,32,1];paintView();}
    q(".slider").classList.toggle("released",s.slider);
    q(".gear").classList.toggle("hidden",!s.slider);
    q(".gear").style.transform="rotate("+gearAngle+"deg)";
    // The revealed key is visible only on the face opposite the gear.
    const latch=q('[data-action="key"]'),revealed=s.slider&&s.gear===GEAR_UNLOCK_POSITION&&s.key==="hidden";
    latch.classList.toggle("hidden",!s.slider||s.key!=="hidden");
    latch.classList.toggle("glow",revealed);
    latch.textContent=revealed?"◆":"▰";
    latch.setAttribute("aria-label",revealed?"Mosiężny romb":"Zamknięty zatrzask");
    q(".slot").classList.toggle("glow",s.key==="inserted");
    q(".slot span").textContent=s.key==="inserted"?"◆":"◇";
    q(".rings").classList.toggle("hidden",s.key!=="inserted");
    q(".top").classList.toggle("glow",s.key==="inserted");
    root.querySelectorAll(".ring").forEach((el,i)=>el.style.transform="rotate("+ringAngles[i]+"deg)");
    q(".inventory").textContent=s.key==="held"?"◆ mosiężny romb": "";
    q(".loot").classList.toggle("hidden",!s.opened);
    q(".loot").textContent=reward?.status==="claimed"?"Skrzynia z zawartością jest w ekwipunku postaci. Przedmioty przenoś na jej karcie.":"Na czacie czeka przycisk „Dodaj otwartą skrzynię do ekwipunku”. Zawartość odbierzesz razem ze skrzynią.";
    q(".gm-tools").classList.toggle("hidden",!gm);
    root.querySelectorAll("[data-action]").forEach(el=>el.disabled=!allowed||s.opened);
    if(was!==s.opened||wasAllowed!==allowed)message("");
    if(!allowed)message("Obserwujesz pracę innego gracza.");
  }
  function perform(a){if(!allowed)return;const next=transition(s,a);sound(next!==s);if(next===s){message("Mechanizm stawia opór.");return;}message("");if(onAction)onAction(a);else render(next);}
  root.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||!root.contains(b))return;
    if(b.dataset.view){[x,y]=({front:[0,0],right:[0,-90],back:[0,180],left:[0,90],top:[-90,0],bottom:[90,0],net:[-90,0]})[b.dataset.view];if(b.dataset.view==="net")zoom=.46;paintView();}
    if(b.dataset.action)perform(b.dataset.action);
    if(b.dataset.gm==="hint")message(hint(s));
    else if(b.dataset.gm==="share")onShare?.();
    else if(b.dataset.gm){if(["reset","break"].includes(b.dataset.gm)&&!window.confirm("Potwierdzić działanie MG?"))return;if(onAction)onAction(b.dataset.gm);else render(transition(s,b.dataset.gm,true));}
  });
  stage.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;drag=[e.clientX,e.clientY,x,y];stage.setPointerCapture(e.pointerId);});
  stage.addEventListener("pointermove",e=>{if(!drag)return;y=drag[3]+(e.clientX-drag[0])*.65;x=Math.max(-180,Math.min(180,drag[2]-(e.clientY-drag[1])*.65));paintView();});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(event,()=>drag=null);
  stage.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(s.opened ? .3 : .6,Math.min(1.45,zoom-e.deltaY*.001));paintView();},{passive:false});
  paintView();render();
  return {render,destroy(){audio?.close();root.replaceChildren();}};
}
