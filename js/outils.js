// Les calculateurs et les listes à cocher. Tout se passe sur l'écran : rien n'est envoyé ni enregistré.
(function () {
  // Les tarifs repris de /honoraires/ : à changer aux deux endroits. La vente, elle, lit le barème affiché dans la page.
  var GESTION = { taux: .075, fixe: 3, assurance: .0225 }, LOCATION = { dossier: 10, etat: 3, petite: 40 };
  var tous = function (s, d) { return [].slice.call((d || document).querySelectorAll(s)); };
  var euros = function (n, centimes) { return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: centimes ? 2 : 0, maximumFractionDigits: centimes ? 2 : 0 }).format(n); };
  var bareme = tous(".bareme tr, #vente table tr").slice(1).map(function (tr) { // la première ligne est le stationnement
    var ou = tr.cells[0].textContent, combien = tr.cells[1].textContent, nombre = Number(combien.replace(/[^\d,]/g, "").replace(",", "."));
    var bornes = ou.replace(/(\d)\s(?=\d)/g, "$1").match(/\d+/g).map(Number);
    return { tr: tr, max: /partir/.test(ou) ? Infinity : bornes[bornes.length - 1], taux: /%/.test(combien) ? nombre / 100 : 0, forfait: /€/.test(combien) ? nombre : 0, texte: combien };
  });

  var CALCULS = {
    gestion: function (b) {
      var loyer = Number(b.querySelector("[type=range]").value), gestion = loyer * GESTION.taux + GESTION.fixe, assurance = b.querySelector("[type=checkbox]").checked ? loyer * GESTION.assurance : 0;
      return { dit: euros(loyer), sortie: euros(loyer - gestion - assurance, true), note: "versés chaque mois, avant charges de copropriété et impôts.",
        lignes: [["Gestion, 7,50 % + 3 €", euros(gestion, true)]].concat(assurance ? [["Assurance loyers impayés", euros(assurance, true)]] : []) };
    },
    location: function (b) {
      var m = Number(b.querySelector("[type=range]").value), part = m * (LOCATION.dossier + LOCATION.etat);
      return { dit: m + " m²", sortie: euros(part), note: "pour le propriétaire, et au plus autant pour le locataire, TVA comprise." + (m < LOCATION.petite ? " Sous 40 m², s'ajoutent 100 € d'entremise et négociation." : ""),
        lignes: [["Visites, dossier et bail", euros(m * LOCATION.dossier)], ["État des lieux d'entrée", euros(m * LOCATION.etat)]] };
    },
    vente: function (b) {
      var prix = Number(b.querySelector("[type=range]").value), l = bareme.find(function (x) { return prix <= x.max; });
      bareme.forEach(function (x) { x.tr.classList.toggle("ici", x === l); });
      return { dit: euros(prix), sortie: euros(l.forfait || prix * l.taux), note: (l.forfait ? "Forfait" : l.texte + " du prix de vente") + ", TVA comprise, à la charge du vendeur.", lignes: [] };
    },
    preavis: function (b) {
      var date = b.querySelector("[type=date]"), choix = function (n) { return b.querySelector("[name=" + n + "]:checked").value; };
      if (!date.value) return { sortie: "…", note: "Choisissez la date de réception de la lettre.", lignes: [] };
      var meuble = choix("type") === "meuble", tendue = choix("zone") === "oui", mois = meuble || tendue ? 1 : 3;
      var a = date.value.split("-").map(Number), fin = new Date(a[0], a[1] - 1 + mois, a[2]);
      if (fin.getDate() !== a[2]) fin = new Date(a[0], a[1] + mois, 0); // reçue le 31, et pas de 31 un mois plus tard
      return { sortie: fin.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }), note: mois === 1 ? "Préavis d'un mois." + (meuble ? "" : " Écrivez dans la lettre l'adresse du logement et que vous demandez le délai réduit de la zone tendue.") : "Préavis de trois mois, sauf si la commune est en zone tendue ou si votre situation donne droit à un mois.", lignes: [] };
    }
  };
  tous("[data-calcul]").forEach(function (b) {
    var sortie = b.querySelector("output"), note = b.querySelector(".note"), detail = b.querySelector("dl"), jour = b.querySelector("[type=date]"), curseur = b.querySelector("[type=range]");
    if (jour) { var j = new Date(); jour.value = [j.getFullYear(), ("0" + (j.getMonth() + 1)).slice(-2), ("0" + j.getDate()).slice(-2)].join("-"); }
    function calculer() {
      var r = CALCULS[b.dataset.calcul](b);
      if (curseur) { b.querySelector("b").textContent = r.dit; curseur.setAttribute("aria-valuetext", r.dit); }
      sortie.textContent = r.sortie; note.textContent = r.note.replace(/'/g, "’").replace(/ (?=[€%])/g, "\u00a0");
      detail.replaceChildren.apply(detail, r.lignes.reduce(function (t, l) {
        var dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = l[0].replace(/'/g, "’"); dd.textContent = l[1]; return t.concat(dt, dd);
      }, []));
      detail.hidden = !r.lignes.length;
    }
    b.addEventListener("input", calculer); b.hidden = false; calculer();
  });

  // Les diagnostics : la liste se réduit à ce qui concerne le bien.
  tous("[data-diagnostics]").forEach(function (b) {
    var lignes = tous(".diag [data-si]");
    function trier() {
      var oui = tous("input:checked", b).map(function (i) { return i.value; }).join(" ").split(" ");
      lignes.forEach(function (l) { l.hidden = oui.indexOf(l.dataset.si) < 0; });
    }
    b.addEventListener("change", trier); b.hidden = false; trier();
  });

  tous(".dossier").forEach(function (d) {
    var cases = tous("input", d), avance = d.querySelector(".avance");
    function compter() {
      var n = tous("input:checked", d).length;
      avance.textContent = n === cases.length ? "Tout est prêt" : n + " sur " + cases.length + " prêts";
      d.style.setProperty("--part", n / cases.length);
    }
    d.addEventListener("change", compter); compter();
  });

  tous("[data-copier]").forEach(function (b) {
    if (!navigator.clipboard) return;
    b.hidden = false;
    b.addEventListener("click", function () { navigator.clipboard.writeText(b.dataset.copier).then(function () { b.textContent = "Adresse copiée"; }); });
  });
})();
