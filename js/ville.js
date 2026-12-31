// La ville du logo : en descendant dans la page, la caméra entre dans la ville et le jour se lève.
// Sans JavaScript, ou si la personne préfère moins d'animations, la ville reste au crépuscule.
(function () {
  var tete = document.querySelector(".tete"), voyage = document.querySelector(".voyage");
  // Pas de voyage si la personne préfère moins d'animations, ni sur un écran trop bas (téléphone couché).
  var calme = matchMedia("(prefers-reduced-motion: reduce), (height <= 480px)");
  var decor = voyage.querySelector(".decor"), jour = voyage.querySelector(".jour"), nuit = voyage.querySelector(".nuit");
  var scenes = decor.querySelectorAll(".scene-n, .scene-j"), collines = decor.querySelectorAll("use.colline");
  var etapes = [].slice.call(voyage.querySelectorAll(".etape"));
  var fenetres = [].slice.call(document.querySelectorAll("#cite .fen, #toits .lueur"));
  var fin = voyage.querySelector(".arrivee .tenue"), menu = document.getElementById("menu");
  var nacelle = document.getElementById("nacelle"), battant = document.getElementById("battant"),
    porteur = document.getElementById("porteur"), panneau = document.getElementById("panneau");
  // Où regarde la caméra à chaque étape : point visé, place à l'écran (ax, sol), largeur et hauteur à montrer.
  var LARGE = [
    { x: 320, ax: .69, sol: .84, l: 1120, h: 345 }, { x: 161, ax: .68, sol: .84, l: 420, h: 285 },
    { x: 268, ax: .67, sol: .82, l: 340, h: 205 }, { x: 604, ax: .69, sol: .8, l: 300, h: 140 },
    { x: 320, ax: .5, sol: .86, l: 1000, h: 780 }];
  var ETROIT = [
    { x: 320, ax: .5, sol: .9, l: 720, h: 345 }, { x: 161, ax: .5, sol: .375, l: 260, h: 250 },
    { x: 268, ax: .5, sol: .41, l: 210, h: 195 }, { x: 604, ax: .5, sol: .4, l: 190, h: 140 },
    { x: 320, ax: .5, sol: .8, l: 740, h: 345 }];
  var L = 0, H = 0, bornes = [], t = 0, cible = 0, image = 0;
  var entre = function (a, b, x) { return Math.min(1, Math.max(0, (x - a) / (b - a))); };
  var doux = function (x) { return x * x * (3 - 2 * x); };
  var mele = function (a, b, x) { return a + (b - a) * x; };

  function mesurer() {
    L = decor.clientWidth; H = decor.clientHeight;
    var haut = voyage.offsetTop;
    bornes = etapes.map(function (e) { return [haut + e.offsetTop, haut + e.offsetTop + e.offsetHeight - H]; });
  }
  // La position dans la page devient un nombre : 1 = devant la tour, 1,5 = à mi-chemin du suivant.
  // Une étape dure un peu : `t` y avance d'un dixième, de quoi faire vivre la scène.
  function position() {
    var y = scrollY;
    for (var i = 0; i < bornes.length; i++) {
      if (y <= bornes[i][1] || i === bornes.length - 1) return i + .1 * entre(bornes[i][0], Math.max(bornes[i][1], bornes[i][0] + 1), y);
      if (y < bornes[i + 1][0]) return i + .1 + .9 * entre(bornes[i][1], bornes[i + 1][0], y);
    }
    return 0;
  }
  // Le panneau de vente ne s'arrête jamais à mi-tour.
  function but() { var p = position(); return p > 3.02 && p < 3.08 ? (p < 3.05 ? 3.02 : 3.08) : p; }
  function vue(k) {
    var c = (L > 860 || L > H * 1.3 ? LARGE : ETROIT)[k];
    return { x: c.x, ax: c.ax, sol: c.sol, l: Math.max(c.l, c.h / c.sol * L / H * 1.05) };
  }
  function dessiner(t) {
    var i = Math.min(Math.floor(t), etapes.length - 1), f = doux(entre(.1, 1, t - i));
    var a = vue(i), b = vue(Math.min(i + 1, etapes.length - 1));
    var l = Math.exp(mele(Math.log(a.l), Math.log(b.l), f)), h = l * H / L, x = mele(a.x, b.x, f);
    var cadre = [x - mele(a.ax, b.ax, f) * l, 341 - mele(a.sol, b.sol, f) * h, l, h].map(function (v) { return v.toFixed(2); }).join(" ");
    var trait = Math.max(1.5, 3.4 * Math.pow(l / 1000, .55));
    scenes.forEach(function (s) { s.setAttribute("viewBox", cadre); });
    decor.style.setProperty("--e", trait.toFixed(2));
    decor.style.setProperty("--pres", entre(900, 560, l).toFixed(3));
    collines.forEach(function (c) { c.setAttribute("transform", "translate(" + ((x - 320) * .32).toFixed(1) + " 0)"); });

    nuit.style.setProperty("--nuit", entre(.1, .8, t).toFixed(3));
    var lever = doux(entre(1.12, 1.86, t)), rayon = lever * Math.hypot(L, H) * 1.02;
    jour.style.visibility = lever ? "visible" : "hidden";
    jour.style.clipPath = lever === 1 ? "none" : "circle(" + rayon.toFixed(0) + "px at var(--sx) var(--sy))";
    nuit.style.visibility = lever === 1 ? "hidden" : "visible";
    tete.classList.toggle("sur-jour", lever > .42);

    // Le dernier titre attend que la ville se soit éloignée.
    fin.style.opacity = entre(3.8, 3.97, t).toFixed(3);

    // La nuit, les fenêtres s'allument une à une.
    var allumees = .42 + .58 * entre(.15, 1.05, t);
    fenetres.forEach(function (e, n) { e.classList.toggle("on", (n * 37 % 100) / 100 < allumees); });
    nacelle.setAttribute("transform", "translate(0 " + mele(196, 286, doux(entre(.6, 1.7, t))).toFixed(1) + ")");
    var ouvert = doux(entre(1.75, 2.08, t));
    battant.setAttribute("d", "M268 341V304L" + mele(291, 260, ouvert).toFixed(1) + " " + mele(304, 308, Math.sin(ouvert * Math.PI) * .6 + ouvert * .4).toFixed(1) + "V" + mele(341, 345, ouvert).toFixed(1) + "Z");
    porteur.setAttribute("transform", "translate(" + mele(206, 274, entre(1.7, 2.6, t)).toFixed(1) + " " + (341 - Math.abs(Math.sin(t * 34)) * 1.2).toFixed(1) + ")");
    var tourne = entre(3.02, 3.08, t);
    panneau.setAttribute("transform", "translate(0 302) scale(1 " + Math.max(.04, Math.abs(Math.cos(tourne * Math.PI))).toFixed(3) + ") translate(0 -302)");
    panneau.classList.toggle("vendu", tourne > .5);
  }
  function suivre() {
    t += (cible - t) * .14;
    if (Math.abs(cible - t) < .0008) t = cible;
    dessiner(t);
    image = t === cible ? 0 : requestAnimationFrame(suivre);
  }
  function defiler() {
    var passe = voyage.offsetTop + voyage.offsetHeight - 80 < scrollY;
    tete.classList.toggle("posee", scrollY > 30);
    tete.classList.toggle("apres", passe);
    document.documentElement.classList.toggle("ville-passee", passe);
    if (calme.matches) return;
    cible = but();
    if (!image) image = requestAnimationFrame(suivre);
  }
  function partir() {
    mesurer();
    document.documentElement.classList.toggle("anime", !calme.matches);
    t = cible = calme.matches ? 0 : but();
    dessiner(t); defiler();
  }
  menu.addEventListener("click", function (e) { if (e.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover(); });
  document.documentElement.classList.add("js");
  addEventListener("scroll", defiler, { passive: true });
  addEventListener("resize", partir);
  addEventListener("load", partir);
  calme.addEventListener("change", partir);
  partir();
})();
