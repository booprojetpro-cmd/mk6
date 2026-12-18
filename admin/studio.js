// Finance, tunnel de vente, e-mails, lecteurs et marketing de l'administration. Chargé seulement pour le compte fondateur.
import {FinanceTab} from "./finance.js";
import {TunnelTab} from "./tunnel.js";
import {Contacts,ContactsTab} from "./contacts.js";
import {MarketingTab} from "./marketing.js";
import {LecteursTab} from "./lecteurs.js";
export function createStudio(ctx){
  const s={ctx,contacts:new Contacts(ctx),current:"",root:null,tabs:{}};
  s.tabs={finance:new FinanceTab(s),tunnel:new TunnelTab(s),mails:new ContactsTab(s),marketing:new MarketingTab(s),lecteurs:new LecteursTab(s)};
  s.load=()=>s.contacts.load().then(()=>s.refresh());
  s.refresh=()=>{if(s.current&&s.root?.isConnected)s.tabs[s.current].update()};
  // Une page déjà ouverte garde ses champs : seules les données sont rafraîchies.
  s.show=(tab,root)=>{if(s.current===tab&&s.root===root&&root.firstElementChild?.classList.contains("st"))return s.refresh();s.current=tab;s.root=root;s.tabs[tab].mount(root);if(!s.contacts.loaded)s.load().catch(err=>console.warn(err))};
  s.leave=()=>{s.current=""};
  s.writeTo=({audience,emails})=>{const m=s.tabs.marketing;m.st.view="mails";m.emails=emails||null;m.aud=audience||null;m.save();ctx.openTab("marketing")};
  let tm;addEventListener("resize",()=>{clearTimeout(tm);tm=setTimeout(()=>{if(s.current==="finance"||s.current==="tunnel")s.refresh();else if(s.current==="marketing"&&s.root?.isConnected&&s.tabs.marketing.st.view==="mails")s.tabs.marketing.preview()},200)});
  return s;
}
