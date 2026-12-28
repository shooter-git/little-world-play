const install=document.querySelector('#install');
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||
 (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
let prompt;
if(ios&&!installed())install.hidden=false;
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();
 prompt=event;
 install.hidden=installed();
});
window.addEventListener('appinstalled',()=>{install.hidden=true;prompt=null});
install.onclick=async()=>{
 if(prompt){
  const launch=prompt;prompt=null;install.hidden=true;
  await launch.prompt();
  return;
 }
 const info=document.createElement('dialog');
 info.className='explorer-dialog';
 info.innerHTML='<form method="dialog"><h2>Install Little World</h2><p>Open this page in Safari. Tap Share, then Add to Home Screen. Choose Open as Web App if offered, then tap Add.</p><p>Start from the new icon before playing. Safari and your installed game may keep separate saves.</p><button class="primary">Got it</button></form>';
 document.body.append(info);
 info.onclose=()=>info.remove();
 info.showModal();
};

// Registration can resolve before the browser has cached the app shell.
// A failed installation can leave ready pending indefinitely.
let retryRegistration=false;
async function offlineWorker(){
 if(!navigator.serviceWorker)return null;
 let timer;
 try{
  const active=async()=>{
   const registration=await (retryRegistration
    ?navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    :worldWorker);
   if(!registration)throw Error('Registration unavailable');
   return (await navigator.serviceWorker.ready).active;
  };
  const worker=await Promise.race([active(),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error('Offline setup timed out')),30000);
  })]);
  if(!worker)throw Error('Worker unavailable');
  retryRegistration=false;
  return worker;
 }catch(error){
  retryRegistration=true;
  throw error;
 }finally{clearTimeout(timer)}
}

export async function downloadWorld(update){
 update('Checking this device…');
 const worker=await offlineWorker();
 if(!worker){update('Offline storage unavailable');return;}
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel();
  let timer;
  const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>{channel.port1.close();reject(Error('Offline download timed out'));},90000)};
  reset();
  channel.port1.onmessage=({data})=>{
   if(data.error||data.done===data.total){
    clearTimeout(timer);channel.port1.close();
    if(data.error)return reject(Error(data.error));
    update('Ready to play offline');
    resolve();
   }else{
    reset();
    update(`Downloading · ${Math.floor(data.done/data.total*100)}%`);
   }
  };
  worker.postMessage('download',[channel.port2]);
 });
}
