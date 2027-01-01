// Regles de l'app: dates, sessions, càrrega i propostes. Sense pantalla, perquè es pugui comprovar per separat.
export const ISO=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const D=s=>new Date(s+'T12:00');
export const suma=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return ISO(d)};
export const dif=(a,b)=>Math.round((D(a)-D(b))/864e5);
export const dilluns=s=>suma(s,-((D(s).getDay()+6)%7));
// durada i esforç de cada versió de força
export const VER={completa:{n:'Completa',upper:[45,6],lower:[47,6]},'2s':{n:'Dues sèries',upper:[35,5],lower:[38,5]},curta:{n:'Versió curta',upper:[35,5],lower:[28,4.5]},lleugera:{n:'Versió lleugera',upper:[18,3],lower:[18,3]},recuperacio:{n:'Recuperació',upper:[20,1.5],lower:[20,1.5]},activacio:{n:'Activació',lower:[20,3]}};
export const CYCLE={6:'Activa',5:'Mitjana',3:'Moderada',2:'Suau/tècnica'},BARRE={1:'Només observar',1.5:'Observar i marcar',2:'Marcar exercicis',3:'Participació parcial',5:'Tota la sessió'};
const AVALL={6:5,5:3,3:2,2:2};
export const color=s=>{const v=[s.e,s.c,s.s],t=v.reduce((a,b)=>a+b,0),u=v.filter(x=>x===1).length;return t<=7||u>=2?'vermell':t<=10||u===1?'groc':'verd'};

export function motor(pla,docs,avui){
  const g=id=>docs.get(id),perSet=new Map(pla.set.map(w=>[w.id,w])),idx=new Map();
  for(const w of pla.set)for(const s of w.ses)idx.set(s.id,[s,w]);
  const M={};
  M.set=id=>perSet.get(id);M.setDe=d=>perSet.get(dilluns(d));
  // sessió amb els canvis acceptats
  M.ses=id=>{const x=idx.get(id);if(!x)return null;const[s,w]=x,o=g('can-'+id)||{},r={...s,data:suma(w.id,s.d),w,base:s};
    for(const k of['data','v','km','out','min','rpe','nota','n','c','q','motiu'])if(o[k]!==undefined)r[k]=o[k];
    r.canviada=!!g('can-'+id);r.reg=g('reg-'+id)||null;return r};
  M.sesSet=w=>w.ses.map(s=>M.ses(s.id)).sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:0);
  M.sesDia=d=>{const w=M.setDe(d);return w?M.sesSet(w).filter(s=>s.data===d&&!s.out):[]};
  M.principal=d=>{const l=M.sesDia(d);return l.find(s=>s.p)||l.find(s=>!s.o)||l[0]||null};
  M.cls=d=>{const w=M.setDe(d);if(!w)return[];return w.cl[dif(d,w.id)].map(c=>{const o=g('cls-'+d+'-'+c.k)||{};return{...c,data:d,id:d+'-'+c.k,base:c.v,v:o.v??c.v,no:!!o.no,corregida:!!o.real,ajustada:o.v!==undefined&&!o.real}})};
  M.extres=w=>[...docs].filter(([k,v])=>v.t==='ext'&&dilluns(v.d)===w).map(([id,v])=>({id,...v}));
  // càrrega
  const prev=s=>s.base.o?0:s.base.min*s.base.rpe;
  M.real=s=>{if(s.reg?.e==='no'||s.out)return 0;if(s.o&&s.reg?.e!=='fet')return 0;const m=s.reg?.temps||s.min;return m*Math.max(1,s.rpe+(s.reg?.x||0))};
  M.carrega=wid=>{const w=perSet.get(wid);let pre=0,cursa=0,re=0;
    for(const s of M.sesSet(w)){if(s.t==='cursa'){cursa+=prev(s);continue}pre+=prev(s);re+=M.real(s)}
    for(let i=0;i<7;i++)for(const c of M.cls(suma(wid,i))){pre+=45*c.base;re+=c.no?0:45*c.v}
    const ex=M.extres(wid).reduce((a,e)=>a+e.min*e.rpe,0);re+=ex;
    const pr=M.sesSet(w).filter(s=>s.p&&!s.out&&s.t!=='cursa'&&s.data<=avui),m=pr.filter(s=>s.reg).length;
    return{prev:Math.round(pre),real:Math.round(re),exc:(re-pre)/pre,extres:ex,cursa,marcades:m,toca:pr.length,fiable:pr.length>0&&m*2>=pr.length}};
  M.km=wid=>{const l=M.sesSet(perSet.get(wid)).filter(s=>s.km&&!s.out);let f=0,p=0,d=0;for(const s of l){p+=s.km;if(s.reg?.e==='fet')f+=s.reg.km||s.km;else if(!s.reg&&s.data<avui)d+=s.km}
    return{prev:perSet.get(wid).ses.reduce((a,s)=>a+(s.km||0),0),fets:f,dubte:d}};
  M.pendents=(wid,fins)=>M.sesSet(perSet.get(wid)).filter(s=>s.p&&!s.out&&!s.reg&&s.data<fins);
  M.diesCursa=()=>dif(pla.repte.data,avui);
  // pesos
  M.pes=e=>{const p=g('pes-'+e)?.punts;return p?.length?p[p.length-1].kg:null};
  M.pujat=e=>{const k=M.pes(e);return k==null?null:pla.ma.includes(e)?k+(k>=10?2:1):k+2.5};
  // canvis proposats sobre una sessió: retorna {set, text} o null
  const qual=s=>s.t==='running'&&s.q;
  const aSuau={c:'SU',n:'Rodatge suau',q:0,km:6,min:37,rpe:4,nota:'A 5:50–6:20 per km.'};
  M.aSuau=aSuau;
  const versio=(s,v)=>({v,min:VER[v][s.r][0],rpe:VER[v][s.r][1],n:v==='activacio'?s.n:s.base.n});
  M.versio=versio;
  M.curt=(s,f)=>{const km=Math.round(s.km*f*2)/2;return{km,min:Math.round(s.min*km/s.km),nota:'Tirada escurçada.'}};
  const nom=s=>s.n.toLowerCase();
  M.propSemafor=(d,sem)=>{const c=color(sem),s=M.principal(d),o=[],viva=s&&!s.reg&&s.p;let t='';
    const cy=M.cls(d).filter(x=>x.k==='c'&&!x.no);
    if(viva&&s.t==='cursa')return{c,o:[],t:c==='verd'?'Endavant amb la cursa.':'Avui és la cursa. Surt tranquil·la i decideix segons com et trobis. No surtis si tens febre o dolor.'};
    const baix=s&&s.r==='lower'&&s.v!=='activacio';
    if(viva&&(c==='vermell'||(baix&&sem.c===1))){
      if(s.t==='forca')o.push({id:s.id,set:{...versio(s,'recuperacio'),n:'Recuperació'},txt:`Canvia ${s.n} per 20 minuts de recuperació.`});
      else o.push({id:s.id,set:{out:1},txt:`Avui, descans o un passeig. ${s.l?'La tirada':'La sessió'} no es recupera.`});
    }else if(viva&&baix&&sem.c===2){const v={completa:'curta','2s':'curta',curta:'lleugera'}[s.v];if(v)o.push({id:s.id,set:versio(s,v),txt:`Amb les cames carregades, fes la ${VER[v].n.toLowerCase()}: ${VER[v].lower[0]} min.`})}
    else if(viva&&c==='groc'){
      if(qual(s))o.push({id:s.id,set:aSuau,txt:`Canvia el ${nom(s)} per 6 km suaus, a 5:50–6:20. No es recupera.`});
      else if(s.l){const k=M.curt(s,.75);o.push({id:s.id,set:k,txt:`Escurça la tirada a ${String(k.km).replace('.',',')} km.`})}
      else if(s.t==='forca'&&!baix&&s.v==='completa')o.push({id:s.id,set:versio(s,'2s'),txt:'Fes una sèrie menys de cada exercici.'});
    }
    if(c!=='verd')for(const x of cy){const v=c==='vermell'?2:AVALL[x.v];if(v<x.v)o.push({cls:x.id,v,txt:`Cycle d’avui: participació ${CYCLE[v].toLowerCase()}.`})}
    t=o.length?o.map(x=>x.txt).join(' '):c==='verd'?(viva?`Endavant amb ${s.l?'la tirada prevista':s.r?s.n:'el running previst'}.`:'Bon dia per seguir el pla.'):c==='groc'?'Avui ja toca suau. Escolta el cos i no afegeixis intensitat.':'Descansa o passeja una mica.';
    return{c,o,t}};
  // descàrrega avançada: set dies a partir d'una data
  M.descarrega=ini=>{const o=[];for(let i=0;i<7;i++){const d=suma(ini,i);if(d>=pla.repte.data&&ini<=pla.repte.data)break;
      for(const s of M.sesDia(d)){if(s.reg||s.t==='cursa')continue;if(qual(s))o.push({id:s.id,set:aSuau});else if(s.l){const k=M.curt(s,.75);o.push({id:s.id,set:k})}else if(s.t==='forca'&&s.v==='completa')o.push({id:s.id,set:versio(s,s.r==='upper'?'2s':'curta')})}
      for(const c of M.cls(d))if(c.k==='c'&&!c.no&&c.v>3)o.push({cls:c.id,v:3})}return o};
  // després d'una activitat extra
  M.propExtra=e=>{const k=e.min*e.rpe,o=[];if(k<=150)return o;
    let cy=null,se=null;for(let i=0;i<7;i++){const d=suma(e.d,i);if(!cy)cy=M.cls(d).find(c=>c.k==='c'&&!c.no&&(i||d>=avui)&&d>=avui&&AVALL[c.v]<c.v)||null;if(!se&&d>=avui&&(i||avui===e.d))se=M.sesDia(d).find(s=>s.p&&!s.reg&&(i>0))||null}
    if(cy)o.push({cls:cy.id,v:AVALL[cy.v],txt:`Cycle de ${DIES[(D(cy.data).getDay()+6)%7]}: participació ${CYCLE[AVALL[cy.v]].toLowerCase()}.`});
    const w=M.setDe(e.d),cap=dif(e.d,w?.id||e.d)>=5;
    const ti=w&&M.sesSet(w).find(s=>s.l&&!s.reg&&!s.out);
    if(e.n==='Excursió'&&e.min>=180&&cap&&ti){const pic=['2027-02-01','2027-02-08'].includes(w.id);o.push(pic?{id:ti.id,set:M.curt(ti,.7),txt:'La tirada es fa un 30 % més curta.'}:{id:ti.id,set:{out:1},txt:'L’excursió substitueix la tirada llarga.'});return o}
    if(se&&se.t!=='cursa'){const dema=dif(se.data,e.d)<=1;
      if(qual(se)&&(dema||k>400))o.push({id:se.id,set:aSuau,txt:`${se.n}: passa a 6 km suaus.`});
      else if(k>400){if(se.t==='forca'){const v=se.v==='completa'?(se.r==='upper'?'2s':'curta'):se.v==='activacio'?null:'lleugera';if(v)o.push({id:se.id,set:versio(se,v),txt:`${se.n} de ${DIES[(D(se.data).getDay()+6)%7]}: ${VER[v].n.toLowerCase()}.`})}
        else if(se.km){const c=M.curt(se,.75);o.push({id:se.id,set:c,txt:`${se.n}: ${String(c.km).replace('.',',')} km.`})}}}
    return o};
  // quan no has fet una sessió
  M.recol=s=>{const w=s.w,dv=suma(w.id,4),o=[],diu=M.sesSet(w).find(x=>x.l||x.t==='cursa'),dg=!diu||diu.out||diu.data===suma(w.id,6);
    if(s.l){const sg=perSet.get(suma(w.id,7)),r=sg&&M.sesSet(sg).find(x=>x.id.endsWith('-running'));
      if(r&&!r.reg&&sg.tip!=='Cursa'&&sg.bloc!=='Recuperació')o.push({n:'8–10 km suaus dimarts',ap:{id:r.id,set:{...aSuau,km:9,min:55,nota:'8–10 km suaus, en lloc de la sessió prevista.'}},queda:1,txt:'Dimarts, 8–10 km suaus en lloc de la sessió prevista.'});return o}
    if(w.tip==='Cursa'||avui>dv||s.data>=dv||M.sesDia(dv).some(x=>x.p))return o;
    if(s.r==='upper')o.push({n:'Passar a divendres',ap:{id:s.id,set:{data:dv}},txt:'Upper Body passa a divendres.'});
    else if(s.r==='lower'&&dg)o.push({n:'Versió curta divendres',ap:{id:s.id,set:{data:dv,...versio(s,'curta')}},txt:'Lower Body, versió curta, divendres.'});
    else if(s.t==='running'&&dg)o.push({n:'6 km suaus divendres',ap:{id:s.id,set:{data:dv,...aSuau}},txt:'6 km suaus divendres.'});
    return o};
  // moure una sessió dins la setmana
  M.llocs=s=>{const w=s.w,tot=M.sesSet(w).filter(x=>!x.out&&x.id!==s.id);const r=[];
    for(let i=0;i<7;i++){const d=suma(w.id,i);if(d===s.data||d<avui)continue;let no='';const altra=tot.find(x=>x.p&&x.data===d),ti=s.l?s:tot.find(x=>x.l||x.t==='cursa'),qu=qual(s)?s:tot.find(x=>qual(x));
      const on=x=>x.id===s.id?d:x.data;
      if(altra)no=`Ja hi tens ${altra.n}.`;
      else if(ti&&qu&&(s===ti||s===qu)&&Math.abs(dif(on(ti),on(qu)))<=1)no='Quedaria enganxada a una altra sessió exigent.';
      else if(s.r==='lower'&&s.v==='completa'&&tot.some(x=>x.km&&x.data===suma(d,1)))no='L’endemà corres: cal la versió curta.';
      else if(s.r==='lower'&&w.tip==='Cursa')no='Massa a prop de la cursa.';
      else{let ll=0;for(let j=0;j<7;j++){const e=suma(w.id,j);if(e!==d&&!w.cl[j].length&&!tot.some(x=>x.p&&x.data===e))ll++}if(!ll)no='Et quedaries sense cap dia lliure.'}
      const lo=s.l&&i===5?tot.find(x=>x.r==='lower'&&x.v==='completa'&&!x.reg):null;
      r.push({d,no,...(lo?{extra:{id:lo.id,set:versio(lo,'curta')},avis:'Lower Body de dijous passa a la versió curta.'}:{}),...(s.l&&i===5&&!lo&&tot.some(x=>x.r==='lower'&&x.v==='completa'&&x.reg?.e==='fet')?{avis:'Ja has fet el Lower Body complet: pots arribar-hi amb les cames carregades.'}:{})})}
    return r};
  // última tirada feta abans d'una data
  M.ultima=d=>{let u=0;for(const[id,[s]]of idx){if(!s.l)continue;const x=M.ses(id);if(x.data<d&&x.reg?.e==='fet')u=x.reg.km||x.km}return u};
  M.pausa=n=>{const o=[];let base=M.ultima(avui)||10,f=0;const w0=dilluns(avui);
    if(n>=2)for(const s of M.sesSet(perSet.get(w0)||pla.set[0]))if(!s.reg&&s.data>=avui){if(s.t==='forca'&&s.v==='completa')o.push({id:s.id,set:versio(s,s.r==='upper'?'2s':'curta')});else if(qual(s))o.push({id:s.id,set:aSuau})}
    const ti=[...idx.values()].filter(([s])=>s.l).map(([s])=>M.ses(s.id)).filter(s=>s.data>=avui&&!s.reg&&!s.out).slice(0,n>=2?8:1);
    for(const s of ti){if(s.data>pla.repte.data&&avui<=pla.repte.data)break;const max=n===1?base:f++?Math.floor(base*1.1*2)/2:base;if(s.km>max){o.push({id:s.id,set:{km:max,min:Math.round(s.min*max/s.km),nota:'Adaptada després de la pausa.'}});base=max}else base=Math.max(base,s.km)}
    return o};
  // propostes vives per a avui
  M.propostes=()=>{const o=[],wid=dilluns(avui),w=perSet.get(wid);if(!w)return o;const resp=k=>g('prp-'+k);
    const c=M.carrega(wid),pc=Math.round(c.exc*100);
    if(c.exc>.30&&!resp('car30-'+wid)){const ap=M.descarrega(suma(wid,7));o.push({k:'car30-'+wid,t:`Aquesta setmana portes un ${pc} % més del previst`,p:'Convé retallar la setmana que ve: força més curta, running suau i Cycle moderat.',ap,ok:'Retallar la setmana que ve',h:'Setmana següent retallada per excés de càrrega'})}
    else if(c.exc>.15&&!resp('car15-'+wid)&&!resp('car30-'+wid)){let cy=null;for(let i=1;i<8&&!cy;i++)cy=M.cls(suma(avui,i)).find(x=>x.k==='c'&&!x.no&&AVALL[x.v]<x.v);
      o.push({k:'car15-'+wid,t:`Aquesta setmana portes un ${pc} % més del previst`,p:cy?`Pots compensar-ho amb participació ${CYCLE[AVALL[cy.v]].toLowerCase()} al Cycle de ${DIES[(D(cy.data).getDay()+6)%7]}.`:'Procura no afegir-hi res més.',ap:cy?[{cls:cy.id,v:AVALL[cy.v]}]:[],ok:cy?'Afluixar el proper Cycle':'D’acord',h:'Cycle més suau per compensar la càrrega'})}
    const sm=[];for(let i=0;i<=dif(avui,wid);i++){const s=g('sem-'+suma(wid,i));if(s?.e)sm.push([suma(wid,i),color(s)])}
    const a=g('sem-'+avui),b=g('sem-'+suma(avui,-1)),dos=a?.e&&b?.e&&color(a)==='vermell'&&color(b)==='vermell';
    if((dos||sm.filter(x=>x[1]==='groc').length>=3)&&!resp('des-'+wid)){const ap=M.descarrega(suma(avui,1));if(ap.length)o.push({k:'des-'+wid,t:dos?'Dos dies seguits en vermell':'Tres dies en groc aquesta setmana',p:'Et proposo avançar la descàrrega: set dies amb força més curta, running suau i Cycle moderat.',ap,ok:'Avançar la descàrrega',h:'Descàrrega avançada per cansament'})}
    const ti=M.sesSet(w).find(s=>s.l);
    if(ti&&!ti.reg&&!ti.out&&!ti.canviada&&pla.alt[ti.base.c]&&!resp('alt-'+ti.id)){const[pc2,km]=pla.alt[ti.base.c],an=[...idx.values()].find(([s])=>s.c===pc2&&s.l),x=an&&M.ses(an[0].id);
      const dura=ti.base.c==='T6'&&x?.reg?.x>0;
      if(x&&x.data<avui&&(x.reg?.e==='no'||x.out||!x.reg||dura))o.push({k:'alt-'+ti.id,dubte:!x.reg&&!x.out,t:x.reg?.e==='no'||x.out?'La setmana passada no vas fer la tirada':dura?'La tirada anterior se’t va fer dura':'Vas fer la tirada anterior?',p:`${!x.reg&&!x.out?'Si no la vas fer, ':''}${!x.reg&&!x.out?'e':'E'}t proposo ${km} km en lloc de ${String(ti.km).replace('.',',')}.`,ap:[{id:ti.id,set:{km,min:Math.round(ti.min*km/ti.km),nota:'Adaptada a la tirada anterior.'}}],ok:`Passar a ${km} km`,h:`Tirada de ${km} km en lloc de ${String(ti.km).replace('.',',')}`})}
    return o};
  // dues setmanes sense cap marca
  M.silenci=()=>{if(avui<suma(pla.inici,14))return false;const des=suma(avui,-14);if(g('prp-sil-'+dilluns(avui))||g('prp-sil-'+dilluns(suma(avui,-7))))return false;return![...docs].some(([k,v])=>v.t==='reg'&&v.d>=des)};
  // revisió de pesos que toca avui
  M.revisio=()=>{const s=M.principal(avui);if(!s||!s.r||s.reg||s.v!=='completa'||!pla.rev[s.id]||g('rev-'+s.id))return null;
    if(!pla.rev[s.id].every(x=>{const y=M.ses(x);return y?.reg?.e==='fet'&&y.v==='completa'}))return null;
    const ll=(pla.una[s.id]||pla.pes[s.r]).filter(e=>M.pes(e)!=null);return ll.length?{s,ll,una:!!pla.una[s.id]}:null};
  return M}
export const DIES=['dilluns','dimarts','dimecres','dijous','divendres','dissabte','diumenge'],MESOS=['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
