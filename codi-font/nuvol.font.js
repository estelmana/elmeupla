// Connexió amb Firebase. L'app només fa servir el que s'exporta aquí: canviar de proveïdor vol dir canviar aquest fitxer.
import {initializeApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,onAuthStateChanged,signInWithEmailAndPassword,sendPasswordResetEmail} from 'firebase/auth';
import {initializeFirestore,persistentLocalCache,collection,doc,setDoc,onSnapshot} from 'firebase/firestore';
export function connecta(config){
  const app=initializeApp(config),auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});
  const fs=initializeFirestore(app,{localCache:persistentLocalCache()});
  return{
    usuari:f=>onAuthStateChanged(auth,u=>f(u?u.uid:null)),
    entra:(c,p)=>signInWithEmailAndPassword(auth,c,p),
    recupera:c=>sendPasswordResetEmail(auth,c),
    dades:uid=>{const col=collection(fs,'usuaris',uid,'proves');return{
      doc:id=>({set:v=>setDoc(doc(col,id),v)}),
      onSnapshot:(f,e)=>onSnapshot(col,{includeMetadataChanges:true},f,e)}}
  }}
