/* ============================================================================
   state.js — L'état du jeu : cabinet (inventaire), florins, soupçon, santé,
   calendrier, grimoire (découvertes), commandes, Grand Œuvre, paradigme,
   améliorations, digestions en cours. Sauvegarde locale.
   ========================================================================== */
(function (A) {
  'use strict';

  var SAVE_KEY = 'athanor.save.v1';
  var uidc = 0;
  function uid() { return 'm' + (Date.now().toString(36)) + (uidc++).toString(36); }
  A.uid = uid;

  /* --- Création d'une instance de matière depuis un modèle ---------------- */
  function matterFrom(tpl, qty) {
    return {
      uid: uid(),
      matterId: tpl.id,           // identité reconnue (null si obscure)
      name: tpl.name,
      sym: tpl.sym,
      col: tpl.col,
      group: tpl.group || 'composes',
      state: tpl.state,
      heat: tpl.heat, dry: tpl.dry,
      comp: { s: tpl.comp.s, m: tpl.comp.m, l: tpl.comp.l },
      purity: tpl.purity,
      traits: (tpl.traits || []).slice(),
      phase: tpl.phase || null,
      qty: qty != null ? qty : 1,
      known: true,
      potency: tpl.potency || 1   // pour la Pierre (multiplication)
    };
  }
  A.matterFrom = matterFrom;

  /* --- État neuf --------------------------------------------------------- */
  function freshState() {
    var inv = [];
    Object.keys(A.MATTERS).forEach(function (id) {
      var tpl = A.MATTERS[id];
      if (tpl.raw && tpl.raw.qty > 0) inv.push(matterFrom(tpl, tpl.raw.qty));
    });

    var st = {
      version: A.VERSION,
      florins: 412,
      suspicion: 38,        // 0..100 (jauge Inquisition)
      health: 100,          // 0..100
      charbon: 14,          // ℔ de charbon
      day: 14,              // jour du calendrier
      dayOfWeek: 2,         // 0=Dim … 6=Sam ; on commence un Mardi (Mars)
      month: 'Mars',
      inventory: inv,
      selectedUid: null,    // matière sélectionnée dans le cabinet
      vessel: 'creuset',    // vase courant
      grimoire: {},         // { matterId: { discovered:true, day:n } }
      ordersDone: {},       // { orderId: true }
      ordersActive: [],     // ids des commandes acceptées
      oeuvrePhase: -1,      // index dans GRAND_OEUVRE atteint (-1 = rien)
      paradigm: 'phlogistique',
      upgrades: {},         // { upgradeId: true }
      assistants: 0,
      maxHeat: 100,
      slots: 1,
      digestions: [],       // procédés lents en cours { id, procId, matterUid, name, daysLeft, ... }
      decknamen: {},        // { name: true } déchiffrés
      stats: { operations: 0, discoveries: 0, transmutations: 0, explosions: 0 },
      log: [],
      tutorialDone: false
    };

    // Première découverte : les matières premières du cabinet sont déjà connues.
    inv.forEach(function (m) { st.grimoire[m.matterId] = { discovered: true, day: 14, raw: true }; });
    // Les commandes d'introduction sont actives d'emblée.
    st.ordersActive = ['ord_calx', 'ord_orfevre'];
    return st;
  }

  A.state = null;

  A.newGame = function () {
    A.state = freshState();
    A.save();
    return A.state;
  };

  /* --- Persistance ------------------------------------------------------- */
  A.save = function () {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(A.state));
      return true;
    } catch (e) { return false; }
  };

  A.load = function () {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (!s || s.version !== A.VERSION) return false;
      A.state = s;
      return true;
    } catch (e) { return false; }
  };

  A.hasSave = function () {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  };

  A.wipe = function () {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  };

  /* --- Journal ----------------------------------------------------------- */
  A.log = function (msg, kind) {
    var s = A.state; if (!s) return;
    s.log.unshift({ day: s.day, msg: msg, kind: kind || 'info' });
    if (s.log.length > 60) s.log.pop();
    if (A.ui && A.ui.toast) A.ui.toast(msg, kind);
    if (A.ui && A.ui.renderLog) A.ui.renderLog();
  };

  /* --- Inventaire -------------------------------------------------------- */
  A.findMatter = function (uid) {
    return A.state.inventory.filter(function (m) { return m.uid === uid; })[0] || null;
  };

  A.selected = function () {
    return A.state.selectedUid ? A.findMatter(A.state.selectedUid) : null;
  };

  // Signature pour fusionner des piles identiques et garder le cabinet lisible.
  function sig(m) {
    return [m.matterId || 'obscur', m.state,
      Math.round(m.comp.s / 5), Math.round(m.comp.m / 5), Math.round(m.comp.l / 5),
      Math.round(m.purity / 6), m.traits.slice().sort().join(',')].join('|');
  }

  A.addMatter = function (m) {
    var s = A.state;
    for (var i = 0; i < s.inventory.length; i++) {
      if (sig(s.inventory[i]) === sig(m)) { s.inventory[i].qty += m.qty; return s.inventory[i]; }
    }
    s.inventory.push(m);
    return m;
  };

  A.consume = function (uid, n) {
    var s = A.state, m = A.findMatter(uid);
    if (!m) return false;
    n = n || 1;
    if (m.qty < n) return false;
    m.qty -= n;
    if (m.qty <= 0) {
      s.inventory = s.inventory.filter(function (x) { return x.uid !== uid; });
      if (s.selectedUid === uid) s.selectedUid = null;
    }
    return true;
  };

  // Dépense d'une matière première par id (pour solvants, ferments…)
  A.spendByMatterId = function (matterId, n) {
    var s = A.state; n = n || 1;
    for (var i = 0; i < s.inventory.length; i++) {
      var m = s.inventory[i];
      if (m.matterId === matterId && m.qty >= n) {
        m.qty -= n;
        if (m.qty <= 0) s.inventory.splice(i, 1);
        return true;
      }
    }
    return false;
  };

  A.countMatterId = function (matterId) {
    return A.state.inventory.reduce(function (a, m) {
      return a + (m.matterId === matterId ? m.qty : 0);
    }, 0);
  };

  /* --- Économie ---------------------------------------------------------- */
  A.addFlorins = function (n) {
    A.state.florins = Math.max(0, A.state.florins + n);
  };
  A.addSuspicion = function (n) {
    A.state.suspicion = Math.max(0, Math.min(100, A.state.suspicion + n));
  };
  A.addHealth = function (n) {
    A.state.health = Math.max(0, Math.min(100, A.state.health + n));
  };
  A.addCharbon = function (n) {
    A.state.charbon = Math.max(0, A.state.charbon + n);
  };

  /* --- Calendrier (§7) --------------------------------------------------- */
  A.advanceDays = function (n) {
    var s = A.state; n = n || 1;
    for (var k = 0; k < n; k++) {
      s.day++;
      s.dayOfWeek = (s.dayOfWeek + 1) % 7;
      // Maturation des digestions / putréfactions en cours
      A.tickDigestions();
      // Dégradation des volatils au repos
      A.degradeMatters();
    }
    A.save();
  };

  A.planetaryToday = function () { return A.PLANETARY_DAYS[A.state.dayOfWeek]; };

  // Bonus si l'on travaille un métal le jour de sa planète.
  A.planetaryBonus = function (matter) {
    if (!matter || !matter.matterId) return 0;
    var pd = A.planetaryToday();
    return (pd && pd.metal === matter.matterId) ? 0.15 : 0;
  };

  /* --- Dégradation au repos (§10.3) -------------------------------------- */
  A.degradeMatters = function () {
    A.state.inventory.forEach(function (m) {
      if (m.traits.indexOf('volatil') >= 0 && m.state !== 'solide') {
        m.qty = Math.max(0, m.qty - 0); // (léger ; on évite de vider trop vite)
        m.purity = Math.max(0, m.purity - 1);
      }
      if (m.traits.indexOf('corrode') >= 0 && Math.random() < 0.15) {
        m.purity = Math.max(0, m.purity - 2);
      }
    });
    A.state.inventory = A.state.inventory.filter(function (m) { return m.qty > 0; });
  };

  /* --- Digestions / putréfactions lentes --------------------------------- */
  A.tickDigestions = function () {
    var s = A.state;
    var still = [];
    s.digestions.forEach(function (d) {
      // Un assistant fait avancer la veille « tout seul » ; sinon il faut du charbon.
      d.daysLeft--;
      if (d.daysLeft <= 0) {
        // Résolution : applique le procédé lent avec une performance moyenne-haute.
        if (A.engine && A.engine.resolveSlow) A.engine.resolveSlow(d);
      } else {
        still.push(d);
      }
    });
    s.digestions = still;
  };

  /* --- Grimoire ---------------------------------------------------------- */
  A.isDiscovered = function (matterId) {
    return !!(A.state.grimoire[matterId] && A.state.grimoire[matterId].discovered);
  };

  A.discover = function (matterId) {
    var s = A.state;
    if (A.isDiscovered(matterId)) return false;
    s.grimoire[matterId] = { discovered: true, day: s.day };
    s.stats.discoveries++;
    return true; // nouvelle découverte
  };

  A.grimoireCompletion = function () {
    var total = 0, found = 0;
    Object.keys(A.MATTERS).forEach(function (id) {
      total++;
      if (A.isDiscovered(id)) found++;
    });
    return { found: found, total: total, pct: Math.round(found / total * 100) };
  };

  /* --- Vérification des phases du Grand Œuvre ---------------------------- */
  A.checkOeuvre = function (matter) {
    var s = A.state;
    if (!matter) return null;
    // On avance jusqu'à la PLUS HAUTE phase satisfaite (on saute les transitoires).
    for (var i = A.GRAND_OEUVRE.length - 1; i > s.oeuvrePhase; i--) {
      var ph = A.GRAND_OEUVRE[i];
      var ok = false;
      if (ph.requires.matter && matter.matterId === ph.requires.matter) ok = true;
      if (ph.requires.trait && matter.traits.indexOf(ph.requires.trait) >= 0) ok = true;
      if (ok) { s.oeuvrePhase = i; return ph; }
    }
    return null;
  };

})(window.ATHANOR = window.ATHANOR || {});
