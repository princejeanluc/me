{
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const LOGO_PATH="M1593.77,1121.56h0c0,40.26-32.63,72.89-72.89,72.89h-318.4v-.37l-.56.56-379-379c-.09-.09-.25-.03-.25.1v181.15c0,113.8-93.06,203.57-206.68,197.25-102.86-5.72-184.52-90.91-184.6-195.18,0-.08.07-.15.15-.15h243.49c.08,0,.15-.07.15-.15v-391c0-.08.07-.15.15-.15h0c94.21,0,184.56,37.42,251.17,104.04l163.75,163.75c41.42,41.42,112.23,12.08,112.23-46.49v-147.55c0-40.73,33.02-73.75,73.75-73.75h0c40.73,0,73.75,33.02,73.75,73.75v367.25c0,.08.07.15.15.15h170.75c40.26,0,72.89,32.63,72.89,72.89Z";
let gid=0;
const logo=(mono)=>{const id='lg'+(gid++);return `<svg viewBox="370 590 1240 620" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#0B1F3A"/><stop offset=".33" stop-color="#9C9CA3"/><stop offset=".5" stop-color="#FCECDE"/><stop offset=".72" stop-color="#E9BEDD"/><stop offset="1" stop-color="#CC79CD"/></linearGradient></defs><path d="${LOGO_PATH}" fill="${mono||`url(#${id})`}"/></svg>`};

const ico={
 search:'<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
 menu:'<svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
 mail:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14"/><path d="m3 6 9 7 9-7"/></svg>',
 yt:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="13" rx="1"/><path d="m10 9 5 2.5-5 2.5z"/><path d="M8 21h8"/></svg>',
 tt:'<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="1.5"/><path d="M11 18.5h2"/></svg>',
 li:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18"/><path d="M8 10v7M8 7v.01M12 17v-7M12 13c0-2 1-3 2.5-3S17 11 17 13v4"/></svg>'
};

/* ---------- données ---------- */
const PROJ=[
 {id:'projet-posa',t:'Posa',s:'Application (IA) de gestion de risque sur le marché des cryptomonnaies',img:'assets/posa.webp',d:['DataScience','Dev','Actuariat'],y:'2025',real:1},
 {id:'projet-posa',t:'KULU',s:'Outil de mise à jour des sources de données de la distribution, 1 h gagnée par mise à jour',img:'assets/iso.webp',d:['Dev','DevOps'],y:'2026'},
 {id:'projet-posa',t:'Segmentation des points de vente',s:'Machine learning sur les points de vente Telco et Orange Money (single wallet)',img:'assets/reseau.webp',d:['DataScience'],y:'2026'},
 {id:'projet-posa',t:'Blocages du système douanier',s:'Détection d’anomalies sur plus de 300 000 documents (DBSCAN, t-SNE)',img:'assets/articles.webp',d:['DataScience','UX'],y:'2024'}
];
const MODELS=[
 {t:'Prévision du comportement de marché',p:'Posa',u:'Anticiper les phases de forte volatilité',n:'Aide à la décision',d:'DataScience',real:1},
 {t:'Synthèse des actualités du marché',p:'Posa',u:'Résumer et classer les nouvelles qui font bouger les prix',n:'Veille',d:'DataScience',real:1},
 {t:'Segmentation des points de vente',p:'Segmentation des points de vente',u:'Regrouper les points de vente au comportement proche pour mieux les piloter',n:'Pilotage commercial',d:'DataScience',real:1},
 {t:'Détection d’anomalies (DBSCAN, t-SNE)',p:'Blocages du système douanier',u:'Localiser les points de blocage dans le traitement des documents',n:'Efficacité opérationnelle',d:'DataScience',real:1}
];
const ART=[
 {id:'article',t:'Un modèle exact peut être inutile',x:'Pourquoi la précision ne suffit pas quand personne ne sait quoi faire du résultat.',d:'12 nov. 2026',m:'6 min',k:'Article',tg:'DataScience'},
 {id:'article',t:'Lire un risque : volatilité, drawdown, VaR',x:'Trois mesures, trois questions différentes. Un guide pour ne pas les confondre.',d:'28 oct. 2026',m:'9 min',k:'Article',tg:'Actuariat'},
 {id:'article',t:'Docker pour data scientists : le minimum utile',x:'Ce qu’il faut savoir pour qu’un modèle tourne ailleurs que sur sa machine.',d:'03 oct. 2026',m:'7 min',k:'Article',tg:'DevOps'},
 {id:'contenus',t:'Dessiner une architecture comme un croquis',x:'Vidéo : grilles, isométrie et lisibilité des schémas techniques.',d:'19 sept. 2026',m:'11 min',k:'Vidéo YouTube',tg:'Graphisme'},
 {id:'contenus',t:'Trois questions avant d’entraîner un modèle',x:'Format court TikTok.',d:'02 sept. 2026',m:'1 min',k:'Vidéo TikTok',tg:'DataScience'}
];
const DOMS=[
 {n:'DataScience',x:300,y:212,r:84,f:0,c:'Le centre : modéliser, prévoir, rendre lisible.'},
 {n:'Dev',x:452,y:78,r:52,f:1,c:'Construire les applications qui portent les modèles.'},
 {n:'UX',x:128,y:92,r:44,f:0,c:'Partir de la douleur réelle de l’utilisateur.'},
 {n:'Actuariat',x:540,y:236,r:40,f:1,c:'Mesurer et tarifer le risque.'},
 {n:'DevOps',x:116,y:318,r:50,f:1,c:'Livrer, surveiller, recommencer.'},
 {n:'Graphisme',x:430,y:366,r:48,f:0,c:'Donner une forme claire aux idées.'}
];
const SAMPLE='<p class="note">Projets et modèles tirés de votre CV, fiches détaillées à compléter depuis l’espace privé. Articles et vidéos : exemples.</p>';

/* ---------- gabarits ---------- */
const NAV=[['projets','Projets'],['modeles','Modèles'],['contenus','Contenus'],['demarche','Démarche'],['apropos','À propos']];
const header=(cur)=>`<header class="hd" id="hd"><div class="wrap">
 <a class="brand" href="#accueil">${logo()}<span>Prince Jean Luc De Nteppe<small>Ing. Informatique &amp; Data scientist</small></span></a>
 <nav class="nav" aria-label="Principale">${NAV.map(([h,l])=>`<a href="#${h}" class="${cur.startsWith(h.slice(0,6))?'on':''}">${l}</a>`).join('')}</nav>
 <a class="icob" href="#recherche" aria-label="Rechercher">${ico.search}</a>
 <a class="btn sm ct" href="#contact">Me contacter</a>
 <button class="icob burger" id="burger" aria-label="Menu" aria-expanded="false">${ico.menu}</button>
 </div><nav class="mnav" aria-label="Mobile">${NAV.map(([h,l])=>`<a href="#${h}">${l}</a>`).join('')}<a href="#contact">Me contacter</a></nav></header>`;

const footer=(sheet)=>`<footer class="ft"><div class="wrap">
 <div class="cols">
  <div><a class="brand" href="#accueil" style="color:#fff">${logo('#FCECDE')}<span>Prince Jean Luc De Nteppe<small style="color:#BDB7AF">Ing. Informatique &amp; Data scientist</small></span></a></div>
  <div><h5>Travaux</h5><a href="#projets">Projets</a><a href="#modeles">Modèles</a><a href="#domaine-datascience">Domaines</a></div>
  <div><h5>Contenus</h5><a href="#contenus">Articles</a><a href="#contenus">Médias</a><a href="#recherche">Rechercher</a></div>
  <div><h5>Suivre</h5><a href="https://www.linkedin.com/">LinkedIn</a><a href="https://www.youtube.com/">YouTube : JLN</a><a href="https://www.tiktok.com/">TikTok : JLN</a></div>
 </div>
 <div class="cart" aria-label="Cartouche">
  <div>${logo('#FCECDE')}</div>
  <div><small>Projet</small>Portfolio Prince Jean Luc De Nteppe</div>
  <div><small>Planche</small>${esc(sheet)}</div>
  <div><small>Échelle</small>1:1</div>
  <div><small>Année</small>2026</div>
 </div></div></footer>`;

const pageHead=(crumb,title,lead,img)=>`<section class="ph1"><div class="wrap"><div>${crumb?`<div class="crumb">${crumb}</div>`:''}<h1>${title}</h1>${lead?`<p>${lead}</p>`:''}</div>${img?`<div class="ill"><img src="${img}" alt=""></div>`:''}</div></section>`;

const domSvg=()=>`<svg viewBox="0 0 600 430" role="img" aria-label="Domaines explorés, DataScience au centre">
 <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="7" fill="#CC79CD"/></pattern></defs>
 ${DOMS.slice(1).map(d=>`<line x1="300" y1="212" x2="${d.x}" y2="${d.y}" stroke="#0B1F3A" stroke-width="1" stroke-dasharray="3 5" opacity=".45"/>`).join('')}
 ${DOMS.map(d=>`<a href="#domaine-datascience" aria-label="${d.n}">
  <circle cx="${d.x}" cy="${d.y}" r="${d.r+9}" fill="none" stroke="url(#hatch)" stroke-width="12" stroke-dasharray="${d.r*1.6} ${d.r*.35}"/>
  <circle class="core" cx="${d.x}" cy="${d.y}" r="${d.r}" fill="${d.f?'#CC79CD':'#fff'}"/>
  <text x="${d.x}" y="${d.y+5}" text-anchor="middle" fill="#0B1F3A" style="font-size:${d.r>70?20:15}px">${d.n}</text></a>`).join('')}
</svg>`;

/* ---------- écrans publics ---------- */
const S={};
S.accueil={sheet:'Accueil',html:()=>`
<section class="hero"><div class="wrap">
 <div class="h-t"><h1><span class="ln">Comprendre le but.</span> <span class="ln">Chercher plus <span class="li">simple</span>.</span> <span class="ln">Partager le chemin.</span></h1></div>
 <div class="h-p"><span class="calque c3"></span><img src="assets/portrait.webp" alt="Portrait au trait de Prince Jean Luc De Nteppe"><span class="calque c1"></span><span class="calque c2"></span><span class="cote v">1/3 · 1/4</span>
  <div class="nameplate"><b>Prince Jean Luc De Nteppe</b><span>Ing. Informatique &amp; Data scientist</span></div></div>
 <div class="h-c"><p>Avant l’outil, trois questions : quel est l’objectif, est-ce utile, n’y a-t-il pas plus simple ? Données, code, design : je prends ce qui sert. Et je partage le chemin, échecs compris.</p>
  <div class="row"><a class="btn" href="#projets">Voir les projets</a><a class="btn ghost" href="#apropos">Ma synthèse en 2 minutes</a></div></div>
</div></section>
<nav class="trip" aria-label="Accès rapides"><div class="wrap"><a href="#projets">Projets</a><a href="#contenus">Contenu</a><a href="#demarche">Démarche</a></div></nav>

<section class="band"><div class="wrap">
 <div class="sh"><div><h2>À voir dès maintenant</h2></div></div>
 <div class="trio">
  <a href="#projets"><div class="ill"><img src="assets/iso.webp" alt=""></div><div><h3>Projets réalisés</h3><p>Les problèmes abordés, le processus de conception et les solutions proposées.</p><span class="voir">Voir</span></div></a>
  <a href="#modeles"><div><h3>Modèles développés</h3><p>Leur utilité, la problématique associée et les types de besoins.</p><span class="voir">Voir</span></div><div class="ill"><img src="assets/reseau.webp" alt=""></div></a>
  <a href="#contenus"><div class="ill"><img src="assets/onde.webp" alt=""></div><div><h3>Contenus publiés</h3><p>Les thématiques abordées dans le monde de la tech.</p><span class="voir">Voir</span></div></a>
 </div></div></section>

<section class="band" style="background:var(--paper)"><div class="wrap dom">
 <div class="fig">${domSvg()}</div>
 <div><h2 style="font-size:clamp(32px,3.6vw,48px)">Domaines explorés</h2>
  <p>Mon quotidien, l’expression de ma curiosité. Face à un problème, il est souvent judicieux de comprendre au minimum les métiers transverses.</p>
  <ul>${DOMS.map(d=>`<li><i class="${d.f?'f':''}"></i><div><b>${d.n}</b><br>${d.c}</div></li>`).join('')}</ul></div>
</div></section>

<section class="band"><div class="wrap">
 <div class="sh"><h2>Mes projets phares</h2><a class="voir" href="#projets">Tous les projets</a></div>
 <div class="car" id="car" tabindex="0" aria-label="Projets phares">
  ${[0,1,2].map(i=>{const p=PROJ[i];return `<article class="slide">
   <div class="shot"><img src="${p.img}" alt="Capture de ${esc(p.t)}"></div>
   <div><h3>${esc(p.t)}</h3><p style="font-size:19px">${esc(p.s)}</p>
   ${i===0?`<h4>Problème abordé</h4><p>La dangerosité extrême du marché des cryptomonnaies comparé aux marchés financiers traditionnels.</p>
   <h4>Solution proposée</h4><p>Une architecture qui récupère, analyse et synthétise ou donne des prévisions sur le comportement du marché, avec une assistance à la décision.</p>
   <h4>Résultat</h4><p>La barrière technique à l’entrée se réduit pour les novices. Les utilisateurs sont mieux conseillés sur les dangers probables et apprécient mieux le risque.</p>`
   :`<h4>Problème abordé</h4><p>Résumé tiré du CV. La fiche complète sera publiée depuis l’espace privé.</p><div style="margin-top:14px">${p.d.map(x=>`<span class="tag">${x}</span>`).join('')}</div>`}
   <p style="margin-top:18px"><a class="voir" href="#${p.id}">Voir plus</a></p></div></article>`}).join('')}
 </div>
 <div class="car-nav"><button class="btn ghost" id="prev">Précédent</button><div class="dots" id="dots"><span class="on"></span><span></span><span></span></div><button class="btn" id="next">Suivant</button></div>
</div></section>

<section class="band cream"><div class="wrap">
 <div class="sh"><div><h2>Comment je réfléchis, en général</h2><p>Trois temps, toujours dans cet ordre.</p></div><a class="voir" href="#demarche">La démarche en détail</a></div>
 <div class="steps">
  <div class="step"><div class="n">1</div><h3>Comprendre la douleur</h3><p>D’où vient la friction ? Je m’intéresse à ce que les gens ressentent, pas seulement à ce qu’ils disent. Puis j’identifie les contraintes : budget, souveraineté et bien d’autres.</p></div>
  <div class="step"><div class="n">2</div><h3>Planifier et prioriser</h3><p>Une liste d’objectifs portée par un plan d’action, selon l’existant et les contraintes. Je priorise les activités selon leur importance et leurs dépendances.</p></div>
  <div class="step"><div class="n">3</div><h3>Exécuter</h3><p>Rien n’est jamais comme prévu : je me prépare aux scénarios improbables. Loi de Murphy : ce qui peut arriver arrivera.</p></div>
 </div>
 <figure class="photo-wide" style="margin-inline:0"><img src="assets/conference.webp" alt="Intervention lors d’un événement CAJEF en Tunisie"><div><blockquote>« Ce qui est susceptible d’arriver arrivera. » Alors je prépare les scénarios improbables.</blockquote><figcaption>Prise de parole en tant que responsable programme CA2E–CAJEF, Tunisie, 2025.</figcaption></div></figure>
</div></section>

<section class="band"><div class="wrap">
 <div class="sh"><div><h2>Contenus</h2><p>L’ensemble de mon activité éditoriale.</p></div></div>
 <div class="two">
  <a class="tile" href="#contenus"><div class="im"><img src="assets/medias.webp" alt=""></div><h3>Mes contenus média</h3><p>Vidéos YouTube et formats courts TikTok.</p><span class="voir">Voir</span></a>
  <a class="tile" href="#contenus"><div class="im"><img src="assets/articles.webp" alt=""></div><h3>Mes articles</h3><p>Découvertes, méthodes et retours d’expérience.</p><span class="voir">Voir</span></a>
 </div>
 <h3 style="font-size:22px;margin:56px 0 14px">Derniers publiés</h3>
 <ul class="list">${ART.slice(0,3).map(a=>`<li><a href="#${a.id}"><span class="d">${a.d}</span><div><h4>${esc(a.t)}</h4></div><span class="m">${a.k} · ${a.m}</span></a></li>`).join('')}</ul>${SAMPLE}
</div></section>
${contactBlock()}`};

function contactBlock(){return `<section class="band" style="background:var(--paper)"><div class="wrap">
 <div class="sh"><h2>Mes contacts</h2><a class="btn" href="#contact">Écrire un message</a></div>
 <div class="contact" style="background:#fff">
  <div><b style="font:500 16px var(--sans);display:flex;gap:10px;align-items:center;color:var(--navy)">LinkedIn</b><img class="qr" src="assets/qr.webp" alt="QR code vers le profil LinkedIn" style="margin-top:14px"></div>
  <div><ul><li>${ico.mail}<span>princejeanluc.denteppe@gmail.com</span></li><li>${ico.yt}<a href="https://www.youtube.com/">YouTube : JLN</a></li><li>${ico.tt}<a href="https://www.tiktok.com/">TikTok : JLN</a></li><li>${ico.li}<a href="https://www.linkedin.com/">LinkedIn</a></li></ul></div>
  <div class="ph"><img src="assets/contact.webp" alt="Photo de Prince Jean Luc De Nteppe"></div>
 </div></div></section>`}

S.projets={sheet:'Projets',html:()=>pageHead('<a href="#accueil">Accueil</a> / Projets','Projets réalisés','Les problèmes abordés, le processus de conception et les solutions proposées. Filtrez par domaine.','assets/iso.webp')+`
<section class="band" style="padding-top:24px"><div class="wrap">
 <div class="filters" id="pf"><button class="chip" aria-pressed="true" data-f="">Tous</button>${DOMS.map(d=>`<button class="chip" aria-pressed="false" data-f="${d.n}">${d.n}</button>`).join('')}<span class="grow"></span><select aria-label="Trier" id="sort"><option>Plus récents</option><option>Plus consultés</option></select></div>
 <div class="plist" id="pl">${PROJ.map(p=>`<a class="pitem" href="#${p.id}" data-d="${p.d.join(' ')}"><div class="th"><img src="${p.img}" alt=""></div><div><h3>${esc(p.t)}</h3><p>${esc(p.s)}</p><div>${p.d.map(x=>`<span class="tag">${x}</span>`).join('')}<span class="tag" style="border:0;padding-left:0">${p.y}</span></div></div></a>`).join('')}</div>
 <p class="empty" id="pe">Aucun projet dans ce domaine pour l’instant. <a href="#contenus">Voir les articles</a></p>${SAMPLE}
</div></section>`};

S['projet-posa']={sheet:'Projet · Posa',html:()=>pageHead('<a href="#accueil">Accueil</a> / <a href="#projets">Projets</a> / Posa','Posa','Application (IA) de gestion de risque sur le marché des cryptomonnaies.')+`
<section class="band" style="padding-top:40px"><div class="wrap">
 <div class="facts"><div><small>Cadre</small><b>Projet de fin d’études, ESPRIT</b></div><div><small>Période</small><b>Fév. – août 2025</b></div><div><small>Domaines</small><b>DataScience · Dev · Actuariat</b></div><div><small>Liens</small><b><a href="https://github.com/">Code</a> · <a href="#">Démo</a></b></div></div>
 <div class="shot" style="border:1px solid var(--line2);padding:10px;background:var(--paper);margin-bottom:48px"><img src="assets/posa.webp" alt="Tableau de bord de Posa : indicateurs de marché, graphique de prix, actualités"></div>
 <div class="case"><nav class="toc" aria-label="Sommaire"><a href="#projet-posa" class="on" data-to="pb">Problème</a><a href="#projet-posa" data-to="dm">Démarche</a><a href="#projet-posa" data-to="so">Solution</a><a href="#projet-posa" data-to="rs">Résultat</a><a href="#projet-posa" data-to="ap">Ce que j’ai appris</a></nav>
 <div class="prose">
  <h2 id="pb">Problème abordé</h2><p>La dangerosité extrême du marché des cryptomonnaies comparé aux marchés financiers traditionnels. Les novices entrent sur un marché très volatil sans outil pour lire le risque.</p>
  <h2 id="dm">Démarche</h2><p>Un pipeline de données horaire multi-sources : marché et actualités analysées par NLP. Douze modèles de prévision comparés, jugés sur leur utilité pour la décision et pas seulement sur leur précision.</p>
  <h2 id="so">Solution proposée</h2><p>Une architecture qui récupère, analyse et synthétise ou donne des prévisions sur le comportement du marché, avec une assistance à la décision. Les modèles retenus tournent dans une application web : tableau de bord, simulation de portefeuilles, stress tests et assistant conversationnel.</p>
  <div class="archi"><div class="r"><div class="s">Collecte horaire<br>marchés + actualités</div><div class="a"></div><div class="s">NLP<br>analyse des actualités</div><div class="a"></div><div class="s o">12 modèles<br>comparés</div><div class="a"></div><div class="s k">Assistance<br>à la décision</div></div><small>Schéma simplifié d’après le CV, à remplacer par votre schéma d’architecture.</small></div>
  <h2 id="rs">Résultat</h2><blockquote>La barrière technique à l’entrée se réduit pour les novices du métier.</blockquote><p>Les utilisateurs sont mieux conseillés sur les dangers probables, ce qui leur donne une meilleure appréciation du risque.</p>
  <h2 id="ap">Ce que j’ai appris</h2><p>Section prévue pour le recruteur et le collaborateur : les arbitrages, ce que vous referiez autrement. Texte à fournir.</p>
  <div style="margin-top:28px">${['DataScience','Dev','Actuariat','Python','Prévision','NLP'].map(t=>`<a class="tag o" href="#recherche">${t}</a>`).join('')}</div>
 </div></div>
 <div class="next"><a href="#projets"><small>Retour</small><b>Tous les projets</b></a><a href="#projets"><small>Projet suivant</small><b>KULU</b></a></div>
</div></section>`};

S.modeles={sheet:'Modèles',html:()=>pageHead('<a href="#accueil">Accueil</a> / Modèles','Modèles développés','Pour chaque modèle : à quoi il sert, la problématique d’origine et le type de besoin couvert.','assets/reseau.webp')+`
<section class="band" style="padding-top:32px"><div class="wrap"><div style="overflow-x:auto"><table class="mtab"><thead><tr><th>Modèle</th><th>Utilité</th><th>Type de besoin</th><th>Domaine</th><th>Projet</th></tr></thead><tbody>
 ${MODELS.map(m=>`<tr><td><b>${esc(m.t)}</b></td><td>${esc(m.u)}</td><td>${esc(m.n)}</td><td><span class="tag ${m.real?'o':'ex'}">${m.d}</span></td><td><a href="#projet-posa">${esc(m.p)}</a></td></tr>`).join('')}
 </tbody></table></div>${SAMPLE}</div></section>`};

S.contenus={sheet:'Contenus',html:()=>pageHead('<a href="#accueil">Accueil</a> / Contenus','Contenus','Articles, vidéos et formats courts : découvertes, méthodes, partages de connaissances.','assets/onde.webp')+`
<section class="band" style="padding-top:24px"><div class="wrap">
 <div class="filters" id="cf"><button class="chip" aria-pressed="true" data-f="">Tout</button><button class="chip" aria-pressed="false" data-f="Article">Articles</button><button class="chip" aria-pressed="false" data-f="Vidéo">Médias</button><span class="grow"></span><a class="btn ghost sm" href="#recherche">${'Rechercher'}</a></div>
 <ul class="list" id="cl" style="border-top:0">${ART.map(a=>`<li data-k="${a.k}"><a href="#${a.id}"><span class="d">${a.d}</span><div><h4>${esc(a.t)}</h4><p style="margin:4px 0 0;font-size:17px;color:#3c3a36">${esc(a.x)}</p></div><span class="m">${a.k} · ${a.m}</span></a></li>`).join('')}</ul>${SAMPLE}
 <div class="two" style="margin-top:56px"><div class="panel" style="border-color:var(--navy)"><h3>Recevoir les nouveaux contenus</h3><form class="form" id="nl"><label for="nlm">Adresse e-mail<input id="nlm" type="email" required placeholder="vous@exemple.com"></label><button class="btn" type="submit">S’abonner</button><div class="ok" id="nlok">Merci, l’inscription sera confirmée par e-mail (simulation dans la maquette).</div></form></div>
 <div class="panel"><h3>Suivre ailleurs</h3><ul class="list" style="border:0">${[['YouTube : JLN',ico.yt],['TikTok : JLN',ico.tt],['LinkedIn',ico.li]].map(([l,i])=>`<li><a href="https://www.linkedin.com/" style="grid-template-columns:28px 1fr"><span class="contact" style="border:0;display:block">${i}</span><h4>${l}</h4></a></li>`).join('')}</ul></div></div>
</div></section>`};

S.article={sheet:'Article',html:()=>`<section class="ph1"><div class="wrap"><div><div class="crumb"><a href="#contenus">Contenus</a> / Article · DataScience</div><h1>Pourquoi mon meilleur modèle n’a jamais <span style="color:var(--orchid)">servi</span></h1><p>Une erreur moyenne de 6 %, et pourtant personne ne l’utilisait. Ce que la mise en production m’a appris sur la confiance.</p>
 <div class="meta"><span>08 déc. 2026 · 6 min de lecture</span><a class="tag o" href="#domaine-datascience">DataScience</a><span class="tag">Prévision</span><span class="tag">LightGBM</span></div></div>
 <div class="cov"><img src="assets/trace-decoupage.svg" alt=""></div></div></section>
<section class="band" style="padding-top:48px"><div class="wrap art3">
 <nav class="toc" aria-label="Sommaire"><span class="lab">Sommaire</span>${[['a1','Le modèle n’était pas le problème'],['a2','Ce que j’ai changé'],['a3','En vidéo'],['a4','Les résultats']].map(([id,t],i)=>`<a href="#${id}" data-to="${id}" class="${i?'':'on'}">${t}</a>`).join('')}<div class="share"><span class="lab">Partager</span><a class="voir" href="https://www.linkedin.com/">Sur LinkedIn</a></div></nav>
 <div><details class="tocm-d"><summary class="tocm"><span><span>Sommaire · </span><span class="tocm-t">Le modèle n’était pas le problème</span></span><svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1 L6 6 L11 1" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></summary><nav aria-label="Sommaire de l’article">${[['a1','Le modèle n’était pas le problème'],['a2','Ce que j’ai changé'],['a3','En vidéo'],['a4','Les résultats']].map(([id,t])=>`<a href="#${id}">${t}</a>`).join('')}</nav></details><article class="corps">
  <p class="lead">Il y a deux ans, j’ai livré un modèle de prévision des ventes avec une erreur moyenne de <b>6 %</b> sur le jeu de test. Trois semaines après sa mise en production, l’équipe commerciale avait cessé de l’utiliser.</p>
  <p>Ce texte raconte ce que j’ai compris en cherchant pourquoi : ce n’était pas une question de précision.</p>
  <h2 id="a1">Le modèle n’était pas le problème</h2>
  <p>Sur le papier, tout allait bien : validation croisée <b>dans le temps</b>, variables calendaires, effet des promotions. Mais le tableau de bord affichait un seul chiffre par semaine, calculé par <code>predict()</code>, sans marge d’erreur<sup class="appel"><a href="#n1" id="r1" aria-label="Note 1">1</a></sup>.</p>
  <aside class="mg note-m" aria-hidden="true"><b>1</b>La fonction donne la médiane attendue, pas la plage où la vente a des chances de tomber.</aside>
  <p>Le premier mois où la réalité s’est écartée de 15 %, la confiance s’est effondrée. La méthode est décrite dans la <a href="#">documentation de LightGBM ↗</a>.</p>
  <blockquote>Un modèle qu’on ne comprend pas est un modèle qu’on n’utilise pas.</blockquote>
  <h2 id="a2">Ce que j’ai changé</h2>
  <p>Trois décisions, prises avec les commerciaux et pas pour eux :</p>
  <ol><li>Afficher un <b>intervalle</b> plutôt qu’un chiffre unique.</li><li>Expliquer chaque écart de plus de 10 % en une phrase.</li><li>Mettre à jour la prévision chaque lundi, pas chaque jour.</li></ol>
  <figure class="l"><div class="fig-c"><img src="assets/reseau.webp" alt="Chaîne de prévision : sources de données reliées jusqu’au tableau de bord"></div><figcaption class="cap"><b>Fig. 1</b><span>La chaîne de prévision, de l’extraction des ventes au tableau de bord.</span></figcaption></figure>
  <h3>Le code de l’intervalle</h3>
  <p>L’intervalle vient des quantiles de la régression, calculés avec <code>lightgbm</code> :</p>
  <figure class="l"><div class="codeb"><div class="hdc"><span>intervalle.py</span><span>Python</span><button type="button">Copier</button></div><pre><span class="k">import</span> lightgbm <span class="k">as</span> lgb

bornes = {}
<span class="k">for</span> q <span class="k">in</span> (0.1, 0.5, 0.9):   <span class="c"># bas, médiane, haut</span>
    m = lgb.LGBMRegressor(objective=<span class="s">"quantile"</span>, alpha=q)
    m.fit(X_train, y_train)
    bornes[q] = m.predict(X_test)</pre></div><figcaption class="cap"><b>Code 1</b><span>Un modèle par quantile ; l’intervalle va de la borne 10 % à la borne 90 %.</span></figcaption></figure>
  <div class="formule"><span>MAPE = 100 / n · Σ | (y<sub>t</sub> − ŷ<sub>t</sub>) / y<sub>t</sub> |</span><small>(1)</small></div>
  <aside class="enc attention"><div class="hach"></div><div><span class="lb">Attention</span><p>Un découpage au hasard mélange passé et futur : le score paraît bon, il ne vaut rien en production.</p></div></aside>
  <h2 id="a3">En vidéo</h2>
  <p>J’ai refait la démarche pas à pas, sur un autre jeu de données, dans cet épisode :</p>
  <figure class="l vid"><div class="ecran"><img src="assets/youtube-miniature-tuto.webp" alt=""><button type="button" class="lire" aria-label="Lire la vidéo : Prévoir le risque crypto en Python"><svg viewBox="0 0 26 30" aria-hidden="true"><path d="M3 2 L24 15 L3 28 Z"/></svg></button></div>
   <div class="vcart"><div>${logo('#FCECDE')}</div><div class="gr"><small>Data en pratique · Épisode 04</small>Prévoir le risque crypto en Python</div><div><small>Durée</small>[durée]</div><a class="yt" href="https://www.youtube.com/">Sur YouTube ↗</a></div>
   <figcaption class="cap"><b>Vidéo</b><span>Elle se charge depuis YouTube au moment où vous cliquez.</span></figcaption></figure>
  <p>Et la version courte, en format vertical :</p>
  <figure class="l vtk"><div class="ecran"><img src="assets/portrait.webp" alt=""><button type="button" class="lire" aria-label="Lire la vidéo TikTok : l’intervalle en 60 secondes"><svg viewBox="0 0 26 30" aria-hidden="true"><path d="M3 2 L24 15 L3 28 Z"/></svg></button></div>
   <div class="vcart v"><div>${logo('#FCECDE')}</div><div><small>Vidéo TikTok · JLN</small>L’intervalle de prévision en 60 secondes</div><div><small>Durée</small>[durée]</div><a href="https://www.tiktok.com/">Sur TikTok ↗</a></div>
   <figcaption class="cap"><b>Vidéo</b><span>Format vertical : le lecteur garde la largeur d’un téléphone.</span></figcaption></figure>
  <h2 id="a4">Les résultats, six mois après</h2>
  <div class="chiffres"><div><b>× 4,7</b><span class="dim"></span><span>utilisateurs actifs par semaine.</span></div><div><b>+1 pt</b><span class="dim"></span><span>d’erreur moyenne, acceptée.</span></div></div>
  <figure class="l"><div class="tart"><table><thead><tr><th scope="col" style="width:52%">Indicateur</th><th scope="col" class="n">Avant</th><th scope="col" class="n hl">Après</th></tr></thead><tbody>
   <tr><th scope="row">Utilisateurs actifs par semaine</th><td class="n">3</td><td class="n hl">14</td></tr><tr><th scope="row">Écart moyen (MAPE)</th><td class="n">6 %</td><td class="n hl">7 %</td></tr><tr><th scope="row">Demandes d’explication</th><td class="n">22</td><td class="n hl">4</td></tr></tbody></table></div><figcaption class="cap"><b>Tableau 1</b><span>Chiffres d’exemple.</span></figcaption></figure>
  <figure class="exergue"><div class="hach"></div><div><blockquote>Le modèle est un peu moins précis, et <em>beaucoup</em> plus utilisé.</blockquote><div class="dim" style="width:180px"></div></div></figure>
  <aside class="enc retenir"><span class="lb">À retenir</span><p>Avant d’optimiser l’erreur, demander qui lit le chiffre et ce qu’il en fait.</p></aside>
  <div class="fichier"><svg viewBox="0 0 28 34" aria-hidden="true"><path d="M1 1 H19 L27 9 V33 H1 Z M19 1 V9 H27" fill="none" stroke="#0B1F3A" stroke-width="1.5"/><path d="M7 17 H21 M7 22 H21 M7 27 H15" stroke="#CC79CD" stroke-width="1.5"/></svg><div><b>Guide de lecture de l’intervalle</b><small>PDF · [poids]</small></div><a class="btn sm" href="#">Télécharger</a></div>
  <a class="renvoi" href="#projet-posa"><div class="im"><img src="assets/posa.webp" alt=""></div><div><small>Projet lié</small><b>Posa</b><span>Lire le marché crypto avant de le prévoir.</span><i>Voir le projet →</i></div></a>
  <div class="sep"><div class="dim"></div></div>
  <section class="notes" aria-label="Notes"><span>Notes</span><ol><li id="n1">La fonction donne la médiane attendue, pas la plage où la vente a des chances de tomber. <a href="#r1" aria-label="Retour au texte">↩</a></li></ol></section>
 </article>
 <div style="max-width:948px">
 <section class="suite"><div><small>La suite</small><h3>Le projet complet, avec le tableau de bord</h3><p>Problème, démarche, solution et résultat, en détail.</p></div><a class="btn" href="#projet-posa">Voir le projet Posa</a></section>
 <section class="lire"><h2>À lire ensuite</h2><div>${ART.slice(1,3).map(a=>`<a href="#article"><b>${esc(a.t)}</b><small>${a.k} · ${a.m}</small></a>`).join('')}</div></section>
 <div class="react" id="re">${[['Utile',24],['À creuser',7],['Je ne suis pas d’accord',2]].map(([l,n])=>`<button aria-pressed="false" data-n="${n}">${l} · <span>${n}</span></button>`).join('')}</div>
 <section class="cmt"><h3 style="font-size:24px;margin-bottom:8px">Votre point de vue</h3>
  <div id="cms"><div class="c"><b>Awa K.</b><small>il y a 2 jours</small><p>Très juste sur la décision d’abord. Comment gérez-vous les cas où le décideur ne sait pas lui-même ?</p></div></div>
  <form class="form" id="cmf" style="margin-top:20px"><div class="row2"><label for="cn">Nom<input id="cn" required></label><label for="ce">E-mail (non publié)<input id="ce" type="email" required></label></div><label for="ct">Commentaire<textarea id="ct" required></textarea></label><button class="btn" type="submit" style="justify-self:start">Publier</button><p class="note">Les commentaires sont relus avant publication.</p></form></section>
 <p class="note" style="margin-top:32px">Article d’exemple : textes et chiffres à remplacer. Chaque élément est décrit dans la planche « Éléments d’article ».</p>
 </div></div>
</div></section>`};

S.demarche={sheet:'Démarche',html:()=>pageHead('<a href="#accueil">Accueil</a> / Démarche','Comment je réfléchis','Une méthode en trois temps, appliquée à chaque projet, du besoin flou au système qui tourne.','assets/constellation.webp')+`
<section class="band cream"><div class="wrap"><div class="steps">
 <div class="step"><div class="n">1</div><h3>Comprendre la douleur</h3><p>D’où vient la friction ? À ce stade je ne m’intéresse pas seulement à ce que les gens disent mais à ce qu’ils ressentent, ce qui évite de concevoir une solution qui ne leur est pas adaptée. Ensuite j’identifie les contraintes : budgétaires, souverainistes et bien d’autres. Cela réduit le champ des possibles et cadre les activités à suivre.</p></div>
 <div class="step"><div class="n">2</div><h3>Planifier et prioriser</h3><p>J’élabore une liste d’objectifs supportée par un plan d’action en fonction de l’existant et des contraintes. Le but n’est pas de tout avoir d’un coup, ce qui coûte du temps et est dangereux en cas de changement de cap : je priorise les activités selon leur importance et leurs dépendances.</p></div>
 <div class="step"><div class="n">3</div><h3>Exécuter</h3><p>L’exécution proprement dite. Ici rien n’est toujours comme on le veut, alors je me prépare à des scénarios improbables. Comme le dit la loi de Murphy, ce qui est susceptible d’arriver arrivera.</p></div>
</div></div></section>
<section class="band"><div class="wrap"><div class="sh"><h2>La démarche appliquée</h2></div>
 <div class="tw" style="border:0"><table class="mtab"><thead><tr><th>Étape</th><th>Dans Posa</th><th>Livrable</th></tr></thead><tbody>
 <tr><td><b>Comprendre</b></td><td>Les novices ont peur de perdre, pas besoin de plus de graphiques.</td><td>Carte des douleurs, contraintes</td></tr>
 <tr><td><b>Prioriser</b></td><td>Lire le marché avant de le prévoir.</td><td>Backlog priorisé</td></tr>
 <tr><td><b>Exécuter</b></td><td>Prévoir la panne des API de données dès le départ.</td><td>Application et scénarios de repli</td></tr></tbody></table></div>
 <p style="margin-top:28px"><a class="btn" href="#projet-posa">Voir l’étude de cas Posa</a></p></div></section>`};

S.apropos={sheet:'À propos',html:()=>pageHead('<a href="#accueil">Accueil</a> / À propos','Ma synthèse','Ingénieur en data science et actuaire. Je pars du but, je cherche plus simple et je partage le chemin.')+`
<section class="band" style="padding-top:48px"><div class="wrap about">
 <div><img src="assets/conference.webp" alt="Intervention lors d’un événement du CAJEF" style="border:1px solid var(--line2)">
  <div class="cvbox"><h3>Mon CV</h3>
   <div class="cvrow"><div><b>CV général</b><small>PDF · mis à jour depuis l’espace privé</small></div><a class="btn sm" href="#apropos">Télécharger</a></div>
   <div class="cvrow"><div><b>Vous recrutez pour une offre précise ?</b><small>Je vous envoie un CV adapté à votre poste, par lien privé.</small></div><a class="btn ghost sm" href="#contact">Le demander</a></div>
   <p class="note" style="margin:10px 0 0">Tant qu’aucun CV général n’est déposé, seule la seconde ligne s’affiche.</p></div></div>
 <div><h2 style="font-size:30px;margin-bottom:16px">Parcours</h2><ol class="tl">${CVX.map(x=>`<li><small>${x[0]}</small><b>${x[1]}</b>${x[2]}</li>`).join('')}</ol>
 <h2 style="font-size:30px;margin:36px 0 12px">Formation</h2><ol class="tl">${EDU.map(x=>`<li><small>${x[0]}</small><b>${x[1]}</b>${x[2]}</li>`).join('')}</ol></div>
</div></section>
<section class="band" style="background:var(--paper)"><div class="wrap"><div class="sh"><h2>Compétences</h2></div>
 <div class="tw" style="border:0;background:none"><table class="mtab"><tbody>${SKL.map(r=>`<tr><td style="width:30%"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div></div></section>
<section class="band"><div class="wrap"><div class="sh"><h2>Comment je travaille avec une équipe</h2></div>
 <div class="soft"><div><h4>Écoute du ressenti</h4><p>Je cherche ce que les gens vivent, pas seulement ce qu’ils demandent.</p></div><div><h4>Priorisation</h4><p>Pas tout d’un coup : importance et dépendances d’abord.</p></div><div><h4>Engagement</h4><p>Lauréat du Hackathon Hedera Tunisia 2024 (Digiland), responsable programme CA2E–CAJEF en 2025.</p></div></div></div></section>`};

const CVX=[['Juin 2026 – aujourd’hui','Stage professionnel, Orange Cameroun','Sales Datalab, Direction de la Distribution, Douala. Reporting de direction, pilotage du revenu, gap analysis, segmentation ML, outil KULU.'],['Fév. – août 2025','Projet de fin d’études, ESPRIT Tech','Prévision et gestion du risque sur le marché des cryptomonnaies (Posa), Tunis.'],['Juil. – sept. 2024','Stage en data science, CAMPASS PLC','Système d’information des douanes camerounaises, Douala. Détection d’anomalies sur 300 000 documents.']];
const EDU=[['2025','Diplôme d’ingénieur, ESPRIT','Génie informatique, option data science. Double diplomation avec le master ci-dessous.'],['2025','Master Actuariat, Le Mans','Data science pour l’actuariat, Institut du Risque et de l’Assurance.'],['2022','Licence en mathématiques','Faculté des sciences de Gabès.']];
const SKL=[['Analyse commerciale','Pilotage du CA, KPI de distribution, gap analysis, analyse par cohorte, reporting de direction'],['Outils BI','Power BI (DAX), Excel, PowerPoint, Dataiku, Starburst'],['Langages et données','Python, SQL / Spark SQL, R, Oracle, MySQL'],['Data science','Machine learning (segmentation, prévision), statistiques, NLP'],['Langues','Français courant (C1), anglais intermédiaire (B1)']];

/* page qu'ouvre un recruteur via le lien privé */
S['cv-offre']={sheet:'CV pour une offre',html:()=>`<section class="ph1"><div class="wrap" style="grid-template-columns:minmax(0,1fr) auto"><div><div class="crumb">Lien privé · non référencé · valable jusqu’au 31 janv. 2027</div><h1>CV préparé pour Orange Cameroun</h1><p>Data Scientist, Revenue &amp; Sales Analytics</p></div><div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="#cv-offre">Télécharger le PDF</a><a class="btn ghost" href="#contact">Me contacter</a></div></div></section>
<section class="band" style="padding-top:40px;background:var(--paper)"><div class="wrap cvpage">
 <figure class="cvdoc"><img src="assets/cv-offre.webp" alt="Aperçu du CV personnalisé, page 1"></figure>
 <aside><div class="panel" style="border-color:var(--navy)"><h3>En 20 secondes</h3><p style="margin:0">Au Sales Datalab d’Orange Cameroun, j’utilise l’analyse de données, le reporting et le machine learning pour répondre à des questions métier concrètes : où le revenu se perd, quels points de vente sous-performent.</p></div>
 <div class="panel"><h3>Projets liés à cette offre</h3>${PROJ.filter(p=>p.t!=='Blocages du système douanier').map(p=>`<p style="margin:0 0 10px"><a href="#${p.id}" style="font:500 16px var(--sans);color:var(--navy)">${esc(p.t)}</a><br><span style="font-size:16px">${esc(p.s)}</span></p>`).join('')}</div>
 <div class="panel"><h3>Voir aussi</h3><a class="voir" href="#demarche">Comment je réfléchis</a><br><a class="voir" href="#accueil">Le site complet</a></div></aside>
</div></section>`};

S['domaine-datascience']={sheet:'Domaine · DataScience',html:()=>pageHead('<a href="#accueil">Accueil</a> / Domaines / DataScience','DataScience','Le centre de mon activité : modéliser, prévoir et rendre lisible.')+`
<section class="band" style="padding-top:40px"><div class="wrap">
 <div class="filters">${DOMS.map((d,i)=>`<a class="chip" style="display:inline-grid;place-items:center;text-decoration:none" aria-pressed="${i?'false':'true'}" href="#domaine-datascience">${d.n}</a>`).join('')}</div>
 <div class="two" style="margin-top:32px"><div><h3 style="font-size:24px;margin-bottom:14px">Projets</h3><div class="plist" style="grid-template-columns:1fr">${PROJ.filter(p=>p.d.includes('DataScience')).map(p=>`<a class="pitem" style="border-right:0" href="#${p.id}"><div class="th"><img src="${p.img}" alt=""></div><div><h3>${esc(p.t)}</h3><p>${esc(p.s)}</p></div></a>`).join('')}</div></div>
 <div><h3 style="font-size:24px;margin-bottom:14px">Articles et modèles</h3><ul class="list">${ART.filter(a=>a.tg==='DataScience').map(a=>`<li><a href="#${a.id}" style="grid-template-columns:minmax(0,1fr) auto"><h4>${esc(a.t)}</h4><span class="m">${a.k}</span></a></li>`).join('')}${MODELS.filter(m=>m.d==='DataScience').map(m=>`<li><a href="#modeles" style="grid-template-columns:minmax(0,1fr) auto"><h4>${esc(m.t)}</h4><span class="m">Modèle</span></a></li>`).join('')}</ul></div></div>${SAMPLE}
</div></section>`};

S.contact={sheet:'Contact',html:()=>pageHead('<a href="#accueil">Accueil</a> / Contact','Parlons de votre problème','Recrutement, collaboration ou simple question : je réponds sous 48 heures ouvrées.')+`
<section class="band" style="padding-top:40px"><div class="wrap about">
 <form class="form" id="cf2"><label for="k">Vous êtes<select id="k"><option>Recruteur</option><option>Futur collaborateur</option><option>Lecteur / follower</option><option>Autre</option></select></label>
  <div class="row2"><label for="n2">Nom<input id="n2" required></label><label for="e2">E-mail<input id="e2" type="email" required></label></div>
  <label for="o2">Objet<input id="o2" required></label><label for="m2">Message<textarea id="m2" required></textarea></label>
  <button class="btn" type="submit" style="justify-self:start">Envoyer le message</button>
  <div class="ok" id="ok2"><b style="font-family:var(--sans)">Message prêt.</b> Dans la maquette rien n’est envoyé ; sur le site réel il arrivera dans votre boîte.</div></form>
 <div class="contact" style="grid-template-columns:1fr"><div><ul><li>${ico.mail}<span>princejeanluc.denteppe@gmail.com</span></li><li>${ico.yt}<a href="https://www.youtube.com/">YouTube : JLN</a></li><li>${ico.tt}<a href="https://www.tiktok.com/">TikTok : JLN</a></li></ul></div><div style="display:flex;gap:20px;align-items:center"><img class="qr" src="assets/qr.webp" alt="QR code LinkedIn" style="width:120px"><span>Scannez pour me retrouver sur LinkedIn.</span></div></div>
</div></section>`};

S.recherche={sheet:'Recherche',html:()=>pageHead('','Rechercher','Articles, projets, modèles et connaissances.')+`
<section class="band" style="padding-top:32px"><div class="wrap" style="max-width:900px">
 <form class="sbox" id="sf" role="search"><input id="sq" value="risque" aria-label="Rechercher"><button type="submit">Rechercher</button></form>
 <div class="filters" style="border:0;padding:16px 0 0">${['DataScience','Actuariat','DevOps','UX'].map(t=>`<button class="chip" data-q="${t}" aria-pressed="false">${t}</button>`).join('')}</div>
 <p class="note" id="sc" style="margin-top:20px"></p><ul class="res" id="sr"></ul>
</div></section>`};

S.introuvable={sheet:'Erreur 404',html:()=>`<section class="hero"><div class="wrap nf" style="display:block"><h1>404</h1><h2 style="font-size:36px;margin:12px 0 16px">Cette planche n’existe pas.</h2><p style="font-size:20px;max-width:30em">Le lien est peut-être ancien. Repartez d’un endroit connu.</p><div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px"><a class="btn" href="#accueil">Accueil</a><a class="btn ghost" href="#recherche">Rechercher</a></div></div></section>`};

/* ---------- administration ---------- */
const AN=[['admin-tableau','Tableau de bord'],['admin-pages','Pages'],['admin-nouvelle','Nouvelle page'],['admin-cv','CV'],['admin-taxonomie','Types et tags'],['admin-commentaires','Commentaires']];
const adm=(cur,title,sub,act,body)=>`<div class="adm"><aside class="side"><a class="brand" href="#admin-tableau" style="padding:0;border:0">${logo('#FCECDE')}<span>Espace privé<small>Prince Jean Luc De Nteppe</small></span></a>${AN.map(([h,l])=>`<a href="#${h}" class="${h===cur?'on':''}">${l}</a>`).join('')}<span class="sp"></span><a href="#accueil">Voir le site</a><a href="#admin-connexion">Se déconnecter</a></aside>
<main class="main"><div class="top"><div><h1>${title}</h1><p>${sub}</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${act||''}</div></div>${body}</main></div>`;

const PAGES=[['Posa','Projet','Publié','DataScience, Dev',1840,'12 nov.'],['Un modèle exact peut être inutile','Article','Publié','DataScience',1212,'12 nov.'],['Lire un risque : volatilité, drawdown, VaR','Article','Publié','Actuariat',964,'28 oct.'],['Docker pour data scientists','Article','Publié','DevOps',702,'03 oct.'],['KULU','Projet','Brouillon','Dev, DevOps',0,'—'],['Segmentation des points de vente','Modèle','En relecture','DataScience',0,'—']];

S['admin-connexion']={sheet:'Admin · Connexion',admin:1,html:()=>`<div class="login"><div class="l"><img src="assets/constellation.webp" alt=""></div><div class="r"><form class="form" id="lf"><a class="brand" href="#accueil">${logo()}<span>Espace privé<small>Prince Jean Luc De Nteppe</small></span></a><h1 style="font-size:32px;margin:12px 0 4px">Connexion</h1><label for="lu">E-mail<input id="lu" type="email" value="princejeanluc.denteppe@gmail.com"></label><label for="lp">Mot de passe<input id="lp" type="password" value="motdepasse"></label><button class="btn" type="submit">Se connecter</button><p class="note">Accès réservé au propriétaire. Double authentification recommandée.</p></form></div></div>`};

S['admin-tableau']={sheet:'Admin · Tableau de bord',admin:1,html:()=>adm('admin-tableau','Tableau de bord','30 derniers jours · données fictives','<select class="chip" aria-label="Période"><option>30 jours</option><option>7 jours</option><option>12 mois</option></select><a class="btn sm" href="#admin-nouvelle">Nouvelle page</a>',`
<div class="kpis"><div><small>Visiteurs</small><b>3 482</b><em>+18 % vs mois précédent</em></div><div><small>Pages vues</small><b>9 107</b><em>+11 %</em></div><div><small>Lecture moyenne</small><b>2 min 41</b><em class="dn">−6 %</em></div><div><small>Messages reçus</small><b>14</b><em>+5</em></div></div>
<div class="g2"><div class="panel"><h3>Visiteurs par jour</h3><div class="fig" id="ch"><svg id="chs"></svg></div></div>
<div class="panel"><h3>Intérêt par domaine</h3><div class="hb">${[['DataScience',3120],['Actuariat',1410],['Dev',1180],['DevOps',890],['UX',540],['Graphisme',310]].map(([n,v],i,a)=>`<div class="r"><span>${n}</span><div class="t"><i style="width:${v/a[0][1]*100}%"></i></div><span class="v">${v.toLocaleString('fr-FR')}</span></div>`).join('')}</div></div></div>
<div class="g2"><div class="tw"><table class="tbl"><thead><tr><th>Page la plus vue</th><th>Type</th><th class="n">Vues</th><th class="n">Lecture</th></tr></thead><tbody>${PAGES.filter(p=>p[4]).map(p=>`<tr><td><a href="#admin-editeur">${p[0]}</a></td><td>${p[1]}</td><td class="n">${p[4].toLocaleString('fr-FR')}</td><td class="n">${(2+p[4]%3)} min</td></tr>`).join('')}</tbody></table></div>
<div class="panel"><h3>Provenance</h3><div class="hb">${[['LinkedIn',41],['Recherche',27],['Direct',18],['YouTube',9],['TikTok',5]].map(([n,v])=>`<div class="r"><span>${n}</span><div class="t"><i style="width:${v/41*100}%"></i></div><span class="v">${v} %</span></div>`).join('')}</div></div></div>`)};

S['admin-pages']={sheet:'Admin · Pages',admin:1,html:()=>adm('admin-pages','Pages','6 pages · 4 publiées','<a class="btn sm" href="#admin-nouvelle">Nouvelle page</a>',`
<div class="filters" style="border:0;padding-top:0">${['Toutes','Projet','Article','Modèle','Média'].map((t,i)=>`<button class="chip" aria-pressed="${i?'false':'true'}">${t}</button>`).join('')}<span class="grow"></span><input class="chip" style="min-width:200px;font-weight:400" placeholder="Filtrer par titre" aria-label="Filtrer"></div>
<div class="tw"><table class="tbl"><thead><tr><th>Titre</th><th>Type</th><th>Statut</th><th>Tags</th><th class="n">Vues</th><th>Modifiée</th><th></th></tr></thead><tbody>${PAGES.map(p=>`<tr><td><a href="#admin-editeur">${p[0]}</a></td><td>${p[1]}</td><td><span class="st ${p[2]==='Publié'?'p':p[2]==='Brouillon'?'b':'w'}">${p[2]}</span></td><td>${p[3]}</td><td class="n">${p[4]?p[4].toLocaleString('fr-FR'):'—'}</td><td>${p[5]}</td><td><a href="#admin-editeur">Modifier</a></td></tr>`).join('')}</tbody></table></div>`)};

S['admin-nouvelle']={sheet:'Admin · Nouvelle page',admin:1,html:()=>adm('admin-nouvelle','Nouvelle page','Choisissez d’abord ce que vous publiez : l’éditeur s’ouvre sur le bon gabarit.','',`
<div class="choix">${[
 ['Article','Un texte libre : idée, méthode, retour d’expérience. Images, vidéo, code, tableaux, encadrés.','Titre · chapô · corps libre','assets/articles.webp','admin-editeur'],
 ['Projet','Une étude de cas guidée, avec la même structure pour tous les projets.','Problème · démarche · solution · résultat · ce que j’ai appris','assets/iso.webp','admin-editeur'],
 ['Modèle','Une fiche courte dans le catalogue des modèles, reliée à un projet.','Utilité · type de besoin · projet lié','assets/reseau.webp','admin-editeur']
].map(([t,x,b,img,h])=>`<a class="ch" href="#${h}"><div class="im"><img src="${img}" alt=""></div><div><h3>${t}</h3><p>${x}</p><small>${b}</small></div><span class="voir">Commencer</span></a>`).join('')}</div>
<p class="note" style="margin-top:16px">Une vidéo YouTube ou TikTok seule : choisir Article, puis le format « Vidéo » dans le panneau de droite.</p>`)};

const INS=[['Image','Colonne, large ou pleine page, avec légende'],['Paire d’images','Deux images côte à côte'],['Vidéo','Coller un lien YouTube ou TikTok'],['Code','Avec langue et nom de fichier'],['Tableau','Lignes et colonnes, chiffres alignés'],['Citation','Courte, avec source ou mise en avant'],['Encadré','À retenir ou Attention'],['Chiffre clé','Un grand chiffre et sa phrase'],['Formule','En LaTeX, sur sa ligne, numérotée'],['Fichier','Un PDF à télécharger'],['Renvoi','Vers un projet ou un modèle du site'],['Séparateur','Une courte ligne de cote']];
S['admin-editeur']={sheet:'Admin · Éditeur',admin:1,html:()=>adm('admin-nouvelle','Nouvel article','Brouillon enregistré automatiquement à 11 h 42','<a class="btn ghost sm" href="#article">Voir la page</a><button class="btn sm" id="pub">Publier</button>',`
<div class="auto" id="auto"><h3>Publié. Le site s’est mis à jour tout seul :</h3><ul><li>La page <a href="#article">/contenus/meilleur-modele</a> existe, avec le gabarit Article.</li><li>Il apparaît dans les <a href="#contenus">contenus</a>, sur l’<a href="#accueil">accueil</a> et sur la <a href="#domaine-datascience">page DataScience</a>.</li><li>LinkedIn montre sa couverture quand on partage le lien.</li><li>La <a href="#recherche">recherche</a> l’inclut.</li></ul></div>
<div class="ed">
<div class="wys">
 <div class="tb" role="toolbar" aria-label="Mise en forme">
  <select aria-label="Style du paragraphe"><option>Paragraphe</option><option>Intertitre H2</option><option>Intertitre H3</option></select>
  <span class="g"><button type="button" aria-label="Gras" aria-pressed="false"><b>G</b></button><button type="button" aria-label="Italique"><i>I</i></button><button type="button" aria-label="Lien">Lien</button><button type="button" aria-label="Code dans la ligne">Code</button><button type="button" aria-label="Note">Note</button></span>
  <span class="g"><button type="button" aria-label="Liste à puces">• Liste</button><button type="button" aria-label="Liste numérotée">1. Liste</button><button type="button" aria-label="Citation">Citation</button></span>
    <button type="button" class="plus" id="insb" aria-expanded="true" aria-controls="ins">+ Insérer</button>
 </div>
 <div class="feuille">
  <label class="t-in" for="et"><span class="vh">Titre</span><textarea id="et" rows="3">Pourquoi mon meilleur modèle n’a jamais servi</textarea></label>
  <label class="c-in" for="ech"><span>Chapô</span><textarea id="ech" rows="3">Une erreur moyenne de 6 %, et pourtant personne ne l’utilisait. Ce que la mise en production m’a appris sur la confiance.</textarea></label>
  <div class="corps" contenteditable="true" aria-label="Corps de l’article" spellcheck="true">
   <p>Il y a deux ans, j’ai livré un modèle de prévision des ventes avec une erreur moyenne de <b>6 %</b>. Trois semaines après sa mise en production, l’équipe commerciale avait cessé de l’utiliser.</p>
   <h2>Ce que j’ai changé</h2>
   <ol><li>Afficher un <b>intervalle</b> plutôt qu’un chiffre unique.</li><li>Expliquer chaque écart de plus de 10 % en une phrase.</li></ol>
   <figure class="l sel" contenteditable="false"><div class="opts" role="toolbar" aria-label="Réglages de l’image"><span>Taille</span><button type="button">Colonne</button><button type="button" aria-pressed="true">Large</button><button type="button">Pleine page</button><span class="s"></span><button type="button">Remplacer</button><button type="button">Supprimer</button></div>
    <div class="fig-c"><img src="assets/reseau.webp" alt="Chaîne de prévision"></div>
    <div class="cap-ed"><b>Fig. 1</b><input aria-label="Légende" value="La chaîne de prévision, de l’extraction des ventes au tableau de bord."></div>
    <div class="alt-ed"><label>Texte alternatif (obligatoire)<input value="Chaîne de prévision : sources de données reliées jusqu’au tableau de bord"></label></div></figure>
   <figure class="l" contenteditable="false"><div class="codeb"><div class="hdc"><span>intervalle.py</span><span><select aria-label="Langue du code"><option>Python</option><option>R</option><option>SQL</option><option>JavaScript</option><option>Bash</option></select></span><button type="button">Copier</button></div><pre contenteditable="true"><span class="k">for</span> q <span class="k">in</span> (0.1, 0.5, 0.9):
    m = lgb.LGBMRegressor(objective=<span class="s">"quantile"</span>, alpha=q)</pre></div></figure>
   <div class="vide"><span class="plus-l" aria-hidden="true">+</span><span>Tapez du texte, « ## » pour un intertitre, ou ouvrez « Insérer »</span></div>
   <div class="ins" id="ins" role="menu" aria-label="Insérer un bloc">${INS.map(([t,x])=>`<button type="button" role="menuitem"><b>${t}</b><small>${x}</small></button>`).join('')}</div>
  </div>
 </div>
 <p class="note" style="padding:12px 20px;margin:0;border-top:1px solid var(--line)">382 mots · 6 min de lecture · enregistré automatiquement. Pour un projet, la même feuille affiche les cinq intertitres du gabarit, déjà en place.</p>
</div>
<aside style="display:grid;gap:20px">
 <div class="panel"><h3>Publication</h3><p class="note" style="margin:0 0 10px">Statut : Brouillon</p><div class="form" style="gap:10px"><label for="edt">Date de publication<input id="edt" type="date" value="2026-12-08"></label></div><label class="note" style="display:flex;gap:8px;align-items:center;min-height:44px;margin-top:6px"><input type="checkbox" checked> Autoriser les commentaires</label></div>
 <div class="panel"><h3>Classement</h3><div class="form" style="gap:10px"><label for="ef">Format<select id="ef"><option>Article</option><option>Vidéo YouTube</option><option>Vidéo TikTok</option></select></label>
  <label>Tags<div class="tags-in" id="tg"><span class="tag o">DataScience ×</span><span class="tag">Prévision ×</span><input id="tgi" placeholder="Ajouter un tag puis Entrée" aria-label="Ajouter un tag"></div></label><p class="note" style="margin:0">Un des six domaines, en orchidée, comme tag principal.</p>
  <label for="es">Adresse<input id="es" value="/contenus/meilleur-modele"></label></div></div>
 <div class="panel"><h3>Couverture</h3><div style="border:1px dashed var(--line2);padding:16px;text-align:center"><img src="assets/trace-decoupage.svg" alt="" style="max-height:110px;margin:0 auto 10px"><label class="btn ghost sm" style="cursor:pointer">Remplacer<input type="file" hidden></label></div><p class="note" style="margin:10px 0 0">Affichée dans l’en-tête et sur LinkedIn quand on partage la page.</p></div>
 <div class="panel"><h3>Référencement</h3><div class="form" style="gap:10px"><label for="sd">Description<textarea id="sd" style="min-height:80px" placeholder="Si vide : le chapô."></textarea></label></div></div>
</aside></div>`)};

S['admin-cv']={sheet:'Admin · CV',admin:1,html:()=>adm('admin-cv','CV','Un CV général public, et autant de CV par offre que nécessaire','<button class="btn sm" id="cvadd">Déposer un CV pour une offre</button>',`
<div class="g2"><div class="panel"><h3>CV général</h3><div class="drop"><b>Aucun CV général pour l’instant</b><span>Déposez un PDF : il remplacera automatiquement le bouton « Télécharger » de la page À propos.</span><label class="btn ghost sm" style="cursor:pointer">Choisir un PDF<input type="file" accept="application/pdf" hidden></label></div></div>
<div class="panel"><h3>Comment ça marche</h3><ol style="margin:0;padding-left:20px;font:15px/1.5 var(--sans)"><li>Vous déposez le PDF adapté à l’offre.</li><li>Le site crée une page privée, non référencée, avec une adresse difficile à deviner.</li><li>Vous envoyez ce lien au recruteur.</li><li>Vous voyez s’il a été ouvert, et le lien expire à la date choisie.</li></ol></div></div>
<form class="panel form" id="cvform" style="max-width:none;margin-bottom:20px;display:none"><h3>Nouveau CV pour une offre</h3><div class="row2"><label for="cve">Entreprise<input id="cve" value="MTN Cameroon"></label><label for="cvp">Intitulé du poste<input id="cvp" value="Data Analyst"></label></div><div class="row2"><label for="cvx">Expire le<input id="cvx" type="date" value="2027-02-28"></label><label for="cvf">Fichier PDF<input id="cvf" type="file" accept="application/pdf"></label></div><button class="btn" type="submit" style="justify-self:start">Créer le lien privé</button></form>
<div class="tw"><table class="tbl" id="cvt"><thead><tr><th>Entreprise</th><th>Poste</th><th>Lien privé</th><th class="n">Ouvertures</th><th>Expire</th><th>Statut</th></tr></thead><tbody>
<tr><td><a href="#cv-offre">Orange Cameroun</a></td><td>Data Scientist, Revenue &amp; Sales Analytics</td><td><code>/cv/orange-k7q2m9</code></td><td class="n">3</td><td>31 janv. 2027</td><td><span class="st p">Actif</span></td></tr>
</tbody></table></div><p class="note">Le CV Orange est celui que vous m’avez envoyé ; le nombre d’ouvertures est fictif.</p>`)};

S['admin-taxonomie']={sheet:'Admin · Types et tags',admin:1,html:()=>adm('admin-taxonomie','Types de pages et tags','Structure du contenu','<button class="btn sm">Nouveau type</button>',`
<div class="tax"><div class="tw"><table class="tbl"><thead><tr><th>Type de page</th><th>Blocs du gabarit</th><th class="n">Pages</th></tr></thead><tbody>${[['Projet','Problème, Démarche, Solution, Résultat, Appris',2],['Article','Chapô, Corps, Sources',3],['Modèle','Utilité, Problématique, Type de besoin, Métriques',1],['Média','Lien vidéo, Résumé',0],['Page simple','Corps libre',4]].map(r=>`<tr><td><a href="#admin-taxonomie">${r[0]}</a></td><td>${r[1]}</td><td class="n">${r[2]}</td></tr>`).join('')}</tbody></table></div>
<div class="panel"><h3>Tags</h3><form class="sbox" style="margin-bottom:14px" onsubmit="return false"><input placeholder="Nouveau tag" aria-label="Nouveau tag" style="min-height:46px;font-size:16px"><button>Ajouter</button></form>${[['DataScience',9],['Dev',4],['DevOps',3],['Actuariat',4],['UX',2],['Graphisme',2],['Python',6],['NLP',2],['Séries temporelles',3]].map(([t,n])=>`<span class="tag ${n>3?'o':''}">${t} · ${n}</span>`).join('')}<p class="note">Les six domaines sont des tags « principaux » : ils alimentent la constellation de l’accueil.</p></div></div>`)};

S['admin-commentaires']={sheet:'Admin · Commentaires',admin:1,html:()=>adm('admin-commentaires','Commentaires','3 en attente de relecture','',`
<div class="panel">${[['Awa K.','Un modèle exact peut être inutile','Très juste sur la décision d’abord. Comment gérez-vous les cas où le décideur ne sait pas lui-même ?','Publié'],['Marc D.','Lire un risque','Pourriez-vous ajouter un exemple chiffré de VaR historique ?','En attente'],['Inès T.','Docker pour data scientists','Merci, enfin une explication sans jargon.','En attente']].map(c=>`<div class="cm"><div><b style="color:var(--navy)">${c[0]}</b> <small>sur « ${c[1]} »</small><p>${c[2]}</p></div><div class="acts">${c[3]==='Publié'?'<span class="st p">Publié</span>':'<button class="btn sm">Approuver</button><button class="btn ghost sm">Répondre</button><button class="btn ghost sm">Rejeter</button>'}</div></div>`).join('')}<p class="note">Noms et commentaires fictifs.</p></div>`)};

/* ---------- user flows ---------- */
const FLOWS=[
 {av:'R',nm:'Recruteur',g:'Comprendre le profil en moins de 3 minutes, juger le niveau, prendre contact.',st:[['accueil','Accueil','Lit l’accroche, voit les domaines'],['apropos','Ma synthèse','Domaines, niveau, CV'],['projets','Projets','Filtre par domaine'],['projet-posa','Étude de cas','Problème, solution, résultat'],['demarche','Démarche','Soft skills, façon de penser'],['contact','Contact','Formulaire « Recruteur »','end']],alt:'Raccourci : depuis l’accueil, « Ma synthèse en 2 minutes » puis « Télécharger le CV ».'},
 {av:'C',nm:'Futur collaborateur',g:'Vérifier que la pensée est structurée et voir comment il travaille.',st:[['accueil','Accueil','Section « Comment je réfléchis »'],['demarche','Démarche','Les trois temps et leur application'],['projet-posa','Étude de cas','Architecture et arbitrages'],['modeles','Modèles','Utilité et besoin couverts'],['contenus','Contenus','Partages de connaissances'],['contact','Contact','Proposer une collaboration','end']],alt:'Un tag sur l’étude de cas ouvre la page domaine correspondante.'},
 {av:'F',nm:'Follower',g:'Trouver un savoir utile, réagir, suivre sur les réseaux.',st:[['accueil','Accueil','Derniers publiés'],['recherche','Recherche','Mot-clé ou tag','dec'],['article','Article','Lecture'],['article','Réagir','Réaction ou commentaire'],['contenus','S’abonner','E-mail ou réseaux','end']],alt:'Aucun résultat : la recherche propose les tags principaux et les derniers articles.'},
 {av:'P',nm:'Propriétaire (vous)',g:'Publier un projet ou un article, puis mesurer son effet.',st:[['admin-connexion','Connexion','E-mail + mot de passe'],['admin-tableau','Tableau de bord','Vue des 30 jours'],['admin-nouvelle','Nouvelle page','Choix du type → gabarit'],['admin-editeur','Tags','Rattacher aux domaines'],['admin-editeur','Publier','Le site se met à jour seul'],['admin-tableau','Statistiques','Vues, lecture, provenance','end']],alt:'Ensuite : modérer les commentaires depuis « Commentaires ».'},
 {av:'O',nm:'CV pour une offre',g:'Envoyer à un recruteur un CV adapté à son poste, et savoir s’il l’a lu.',st:[['admin-cv','Espace privé · CV','Déposer le PDF de l’offre'],['admin-cv','Lien privé','Adresse non référencée, expiration'],['cv-offre','Le recruteur ouvre','CV + projets liés à l’offre','dec'],['projet-posa','Étude de cas','Il approfondit un projet'],['contact','Contact','Il vous répond','end']],alt:'Sans offre précise : le recruteur télécharge le CV général depuis À propos, ou demande un CV adapté.'}
];
S.flows={sheet:'User flows',doc:1,html:()=>pageHead('','User flows et plan du site','Les quatre parcours de votre user story mapping, plus l’envoi d’un CV par offre. Chaque étape ouvre l’écran correspondant.')+`
<section class="band" style="padding-top:40px;background:var(--paper)"><div class="wrap">
 ${FLOWS.map(f=>`<article class="flow"><header><span class="av">${f.av}</span><div><h3>${f.nm}</h3><p>${f.g}</p></div></header>
 <div class="route">${f.st.map((s,i)=>`${i?'<span class="arr"></span>':''}<a class="stn ${s[3]||''}" href="#${s[0]}"><span class="box">${s[1]}</span><small>${s[2]}</small></a>`).join('')}</div><p class="alt"><b>Variante</b> · ${f.alt}</p></article>`).join('')}
 <h2 style="font-size:36px;margin:56px 0 20px">Plan du site</h2>
 <div class="map">
  <div class="col"><a class="h" href="#accueil">Accueil</a><a class="s" href="#recherche">Recherche</a><a class="s" href="#introuvable">404</a></div>
  <div class="col"><a class="h" href="#projets">Projets</a><a class="s" href="#projet-posa">Étude de cas</a><a class="s" href="#domaine-datascience">Page domaine</a></div>
  <div class="col"><a class="h" href="#modeles">Modèles</a></div>
  <div class="col"><a class="h" href="#contenus">Contenus</a><a class="s" href="#article">Article</a><a class="s" href="#contenus">Médias</a></div>
  <div class="col"><a class="h" href="#demarche">Démarche</a><a class="h" href="#apropos">À propos</a><a class="s" href="#cv-offre">CV par offre (privé)</a><a class="h" href="#contact">Contact</a></div>
  <div class="col"><a class="h" href="#admin-connexion" style="background:var(--warm);border-color:var(--warm)">Espace privé</a>${AN.map(([h,l])=>`<a class="s" href="#${h}">${l}</a>`).join('')}</div>
 </div>
</div></section>`};

S.direction={sheet:'Direction artistique',doc:1,html:()=>pageHead('','Direction artistique et choix','Pourquoi la maquette ressemble à cela vu par trois rôles experts, la feuille de route jusqu’au site en ligne, et ce qu’il me manque de votre part.')+`
<section class="band" style="padding-top:24px"><div class="wrap">
 <div class="da"><div><h3>L’idée</h3><p class="role">Directeur artistique</p></div><div>
  <p>Le site se comporte comme <b>une planche d’architecte</b>, ce que votre portrait au trait et votre illustration isométrique annoncent déjà. Quatre éléments reviennent partout, et rien d’autre :</p>
  <ul><li><b>La grille de traçage</b> en pointillé fin, derrière les en-têtes, reprise de « Projects illustration ».</li><li><b>Les calques</b> : rectangles translucides gris et orchidée posés sur le portrait, comme dans votre Home Page Figma.</li><li><b>Les hachures</b> orchidée de vos cercles de domaines, reprises pour les niveaux de compétence.</li><li><b>Le cartouche</b> : le pied de page est le cartouche d’une planche (projet, planche, échelle, année).</li></ul>
  <p>Ce qui est volontairement absent : dégradés en fond, cartes arrondies avec ombres, icônes emoji, tout-centré. Angles droits (2 px), filets de 1 px, et le seul dégradé autorisé est celui de votre logo.</p>
  <div class="sw">${[['#0B1F3A','Bleu nuit · structure, texte fort','#fff'],['#FCECDE','Crème · bandes, calques'],['#CC79CD','Orchidée · accent rare'],['#F5F7FA','Papier · fonds secondaires'],['#1A1A1A','Encre · texte'],['#32302D','Graphite · cartouche','#fff']].map(([c,l,t])=>`<div style="background:${c};color:${t||'#1A1A1A'}">${c}<br>${l}</div>`).join('')}</div>
  <p class="note" style="margin-top:10px">L’orchidée sert pour les grands titres et les marques ; pour un petit texte en couleur j’utilise une orchidée foncée (#8A3B8E) afin de rester lisible.</p>
  <p style="margin-top:18px"><span style="font:500 40px/1 var(--sans);color:var(--navy)">Space Grotesk</span> pour les titres et la navigation, <span style="font-size:26px">Crimson Text</span> pour la lecture, comme dans votre charte.</p></div></div>
 <div class="da"><div><h3>Parcours</h3><p class="role">UX designer</p></div><div>
  <p>Votre user story mapping donne quatre personnes ; chacune a une porte d’entrée visible dès le premier écran :</p>
  <ul><li><b>Recruteur</b> : bouton « Ma synthèse en 2 minutes » dans le héros, et « Me contacter » toujours dans l’entête.</li><li><b>Collaborateur</b> : la démarche est sur l’accueil, et chaque étude de cas suit la même structure Problème → Démarche → Solution → Résultat.</li><li><b>Follower</b> : recherche dans l’entête, réactions et commentaires modérés sous les articles, abonnement.</li><li><b>Vous</b> : un espace privé avec types de pages à gabarit, tags reliés aux six domaines, statistiques.</li></ul>
  <p>Corrections proposées sur la Home Page Figma : un vrai menu persistant (la bande Projets / Contenu / Démarche reste, mais sous le héros), un carrousel de projets accessible au clavier, et le nom unifié : « Prince Jean Luc De Nteppe » partout.</p><p>Deux besoins ajoutés après vos retours : <b>publier les projets au fil de l’eau</b> (le site se recompose seul à chaque publication) et <b>déposer un CV général et des CV par offre</b>, chacun avec sa page privée.</p></div></div>
 <div class="da"><div><h3>Mise en ligne</h3><p class="role">Architecte front</p></div><div>
  <p>Pour que la maquette devienne un site opérationnel et hébergeable sans vous perdre, je recommande :</p>
  <ul><li><b>Astro</b> : site statique très rapide, chaque projet et article est un fichier Markdown ; les types de pages deviennent des « collections » avec leurs champs.</li><li><b>Keystatic</b> : l’espace privé (projets, articles, modèles, CV, tags) sans base de données à gérer. Chaque publication enregistre un fichier dans le dépôt GitHub, Jenkins reconstruit et redéploie le site en une à deux minutes : c’est ce qui rend l’ajout de projets automatique.</li><li><b>CV par offre</b> : page non référencée à l’adresse difficile à deviner. Comme le site tourne sur votre VPS, le serveur vérifie le jeton du lien, compte les ouvertures et refuse les liens expirés.</li><li><b>Umami</b> ou <b>Plausible</b> pour les statistiques, <b>Remark42</b> pour les commentaires modérés (sans compte GitHub).</li><li><b>Votre VPS</b> héberge tout, en conteneurs Docker : le site Astro (serveur Node), Umami pour les statistiques, Remark42 pour les commentaires, chacun exposé par votre Traefik sur un sous-domaine de princejeanluc.work. <b>Cloudflare</b>, où est votre domaine, sert de proxy (HTTPS, cache, protection).</li><li><b>Votre Jenkins</b> déploie : à chaque push sur GitHub, il construit l’image du site, la teste et redémarre le conteneur. Jenkins lui-même reste fermé au public, derrière Cloudflare Access.</li></ul>
  </div></div>
 <div class="da"><div><h3>Feuille de route</h3><p class="role">Chef de projet</p></div><div>
  <p>Une étape à la fois, chacune dans son propre fil avec Claude, et chacune se termine par quelque chose de visible.</p>
  <ol class="road">${ROAD.map(r=>`<li><div><b>${r[0]}</b><span>${r[1]}</span></div><small>${r[2]}</small></li>`).join('')}</ol></div></div>
 <div class="da"><div><h3>À me fournir</h3><p class="role">Assets manquants</p></div><div>
  <ul class="ask">${['Vos retours sur cette version 2, écran par écran','Un dépôt GitHub pour le site (privé ou public)','Le domaine ou sous-domaine Cloudflare à utiliser pour le site','Le système et les ressources du VPS (par exemple Ubuntu, 2 Go de RAM), et ce qui y tourne déjà à part Jenkins','Les liens exacts LinkedIn, YouTube et TikTok','Les captures et le schéma d’architecture de Posa','Pour le logo : le tracé vectoriel « -04 » suffit, je lui applique le dégradé de la charte ; le fichier « -03 » contient toujours une image intégrée','Les illustrations dans leur format source (SVG de préférence), si vous les avez'].map(t=>`<li><b>${t}</b></li>`).join('')}</ul></div></div>
</div></section>`};

const ROAD=[['Valider la maquette','Vos retours, puis une version finale figée.','Vous · quelques jours'],['Poser les fondations','Dépôt GitHub, projet Astro, Dockerfile. Le conteneur tourne sur le VPS derrière votre Traefik, et princejeanluc.work affiche une page « bientôt ».','VS Code + Claude · 1 séance'],['Brancher Jenkins','Webhook GitHub → Jenkins : build de l’image, tests, redéploiement. Jenkins mis derrière Cloudflare Access.','VS Code + Claude · 1 séance'],['Intégrer le site public','Accueil d’abord, puis projets et étude de cas, contenus, démarche, à propos, contact, recherche.','VS Code + Claude · 3 à 5 séances'],['Brancher l’espace privé','Keystatic : projets, articles, modèles, tags. Vous publiez Posa vous-même : Jenkins redéploie tout seul.','VS Code + Claude · 2 séances'],['Ajouter les CV','CV général sur À propos, CV par offre en liens privés avec jeton, expiration et compteur.','VS Code + Claude · 1 à 2 séances'],['Connecter les services','Formulaire de contact (envoi d’e-mail depuis le serveur), Umami et Remark42 sur le VPS.','VS Code + Claude · 1 séance'],['Vérifier et lancer','Mobile, accessibilité, référencement, sauvegardes du VPS, puis bascule sur le domaine principal.','VS Code + Claude · 1 séance'],['Faire vivre','Un projet ou un article publié régulièrement, et un œil sur les statistiques.','Vous · en continu']];
const ORDER=[['Site public',['accueil','projets','projet-posa','modeles','contenus','article','demarche','apropos','cv-offre','domaine-datascience','contact','recherche','introuvable']],['Espace privé',['admin-connexion','admin-tableau','admin-pages','admin-nouvelle','admin-editeur','admin-cv','admin-taxonomie','admin-commentaires']],['Maquette',['flows','direction']]];

/* ---------- rendu ---------- */
const app=$('#app'),sel=$('#scr'),stage=$('#stage');
sel.innerHTML=ORDER.map(([g,ks])=>`<optgroup label="${g}">${ks.map(k=>`<option value="${k}">${S[k].sheet}</option>`).join('')}</optgroup>`).join('');

function render(){
 const k=(location.hash||'#accueil').slice(1);const key=S[k]?k:'introuvable';const s=S[key];
 app.innerHTML=(s.admin||s.doc)?s.html()+(s.doc?footer(s.sheet):''):header(key)+'<main>'+s.html()+'</main>'+footer(s.sheet);
 sel.value=key;
 document.querySelectorAll('.mk a.lk').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+key));
 document.title=s.sheet+' · Maquette JLN';
 window.scrollTo(0,0);
 bind(key);
}
function bind(key){
 const b=$('#burger');if(b)b.onclick=()=>{const h=$('#hd');h.classList.toggle('open');b.setAttribute('aria-expanded',h.classList.contains('open'))};
 const car=$('#car');
 if(car){const go=d=>{const w=car.clientWidth;car.scrollTo({left:Math.round(car.scrollLeft/w+d)*w,behavior:'smooth'})};
  $('#prev').onclick=()=>go(-1);$('#next').onclick=()=>go(1);
  car.onkeydown=e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)};
  car.onscroll=()=>{const i=Math.round(car.scrollLeft/car.clientWidth);document.querySelectorAll('#dots span').forEach((d,j)=>d.classList.toggle('on',i===j));$('#prev').disabled=i===0;$('#next').disabled=i===2};car.onscroll()}
 const filt=(box,items,attr,empty)=>{box.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{box.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===c));const f=c.dataset.f;let n=0;items.forEach(it=>{const on=!f||it.dataset[attr].includes(f);it.style.display=on?'':'none';n+=on});if(empty)empty.style.display=n?'none':'block'})};
 if($('#pf'))filt($('#pf'),[...document.querySelectorAll('#pl .pitem')],'d',$('#pe'));
 if($('#cf'))filt($('#cf'),[...document.querySelectorAll('#cl li')],'k');
 const okf=(f,o)=>{if($(f))$(f).onsubmit=e=>{e.preventDefault();$(o).classList.add('on')}};
 okf('#nl','#nlok');okf('#cf2','#ok2');
 if($('#lf'))$('#lf').onsubmit=e=>{e.preventDefault();location.hash='admin-tableau'};
 document.querySelectorAll('.toc a').forEach(a=>a.onclick=e=>{e.preventDefault();document.querySelectorAll('.toc a').forEach(x=>x.classList.toggle('on',x===a));document.getElementById(a.dataset.to).scrollIntoView({behavior:'smooth'})});
 document.querySelectorAll('#re button').forEach(bt=>bt.onclick=()=>{const on=bt.getAttribute('aria-pressed')!=='true';bt.setAttribute('aria-pressed',on);bt.querySelector('span').textContent=+bt.dataset.n+(on?1:0)});
 if($('#cmf'))$('#cmf').onsubmit=e=>{e.preventDefault();const d=document.createElement('div');d.className='c';d.innerHTML='<b></b><small>en attente de relecture</small><p></p>';d.querySelector('b').textContent=$('#cn').value;d.querySelector('p').textContent=$('#ct').value;$('#cms').appendChild(d);e.target.reset()};
 const ti=$('#tgi');if(ti){ti.onkeydown=e=>{if(e.key==='Enter'&&ti.value.trim()){e.preventDefault();const s=document.createElement('span');s.className='tag o';s.textContent=ti.value.trim()+' ×';ti.before(s);ti.value=''}};$('#tg').onclick=e=>{if(e.target.classList.contains('tag'))e.target.remove()}}
 const pub=$('#pub');if(pub)pub.onclick=()=>{pub.textContent='Publié';pub.disabled=true;$('.top p').textContent='Publié à l’instant';$('#auto').classList.add('on');$('#auto').scrollIntoView({behavior:'smooth',block:'nearest'})};
 const ca=$('#cvadd');if(ca)ca.onclick=()=>{$('#cvform').style.display='grid'};
 if($('#cvform'))$('#cvform').onsubmit=e=>{e.preventDefault();const tr=document.createElement('tr');const slug=($('#cve').value.split(' ')[0]||'offre').toLowerCase().replace(/[^a-z0-9]/g,'')+'-'+Math.random().toString(36).slice(2,8);[ $('#cve').value,$('#cvp').value,'/cv/'+slug,'0',$('#cvx').value,'Actif'].forEach((v,i)=>{const td=document.createElement('td');if(i===2){const c=document.createElement('code');c.textContent=v;td.append(c)}else if(i===5){td.innerHTML='<span class="st p">Actif</span>'}else td.textContent=v;if(i===3)td.className='n';tr.append(td)});$('#cvt tbody').prepend(tr);e.target.style.display='none'};
 if(key==='recherche')search();
 if($('#chs'))chart();
}
const IDX=[...PROJ.map(p=>({k:'Projet',t:p.t,x:p.s,h:p.id,tg:p.d.join(' ')})),...MODELS.map(m=>({k:'Modèle',t:m.t,x:m.u,h:'modeles',tg:m.d})),...ART.map(a=>({k:a.k,t:a.t,x:a.x,h:a.id,tg:a.tg})),{k:'Page',t:'Démarche',x:'Comprendre la douleur, prioriser, exécuter',h:'demarche',tg:''}];
function search(){
 const q=$('#sq'),run=()=>{const v=q.value.trim().toLowerCase();const hl=s=>{const e=esc(s);if(!v)return e;const i=e.toLowerCase().indexOf(esc(v));return i<0?e:e.slice(0,i)+'<mark>'+e.slice(i,i+esc(v).length)+'</mark>'+e.slice(i+esc(v).length)};
  const r=IDX.filter(it=>!v||(it.t+' '+it.x+' '+it.tg).toLowerCase().includes(v));
  $('#sc').textContent=r.length?`${r.length} résultat${r.length>1?'s':''} pour « ${q.value} »`:`Aucun résultat pour « ${q.value} ». Essayez un domaine ci-dessous.`;
  $('#sr').innerHTML=r.map(it=>`<li><a href="#${it.h}"><span class="k">${esc(it.k)}</span><span><b>${hl(it.t)}</b>${hl(it.x)}</span></a></li>`).join('')};
 q.oninput=run;$('#sf').onsubmit=e=>{e.preventDefault();run()};
 document.querySelectorAll('[data-q]').forEach(c=>c.onclick=()=>{q.value=c.dataset.q;run()});run();
}
const VIS=[88,95,102,91,120,134,98,105,112,140,151,129,118,122,160,188,171,140,133,129,145,152,168,190,214,176,150,162,170,181];
let chRO;
function chart(){
 const s=$('#chs');const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W)return;const m={l:34,r:12,t:12,b:24},mx=250;
  const x=i=>m.l+i*(W-m.l-m.r)/(VIS.length-1),y=v=>H-m.b-v/mx*(H-m.t-m.b);
  const pts=VIS.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  s.innerHTML=[0,100,200].map(t=>`<line x1="${m.l}" x2="${W-m.r}" y1="${y(t)}" y2="${y(t)}" stroke="rgba(11,31,58,.12)"/><text x="${m.l-6}" y="${y(t)+4}" text-anchor="end" font-size="12" fill="#5b6a80" font-family="Space Grotesk">${t}</text>`).join('')+
  `<polygon points="${x(0)},${y(0)} ${pts} ${x(VIS.length-1)},${y(0)}" fill="#FCECDE"/><polyline points="${pts}" fill="none" stroke="#0B1F3A" stroke-width="2"/>`+
  `<circle cx="${x(24)}" cy="${y(214)}" r="4" fill="#CC79CD"/><text x="${x(24)-8}" y="${y(214)-4}" text-anchor="end" font-size="13" fill="#0B1F3A" font-family="Space Grotesk" style="paint-order:stroke;stroke:#fff;stroke-width:4px">Pic : article sur la VaR partagé</text>`+
  [0,14,29].map(i=>`<text x="${x(i)}" y="${H-6}" text-anchor="${i?i===29?'end':'middle':'start'}" font-size="12" fill="#5b6a80" font-family="Space Grotesk">${['3 nov.','17 nov.','2 déc.'][i?i===29?2:1:0]}</text>`).join('')};
 if(chRO)chRO.disconnect();chRO=new ResizeObserver(draw);chRO.observe(s);draw();
}

sel.onchange=()=>{location.hash=sel.value};
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));stage.classList.toggle('mobile',b.dataset.v==='m')});
const setH=()=>document.documentElement.style.setProperty('--mkh',$('.mk').offsetHeight+'px');
new ResizeObserver(setH).observe($('.mk'));
addEventListener('hashchange',render);
render();
}
