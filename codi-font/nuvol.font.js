// Connexió amb Firebase. L'app només fa servir el que s'exporta aquí: canviar de proveïdor vol dir canviar aquest fitxer.
import {initializeApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,onAuthStateChanged,signInWithEmailAndPassword,sendPasswordResetEmail,signOut} from 'firebase/auth';
import {initializeFirestore,persistentLocalCache,collection,doc,setDoc,deleteDoc,onSnapshot} from 'firebase/firestore';
export function connecta(config){
  const app=initializeApp(config),auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});
  const fs=initializeFirestore(app,{localCache:persistentLocalCache()});
  return{
    usuari:f=>onAuthStateChanged(auth,u=>f(u?{id:u.uid,correu:u.email}:null)),
    entra:(c,p)=>signInWithEmailAndPassword(auth,c,p),
    surt:()=>signOut(auth),
    recupera:c=>sendPasswordResetEmail(auth,c),
    dades:uid=>{const col=collection(fs,'usuaris',uid,'dades');return{
      posa:(id,v)=>setDoc(doc(col,id),v),
      treu:id=>deleteDoc(doc(col,id)),
      escolta:(f,e)=>onSnapshot(col,{includeMetadataChanges:true},s=>f(s.docs.map(d=>[d.id,d.data()]),{cau:s.metadata.fromCache,pendent:s.metadata.hasPendingWrites}),e)}}
  }}
