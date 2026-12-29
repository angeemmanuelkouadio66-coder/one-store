const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const COMMUNES = ["Abobo","Adjamé","Anyama","Attécoubé","Bingerville","Cocody","Koumassi","Marcory","Plateau","Port-Bouët","Songon","Treichville","Yopougon"];
const $ = s => document.querySelector(s);
const fcfa = n => n.toLocaleString("fr-FR") + " FCFA";
function lire(cle){
  try { const v = JSON.parse(localStorage.getItem(cle)); return Array.isArray(v) ? v : []; }
  catch(e) { return []; }
}
let panier = lire("onestore"), favoris = lire("onestore-fav"), produits = [], categorie = "", seulFav = false;
const trouver = l => produits.find(p => p.id === l.id);
const total = () => panier.reduce((t,l) => t + trouver(l).prix * l.qte, 0);

document.documentElement.classList.add("js");
const obs = new IntersectionObserver(es => es.forEach(x => {
  if (x.isIntersecting) { x.target.classList.add("visible"); obs.unobserve(x.target); }
}));
const animer = () => document.querySelectorAll(".anim:not(.visible)").forEach(el => obs.observe(el));

function sauver(){
  localStorage.setItem("onestore", JSON.stringify(panier));
  localStorage.setItem("onestore-fav", JSON.stringify(favoris));
  $("#compteur").textContent = panier.reduce((t,l) => t + l.qte, 0);
  if ($("#nbfav")) $("#nbfav").textContent = favoris.length;
}

function choix(zone, liste, creer, action){
  const boutons = liste.map(v => {
    const b = document.createElement("button");
    creer(b, v);
    b.onclick = () => { action(v); boutons.forEach(x => x.classList.toggle("actif", x === b)); };
    zone.appendChild(b);
    return b;
  });
  return boutons;
}

function afficherProduits(){
  const liste = produits.filter(p => (!categorie || p.categorie === categorie) && (!seulFav || favoris.includes(p.id)));
  $("#produits").innerHTML = liste.length ? "" : "<p>Aucun produit.</p>";
  liste.forEach(p => {
    const carte = document.createElement("article");
    carte.className = "carte anim";
    carte.innerHTML = `<img><button class="coeur" aria-label="Favori"><svg viewBox="0 0 24 24"><path d="M12 21C5 15 3 12 3 8.5a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1C21 12 19 15 12 21z"/></svg></button>
      <h3></h3><p>${fcfa(p.prix)}</p><div class="couleurs"></div><div class="choix"></div><button class="btn">Ajouter</button>`;
    const q = s => carte.querySelector(s);
    q("h3").textContent = p.nom;
    let couleur, taille;
    choix(q(".couleurs"), p.couleurs, (b,c) => { b.style.background = c.hex; b.title = c.nom; },
      c => { couleur = c.nom; q("img").src = c.photo; q("img").alt = `${p.nom} ${c.nom}`; })[0].click();
    choix(q(".choix"), p.tailles, (b,t) => b.textContent = t, t => taille = t);
    q(".coeur").classList.toggle("actif", favoris.includes(p.id));
    q(".coeur").onclick = () => {
      favoris = favoris.includes(p.id) ? favoris.filter(i => i !== p.id) : [...favoris, p.id];
      sauver();
      q(".coeur").classList.toggle("actif");
      if (seulFav) { afficherProduits(); animer(); }
    };
    q(".btn").onclick = e => {
      if (!taille) return alert("Choisissez votre pointure.");
      const l = panier.find(x => x.id === p.id && x.couleur === couleur && x.taille === taille);
      if (l) l.qte++; else panier.push({id:p.id, couleur, taille, qte:1});
      sauver();
      e.target.textContent = "Ajouté";
      setTimeout(() => e.target.textContent = "Ajouter", 1200);
    };
    $("#produits").appendChild(carte);
  });
}

function afficherPanier(){
  $("#lignes").innerHTML = panier.length ? "" : "<p>Votre panier est vide.</p>";
  panier.forEach((l,i) => {
    const p = trouver(l), d = document.createElement("div");
    d.className = "ligne";
    d.innerHTML = `<span></span><span><button>−</button> ${l.qte} <button>+</button></span>`;
    d.querySelector("span").textContent = `${p.nom}, ${l.couleur}, ${l.taille} : ${fcfa(p.prix * l.qte)}`;
    const [moins, plus] = d.querySelectorAll("button");
    moins.onclick = () => { if (--l.qte < 1) panier.splice(i,1); sauver(); afficherPanier(); };
    plus.onclick = () => { l.qte++; sauver(); afficherPanier(); };
    $("#lignes").appendChild(d);
  });
  $("#total").textContent = fcfa(total());
}

if ($("#commande")) {
  COMMUNES.forEach(c => $("#commune").add(new Option(c, c)));
  $("#commande").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target), tel = f.get("tel").replace(/\s/g, "");
    if (!produits.length || !panier.length) return alert("Panier vide ou non chargé.");
    if (!/^\d{10}$/.test(tel)) return alert("Le numéro doit contenir 10 chiffres.");
    if (!NUMERO) return alert("Numéro de la boutique à configurer.");
    const articles = panier.map(l => `- ${l.qte} x ${trouver(l).nom}, ${l.couleur}, pointure ${l.taille}`).join("\n");
    const msg = `Bonjour One Store, je commande :\n${articles}\nTotal : ${fcfa(total())} (hors livraison)\n\nNom : ${f.get("nom")}\nTéléphone : ${tel}\nCommune : ${f.get("commune")}\nRepère : ${f.get("repere")}\nPaiement : ${f.get("paiement")}`;
    location.href = `https://wa.me/${NUMERO}?text=${encodeURIComponent(msg)}`;
  };
}

document.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => {
  categorie = b.dataset.cat; seulFav = false;
  document.querySelectorAll("[data-cat]").forEach(x => x.classList.toggle("actif", x === b));
  afficherProduits(); animer();
});
if ($("#favoris")) $("#favoris").onclick = () => {
  seulFav = !seulFav; afficherProduits(); animer();
  $("#collection").scrollIntoView();
};

async function demarrer(){
  animer();
  const {data, error} = await db.from("produits").select("*").order("cree_le", {ascending:false});
  if (error) return alert("Impossible de charger les produits.");
  produits = data;
  panier = panier.filter(l => trouver(l)?.couleurs.some(c => c.nom === l.couleur) && trouver(l).tailles.includes(l.taille));
  favoris = favoris.filter(id => produits.some(p => p.id === id));
  sauver();
  if ($("#produits")) afficherProduits();
  if ($("#lignes")) afficherPanier();
  animer();
}
demarrer();
// Message personnalisé One Store
window.alert = function(message){
  document.querySelector("#message")?.remove();
  const fond = document.createElement("div");
  fond.id = "message";
  fond.style.cssText = "position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.6)";
  const boite = document.createElement("div");
  boite.style.cssText = "width:100%;max-width:320px;padding:28px 22px;text-align:center;background:#0d0d0f;color:#fff;border-top:6px solid #e11d2e;border-radius:18px;box-shadow:0 20px 50px rgba(0,0,0,.4)";
  const texte = document.createElement("p");
  texte.textContent = message;
  texte.style.cssText = "font-size:1.15rem;font-weight:700";
  const bouton = document.createElement("button");
  bouton.textContent = "OK";
  bouton.className = "btn";
  bouton.style.width = "100%";
  bouton.onclick = () => fond.remove();
  boite.append(texte, bouton);
  fond.appendChild(boite);
  document.body.appendChild(fond);
  boite.animate([{opacity:0, transform:"translateY(30px)"}, {opacity:1, transform:"none"}], 250);
};
