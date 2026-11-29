import {loot} from "./engine.js";

const ID="wfrp4e-fan-tools", CHANNEL=`module.${ID}`, MACRO="puzzleBoxUrnMacro";
const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const marker=item=>item?.flags?.[ID]?.puzzleBox;

export function buildInventoryItems(reward){
  const flag=(role,index)=>({[ID]:{puzzleBox:{rewardId:reward.id,role,index}}});
  const physical=()=>({quantity:{value:1},encumbrance:{value:0},location:{value:""}});
  return [{_id:reward.chestId,name:"Otwarta skrzynia",type:"container",img:"icons/containers/chest/chest-reinforced-steel-brown.webp",
    system:{...physical(),carries:{value:0},countEnc:{value:true},wearable:{value:false},
      description:{value:"Otwarta skrzynia z rozwiązanym mechanizmem. Zawartość znajduje się w tym pojemniku."}},flags:flag("chest")},
    ...reward.contents.map(index=>({_id:reward.itemIds[index],name:loot[index],type:"trapping",
      img:index===5?"icons/containers/kitchenware/vase-clay-cracked-grey.webp":"icons/containers/bags/pouch-simple-brown.webp",
      system:{...physical(),trappingType:{value:"misc"},description:{value:`${escape(loot[index])} ze skrzyni z łamigłówką.`}},
      flags:flag(index===5?"urn":"content",index)}))];
}

// Check ancestry, so placing the urn in a smaller bag inside the chest is safe.
export function isInsideChest(item,rewardId){
  const actor=item?.actor??item?.parent, seen=new Set();
  let location=item?.system?.location?.value;
  while(location&&!seen.has(location)){
    seen.add(location);
    const parent=actor?.items?.get(location);
    if(!parent)return false;
    const tag=marker(parent);
    if(tag?.role==="chest"&&tag.rewardId===rewardId)return true;
    location=parent.system?.location?.value;
  }
  return false;
}

export function createPuzzleInventory({current,save,schedule,primary},env=globalThis){
  const {game,Hooks}=env;
  const notify=(kind,text)=>env.ui.notifications[kind](text);
  const reward=id=>current().rewards?.[id];
  const put=async entry=>{const d=current();await save({...d,rewards:{...d.rewards,[entry.id]:entry}});};
  const resolveActor=uuid=>env.fromUuid(uuid);
  const authorized=(r,user)=>user&&(user.isGM||r.solverId===user.id);

  function card(r){
    if(r.status==="claimed")return `<p><strong>Otwarta skrzynia została dodana do ekwipunku.</strong></p><p>Zawartość znajdziesz na karcie postaci: ${escape(r.actorName)}.</p>`;
    return `<p><strong>Skrzynia została otwarta.</strong></p><p>Może odebrać: ${escape(game.users.get(r.solverId)?.name??"MG")}.</p><button type="button" data-puzzle-claim="${escape(r.id)}">Dodaj otwartą skrzynię do ekwipunku</button>`;
  }

  async function postCard(r){
    const message=game.messages.get(r.messageId);
    if(message){await message.update({content:card(r)});return;}
    const created=await env.ChatMessage.create({content:card(r),flags:{[ID]:{puzzleReward:r.id}}});
    await put({...reward(r.id),messageId:created.id});
  }

  async function opened(solverId){
    if(!primary()||!current().state.opened)return;
    const d=current();
    if(d.rewardId){const r=reward(d.rewardId);if(r&&!game.messages.has(r.messageId))await postCard(r);return;}
    const id=env.foundry.utils.randomID();
    const r={id,solverId,status:"available",contents:loot.map((_,i)=>i).filter(i=>!d.state.taken.includes(i)),triggered:false};
    await save({...d,rewardId:id,rewards:{...d.rewards,[id]:r}});
    await postCard(r);
  }

  async function finishClaim(r){
    const actor=await resolveActor(r.actorUuid);
    if(!actor?.items)throw new Error("Nie znaleziono postaci odbierającej skrzynię.");
    const items=buildInventoryItems(r);
    // Reserve stable IDs before creating anything. A retry finishes this bundle.
    const missing=items.filter(data=>!actor.items.has(data._id));
    if(missing.length)await actor.createEmbeddedDocuments("Item",missing,{keepId:true});
    for(const data of items){
      const tag=marker(actor.items.get(data._id));
      if(tag?.rewardId!==r.id)throw new Error("Nie udało się utworzyć kompletnej skrzyni.");
    }
    // WFRP clears location during _preCreate: link only after creation finishes.
    await actor.updateEmbeddedDocuments("Item",r.contents.map(index=>({_id:r.itemIds[index],"system.location.value":r.chestId})));
    for(const index of r.contents)if(!isInsideChest(actor.items.get(r.itemIds[index]),r.id))throw new Error("Nie udało się umieścić zawartości w skrzyni.");
    const done={...r,status:"claimed",actorName:actor.name};
    await put(done);
    // Catch a move committed in the short interval before the claim was armed.
    await checkUrns(null,game.user.id,"update");
    await postCard(done);
    notify("info",`Otwarta skrzynia z zawartością została dodana do ekwipunku: ${actor.name}.`);
  }

  async function claim({rewardId,actorUuid,userId}){
    if(!primary())return;
    let r=reward(rewardId);
    const user=game.users.get(userId);
    if(!r||!authorized(r,user))throw new Error("Tę skrzynię może odebrać osoba, która ją otworzyła, lub MG.");
    if(r.status==="claimed")return;
    if(current().rewardId!==rewardId||!current().state.opened)throw new Error("Ta wiadomość dotyczy poprzedniego rozwiązania skrzyni.");
    const actor=await resolveActor(actorUuid);
    if(!actor?.items||actor.pack||!actor.testUserPermission(user,"OWNER"))throw new Error("Nie masz uprawnień do ekwipunku tej postaci.");
    if(r.status==="pending"&&r.actorUuid!==actorUuid)throw new Error("Skrzynia jest już dodawana do innej postaci. Ponów odbiór na tej samej postaci.");
    if(r.status!=="pending"){
      r={...r,status:"pending",actorUuid,chestId:env.foundry.utils.randomID(),
        itemIds:Object.fromEntries(r.contents.map(index=>[index,env.foundry.utils.randomID()]))};
      await put(r);
    }
    await finishClaim(r);
  }

  async function requestClaim(rewardId){
    try{
      const r=reward(rewardId);
      if(!r||!authorized(r,game.user))throw new Error("Tę skrzynię może odebrać osoba, która ją otworzyła, lub MG.");
      if(r.status==="claimed")return;
      if(!game.users.activeGM)throw new Error("Odbiór skrzyni wymaga aktywnego MG.");
      const actors=game.actors.filter(a=>a.items&&a.testUserPermission(game.user,"OWNER"));
      let actor=actors.find(a=>a.uuid===r.actorUuid)??actors.find(a=>a.id===game.user.character?.id);
      if(!actor&&actors.length===1)actor=actors[0];
      if(!actor&&actors.length){
        const select=env.document.createElement("select");select.name="actor";
        for(const a of actors){const option=env.document.createElement("option");option.value=a.uuid;option.textContent=a.name;select.append(option);}
        const chosen=await env.foundry.applications.api.DialogV2.wait({window:{title:"Do czyjego ekwipunku dodać skrzynię?"},content:select.outerHTML,
          buttons:[{action:"claim",label:"Dodaj skrzynię",default:true,callback:(_event,button)=>button.form?.querySelector("select")?.value},{action:"cancel",label:"Anuluj"}],rejectClose:false});
        if(!chosen||chosen==="cancel")return;
        actor=actors.find(a=>a.uuid===chosen);
      }
      if(!actor)throw new Error("Przypisz sobie postać lub uzyskaj uprawnienia właściciela jej karty.");
      const request={type:"puzzleClaim",rewardId,actorUuid:actor.uuid,userId:game.user.id};
      if(primary())await schedule(()=>claim(request));else game.socket.emit(CHANNEL,request);
    }catch(e){notify("error",e.message);}
  }

  async function trigger(r,urn,actor,userId,reason){
    // Persist first: repeated hooks, refreshes and multiple GMs cannot repeat it.
    if(!primary()||reward(r.id)?.triggered)return;
    const latest=current();
    const fired={...reward(r.id),triggered:true,removedBy:userId,removedFrom:actor?.uuid??r.actorUuid};
    await save({...latest,rewards:{...latest.rewards,[r.id]:fired},
      state:latest.rewardId===r.id?{...latest.state,alerted:true}:latest.state});
    const owner=await resolveActor(r.actorUuid);
    const context={rewardId:r.id,actor:actor??owner,urn,chest:owner?.items.get(r.chestId),userId,reason};
    notify("warn","Czarna urna opuściła skrzynię.");
    Hooks.callAll("wfrp4eFanToolsUrnRemoved",context);
    try{
      await env.ChatMessage.create({content:`<p><strong>Czarna urna opuściła skrzynię.</strong></p><p>Postać: ${escape(context.actor?.name??r.actorName)}. To moment uruchomienia konsekwencji fabularnej.</p>`,
        whisper:game.users.filter(u=>u.isGM).map(u=>u.id),flags:{[ID]:{puzzleUrnRemoved:r.id}}});
    }catch(e){env.console.error(ID,e);notify("error","Nie udało się zapisać wiadomości o wyjęciu urny.");}
    const selected=game.settings.get(ID,MACRO)?.trim();
    if(selected){
      try{
        const macro=selected.startsWith("Macro.")||selected.startsWith("Compendium.")?await env.fromUuid(selected):game.macros.get(selected)??game.macros.getName(selected);
        if(!macro?.canExecute)throw new Error("Nie znaleziono dostępnego makra konsekwencji.");
        await macro.execute(context);
      }catch(e){env.console.error(ID,e);notify("error",`Wyjęto urnę, ale nie udało się uruchomić makra: ${e.message}`);}
    }
  }

  async function checkUrns(changedItem,userId,reason="inventory"){
    if(!primary())return;
    const tag=marker(changedItem);
    for(const r of Object.values(current().rewards??{})){
      if(r.status!=="claimed"||r.triggered||!r.contents.includes(5))continue;
      const actor=await resolveActor(r.actorUuid), urn=actor?.items.get(r.itemIds[5]);
      if(!urn||!isInsideChest(urn,r.id))await trigger(r,urn??changedItem,actor,userId,reason);
      else if(tag?.rewardId===r.id&&tag.role==="urn"&&reason!=="delete"&&!isInsideChest(changedItem,r.id))
        await trigger(r,changedItem,changedItem.actor??changedItem.parent,userId,reason);
    }
  }

  function inventoryChanged(item,_options,userId,reason){
    if(!primary()||!item?.actor)return;
    const tag=marker(item), actorUuid=item.actor.uuid;
    for(const r of Object.values(current().rewards??{})){
      if(r.status!=="claimed"||r.triggered||!r.contents.includes(5))continue;
      const urn=r.actorUuid===actorUuid?item.actor.items.get(r.itemIds[5]):null;
      const originalRemoved=r.actorUuid===actorUuid&&(!urn||!isInsideChest(urn,r.id));
      const copyOutside=tag?.rewardId===r.id&&tag.role==="urn"&&reason!=="delete"&&!isInsideChest(item,r.id);
      // Capture the committed move now, even if the urn is put back before the queue runs.
      if(originalRemoved||copyOutside)void schedule(()=>trigger(r,originalRemoved?urn??item:item,item.actor,userId,reason));
    }
  }

  function receive(msg){
    if(msg?.type==="puzzleClaim"&&primary())void schedule(async()=>{
      try{
        await claim(msg);
        game.socket.emit(CHANNEL,{type:"puzzleClaimResult",userId:msg.userId,ok:true});
      }catch(e){
        env.console.error(ID,e);
        game.socket.emit(CHANNEL,{type:"puzzleClaimResult",userId:msg.userId,ok:false,error:e.message});
      }
    });
    if(msg?.type==="puzzleClaimResult"&&msg.userId===game.user.id)
      notify(msg.ok?"info":"error",msg.ok?"Skrzynia z zawartością jest w ekwipunku postaci.":msg.error??"Nie udało się odebrać skrzyni.");
  }

  function updateButton(button,id){
    const r=reward(id);
    button.disabled=!r||r.status==="claimed"||current().rewardId!==id||!authorized(r,game.user);
    button.textContent=r?.status==="claimed"?"Skrzynia jest już w ekwipunku":r?.status==="pending"?"Dokończ dodawanie skrzyni do ekwipunku":"Dodaj otwartą skrzynię do ekwipunku";
  }

  function refreshCards(){
    for(const button of env.document.querySelectorAll("[data-puzzle-claim]"))updateButton(button,button.dataset.puzzleClaim);
  }

  function renderCard(message,html){
    const id=message.getFlag(ID,"puzzleReward");
    if(!id)return;
    const button=html.querySelector("[data-puzzle-claim]");
    if(!button)return;
    updateButton(button,id);
    if(!button.dataset.puzzleBound){button.dataset.puzzleBound="true";button.addEventListener("click",()=>{void requestClaim(id);});}
  }

  async function recover(){
    if(!primary())return;
    for(const r of Object.values(current().rewards??{})){
      if(r.status==="pending")await finishClaim(r);
      else if(r.status==="claimed"){
        const actor=await resolveActor(r.actorUuid),chest=actor?.items.get(r.chestId);
        if(marker(chest)?.rewardId===r.id&&chest.system.carries?.value!==0)
          await actor.updateEmbeddedDocuments("Item",[{_id:chest.id,"system.carries.value":0}]);
        if(!game.messages.has(r.messageId))await postCard(r);
      }
    }
    await checkUrns(null,game.user.id,"reconnect");
    if(current().state.opened)await opened(current().controller??game.user.id);
  }

  function install(){
    game.settings.register(ID,MACRO,{name:"Skrzynia: makro po wyjęciu urny",hint:"Nazwa, ID lub UUID makra. Wykona je główny MG jeden raz po wyjęciu urny z jej skrzyni. Puste pole: tylko wiadomość dla MG.",scope:"world",config:true,restricted:true,type:String,default:""});
    Hooks.on("renderChatMessageHTML",renderCard);
    Hooks.on("createItem",(item,options,userId)=>inventoryChanged(item,options,userId,"create"));
    Hooks.on("updateItem",(item,_changes,options,userId)=>inventoryChanged(item,options,userId,"update"));
    Hooks.on("deleteItem",(item,options,userId)=>inventoryChanged(item,options,userId,"delete"));
    Hooks.on("userConnected",()=>{if(primary())void schedule(recover);});
  }
  return {install,opened,claim,requestClaim,recover,checkUrns,receive,refreshCards};
}
