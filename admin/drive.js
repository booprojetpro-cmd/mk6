// Drive : un relevé PDF par mois, fabriqué tout seul, à télécharger.
import {mot,maj} from "./outils.js";
export class Drive{
  id="drive";nom="Drive";
  constructor(s){this.s=s;this.ctx=s.ctx}
  monter(root){this.root=root;root.innerHTML='<header class="ad-tete"><h1>Drive</h1><p>Un relevé se range ici tout seul à la fin de chaque mois.</p></header><div data-liste></div>';this.maj()}
  maj(){
    const {esc,money,date,monthLabel}=this.ctx,c=this.ctx.currentStatement(),L=this.ctx.statements(),ans=[...new Set(L.map(f=>String(f.monthKey||f.id).slice(0,4)))];
    const ligne=(f,bouton,sous)=>`<li><div><strong>${esc(maj(f.label||monthLabel(f.monthKey||f.id)))}</strong><span>${mot(Number(f.count)||0,"vente")}${sous?`, ${sous}`:""}</span></div><b>${esc(money(f.totals?.ca||0))}</b><div class="ad-liens">${bouton}</div></li>`;
    this.root.querySelector("[data-liste]").innerHTML=`<section class="ad-p"><h2>En ce moment</h2><ul class="ad-lignes">${ligne(c,`<button class="ad-btn" type="button" data-drive-current="${esc(c.monthKey)}">PDF provisoire</button>`,"mois en cours")}</ul></section>`+(ans.map(a=>`<section class="ad-p"><h2>${a}</h2><ul class="ad-lignes">${L.filter(f=>String(f.monthKey||f.id).startsWith(a)).map(f=>ligne(f,`<button class="ad-btn" type="button" data-drive-month="${esc(f.monthKey||f.id)}">Télécharger</button>`,f.generatedAt?`fait le ${esc(date(f.generatedAt))}`:"")).join("")}</ul></section>`).join("")||'<section class="ad-p ad-calme"><h2>Pas encore de relevé</h2><p>Le premier arrivera à la fin du mois.</p></section>');
  }
}
