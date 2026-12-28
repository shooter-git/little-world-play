import {cleanName,cleanTitle} from '../characters/explorer-profile.mjs';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
export function askExplorer({name='',title='',expedition=false,joining=''}={}){
 return new Promise(resolve=>{
  const d=el('dialog',null,'explorer-dialog'),form=el('form');
  form.method='dialog';
  const header=el('header'),intro=el('div'),heading=el('h2',expedition?'Your expedition':joining?'Choose your name':'Your name'),cancel=el('button','×','explorer-close');
  const seal=el('img');
  seal.src='./assets/icons/icon-192-v3.png';seal.width=seal.height=56;seal.alt='';
  intro.append(el('small',joining==='guest'?'Joining as a guest':joining?'Solo expedition':'Field journal'),heading);
  heading.id='explorer-heading';d.setAttribute('aria-labelledby',heading.id);
  cancel.type='button';cancel.setAttribute('aria-label','Close name prompt');cancel.onclick=()=>d.close();
  header.append(seal,intro,cancel);form.append(header);
  const input=el('input');
  input.name='explorer';input.maxLength=24;input.required=true;input.autocomplete='off';input.spellcheck=false;input.enterKeyHint=expedition?'next':'go';
  input.value=cleanName(name)||['River','Ash','Wren','Sage'][Math.floor(Math.random()*4)];
  const label=el('label',joining?'Explorer name · saved on this device':'Explorer name');
  label.append(input);form.append(label);
  const nameInput=el('input');
  if(expedition){
   const titleLabel=el('label','Expedition name');
   nameInput.maxLength=48;nameInput.required=true;nameInput.enterKeyHint='go';
   nameInput.value=cleanTitle(title)||'A new horizon';
   titleLabel.append(nameInput);form.append(titleLabel);
  }
  const error=el('p','','explorer-error'),submit=el('button',joining==='guest'?'Join expedition':'Continue','primary');
  error.id='explorer-error';error.setAttribute('role','alert');
  submit.type='submit';form.noValidate=true;form.append(error,submit);d.append(form);document.body.append(d);
  const viewport=window.visualViewport,fit=()=>{
   const height=viewport?.height||window.innerHeight;
   d.style.setProperty('--explorer-height',height+'px');
   d.style.setProperty('--explorer-top',((viewport?.offsetTop||0)+height/2)+'px');
   d.classList.toggle('compact',height<(expedition?480:396));
  };
  let result=null;
  function clear(){
   error.textContent='';
   for(const field of [input,nameInput]){field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');}
  }
  form.onsubmit=e=>{
   e.preventDefault();
   clear();
   const name=cleanName(input.value),title=cleanTitle(nameInput.value);
   const field=!name?input:expedition&&!title?nameInput:null;
   if(field){
    error.textContent=field===input?'Enter an explorer name.':'Enter an expedition name.';
    field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',error.id);field.focus();
    return;
   }
   result={name,title};d.close();
  };
  form.oninput=clear;
  d.onclose=()=>{
   viewport?.removeEventListener('resize',fit);viewport?.removeEventListener('scroll',fit);
   window.removeEventListener('resize',fit);d.remove();resolve(result);
  };
  viewport?.addEventListener('resize',fit);viewport?.addEventListener('scroll',fit);
  window.addEventListener('resize',fit);fit();d.showModal();input.focus();input.select();
 });
}
