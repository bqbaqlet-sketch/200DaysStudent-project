// BEGIN RENDERING_RECOVERY
const renderingRecovery=createRenderingRecovery();
function createGameRenderer(recovering=false){
 const renderer=new THREE.WebGLRenderer({antialias:!recovering,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,recovering?1:1.5));
 renderer.domElement.setAttribute('aria-label','3D-игра');
 renderingRecovery.watch(renderer);
 return renderer;
}
function releaseGameGraphics(){
 // dispose() releases GPU allocations and old renderer listeners, while the
 // geometry arrays, images, scene objects and gameplay state remain reusable.
 const geometries=new Set(),materials=new Set(),textures=new Set();
 const scenes=[...Object.values(locations).filter(Boolean).map(world=>world.scene),...(frontEnd?.previews||[]).map(view=>view.scene)];
 for(const scene of scenes){
  if(scene.background?.isTexture)textures.add(scene.background);
  scene.traverse(object=>{
   if(object.geometry)geometries.add(object.geometry);
   if(object.skeleton?.boneTexture)textures.add(object.skeleton.boneTexture);
   for(const material of object.material?(Array.isArray(object.material)?object.material:[object.material]):[]){
    materials.add(material);
    for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
   }
  });
 }
 for(const world of Object.values(locations))world?.bathroomMirror?.dispose();
 for(const resource of [...geometries,...materials,...textures])resource.dispose();
}
function createRenderingRecovery(){
 let blocked=false,timer=null,panel=null,button=null,attempts=0,losses=0,restores=0,replacements=0;
 function clearTimer(){if(timer!==null)clearTimeout(timer);timer=null;}
 function showStatus(failed=false){
  if(!panel){
   panel=document.createElement('div');panel.id='renderingRecovery';panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
   panel.style.cssText='position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;box-sizing:border-box;padding:24px;background:#0b1421;color:#f2eee6;text-align:center;font:16px/1.5 system-ui;touch-action:manipulation';
   panel.append(document.createElement('span'));button=document.createElement('button');button.type='button';button.textContent='Повторить';
   button.style.cssText='min-width:130px;min-height:48px;padding:10px 22px;border:1px solid #ddc583;border-radius:5px;background:#16243a;color:#f2eee6;font:inherit;touch-action:manipulation';
   button.onclick=()=>{attempts=0;showStatus();schedule();};panel.append(button);document.body.append(panel);
  }
  panel.hidden=false;panel.style.display='flex';button.hidden=!failed;
  panel.firstChild.textContent=failed?'Не удалось восстановить изображение. Попробуйте ещё раз.':'Восстанавливаем изображение…';
  if(failed)button.focus({preventScroll:true});
 }
 function paint(){
  clockFrame=null;last=performance.now();resetInput();resize();applyGameLighting(activeWorld);
  if(frontEnd?.blocking)frontEnd.render(last);else R.render(activeWorld.scene,C);
  if(R.getContext().isContextLost())return;
  blocked=false;attempts=0;clearTimer();
  if(panel){panel.hidden=true;panel.style.display='none';}
 }
 function schedule(){
  clearTimer();if(document.hidden)return;
  timer=setTimeout(rebuild,1500);
 }
 function rebuild(){
  timer=null;if(!blocked||document.hidden)return;
  attempts++;
  const previous=R;
  try{
   releaseGameGraphics();
   const replacement=createGameRenderer(true);
   previous.dispose();previous.domElement.replaceWith(replacement.domElement);R=replacement;
   installPlayerRendering(playerAvatar);replacements++;paint();
  }catch(error){
   console.warn('Unable to restore game rendering',error);
   if(attempts<3)schedule();else showStatus(true);
  }
 }
 function watch(renderer){
  renderer.domElement.addEventListener('webglcontextlost',event=>{
   event.preventDefault();if(renderer!==R)return;
   blocked=true;losses++;attempts=0;clockFrame=null;resetInput();
   gameAudio?.pause();momFamily.pause();activeWorld.pauseMedia?.();
   showStatus();schedule();
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
   if(renderer!==R||!blocked)return;
   restores++;clearTimer();
   try{renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1));paint();}
   catch(error){console.warn('Unable to redraw the restored context',error);schedule();}
  });
 }
 document.addEventListener('visibilitychange',()=>{if(blocked){if(document.hidden)clearTimer();else schedule();}});
 // Prevent keys held before a GPU reset from moving the player after recovery.
 for(const type of ['keydown','keyup'])addEventListener(type,event=>{if(blocked&&event.target!==button){event.preventDefault();event.stopImmediatePropagation();}},true);
 return {watch,get blocked(){return blocked},get losses(){return losses},get restores(){return restores},get replacements(){return replacements}};
}
let R=createGameRenderer();
document.body.prepend(R.domElement);
window.renderingRecovery=renderingRecovery;
// END RENDERING_RECOVERY
