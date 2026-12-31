// Graphique en barres : une couleur par série, l'an dernier en gris, le détail au survol ou au doigt.
/* B : [{tick,nom,v:nombre ou [nombre par série],avant:nombre|null,futur,fort,detail}]
   o : {fmt, axe, series:[noms], avant:"nom de la comparaison"|"", haut} */
export function graphe(box,B,o){
  const esc=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const S=o.series||[""],L=b=>Array.isArray(b.v)?b.v:[b.v],tot=b=>L(b).reduce((s,x)=>s+(x||0),0),fmt=o.fmt,axe=o.axe||fmt,N1=!!o.avant&&B.some(b=>b.avant);
  const max=Math.max(...B.map(tot),...(N1?B.map(b=>b.avant||0):[0]),0);
  if(!max){box.innerHTML=`<p class="ad-vide">${esc(o.vide||"Rien sur cette période.")}</p>`;return}
  const W=Math.max(280,box.clientWidth||900),petit=W<560,H=o.haut||(petit?210:280),T=14,F=28;
  const entier=o.entier!==false,brut=max/3.4,p10=10**Math.floor(Math.log10(brut)),pas=Math.max(entier?1:0,[1,2,2.5,5,10].map(k=>k*p10).filter(k=>!entier||Number.isInteger(k)||k>=10).find(k=>max/k<=4)||p10*10),top=Math.ceil(max/pas-1e-9)*pas;
  const G=Math.max(...Array.from({length:Math.round(top/pas)+1},(_,i)=>String(axe(i*pas)).length))*7.4+12;
  const pw=W-G-2,ph=H-T-F,bw=pw/B.length,y=v=>T+ph*(1-v/top);
  const libre=Math.min(bw*.3,16),large=Math.min(bw-Math.max(libre,2),N1?72:46),w=N1?(large-2)/2:large,saut=Math.ceil((petit?34:30)/bw);
  let g="",k=0;for(let v=0;v<=top+1e-9;v+=pas)g+=`<line x1="${G}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="${v?"gr":"ax"}"/><text x="${G-10}" y="${y(v)+4}" text-anchor="end">${esc(axe(v))}</text>`;
  const ticks=B.filter(b=>b.tick).length*1;let vu=-1;
  box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.titre||"Graphique")}">${g}${B.map((b,i)=>{
    const X=G+i*bw+(bw-large)/2,X1=N1?X+w+2:X;let bas=T+ph,r="";
    if(N1&&b.avant)r+=`<rect class="an" x="${X}" y="${Math.min(y(b.avant),T+ph-2)}" width="${w}" height="${Math.max(2,ph*b.avant/top)}"/>`;
    L(b).forEach((v,s)=>{if(!v)return;const h=Math.max(2,ph*v/top-(s?2:0));r+=`<rect class="s${s}${b.fort===false?" pale":""}" x="${X1}" y="${bas-h}" width="${w}" height="${h}"/>`;bas-=h+2});
    let t="";if(b.tick&&(vu<0||i-vu>=saut*(b.tick.length>4?1.4:1))){vu=i;t=`<text x="${G+(i+.5)*bw}" y="${H-7}" text-anchor="middle"${b.fort?' class="fort"':""}>${esc(b.tick)}</text>`}
    return `<g data-i="${i}" tabindex="${b.futur&&!b.avant?-1:0}" aria-label="${esc(`${b.nom} : ${fmt(tot(b))}`)}"><rect class="zone" x="${G+i*bw}" y="${T}" width="${bw}" height="${ph}"/>${r}${t}</g>`}).join("")}</svg><div class="ad-bulle" hidden></div>`;
  const bulle=box.querySelector(".ad-bulle"),G1=[...box.querySelectorAll("g[data-i]")];
  const montre=i=>{
    G1.forEach((e,j)=>e.classList.toggle("vu",j===i));const b=B[i];if(!b||(b.futur&&!(N1&&b.avant))){bulle.hidden=true;return}
    bulle.hidden=false;bulle.innerHTML=`<span>${esc(b.nom)}</span>${b.futur?"":`<strong>${esc(fmt(tot(b)))}</strong>`}${S.length>1&&!b.futur?L(b).map((v,s)=>`<em><i class="s${s}"></i>${esc(S[s])} <b>${esc(fmt(v||0))}</b></em>`).join(""):""}${b.detail&&!b.futur?`<em>${esc(b.detail)}</em>`:""}${N1?`<em><i class="an"></i>${esc(o.avant)} <b>${esc(b.avant==null?"pas compté":fmt(b.avant))}</b></em>`:""}`;
    const c=G+(i+.5)*bw,l=bulle.offsetWidth;bulle.style.left=`${Math.max(0,Math.min(W-l,c-l/2))}px`;bulle.style.top=`${Math.max(-6,Math.min(y(Math.max(tot(b),N1?b.avant||0:0))-bulle.offsetHeight-10,ph-bulle.offsetHeight))}px`;
  };
  box.onpointermove=box.onpointerdown=e=>montre(Math.floor((e.clientX-box.getBoundingClientRect().left-G)/bw));
  box.onpointerleave=()=>montre(-1);box.onfocusin=e=>{const t=e.target.closest("[data-i]");if(t)montre(+t.dataset.i)};box.onfocusout=()=>montre(-1);
}
// Les mêmes chiffres en tableau.
export function tableau(B,o){
  const esc=t=>String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),S=o.series,L=b=>Array.isArray(b.v)?b.v:[b.v];
  return `<div class="ad-table"><table><thead><tr><th></th>${(S||[o.titre||"Total"]).map(s=>`<th class="n">${esc(s)}</th>`).join("")}${o.avant?`<th class="n">${esc(o.avant)}</th>`:""}</tr></thead><tbody>${B.filter(b=>!b.futur).reverse().map(b=>`<tr><td>${esc(b.nom)}</td>${L(b).map(v=>`<td class="n">${esc(o.fmt(v||0))}</td>`).join("")}${o.avant?`<td class="n">${esc(b.avant==null?"—":o.fmt(b.avant))}</td>`:""}</tr>`).join("")}</tbody></table></div>`;
}
