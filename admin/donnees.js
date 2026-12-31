// Les chiffres du site : visites, ventes, comptes, vues TikTok et YouTube, jour par jour.
import {JOUR,cle,depuis,plus,jour0,ecart} from "./outils.js";
const DEBUT="2026-12"; // premier mois où les visites ont été comptées
const VIDE={visites:0,visiteurs:0,app:0,compte:0,paiement:0};
export const TYPES=[["pass2","PLUS"],["pass3","PRO"],["book","Livres numériques"],["paper","Livres brochés"],["bundle","Packs de livres"],["gift","Cartes cadeaux"],["bust","Bustes"],["box","Packs avec buste"],["other","Autres"]];
export class Donnees{
  constructor(ctx){this.ctx=ctx;this.mois=new Map();this.cours=new Map();this.refuse=false}
  // ---------- Visites ----------
  // Un mois terminé est gardé une fois pour toutes dans la base : il n'est plus jamais recompté.
  async charger(a,z){
    const l=[];for(let d=new Date(a.getFullYear(),a.getMonth(),1);d<z;d=new Date(d.getFullYear(),d.getMonth()+1,1))l.push(cle(d).slice(0,7));
    await Promise.all(l.filter(m=>m>=DEBUT&&m<=cle(Date.now()).slice(0,7)).map(m=>this.chargerMois(m)));
  }
  chargerMois(m){
    const vu=this.mois.get(m);if(vu&&(vu.fini||Date.now()-vu.lu<60000))return;
    if(!this.cours.has(m))this.cours.set(m,this.lireMois(m).catch(e=>{console.warn("Visites :",e);if(String(e?.code||e).includes("permission"))this.refuse=true;if(!vu)this.mois.set(m,{lu:Date.now(),jours:{},erreur:true})}).finally(()=>this.cours.delete(m)));
    return this.cours.get(m);
  }
  async lireMois(m){
    const garde=this.ctx.doc(`visites-${m}`);if(garde?.jours){this.mois.set(m,{fini:true,jours:garde.jours});return}
    const f=this.ctx.fb();if(!f?.db)return;
    const s=await f.getDocs(f.query(f.collection(f.db,"siteStats"),f.where("mois","==",m))),jours={};
    s.docs.forEach(d=>{const x=d.data(),j=jours[x.jour]||(jours[x.jour]={...VIDE});for(const k in VIDE)j[k]+=Number(x[k])||0});
    this.refuse=false;const [a,mm]=m.split("-").map(Number),fini=Date.now()>+new Date(a,mm,3);
    this.mois.set(m,{fini,lu:Date.now(),jours});
    if(fini&&Object.keys(jours).length&&!this.ctx.loading())this.ctx.saveDoc(`visites-${m}`,{type:"visites",mois:m,jours}).catch(()=>{});
  }
  visites(k){return this.mois.get(k.slice(0,7))?.jours[k]||null}
  premierJour(){let p="";this.mois.forEach(m=>Object.keys(m.jours).forEach(k=>{if(!p||k<p)p=k}));return p}
  // ---------- Ventes et comptes ----------
  montant(p){return (Number(p.amountCents)||Math.round(this.ctx.parseMoney(p.amount)*100)||0)/100}
  type(p){return p.kind==="pass"?(Number(p.tier)===3||["pro","max","circle"].includes(p.plan)?"pass3":"pass2"):TYPES.some(t=>t[0]===p.kind)?p.kind:"other"}
  ventes(a=0,z=Infinity){return this.ctx.payments().filter(p=>{if(!this.ctx.validated(p)||this.ctx.isFounderDoc(p))return false;const t=this.ctx.payDate(p);return t>=+a&&t<+z})}
  comptes(a=0,z=Infinity){return this.ctx.users().filter(u=>{if(this.ctx.isFounderDoc(u))return false;const t=this.ctx.ms(u.createdAt);return t>=+a&&t<+z})}
  // ---------- Vues TikTok et YouTube ----------
  // Chaque saisie couvre des jours entiers, du .. au. Les anciennes vues, saisies par mois, sont reprises telles quelles.
  saisies(){
    const docs=this.ctx.docs();if(this._d===docs&&this._s)return this._s;
    const l=docs.filter(d=>/^vues-\d{4}-\d{2}-\d{2}$/.test(d.id)&&d.du&&d.au).map(d=>({id:d.id,du:d.du,au:d.au,tiktok:{vues:0,posts:0,...d.tiktok},youtube:{vues:0,posts:0,...d.youtube},pub:Number(d.pub)||0}));
    docs.filter(d=>/^tunnel-\d{4}-\d{2}$/.test(d.id)).forEach(d=>{
      const v=d.vues||{};if(!(v.tiktok||v.youtube))return;
      const [a,m]=d.id.slice(7).split("-").map(Number),fin=new Date(a,m,0),vu=jour0(this.ctx.ms(d.updatedAt)||+fin),au=cle(Math.min(+fin,+vu)),du=cle(new Date(a,m-1,1));
      if(!l.some(x=>x.du<=au&&x.au>=du))l.push({id:d.id,ancien:true,du,au,tiktok:{vues:Number(v.tiktok)||0,posts:0},youtube:{vues:Number(v.youtube)||0,posts:0},pub:0});
    });
    l.sort((x,y)=>x.du.localeCompare(y.du));this._d=docs;this._s=l;return l;
  }
  // Somme sur des jours. Une saisie à cheval est partagée jour par jour. null : aucun jour rempli.
  vues(a,z){
    const r={tiktok:0,youtube:0,postsT:0,postsY:0,pub:0,jours:0,avecPosts:0},fin=plus(new Date(z),-1);
    this.saisies().forEach(s=>{
      const du=depuis(s.du),au=depuis(s.au),x=Math.max(+du,+a),y=Math.min(+au,+fin);if(x>y)return;
      const n=ecart(x,y)+1,p=n/(ecart(du,au)+1);r.jours+=n;
      r.tiktok+=s.tiktok.vues*p;r.youtube+=s.youtube.vues*p;r.postsT+=s.tiktok.posts*p;r.postsY+=s.youtube.posts*p;r.pub+=s.pub*p;if(s.tiktok.posts+s.youtube.posts)r.avecPosts+=(s.tiktok.vues+s.youtube.vues)*p;
    });
    return r.jours?r:null;
  }
}
