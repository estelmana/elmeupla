import {firebaseConfig} from './config.js';

const $=i=>document.getElementById(i),KEY='prova-cua',rnd=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
document.querySelectorAll('.tic').forEach(e=>e.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><path d="M4 12l6 6L20 6"/></svg>');
const visita=rnd(),disp=/iPhone/.test(navigator.userAgent)?'iPhone':/iPad|Android/.test(navigator.userAgent)?'Un altre mòbil o tauleta':'Ordinador';
const icona=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
let nuvolActiu=!!firebaseConfig,cua=[],docs=[],col=null,segur=false,enviant=false,avis='';
try{cua=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
const desa=()=>{try{localStorage.setItem(KEY,JSON.stringify(cua))}catch{}};
const hora=t=>new Date(t).toLocaleString('ca-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function pinta(){
  const cuaIds=new Set(cua.map(x=>x.id)),nuvol=docs.filter(d=>!cuaIds.has(d.id));
  const ok={c1:nuvolActiu&&segur&&nuvol.some(d=>d.tipus==='fet'),c2:segur&&nuvol.some(d=>d.tipus==='fet'&&d.visita!==visita&&d.disp===disp),
    c3:segur&&nuvol.some(d=>d.tipus==='fet'&&d.offline),c4:nuvolActiu&&segur&&new Set(nuvol.map(d=>d.disp)).size>1,c5:nuvol.some(d=>d.tipus==='inici'),c6:nuvol.some(d=>d.tipus==='arrencada')};
  for(const k in ok)$(k).classList.toggle('si',!!ok[k]);
  $('estat').textContent=avis||(cua.length?(cua.length===1?'1 marca pendent':cua.length+' marques pendents')+' d\'enviar. Es farà quan hi hagi connexió.':!segur?'Connectant amb el teu compte…':nuvol.length?(nuvolActiu?'Tot guardat al teu compte.':'Guardat només en aquest dispositiu. Falta connectar el teu compte.'):'A punt per començar.');
  const tots=[...nuvol,...cua.map(x=>({...x,pend:1}))].filter(d=>d.tipus==='fet').sort((a,b)=>b.ts-a.ts).slice(0,6);
  $('llista').replaceChildren(...(tots.length?tots:[null]).map(d=>{const li=document.createElement('li'),a=document.createElement('span'),e=document.createElement('em');
    if(!d){e.textContent="Encara no n'hi ha cap.";li.append(e);return li}
    a.textContent=hora(d.ts);e.textContent=String(d.disp)+(d.pend?' · pendent':'');li.append(a,e);return li}));
}
async function envia(){
  if(enviant||!col||!cua.length||(nuvolActiu&&!navigator.onLine))return;enviant=true;
  try{while(cua.length){const x=cua[0],{id,...cos}=x;
    await Promise.race([col.doc(id).set(cos),new Promise((_,r)=>setTimeout(()=>r({code:'temps'}),12000))]);
    cua=cua.filter(y=>y.id!==id);avis='';desa();pinta()}
  }catch(e){if(cua[0])cua[0].offline=cua[0].offline||e?.code==='temps'||e?.code==='unavailable';desa();
    if(['invalid-argument','permission-denied','resource-exhausted','unauthenticated'].includes(e?.code))avis='No s\'ha pogut guardar ('+e.code+'). Digues-m\'ho al xat.'}
  enviant=false;pinta()}
function marca(tipus){cua.push({id:rnd(),tipus,ts:Date.now(),disp,visita,offline:!navigator.onLine});desa();pinta();envia()}
$('fet').onclick=()=>marca('fet');
addEventListener('online',envia);document.addEventListener('visibilitychange',()=>document.hidden||envia());setInterval(envia,8000);
function obre(c){
  col=c;$('fet').disabled=false;
  const lent=setTimeout(()=>{if(!segur&&navigator.onLine){avis='No arribo al teu compte. El que marquis queda guardat aquí i s\'enviarà després.';pinta()}},12000);
  const tanca=col.onSnapshot(s=>{docs=s.docs.filter(d=>!d.metadata.hasPendingWrites).map(d=>({id:d.id,...d.data()}));
    if(!s.metadata.fromCache){segur=true;avis='';clearTimeout(lent)}pinta()},e=>{clearTimeout(lent);avis='S\'ha perdut la connexió amb les dades ('+e.code+').';pinta()});
  if(icona&&!un('inici'))marca('inici');
  if(icona&&!navigator.onLine&&!un('arrencada'))marca('arrencada');
  envia();return()=>{clearTimeout(lent);tanca()}
}
// Aquestes dues marques s'envien un sol cop per instal·lació.
function un(t){try{if(localStorage.getItem('fet-'+t))return true;localStorage.setItem('fet-'+t,'1')}catch{}return false}
// Magatzem local mentre no hi ha compte connectat: mateixa forma que el del núvol.
function local(){
  const K='prova-dades';let m={};try{m=JSON.parse(localStorage.getItem(K))||{}}catch{}
  let f=()=>{};const snap=()=>({docs:Object.entries(m).map(([id,v])=>({id,data:()=>v,metadata:{}})),metadata:{fromCache:false}});
  return{doc:id=>({set:async v=>{m[id]=v;localStorage.setItem(K,JSON.stringify(m));f(snap())}}),onSnapshot:g=>{f=g;g(snap());return()=>{}}}
}
pinta();
if(!firebaseConfig)obre(local());
else{
  const {connecta}=await import('./nuvol.js'),n=connecta(firebaseConfig);let tanca=()=>{};
  n.usuari(uid=>{tanca();tanca=()=>{};$('acces').hidden=!!uid;
    if(uid)tanca=obre(n.dades(uid));else{col=null;docs=[];segur=false;$('fet').disabled=true;avis='Entra al teu compte per començar.';pinta()}});
  const falla=e=>$('errada').textContent=e.code==='auth/network-request-failed'?'No hi ha connexió.':e.code==='auth/too-many-requests'?'Massa intents. Espera uns minuts.':'El correu o la contrasenya no són correctes.';
  $('acces').onsubmit=e=>{e.preventDefault();$('errada').textContent='';avis='';n.entra($('correu').value.trim(),$('clau').value).then(()=>{$('clau').value=''},falla)};
  $('oblit').onclick=()=>{const c=$('correu').value.trim();if(!c)return void($('errada').textContent='Escriu primer el teu correu.');
    n.recupera(c).then(()=>$('errada').textContent='Si el compte existeix, rebràs un correu per canviar-la.',falla)};
}
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker' in navigator){
  const tenia=!!navigator.serviceWorker.controller;let nova=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tenia)nova=true});
  navigator.serviceWorker.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{});else if(nova)location.reload()})).catch(()=>{});
}
