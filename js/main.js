/* Brasserie du Sor : jour et horaires, menu, jeu du set, réservation */
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MIDI = [720, 840], SOIR = [1140, 1320];
const SERVICES = { 0: [[720, 870]], 1: [], 2: [MIDI, SOIR], 3: [MIDI, SOIR], 4: [MIDI, SOIR], 5: [MIDI, SOIR], 6: [MIDI, SOIR] };

// L'heure de Soual, même pour un visiteur à l'étranger
const ici = () => new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Paris" }));
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const h = (m) => `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`;
const conge = (d) => { const j = d.getDate(), m = d.getMonth() + 1; return (m === 1 && j >= 18) || (m === 1 && j === 1) || (m === 12 && j === 25); };
const services = (d) => conge(d) ? [] : SERVICES[d.getDay()];
const plat = (d) => $(`[data-jour="${d.getDay()}"]`)?.dataset.plat;

/* Ouvert ou fermé, service en cours, plat du jour */
(() => {
  const now = ici(), min = now.getHours() * 60 + now.getMinutes(), s = services(now);
  let texte, ouvert = false, jour = now, dans = 0;
  const en = s.find((x) => min >= x[0] && min < x[1]), apres = s.find((x) => min < x[0]);
  if (en) { ouvert = true; texte = `Ouvert, jusqu’à ${h(en[1])}`; }
  else if (apres && now.getDay() && min >= 540) { ouvert = true; texte = `Bar ouvert, cuisine à ${h(apres[0])}`; }
  else if (apres) texte = `Fermé, ouvre à ${h(now.getDay() ? 540 : apres[0])}`;
  else {
    do { jour = plus(now, ++dans); } while (!services(jour).length && dans < 30);
    const quand = dans === 1 ? "demain" : dans < 7 ? JOURS[jour.getDay()] : "le " + jour.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
    texte = `Fermé, rouvre ${quand} à ${jour.getDay() ? "9 h" : "12 h"}`;
  }
  $$("[data-statut]").forEach((e) => { e.textContent = texte; e.classList.toggle("ouvert", ouvert); });

  const t = $("#t-jour");
  if (!t) return;
  const service = en || apres;
  t.textContent = !service ? (dans === 1 ? "À la carte demain" : "À la carte") : service[0] < 900 ? "Ce midi" : "Ce soir";
  if (dans < 2 && ![0, 4].includes(jour.getDay())) { $("[data-cassoulet]").hidden = true; $("[data-autre]").hidden = false; }
  else if ([0, 4].includes(jour.getDay())) $("[data-cassoulet]").classList.add("servi"), $("[data-cassoulet] span").textContent = dans ? `Il y en a ${dans === 1 ? "demain" : JOURS[jour.getDay()]}` : "Il y en a aujourd’hui";

  // Prochain midi avec un plat du jour
  let d = now, n = 0;
  if (!services(now).length || min >= 840 || !plat(now)) do { d = plus(now, ++n); } while (!(services(d).length && plat(d)) && n < 30);
  const pj = $("[data-plat-du-jour]");
  $("span", pj).textContent = n === 0 ? "Aujourd’hui" : n === 1 ? "Demain" : n < 7 ? JOURS[d.getDay()].replace(/^./, (c) => c.toUpperCase()) : "À la réouverture";
  $("b", pj).textContent = plat(d);
  pj.hidden = false;

  const tr = $(`[data-jour="${now.getDay()}"]`);
  tr.classList.add("auj");
  const a = $("td a", tr);
  if (a && service) { a.textContent = "Appeler pour ce jour"; a.href = "tel:+33563000000"; a.dataset.tel = ""; }
  $("th", tr).insertAdjacentHTML("beforeend", "<small>Aujourd’hui</small>");
})();

/* L'en-tête quitte le set et reste en haut de l'écran */
(() => {
  const rang = $(".rang"), tete = $(".tete"), menu = $(".menu"), nav = $("#nav");
  if (!rang) return;
  new IntersectionObserver(([e]) => tete.classList.toggle("fixe", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(rang);
  const ouvre = (o) => { nav.classList.toggle("ouvert", o); menu.setAttribute("aria-expanded", o); menu.textContent = o ? "Fermer" : "Menu"; };
  menu.addEventListener("click", () => ouvre(!nav.classList.contains("ouvert")));
  nav.addEventListener("click", (e) => e.target.closest("a") && ouvre(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { ouvre(false); menu.focus(); } });
})();

/* Le jeu du set : première lettre, puis dernière lettre */
(() => {
  const g = $(".grille");
  if (!g) return;
  const L = [...g.children], N = 10, mots = $$("[data-mot]");
  let debut = null;
  L[0].tabIndex = 0;
  const va = (i) => { L.forEach((b) => { b.tabIndex = -1; }); L[i].tabIndex = 0; L[i].focus(); };
  g.addEventListener("keydown", (e) => {
    const i = L.indexOf(e.target), n = { ArrowRight: i % N < N - 1 ? i + 1 : i, ArrowLeft: i % N ? i - 1 : i, ArrowDown: i + N < L.length ? i + N : i, ArrowUp: i >= N ? i - N : i }[e.key];
    if (n !== undefined) { e.preventDefault(); va(n); }
  });
  g.addEventListener("click", (e) => {
    const i = L.indexOf(e.target);
    if (i < 0) return;
    if (debut === null) { debut = i; L[i].classList.add("debut"); return; }
    const x = (i % N) - (debut % N), y = Math.floor(i / N) - Math.floor(debut / N), n = Math.max(Math.abs(x), Math.abs(y));
    L[debut].classList.remove("debut");
    if (n && (!x || !y || Math.abs(x) === Math.abs(y))) {
      const cases = Array.from({ length: n + 1 }, (_, k) => L[debut + k * (Math.sign(x) + N * Math.sign(y))]);
      const lu = cases.map((c) => c.textContent).join(""), inverse = [...lu].reverse().join("");
      const li = mots.find((m) => [lu, inverse].includes(m.dataset.mot) && !m.classList.contains("trouve"));
      if (li) {
        cases.forEach((c) => c.classList.add("trouve"));
        li.classList.add("trouve");
        $("span", li).hidden = false;
        const reste = mots.filter((m) => !m.classList.contains("trouve")).length;
        $(".fini").textContent = reste ? `${li.firstChild.textContent}, trouvé.` : "Tous trouvés. Le plat arrive.";
        debut = null;
        return;
      }
    }
    // Pas un mot : la lettre touchée devient le nouveau départ
    debut = i === debut ? null : i;
    if (debut !== null) L[i].classList.add("debut");
  });
})();

/* Réservation. Sans data-endpoint, rien n'est envoyé et le message le dit. */
(() => {
  const f = $("#resa");
  if (!f) return;
  const zone = $("#heures"), retour = $("#retour"), envoi = $("[type=submit]", f);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const jour = () => { const [a, m, j] = f.date.value.split("-").map(Number); return a > 2000 ? new Date(a, m - 1, j) : null; };
  const nomme = (d) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  f.date.min = iso(ici());
  f.date.max = iso(plus(ici(), 90));

  // Un créneau toutes les demi-heures, jusqu'à 30 ou 45 minutes avant la fin du service
  const creneaux = (d) => {
    if (iso(d) === iso(ici())) return []; // le jour même, on prend les tables par téléphone
    return services(d).map(([a, b]) => { const t = []; for (let x = a; x <= b - (a > 900 ? 45 : 30); x += 30) t.push(x); return [a > 900 ? "Le soir" : "Le midi", t]; }).filter((s) => s[1].length);
  };
  const erreurDate = () => {
    const d = jour();
    if (!d) return "Choisissez un jour.";
    if (f.date.value < f.date.min) return "Ce jour est déjà passé.";
    if (f.date.value > f.date.max) return "On prend les réservations trois mois à l’avance.";
    if (conge(d)) return "Nous sommes en congés ce jour-là.";
    if (d.getDay() === 1) return "Nous sommes fermés le lundi.";
    if (!creneaux(d).length) return "Pour aujourd’hui, appelez le 05 63 00 00 00.";
    return "";
  };
  const heures = () => {
    const garde = f.heure?.value, t = f.date.value ? erreurDate() : "";
    dit("date", t);
    if (!f.date.value || t) { zone.innerHTML = "<p>Choisissez d’abord un jour où nous sommes ouverts.</p>"; return; }
    zone.innerHTML = creneaux(jour()).map(([n, l]) => `<b>${n}</b>` + l.map((m) => { const v = h(m).replace(/\u00a0/g, " "); return `<label><input type="radio" name="heure" value="${v}"${v === garde ? " checked" : ""}><span>${v}</span></label>`; }).join("")).join("");
  };
  const dit = (n, t) => {
    $("#e-" + n).textContent = t;
    $$(`[name=${n}]`, f).forEach((c) => { if (t) { c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-describedby", "e-" + n); } else { c.removeAttribute("aria-invalid"); c.removeAttribute("aria-describedby"); } });
    return !t;
  };
  const regles = {
    date: erreurDate,
    heure: () => $("[name=heure]:checked", f) || erreurDate() ? "" : "Choisissez une heure.",
    nom: () => f.nom.value.trim() ? "" : "Indiquez votre nom.",
    telephone: () => /^(?:(?:\+|00)33\s?(?:\(0\))?|0)\s?[1-9](?:[\s.-]?\d{2}){4}$/.test(f.telephone.value.trim()) ? "" : "Indiquez un numéro à 10 chiffres.",
  };
  f.date.addEventListener("change", heures);
  f.addEventListener("input", (e) => { const n = e.target.name; if (n === "heure" || (regles[n] && n !== "date" && e.target.getAttribute("aria-invalid"))) dit(n, regles[n]()); });

  // « Réserver jeudi », dans le tableau de la semaine : le prochain jeudi ouvert
  $$(".semaine td a:not([data-tel])").forEach((a) => a.addEventListener("click", () => {
    const j = Number(a.closest("tr").dataset.jour);
    let d = ici(), n = 0;
    while ((d.getDay() !== j || !creneaux(d).length) && n < 60) d = plus(ici(), ++n);
    f.date.value = iso(d);
    heures();
  }));

  const message = (t) => { retour.textContent = t; retour.focus(); };
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    retour.textContent = "";
    if (!Object.keys(regles).map((n) => dit(n, regles[n]())).every(Boolean)) { $("[aria-invalid=true]", f).focus(); return; }
    const c = f.couverts.value, recap = `${nomme(jour())} à ${f.heure.value}, pour ${/pers/.test(c) ? c : c + (c === "1" ? " personne" : " personnes")}`;
    if (!f.dataset.endpoint) { message(`Démonstration : rien n’a été envoyé. Sur le vrai site, la brasserie recevrait votre demande pour ${recap}.`); return; }
    envoi.disabled = true;
    try {
      const r = await fetch(f.dataset.endpoint, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" } });
      if (!r.ok) throw 0;
      message(`C’est noté : ${recap}. On vous appelle dans la journée pour confirmer.`);
      f.reset(); heures();
    } catch { message("L’envoi n’a pas marché. Réessayez dans une minute, ou appelez le 05 63 00 00 00."); }
    envoi.disabled = false;
  });
  new IntersectionObserver(([x]) => $(".barre").classList.toggle("cachee", x.isIntersecting)).observe(f);
})();
