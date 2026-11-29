import {initialState,transition} from "./engine.js";
import {mountPuzzle} from "./view.js";
const ID="wfrp4e-fan-tools", CHANNEL="module."+ID, SETTING="puzzleBox";
let app, mounted, queue=Promise.resolve();
const current=()=>game.settings.get(ID,SETTING);
const primary=()=>game.users.activeGM?.id===game.user.id;
function refresh(){const d=current();if(mounted)mounted.render(d.state,game.user.isGM||d.controller===game.user.id);}
async function apply(action,userId){
  if(!primary())return;
  const d=current(),user=game.users.get(userId);
  if(!user||(!user.isGM&&d.controller!==userId))return;
  const state=transition(d.state,action,user.isGM);
  if(state===d.state)return;
  await game.settings.set(ID,SETTING,{...d,state});
  if(state.alerted&&!d.state.alerted)ui.notifications.warn("Skrzynka: zaklęcie zostało przerwane. Rozpocznij konsekwencję fabularną.");
}
function enqueue(action,userId){queue=queue.then(()=>apply(action,userId)).catch(e=>{console.error(ID,e);ui.notifications.error("Nie udało się zapisać skrzynki.");});}
function send(action){if(primary())enqueue(action,game.user.id);else if(!game.users.activeGM)ui.notifications.warn("Wymagany jest aktywny MG.");else game.socket.emit(CHANNEL,{type:"puzzleAction",action,userId:game.user.id});}
async function share(){
  if(!primary())return ui.notifications.warn("Udostępnić może główny aktywny MG.");
  const players=game.users.filter(u=>u.active&&!u.isGM);
  if(!players.length)return ui.notifications.warn("Brak aktywnych graczy.");
  const select=document.createElement("select");
  for(const p of players){const opt=document.createElement("option");opt.value=p.id;opt.textContent=p.name;select.append(opt);}
  const chosen=await foundry.applications.api.DialogV2.wait({window:{title:"Kto manipuluje skrzynką?"},content:select.outerHTML,buttons:[{action:"share",label:"Udostępnij",default:true,callback:(_e,button)=>button.form?.querySelector("select")?.value},{action:"cancel",label:"Anuluj"}],rejectClose:false});
  if(!players.some(p=>p.id===chosen))return;
  await game.settings.set(ID,SETTING,{...current(),controller:chosen});
  game.socket.emit(CHANNEL,{type:"puzzleOpen"});
  refresh();
}
function open(){
  if(app?.rendered)return app.bringToTop();
  const Application=foundry.appv1.api.Application;
  class PuzzleApp extends Application{
    static get defaultOptions(){return foundry.utils.mergeObject(super.defaultOptions,{id:"wfrp-puzzle-box",title:"Tajemnicza skrzynka",width:660,height:"auto",resizable:true,template:null});}
    async _renderInner(){return $('<div class="puzzle-mount"></div>');}
    activateListeners(html){super.activateListeners(html);const d=current();mounted=mountPuzzle(html[0],{state:d.state,control:game.user.isGM||d.controller===game.user.id,gm:game.user.isGM,onAction:send,onShare:share});}
    async close(options){mounted?.destroy();mounted=null;return super.close(options);}
  }
  app=new PuzzleApp();app.render(true);
}
Hooks.once("init",()=>{
  game.settings.register(ID,SETTING,{scope:"world",config:false,type:Object,default:{state:initialState(),controller:null},onChange:refresh});
  const mod=game.modules.get(ID);mod.api??={};mod.api.puzzleBox={open,share};
});
Hooks.once("ready",()=>{
  game.socket.on(CHANNEL,msg=>{
    if(msg?.type==="puzzleAction"&&typeof msg.action==="string"&&typeof msg.userId==="string"&&primary())enqueue(msg.action,msg.userId);
    if(msg?.type==="puzzleOpen"&&!game.user.isGM&&current().controller)open();
  });
});
Hooks.on("getSceneControlButtons",controls=>{
  const tokens=Array.isArray(controls)?controls.find(c=>c?.name==="token"):controls?.tokens??Object.values(controls??{}).find(c=>c?.name==="token");
  if(!tokens||!game.user.isGM)return;
  const tool={name:"wfrp-puzzle-box",title:"Tajemnicza skrzynka",icon:"fas fa-box",button:true,onClick:open};
  if(Array.isArray(tokens.tools)){if(!tokens.tools.some(t=>t.name===tool.name))tokens.tools.push(tool);}
  else if(tokens.tools)tokens.tools[tool.name]=tool;
});
