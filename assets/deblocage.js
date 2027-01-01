// Scène de déblocage : le moment où un livre, un pack ou une formule devient au lecteur.
// PROMET_SCENE.ouvrir({objet,couvertures,ticket,toile,n}) donne une scène : debut(), dire(), finir(), fermer().
(() => {
  const TOILES={lumiere:["lumiere-large","lumiere-haut"],plus:["nuit-large","nuit-haut"],pro:["paiement-pro-large","paiement-pro-haut"]};
  const url=n=>new URL(`assets/app/${n}.webp`,document.baseURI).href,etroit=()=>innerWidth<innerHeight;
  const LOGO='<img src="assets/accueil/triangle.svg" alt="" width="58" height="50">';
  const TICKET=`<span class="tk" aria-hidden="true"><i class="g">${LOGO}<b data-ticket></b></i><i class="s"><b>1</b></i></span>`;
  const DOUX="cubic-bezier(.16,.9,.25,1)",PORTE="cubic-bezier(.75,0,.15,1)";
  let scene=null;
  const precharger=(toile="lumiere")=>{const i=new Image();i.src=url(TOILES[toile][etroit()?1:0]);return i.decode().catch(()=>{})};

  function ouvrir({objet="livre",couvertures=[],ticket=false,toile="lumiere",n=0,mot="",calme=false,surFermer=null}){
    scene?.fermer(true);
    calme=calme||matchMedia("(prefers-reduced-motion:reduce)").matches;
    const avant=document.activeElement,el=document.createElement("div"),anims=[],pret=Promise.race([precharger(toile),new Promise(r=>setTimeout(r,1500))]);
    el.className="sc";el.tabIndex=-1;el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-labelledby","scTitre");
    el.style.setProperty("--large",`url("${url(TOILES[toile][0])}")`);el.style.setProperty("--haut",`url("${url(TOILES[toile][1])}")`);
    const livre='<span class="sc-livre"><i class="d"></i><i class="r"></i><i class="f"></i><i class="b"></i><i class="v"></i><i class="p"></i></span>';
    el.innerHTML=`<div class="sc-toile"></div><button class="sc-x" type="button" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
      <div class="sc-plateau" aria-hidden="true"><div class="sc-eventail${objet==="tickets"?n>1?" seul":" un":""}">${TICKET.repeat(Math.min(10,n))}</div><div class="sc-objet">${objet==="formule"?`<span class="sc-carte"><i class="dos">${LOGO}</i><i>${LOGO}<b></b><u></u></i></span>`:objet==="tickets"?"":livre.repeat(Math.max(1,Math.min(3,couvertures.length)))}</div>${ticket?`<div class="sc-ticket">${TICKET}</div>`:""}</div>
      <div class="sc-mots"><h2 id="scTitre" hidden></h2><p data-texte hidden></p><p class="sc-eta" data-eta data-no-i18n hidden></p><div class="sc-actes" hidden></div><p class="sc-note" data-note hidden></p></div>`;
    const $=s=>el.querySelector(s),$$=s=>[...el.querySelectorAll(s)];
    $$(".sc-livre .f").forEach((f,i)=>{f.style.backgroundImage=`url("${couvertures[i]}")`});
    $$("[data-ticket]").forEach(b=>{b.textContent=b.closest(".sc-eventail")?"Livre":"Ticket"});
    if(objet==="formule")$(".sc-carte b").textContent=mot;
    document.body.append(el);document.body.classList.add("scene");el.focus({preventScroll:true});
    let ferme=false,commence=false,agir=null;
    // Chaque mouvement garde sa position finale ; sans animation, on va droit à cette position.
    const bouge=(c,images,ms,delai=0,ease=DOUX)=>{if(!c||ferme)return Promise.resolve();const a=c.animate(images,{duration:calme?1:ms,delay:calme?0:delai,easing:ease,fill:"both"});anims.push(a);return a.finished.catch(()=>{})};
    const corps=$(".sc-objet"),livres=$$(".sc-livre"),tk=$(".sc-ticket");
    const POSE="rotateX(4deg) rotateY(-24deg)";
    const poserTicket="translate3d(0,calc(var(--l)*.44),90px) rotate(-5deg)";
    const s={
      get ouverte(){return !ferme},
      // Jusqu'au moment où le ticket commence à se déchirer.
      async debut(){
        if(commence)return;commence=true;
        requestAnimationFrame(()=>el.classList.add("la"));
        bouge(corps,[{transform:"translateY(36px) scale(.94)"},{transform:"none"}],620);
        if(!tk){await new Promise(r=>setTimeout(r,calme?0:420));return}
        bouge(tk,[{transform:`translate3d(0,75svh,90px) rotate(-16deg)`},{transform:poserTicket}],760,180);
        await bouge(tk.querySelector(".s"),[{transform:"none"},{transform:"translate(3px,0) rotate(9deg)"}],340,960,"cubic-bezier(.3,1.6,.5,1)");
        if(!calme&&!ferme)anims.push(tk.firstElementChild.animate([{transform:"translateY(0)"},{transform:"translateY(-7px)"},{transform:"translateY(0)"}],{duration:2600,iterations:Infinity,easing:"ease-in-out"}));
      },
      dire({titre="",texte="",eta="",note="",actes=[],action=null}){
        if(ferme)return;
        const met=(q,t)=>{const x=$(q);x.textContent=t.replace(/ (?=[:;!?»])/g,"\u00a0").replace(/« /g,"«\u00a0");x.hidden=!t};
        met("#scTitre",titre);met("[data-texte]",texte);met("[data-eta]",eta);met("[data-note]",note);agir=action;
        const z=$(".sc-actes");z.hidden=!actes.length;z.replaceChildren(...actes.map(a=>{const b=document.createElement("button");b.type="button";b.dataset.acte=a.id;b.textContent=a.nom;if(a.ligne)b.className="ligne";return b}));
        [...$(".sc-mots").children].filter(x=>!x.hidden).forEach((x,i)=>bouge(x,[{opacity:0,transform:"translateY(22px)"},{opacity:1,transform:"none"}],520,i*70));
      },
      taire(){agir=null;$$(".sc-actes button").forEach(b=>b.disabled=true);return bouge($(".sc-mots"),[{opacity:1},{opacity:0}],200).then(()=>{if(ferme)return;$$(".sc-mots>*").forEach(x=>x.hidden=true);bouge($(".sc-mots"),[{opacity:0},{opacity:1}],1)})},
      // Le ticket se déchire, la lumière s'ouvre derrière l'objet, l'objet se retourne.
      async finir(mots){
        await pret;if(ferme)return;
        if(tk){
          bouge(tk.querySelector(".s"),[{transform:"translate(3px,0) rotate(9deg)",opacity:1},{transform:"translate(70px,130px) rotate(64deg)",opacity:0}],620,0,"cubic-bezier(.4,0,.8,.6)");
          bouge(tk.querySelector(".g"),[{transform:"none",opacity:1},{transform:"translate(12%,calc(var(--l)*-.4)) scale(.3)",opacity:0}],520,120,"cubic-bezier(.6,0,.7,.3)");
          await new Promise(r=>setTimeout(r,calme?0:430));if(ferme)return;
        }
        const t=$(".sc-toile");
        bouge(t,[{clipPath:"inset(0 50%)"},{clipPath:"inset(0 49.7%)",offset:.22,easing:PORTE},{clipPath:"inset(0 0%)"}],1150,0,"ease-out");
        bouge(t,[{transform:"scale(1.14)"},{transform:"scale(1)"}],2600);
        $$(".sc-livre .v").forEach(v=>bouge(v,[{opacity:.46},{opacity:0}],420,200));
        if(objet==="formule"){
          bouge(corps,[{transform:"rotateX(0) rotateY(-90deg) scale(.7)"},{transform:"translateY(calc(var(--l)*.2)) rotateX(8deg) rotateY(346deg)"}],1500,160);
          if(!calme)anims.push($(".sc-carte u").animate([{transform:"skewX(-18deg) translateX(0)"},{transform:"skewX(-18deg) translateX(560%)"}],{pseudoElement:"::after",duration:900,delay:1250,easing:"ease-in-out",fill:"both"}));
        }else if(livres.length>1){
          const k=(livres.length-1)/2;bouge(corps,[{transform:"none"},{transform:"scale(.78)"}],900,160);
          livres.forEach((l,i)=>bouge(l,[{transform:`translateZ(${-i*40}px)`},{transform:`translate3d(${(i-k)*62}%,${Math.abs(i-k)*5}%,${-Math.abs(i-k)*90}px) rotateY(${-24-(i-k)*6}deg)`}],1000,200+i*80));
        }else if(livres.length)bouge(corps,[{transform:"rotateX(0) rotateY(0) scale(1)"},{transform:"rotateX(2deg) rotateY(-190deg) scale(1.07)",offset:.5},{transform:"rotateX(4deg) rotateY(-384deg) scale(1)"}],1450,200,"cubic-bezier(.45,.05,.2,1)");
        const ev=$$(".sc-eventail .tk"),m=ev.length-1;
        ev.forEach((x,i)=>{const large=Math.min(136,m*34),a=m?-90-large/2+i*(large/m):-8,d=m?objet==="formule"?22:12:0;bouge(x,[{transform:`rotate(-90deg) translateX(-20%)`,opacity:0},{transform:`rotate(${a}deg) translateX(${d}%)`,opacity:1}],760,(objet==="formule"?850:250)+i*45)});
        await new Promise(r=>setTimeout(r,calme?0:objet==="formule"?1050:820));
        s.dire(mots);
      },
      fermer(vite=false){
        if(ferme)return;ferme=true;agir=null;if(scene===s)scene=null;
        document.body.classList.remove("scene");el.classList.remove("la");el.style.pointerEvents="none";el.inert=true;
        setTimeout(()=>{anims.forEach(a=>a.cancel());el.remove()},vite||calme?0:300);
        if(avant?.isConnected)avant.focus?.({preventScroll:true});
      },
      quitter(){if(ferme)return;s.fermer();surFermer?.()}
    };
    el.addEventListener("click",e=>{
      if(e.target.closest(".sc-x"))return s.quitter();
      const b=e.target.closest("[data-acte]");if(b&&agir&&!b.disabled){const f=agir;f(b.dataset.acte)}
    });
    el.addEventListener("keydown",e=>{
      if(e.key!=="Tab")return;const l=$$("button:not(:disabled)").filter(b=>b.offsetParent),i=l.indexOf(document.activeElement);
      if(!l.length)return;e.preventDefault();l[i<0?(l[1]?1:0):(i+(e.shiftKey?-1:1)+l.length)%l.length].focus();
    });
    scene=s;return s;
  }
  window.PROMET_SCENE={ouvrir,precharger,get ouverte(){return !!scene},quitter(){scene?.quitter()},fermer(){scene?.fermer()}};
})();
