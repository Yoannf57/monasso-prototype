/*
  Demande 025 : le texte enrichi d'un chapitre de compte rendu. Deux mises en forme seulement : le gras et la liste à puces.
  Chargé par la page et par les tests automatiques (Node).

  Ce texte n'est JAMAIS gardé sous forme de HTML. Il est gardé en lignes :
    { puce: true, morceaux: [{ texte: "Louer un " }, { texte: "barnum", gras: true }] }
  Aller (lire) : on ne prend de la zone où l'on écrit que les mots, le gras, les puces et les retours à la ligne ; tout le reste est ignoré.
  Retour (html) : les mots passent par esc(), et les seules balises écrites sont celles d'ici. Ce qui est tapé, collé ou mis à la main dans
  les données enregistrées s'affiche donc comme du texte.
*/
(function (racine) {
  "use strict";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  // Des lignes bien formées, quoi qu'on lui donne (données changées à la main) : un texte seul devient des lignes ordinaires.
  function nettoyer(lignes) {
    if (typeof lignes === "string") { return lignes.split(/\r\n?|\n/).map(function (t) { return { morceaux: t ? [{ texte: t }] : [] }; }); }
    if (!Array.isArray(lignes)) { return []; }
    return lignes.filter(function (l) { return !!l && typeof l === "object"; }).map(function (l) {
      var propre = { morceaux: [] };
      (Array.isArray(l.morceaux) ? l.morceaux : []).forEach(function (m) {
        var texte = m && typeof m.texte === "string" ? m.texte : "", gras = !!m && m.gras === true;
        if (!texte) { return; }
        var dernier = propre.morceaux[propre.morceaux.length - 1];
        if (dernier && !!dernier.gras === gras) { dernier.texte += texte; return; }
        propre.morceaux.push(gras ? { texte: texte, gras: true } : { texte: texte });
      });
      if (l.puce === true) { propre.puce = true; }
      return propre;
    });
  }

  // Les mots seuls, une ligne par ligne.
  function brut(lignes) {
    return nettoyer(lignes).map(function (l) { return l.morceaux.map(function (m) { return m.texte; }).join(""); }).join("\n");
  }
  function estVide(lignes) { return !brut(lignes).trim(); }

  // lecture : pour lire ou imprimer (des paragraphes, sans les lignes vides de la fin) ; sinon, pour la zone où l'on écrit.
  function html(lignes, lecture) {
    var propres = nettoyer(lignes), balise = lecture ? "p" : "div", r = "", liste = false;
    while (lecture && propres.length && !propres[propres.length - 1].morceaux.length) { propres.pop(); }
    if (!lecture && !propres.length) { propres = [{ morceaux: [] }]; }
    propres.forEach(function (l) {
      if (!!l.puce !== liste) { r += liste ? "</ul>" : '<ul class="regles">'; liste = !liste; }
      var b = liste ? "li" : balise;
      r += "<" + b + ">" + (l.morceaux.map(function (m) { return m.gras ? "<b>" + esc(m.texte) + "</b>" : esc(m.texte); }).join("") || "<br>") + "</" + b + ">";
    });
    return r + (liste ? "</ul>" : "");
  }

  // ---------- La zone où l'on écrit (dans la page seulement) ----------

  var BLOCS = /^(DIV|P|UL|OL|LI|H[1-6]|BLOCKQUOTE|PRE|TABLE|TBODY|TR|SECTION|ARTICLE)$/;
  // Les lignes, avec l'endroit d'où vient chaque morceau (noeud, et de : le rang de sa première lettre) ; lieu : l'endroit d'une ligne vide.
  function lireAvecLieux(zone) {
    var lignes = [], ouverte = null;
    function ligne(puce, lieu) {
      if (!ouverte) { ouverte = { morceaux: [], lieu: lieu }; if (puce) { ouverte.puce = true; } lignes.push(ouverte); }
      return ouverte;
    }
    function lireTexte(noeud, gras, puce) {
      var de = 0;
      // Un retour à la ligne écrit dans le texte ferme la ligne, comme <br>.
      noeud.data.split("\n").forEach(function (t, i, tous) {
        if (t) { ligne(puce, noeud).morceaux.push({ texte: t, gras: gras, noeud: noeud, de: de }); }
        if (i < tous.length - 1) { ligne(puce, noeud); ouverte = null; }
        de += t.length + 1;
      });
    }
    function parcourir(parent, gras, puce) {
      Array.prototype.forEach.call(parent.childNodes, function (n) {
        if (n.nodeType === 3) { lireTexte(n, gras, puce); return; }
        if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE)$/.test(n.tagName)) { return; }
        if (n.tagName === "BR") { ligne(puce, n); ouverte = null; return; }
        var poids = n.style ? n.style.fontWeight : "", bloc = BLOCS.test(n.tagName), estPuce = n.tagName === "LI" ? true : puce, avant = lignes.length;
        var fort = poids ? poids === "bold" || poids === "bolder" || Number(poids) >= 600 : gras || n.tagName === "B" || n.tagName === "STRONG";
        if (bloc) { ouverte = null; }
        parcourir(n, fort, estPuce);
        if (n.tagName === "LI" && lignes.length === avant) { ligne(true, n); }
        if (bloc) { ouverte = null; }
      });
    }
    parcourir(zone, false, false);
    return lignes;
  }
  function lire(zone) { return nettoyer(lireAvecLieux(zone)); }

  // Où est le curseur : le numéro de la ligne, et le nombre de lettres avant lui. Une marque posée dans une copie le dit.
  var MARQUE = "";
  function position(zone, noeud, rang) {
    if (!zone.contains(noeud)) { return null; }
    var r = document.createRange(), copie = document.createElement("div"), profondeur = 0;
    for (var n = noeud; n !== zone; n = n.parentNode) { profondeur++; }
    r.setStart(zone, 0);
    r.setEnd(noeud, rang);
    copie.appendChild(r.cloneContents());
    var fin = copie;
    while (profondeur-- && fin.lastChild) { fin = fin.lastChild; }
    if (fin.nodeType === 3) { fin.data += MARQUE; } else { fin.appendChild(document.createTextNode(MARQUE)); }
    var lignes = lire(copie), vraies = brut(lire(zone)).split("\n");
    // Après la dernière ligne (tout le texte choisi) : la fin de cette ligne.
    if (lignes.length > vraies.length) { return { ligne: vraies.length - 1, lettre: vraies[vraies.length - 1].length }; }
    for (var i = 0; i < lignes.length; i++) {
      var k = lignes[i].morceaux.map(function (m) { return m.texte; }).join("").indexOf(MARQUE);
      if (k >= 0) { return { ligne: i, lettre: k }; }
    }
    return null;
  }
  // L'endroit de la page qui correspond : [noeud, rang].
  function lieu(zone, p) {
    var lignes = lireAvecLieux(zone), l = lignes[Math.min(p.ligne, lignes.length - 1)], reste = p.lettre;
    if (!l) { return [zone, 0]; }
    if (!l.morceaux.length) { return l.lieu.tagName === "BR" ? [l.lieu.parentNode, Array.prototype.indexOf.call(l.lieu.parentNode.childNodes, l.lieu)] : [l.lieu, 0]; }
    for (var i = 0; i < l.morceaux.length; i++) {
      if (reste <= l.morceaux[i].texte.length) { return [l.morceaux[i].noeud, l.morceaux[i].de + reste]; }
      reste -= l.morceaux[i].texte.length;
    }
    var d = l.morceaux[l.morceaux.length - 1];
    return [d.noeud, d.de + d.texte.length];
  }

  var TexteRiche = { esc: esc, nettoyer: nettoyer, brut: brut, estVide: estVide, html: html, lire: lire, position: position, lieu: lieu };
  racine.TexteRiche = TexteRiche;
  if (typeof module !== "undefined") { module.exports = TexteRiche; }
})(typeof window !== "undefined" ? window : globalThis);
