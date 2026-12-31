// Dates, nombres et petits outils communs à tous les onglets de l'administration.
export const JOUR=86400000;
export const jour0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d};
export const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
export const cle=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
export const depuis=k=>{const [a,m,j]=String(k).split("-").map(Number);return new Date(a,m-1,j||1)};
export const lundi=t=>{const d=jour0(t);return plus(d,-((d.getDay()+6)%7))};
export const ecart=(a,b)=>Math.round((+jour0(b)-+jour0(a))/JOUR);
export const fr=(d,o)=>new Intl.DateTimeFormat("fr-FR",o).format(d);
export const jourMois=d=>fr(d,{day:"numeric",month:"long"}).replace(/^1 /,"1er ");
export const maj=t=>t.charAt(0).toUpperCase()+t.slice(1);
export const nb=n=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:0}).format(Math.round(Number(n)||0));
export const mot=(n,un,des=un+"s")=>`${nb(n)} ${Math.abs(n)>=2?des:un}`;
// 12 400 → 12,4 k ; 3 250 000 → 3,25 M
export const court=n=>{n=Number(n)||0;const f=(v,u)=>`${new Intl.NumberFormat("fr-FR",{maximumFractionDigits:v<10?2:v<100?1:0}).format(v)} ${u}`;return n>=1e6?f(n/1e6,"M"):n>=1e4?f(n/1e3,"k"):nb(n)};
// « 12,5k », « 12 500 », « 1,2 M » → nombre ; null si illisible
export function lireNombre(t){
  const s=String(t||"").toLowerCase().replace(/[\s  ]/g,"").replace(/(vues?|€)$/,"");if(!s)return 0;
  const m=s.match(/^(\d+(?:[.,]\d+)?)(k|m)?$/)||(/^\d{1,3}([.,]\d{3})+$/.test(s)?[0,s.replace(/[.,]/g,"")]:null);if(!m)return null;
  if(!m[2]&&/^\d{1,3}([.,]\d{3})+$/.test(s))return Number(s.replace(/[.,]/g,""));
  return Number(m[1].replace(",","."))*({k:1e3,m:1e6}[m[2]]||1);
}
export const ecartPct=(v,a)=>a?Math.round((v-a)/a*100):null;
export const signe=p=>`${p>0?"+":p<0?"−":""}${nb(Math.abs(p))} %`;
// Intervalle lisible : « 21 au 27 décembre », « 28 décembre au 3 janvier »
export function duAu(a,z){return cle(a)===cle(z)?jourMois(a):a.getMonth()===z.getMonth()&&a.getFullYear()===z.getFullYear()?`${a.getDate()===1?"1er":a.getDate()} au ${jourMois(z)}`:`${jourMois(a)} au ${jourMois(z)}`}
