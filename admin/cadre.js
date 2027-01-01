// Administration PROMET : une galerie où l'on glisse d'un onglet à l'autre. Chaque onglet a son tableau.
// Chargée seulement pour le compte fondateur. Pour ajouter un onglet : une classe avec id, nom, monter(), maj() et alertes().
import {Donnees} from "./donnees.js";
import {Contacts,ContactsTab} from "./contacts.js";
import {Apercu} from "./apercu.js";
import {Commandes} from "./commandes.js";
import {Offres} from "./offres.js";
import {Vues} from "./vues.js";
import {Missions} from "./missions.js";
import {FinanceTab} from "./finance.js";
import {Clients} from "./clients.js";
import {LecteursTab} from "./lecteurs.js";
import {Drive} from "./drive.js";
import {Vendeurs} from "./vendeurs.js";
const FONDS={apercu:"#7c9067",commandes:"#89a5ab",vendeurs:"#8d8a85",offres:"#5c6851",vues:"#b9ad98",missions:"#95775a",emails:"#979591",releves:"#5d3f3c",clients:"#777561",lecteurs:"#6f7a4c",drive:"#a09255"};
const CROIX='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';

export function createAdmin(ctx,root){
  const s={ctx,contacts:new Contacts(ctx),donnees:new Donnees(ctx),actif:"",ouvert:false};
  s.onglets=[new Apercu(s),new Commandes(s),new Vendeurs(s),new Offres(s),new Vues(s),new Missions(s),new ContactsTab(s),new FinanceTab(s),new Clients(s),new LecteursTab(s),new Drive(s)];
  s.onglet=id=>s.onglets.find(o=>o.id===id);
  root.innerHTML=`<div class="ad"><div class="ad-barre"><nav class="ad-nav" aria-label="Onglets de l’administration">${s.onglets.map(o=>`<button type="button" data-onglet="${o.id}"><span>${o.nom}</span><b hidden></b></button>`).join("")}</nav><button class="ad-fermer" type="button" aria-label="Fermer l’administration">${CROIX}</button></div>
    <div class="ad-galerie" tabindex="-1">${s.onglets.map(o=>`<section class="ad-page" data-page="${o.id}" aria-label="${o.nom}" style="background-color:${FONDS[o.id]}"><div class="ad-tableau"></div><div class="ad-defile"><div class="ad-corps"></div></div></section>`).join("")}</div></div>`;
  const nav=root.querySelector(".ad-nav"),gal=root.querySelector(".ad-galerie"),page=id=>gal.querySelector(`[data-page="${id}"]`),index=()=>Math.max(0,s.onglets.findIndex(o=>o.id===s.actif));
  const corps=o=>page(o.id).querySelector(".ad-corps");
  // Le tableau est chargé quand on s'en approche, en haut sur un téléphone et en large sur un ordinateur.
  const fond=i=>{const o=s.onglets[i];if(!o)return;const t=page(o.id).querySelector(".ad-tableau"),f=`assets/admin/${o.id}-${innerWidth/innerHeight<.8?"haut":"large"}.webp`;if(t.dataset.f===f)return;t.dataset.f=f;const i2=new Image();i2.onload=()=>{t.style.backgroundImage=`url(${f})`;t.classList.add("vu")};i2.src=f};
  function badges(){s.onglets.forEach(o=>{let n=0;try{n=ctx.loading()&&!ctx.users().length?0:o.alertes?.()||0}catch(e){console.warn(o.id,e)}const b=nav.querySelector(`[data-onglet="${o.id}"] b`);b.hidden=!n;b.textContent=n;b.parentElement.setAttribute("aria-label",n?`${o.nom}, ${n} à faire`:o.nom)})}
  function dessine(o){
    if(!o)return;const c=corps(o);
    if(ctx.denied()){c.innerHTML=`<section class="ad-p"><h2>Accès refusé par la base</h2><p>Connecte-toi avec le compte fondateur, puis rouvre l’administration.</p></section>`;o.monte=false;return}
    if(!ctx.users().length&&ctx.loading()){if(!o.monte)c.innerHTML='<p class="ad-attente">Chargement…</p>';return}
    try{if(!o.monte){c.innerHTML="";o.monter(c);o.monte=true}else o.maj()}catch(e){console.error(`Onglet ${o.id} :`,e);if(!o.monte)c.innerHTML='<section class="ad-p"><h2>Cet onglet n’a pas pu s’afficher</h2><p>Ferme l’administration puis rouvre-la.</p></section>'}
  }
  function activer(id){
    if(s.actif===id)return;s.actif=id;const i=index();
    nav.querySelectorAll("[data-onglet]").forEach(b=>{const on=b.dataset.onglet===id;b.classList.toggle("on",on);on?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current");if(on)nav.scrollTo({left:b.offsetLeft-(nav.clientWidth-b.offsetWidth)/2,behavior:"smooth"})});
    s.onglets.forEach((o,j)=>{page(o.id).inert=j!==i});
    fond(i);fond(i+1);fond(i-1);dessine(s.onglets[i]);setTimeout(()=>{if(s.actif===id)[i+1,i-1].forEach(j=>{const o=s.onglets[j];if(o&&!o.monte)dessine(o)})},350);
  }
  s.aller=(id,doux=true)=>{const i=s.onglets.findIndex(o=>o.id===id);if(i<0)return;const pres=Math.abs(i-index())<=1&&doux&&!matchMedia("(prefers-reduced-motion:reduce)").matches;activer(id);s.saut=Date.now()+(pres?650:120);gal.scrollTo({left:i*gal.clientWidth,behavior:pres?"smooth":"instant"})};
  // Données nouvelles : l'onglet affiché et les pastilles suivent. Un champ en cours de saisie n'est jamais effacé.
  s.maj=()=>{if(!s.ouvert)return;badges();dessine(s.onglet(s.actif));s.onglets.forEach(o=>{if(o.id!==s.actif)o.vieux=true})};
  let tour;const plusTard=()=>{cancelAnimationFrame(tour);tour=requestAnimationFrame(s.maj)};
  nav.addEventListener("click",e=>{const b=e.target.closest("[data-onglet]");if(b)s.aller(b.dataset.onglet)});
  root.querySelector(".ad-fermer").addEventListener("click",()=>ctx.close());
  gal.addEventListener("scroll",()=>{if(Date.now()<(s.saut||0)||!gal.clientWidth)return;const o=s.onglets[Math.round(gal.scrollLeft/gal.clientWidth)];if(o&&o.id!==s.actif){activer(o.id);if(o.vieux){o.vieux=false;dessine(o)}}},{passive:true});
  addEventListener("keydown",e=>{if(!s.ouvert||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)||document.querySelector(".admin-access-overlay.open,.pricing-view.apercu"))return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const o=s.onglets[index()+d];if(o){e.preventDefault();s.aller(o.id)}}});
  let tm,large=innerWidth;addEventListener("resize",()=>{clearTimeout(tm);tm=setTimeout(()=>{if(!s.ouvert)return;const i=index();gal.scrollTo({left:i*gal.clientWidth,behavior:"instant"});[i-1,i,i+1].forEach(fond);if(innerWidth!==large){large=innerWidth;dessine(s.onglets[i])}},180)});
  s.open=()=>{
    s.ouvert=true;s.actif="";requestAnimationFrame(()=>{gal.scrollTo({left:0,behavior:"instant"});activer("apercu");s.maj()});
    s.contacts.onchange=plusTard;if(!s.contacts.loaded||!s.contacts.stop)s.contacts.load().then(plusTard).catch(e=>console.warn("Adresses :",e));
  };
  s.refresh=plusTard;
  s.leave=()=>{s.ouvert=false;s.contacts.arreter()};
  return s;
}
