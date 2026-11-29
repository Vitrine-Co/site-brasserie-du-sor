/* Brasserie du Sor — scripts communs */
(function () {
  "use strict";

  /* Horaires : 0 = dimanche ... 6 = samedi. Créneaux en minutes depuis minuit. */
  var HORAIRES = {
    0: [[12 * 60, 14 * 60 + 30]],
    1: [],
    2: [[12 * 60, 14 * 60], [19 * 60, 22 * 60]],
    3: [[12 * 60, 14 * 60], [19 * 60, 22 * 60]],
    4: [[12 * 60, 14 * 60], [19 * 60, 22 * 60]],
    5: [[12 * 60, 14 * 60], [19 * 60, 22 * 60]],
    6: [[12 * 60, 14 * 60], [19 * 60, 22 * 60]]
  };

  /* ---------- Header ---------- */
  var header = document.querySelector(".header");
  var accueil = document.body.classList.contains("page-accueil");
  function majHeader() {
    if (!header || !accueil) return;
    header.classList.toggle("header--plein", window.scrollY > 40);
  }
  majHeader();
  window.addEventListener("scroll", majHeader, { passive: true });

  var burger = document.querySelector(".burger");
  var nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var ouvert = nav.classList.toggle("ouverte");
      burger.setAttribute("aria-expanded", ouvert ? "true" : "false");
      header.classList.toggle("header--menu", ouvert);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("ouverte");
        burger.setAttribute("aria-expanded", "false");
        header.classList.remove("header--menu");
      }
    });
  }

  /* ---------- Apparition douce des sections ---------- */
  var aAnimer = document.querySelectorAll(".apparait");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    aAnimer.forEach(function (el) { io.observe(el); });
  } else {
    aAnimer.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Ouvert / fermé ---------- */
  function hhmm(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + "h" + (m ? String(m).padStart(2, "0") : "");
  }
  function statutActuel(d) {
    var jour = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
    var creneaux = HORAIRES[jour];
    for (var i = 0; i < creneaux.length; i++) {
      if (min >= creneaux[i][0] && min < creneaux[i][1]) {
        return { ouvert: true, texte: "Ouvert maintenant · jusqu'à " + hhmm(creneaux[i][1]) };
      }
    }
    for (var j = 0; j < creneaux.length; j++) {
      if (min < creneaux[j][0]) return { ouvert: false, texte: "Fermé · ouvre à " + hhmm(creneaux[j][0]) };
    }
    var noms = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
    for (var k = 1; k <= 7; k++) {
      var jj = (jour + k) % 7;
      if (HORAIRES[jj].length) {
        return { ouvert: false, texte: "Fermé · réouverture " + (k === 1 ? "demain" : noms[jj]) + " à " + hhmm(HORAIRES[jj][0][0]) };
      }
    }
    return { ouvert: false, texte: "Fermé" };
  }
  var maintenant = new Date();
  document.querySelectorAll("[data-statut]").forEach(function (el) {
    var s = statutActuel(maintenant);
    el.textContent = s.texte;
    el.classList.add(s.ouvert ? "statut--ouvert" : "statut--ferme");
  });
  document.querySelectorAll(".horaires tr[data-jour]").forEach(function (tr) {
    if (Number(tr.getAttribute("data-jour")) === maintenant.getDay()) tr.classList.add("aujourdhui");
  });

  /* ---------- Réservation ---------- */
  var form = document.getElementById("form-resa");
  if (form) {
    var champDate = form.elements.date;
    var champHeure = form.elements.heure;
    var radiosService = form.querySelectorAll('input[name="service"]');
    var champCouverts = form.elements.couverts;

    // Couverts 1 à 12
    for (var n = 1; n <= 12; n++) {
      var o = document.createElement("option");
      o.value = n; o.textContent = n + (n === 1 ? " personne" : " personnes");
      if (n === 2) o.selected = true;
      champCouverts.appendChild(o);
    }

    function iso(d) {
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }
    var auj = new Date();
    champDate.min = iso(auj);
    var max = new Date(); max.setDate(max.getDate() + 60);
    champDate.max = iso(max);

    function dateChoisie() {
      if (!champDate.value) return null;
      var p = champDate.value.split("-");
      return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    }
    function serviceChoisi() {
      var r = form.querySelector('input[name="service"]:checked');
      return r ? r.value : "";
    }

    function majCreneaux() {
      var d = dateChoisie(), service = serviceChoisi();
      var precedent = champHeure.value;
      champHeure.innerHTML = "";
      var vide = document.createElement("option");
      vide.value = "";
      champHeure.appendChild(vide);

      // Le dimanche : pas de service du soir
      var radioSoir = form.querySelector('input[value="soir"]');
      var dimanche = d && d.getDay() === 0;
      radioSoir.disabled = !!dimanche;
      if (dimanche && service === "soir") {
        form.querySelector('input[value="midi"]').checked = true;
        service = "midi";
      }

      if (!d || !service) { vide.textContent = "Choisissez d'abord la date et le service"; champHeure.disabled = true; return; }
      if (d.getDay() === 1) { vide.textContent = "Fermé le lundi"; champHeure.disabled = true; return; }

      var debut, fin;
      if (service === "midi") { debut = 12 * 60; fin = d.getDay() === 0 ? 13 * 60 + 45 : 13 * 60 + 30; }
      else { debut = 19 * 60; fin = 21 * 60 + 15; }

      var estAujourdhui = iso(d) === iso(new Date());
      var minMaintenant = new Date().getHours() * 60 + new Date().getMinutes() + 30;
      var compte = 0;
      for (var t = debut; t <= fin; t += 15) {
        if (estAujourdhui && t < minMaintenant) continue;
        var op = document.createElement("option");
        var lib = String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
        op.value = lib; op.textContent = lib.replace(":", "h");
        champHeure.appendChild(op);
        compte++;
      }
      if (!compte) { vide.textContent = "Plus de créneau pour ce service"; champHeure.disabled = true; return; }
      vide.textContent = "Choisir une heure";
      champHeure.disabled = false;
      if (precedent && champHeure.querySelector('option[value="' + precedent + '"]')) champHeure.value = precedent;
    }
    champDate.addEventListener("change", majCreneaux);
    radiosService.forEach(function (r) { r.addEventListener("change", majCreneaux); });
    majCreneaux();

    function erreur(nom, message) {
      var bloc = form.querySelector('[data-champ="' + nom + '"]');
      if (!bloc) return;
      var zone = bloc.querySelector(".erreur");
      bloc.classList.toggle("invalide", !!message);
      zone.textContent = message || "";
    }

    function valider() {
      var ok = true;
      var nom = form.elements.nom.value.trim();
      var tel = form.elements.telephone.value.replace(/[\s.\-]/g, "");
      var mail = form.elements.email.value.trim();
      var d = dateChoisie();

      if (nom.length < 2) { erreur("nom", "Indiquez votre nom."); ok = false; } else erreur("nom");
      if (!/^(\+33|0)[1-9]\d{8}$/.test(tel)) { erreur("telephone", "Numéro à 10 chiffres, ex. 06 12 34 56 78."); ok = false; } else erreur("telephone");
      if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { erreur("email", "Adresse e-mail invalide."); ok = false; } else erreur("email");
      if (!d) { erreur("date", "Choisissez une date."); ok = false; }
      else if (d.getDay() === 1) { erreur("date", "Nous sommes fermés le lundi."); ok = false; }
      else erreur("date");
      if (!serviceChoisi()) { erreur("service", "Midi ou soir ?"); ok = false; } else erreur("service");
      if (!champHeure.value) { erreur("heure", "Choisissez une heure."); ok = false; } else erreur("heure");
      return ok;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!valider()) {
        var premier = form.querySelector(".invalide input, .invalide select");
        if (premier) premier.focus();
        return;
      }
      var d = dateChoisie();
      var jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
      var mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
      var recap = jours[d.getDay()] + " " + d.getDate() + " " + mois[d.getMonth()] + " à " + champHeure.value.replace(":", "h") +
        ", " + champCouverts.value + (champCouverts.value === "1" ? " personne" : " personnes");
      document.getElementById("recap-resa").textContent = recap;
      document.getElementById("prenom-resa").textContent = form.elements.nom.value.trim();
      var bloc = form.closest(".formulaire");
      bloc.classList.add("envoye");
      bloc.querySelector(".confirmation").focus();
    });

    var encore = document.getElementById("nouvelle-resa");
    if (encore) encore.addEventListener("click", function () {
      form.reset();
      majCreneaux();
      form.closest(".formulaire").classList.remove("envoye");
      form.elements.nom.focus();
    });
  }

  /* ---------- Galerie + lightbox ---------- */
  var galerie = document.querySelector(".galerie");
  if (galerie) {
    var items = Array.prototype.slice.call(galerie.querySelectorAll("button"));
    var filtres = document.querySelectorAll(".filtres button");
    filtres.forEach(function (b) {
      b.addEventListener("click", function () {
        var cat = b.getAttribute("data-filtre");
        filtres.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        items.forEach(function (it) {
          it.hidden = !(cat === "tout" || it.getAttribute("data-cat") === cat);
        });
      });
    });

    var lb = document.querySelector(".lightbox");
    var lbImg = lb.querySelector("img");
    var lbLegende = lb.querySelector("figcaption");
    var courant = 0, dernierFocus = null;

    function visibles() { return items.filter(function (it) { return !it.hidden; }); }
    function afficher(i) {
      var liste = visibles();
      courant = (i + liste.length) % liste.length;
      var img = liste[courant].querySelector("img");
      lbImg.src = img.getAttribute("src");
      lbImg.alt = img.alt;
      lbLegende.textContent = img.alt;
    }
    function ouvrir(btn) {
      dernierFocus = btn;
      afficher(visibles().indexOf(btn));
      lb.classList.add("ouverte");
      document.body.style.overflow = "hidden";
      lb.querySelector(".lb-fermer").focus();
    }
    function fermer() {
      lb.classList.remove("ouverte");
      document.body.style.overflow = "";
      if (dernierFocus) dernierFocus.focus();
    }
    items.forEach(function (it) { it.addEventListener("click", function () { ouvrir(it); }); });
    lb.querySelector(".lb-fermer").addEventListener("click", fermer);
    lb.querySelector(".lb-prec").addEventListener("click", function () { afficher(courant - 1); });
    lb.querySelector(".lb-suiv").addEventListener("click", function () { afficher(courant + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) fermer(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("ouverte")) return;
      if (e.key === "Escape") fermer();
      else if (e.key === "ArrowLeft") afficher(courant - 1);
      else if (e.key === "ArrowRight") afficher(courant + 1);
      else if (e.key === "Tab") {
        var focusables = lb.querySelectorAll("button");
        var premier = focusables[0], dernier = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
        else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
      }
    });
    var xDepart = null;
    lb.addEventListener("touchstart", function (e) { xDepart = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (xDepart === null) return;
      var dx = e.changedTouches[0].clientX - xDepart;
      if (Math.abs(dx) > 50) afficher(courant + (dx < 0 ? 1 : -1));
      xDepart = null;
    });
  }
})();
