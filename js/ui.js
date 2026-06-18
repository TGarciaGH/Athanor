/* ============================================================================
   ui.js — Rendu et interactions. Tout le DOM dynamique : cabinet, fiche,
   commandes, cadrans, scène de l'athanor, palette de procédés, modales
   (marché, grimoire, Grand Œuvre, résultat), bandeaux et infobulles.
   ========================================================================== */
(function (A) {
  'use strict';
  var ui = A.ui = {};
  var $ = function (id) { return document.getElementById(id); };
  function elc(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* --- valeur marchande d'une matière ----------------------------------- */
  function matterValue(m) {
    var tpl = m.matterId && A.MATTERS[m.matterId];
    var base = tpl ? ((tpl.raw && tpl.raw.price) || (tpl.buy && tpl.buy.price) || ((tpl.tier || 0) + 1) * 16) : 10;
    var v = Math.round(base * (0.45 + m.purity / 100));
    if (m.matterId === 'or') v = Math.round(80 * (m.purity / 100)) + 10;
    if (m.matterId === 'argent') v = Math.round(40 * (m.purity / 100)) + 6;
    if (m.traits.indexOf('pierre') >= 0) v = 400 * (m.potency || 1);
    return Math.max(2, v);
  }
  ui.matterValue = matterValue;

  /* ======================================================================
     RAFRAÎCHISSEMENT GLOBAL
     ====================================================================== */
  ui.refresh = function () {
    ui.renderHeader();
    ui.renderCabinet();
    ui.renderVessels();
    ui.renderFiche();
    ui.renderCommandes();
    ui.renderGrimoireBar();
    ui.renderStage();
    ui.renderCadrans();
    ui.renderToolbar();
    A.save();
  };

  /* ======================================================================
     EN-TÊTE (florins, soupçon, calendrier, astre)
     ====================================================================== */
  ui.renderHeader = function () {
    var s = A.state;
    var roman = toRoman(s.day);
    $('hud-day').innerHTML = roman + '<span style="font-size:12px;color:#9c7f4a"> jour</span> · ' + s.month;
    var pd = A.planetaryToday();
    $('hud-planet').innerHTML =
      '<div style="font-size:18px;color:' + pd.color + ';line-height:1">' + pd.sym + '</div>' +
      '<div style="font-size:8px;letter-spacing:1px;color:#b07a52;text-transform:uppercase">' + pd.day + '</div>';
    $('hud-susp-fill').style.width = s.suspicion + '%';
    var sf = $('hud-susp-fill');
    sf.style.background = s.suspicion > 75 ? 'linear-gradient(90deg,#8a1c0c,#e03a14)'
      : 'linear-gradient(90deg,#6e4a1c,#b5421e)';
    $('hud-florins').textContent = s.florins;
    $('hud-charbon').textContent = s.charbon.toFixed(0);
    $('hud-health').textContent = s.health;
    $('hud-health').style.color = s.health < 35 ? '#e0483a' : '#cdb8a0';
  };

  /* ======================================================================
     CABINET (inventaire groupé)
     ====================================================================== */
  var GROUPS = [
    { id: 'metaux', label: 'Métaux planétaires' },
    { id: 'mineraux', label: 'Sels & minéraux' },
    { id: 'solvants', label: 'Esprits & solvants' },
    { id: 'composes', label: 'Préparations & calx' },
    { id: 'principes', label: 'Principes & essences' },
    { id: 'oeuvre', label: 'Le Grand Œuvre' },
    { id: 'essences', label: 'Essences élémentaires' }
  ];

  ui.renderCabinet = function () {
    var s = A.state, host = $('cabinet-scroll');
    host.innerHTML = '';
    var byGroup = {};
    s.inventory.forEach(function (m) { (byGroup[m.group] = byGroup[m.group] || []).push(m); });
    GROUPS.forEach(function (g) {
      var items = byGroup[g.id]; if (!items || !items.length) return;
      host.appendChild(groupHeader(g.label));
      var grid = elc('div', 'cab-grid');
      items.forEach(function (m) { grid.appendChild(cabCard(m)); });
      host.appendChild(grid);
    });
    if (!s.inventory.length) host.innerHTML = '<div style="color:#7e673c;font-style:italic;padding:20px">Le cabinet est vide.</div>';
  };

  function groupHeader(label) {
    var d = elc('div', 'cab-grouphdr');
    d.innerHTML = '<span>' + label + '</span><span class="rule"></span>';
    return d;
  }

  function cabCard(m) {
    var sel = A.state.selectedUid === m.uid;
    var card = elc('div', 'cab-card' + (sel ? ' sel' : ''));
    card.title = m.name + (m.known ? '' : ' (à identifier)');
    var qtyTxt = '×' + m.qty;
    card.innerHTML =
      (sel ? '<div class="cab-dot">●</div>' : '') +
      '<div class="cab-row">' +
        '<span class="cab-sym" style="color:' + m.col + '">' + m.sym + '</span>' +
        '<div class="cab-id"><div class="cab-name">' + m.name + '</div>' +
        '<div class="cab-sub">' + stateLabel(m.state) + '</div></div>' +
      '</div>' +
      '<div class="cab-stats"><span>Σ' + m.comp.s + '</span><span>☿' + m.comp.m + '</span><span>□' + m.comp.l + '</span>' +
      '<span class="cab-qty">' + qtyTxt + '</span></div>';
    card.addEventListener('click', function () {
      A.state.selectedUid = (sel ? null : m.uid);
      ui.refresh();
    });
    return card;
  }

  /* ======================================================================
     ÉTAGÈRE DES VASES
     ====================================================================== */
  ui.renderVessels = function () {
    var host = $('vessel-shelf'); if (!host) return;
    host.innerHTML = '';
    Object.keys(A.VESSELS).forEach(function (id) {
      var v = A.VESSELS[id];
      var sel = A.state.vessel === id;
      var d = elc('div', 'vessel' + (sel ? ' sel' : ''));
      d.title = v.name + ' — ' + v.desc;
      d.innerHTML = '<div class="vessel-ico">' + v.sym + '</div><span>' + v.name + '</span>';
      d.addEventListener('click', function () { A.state.vessel = id; ui.refresh(); });
      host.appendChild(d);
    });
  };

  /* ======================================================================
     SCÈNE DE L'ATHANOR — repos / palette de procédés
     ====================================================================== */
  ui.renderStage = function () {
    var host = $('stage-action'); if (!host) return;
    var m = A.selected();
    if (ui._palette) { renderPalette(host, m); return; }
    host.innerHTML = '';
    var plate = elc('div', 'stage-plate');
    if (m) {
      plate.innerHTML =
        '<div class="stage-sel"><span class="stage-sel-sym" style="color:' + m.col + '">' + m.sym + '</span>' +
        '<span>Matière au creuset : <b>' + m.name + '</b> · ' + stateLabel(m.state) + '</span></div>' +
        '<button class="btn-primary" id="btn-operate">⚗ Opérer cette matière</button>';
    } else {
      plate.innerHTML =
        '<span class="ember-dot"></span>' +
        '<span class="stage-rest">Athanor au repos · braises couvées — choisis une matière dans le cabinet</span>';
    }
    host.appendChild(plate);
    var ob = $('btn-operate');
    if (ob) ob.addEventListener('click', function () { ui._palette = true; ui.renderStage(); });
  };

  function renderPalette(host, m) {
    host.innerHTML = '';
    var wrap = elc('div', 'palette');
    if (!m) { ui._palette = false; ui.renderStage(); return; }
    var procs = A.engine.availableProcedures(m);
    var head = elc('div', 'palette-head');
    head.innerHTML = '<span>Quel procédé subir à <b style="color:' + m.col + '">' + m.name + '</b> ?</span>' +
      '<button class="palette-back" id="pal-back">← repos</button>';
    wrap.appendChild(head);
    var grid = elc('div', 'palette-grid');
    procs.forEach(function (p) {
      var c = elc('button', 'proc-card');
      c.innerHTML = '<div class="proc-top"><span class="proc-sym">' + p.sym + '</span><span class="proc-name">' + p.name + '</span></div>' +
        '<div class="proc-sens">' + p.sensation + '</div>' +
        '<div class="proc-eff">' + p.effet + '</div>';
      c.addEventListener('click', function () { ui.startProcedure(p.id, m); });
      grid.appendChild(c);
    });
    if (!procs.length) grid.innerHTML = '<div class="palette-empty">Aucun procédé ne convient à l’état « ' + stateLabel(m.state) + ' » de cette matière.</div>';
    wrap.appendChild(grid);
    var foot = elc('div', 'palette-foot');
    foot.innerHTML = 'Vase : <b>' + A.VESSELS[A.state.vessel].name + '</b> · Astre : <b>' + A.planetaryToday().planet + '</b>' +
      (A.planetaryBonus(m) ? ' <span class="bonus">(+ bonus planétaire !)</span>' : '');
    wrap.appendChild(foot);
    host.appendChild(wrap);
    $('pal-back').addEventListener('click', function () { ui._palette = false; ui.renderStage(); });
  }

  ui.startProcedure = function (procId, m) {
    var proc = A.PROCEDURES[procId];
    // Vérifs amont
    if (proc.vessels && proc.vessels.indexOf(A.state.vessel) < 0) {
      // averti mais autorisé (malus géré par l'engine)
    }
    if (A.state.charbon <= 0 && procId !== 'separation' && procId !== 'dissolution') {
      ui.toast('Plus de charbon ! Achète-en au marché.', 'bad'); return;
    }
    ui._palette = false;
    var cond = { vessel: A.state.vessel };
    A.state.stats.operations++;
    A.minigames.launch(procId, m, cond, function (perf) {
      ui.completeOperation(procId, m, cond, perf);
    });
  };

  /* ======================================================================
     RÉSOLUTION D'UNE OPÉRATION
     ====================================================================== */
  ui.completeOperation = function (procId, input, cond, perf) {
    if (!perf) { ui._palette = false; ui.refresh(); return; } // annulé
    // la digestion est planifiée dans son mini-jeu (pas de perf retourné via apply)
    var res = A.engine.apply(procId, input, perf, cond);

    if (res.fail) {
      // consommation : un mauvais solvant ne gâche rien ; sinon la matière est perdue
      if (procId === 'putrefaction' || procId === 'fixation') A.consume(input.uid, 1);
      ui.toast(res.fail, 'bad');
      if (res.explosion) { applyDeltas(res); ui.flashDanger(); }
      ui._palette = false; ui.refresh();
      ui.resultModal(procId, input, res, perf);
      return;
    }

    // Consommations
    A.consume(input.uid, 1);
    if ((procId === 'dissolution' || procId === 'ceration') && res.outputs.length && cond.solventMatter) {
      A.spendByMatterId(cond.solventMatter.matterId, 1);
    }
    if (procId === 'projection' && cond.stoneMatter) {
      A.spendByMatterId(cond.stoneMatter.matterId, 1);
    }
    if (procId === 'conjonction' && cond.secondMatter && res.consumeSecond) {
      A.consume(cond.secondMatter.uid, 1);
    }

    // Charbon : calcination/sublimation déjà drainés en direct
    if (procId !== 'calcination' && procId !== 'sublimation') A.addCharbon(-res.charbon);

    // Économie & santé
    applyDeltas(res);

    // Ajout des produits
    res.outputs.forEach(function (o) { A.addMatter(o); });

    // Avance du temps (procédés rapides : quelques heures → 1 jour symbolique)
    A.advanceDays(1);

    ui._palette = false;
    ui.refresh();
    ui.resultModal(procId, input, res, perf);

    // Événements
    if (res.discoveries.length) res.discoveries.forEach(function (id) {
      ui.toast('Découverte ! « ' + A.MATTERS[id].name +' » inscrite au grimoire.', 'good');
    });
    if (res.oeuvre) ui.oeuvreEvent(res.oeuvre);
    if (res.paradigmShift) ui.paradigmModal();
    if (res.transmutation) ui.toast('Transmutation ! Le métal vil devient noble.', 'good');
    checkEndStates();
  };

  function applyDeltas(res) {
    A.addFlorins(res.florins);
    A.addSuspicion(res.suspicion);
    A.addHealth(res.health);
  }

  function checkEndStates() {
    var s = A.state;
    if (s.suspicion >= 100) {
      ui.bigModal('☩ L’Inquisition', 'Les soupçons ont débordé. Les huissiers du Saint-Office scellent ton laboratoire. ' +
        'Tes secrets partent en fumée.', 'Recommencer', function () { A.newGame(); ui.refresh(); });
    } else if (s.health <= 0) {
      ui.bigModal('☠ Les vapeurs', 'Mercure, arsenic, fumées… ton corps a cédé aux poisons de l’art. ' +
        'L’atelier se tait à jamais.', 'Recommencer', function () { A.newGame(); ui.refresh(); });
    }
  }

  /* ======================================================================
     FICHE DE MATIÈRE (panneau droit)
     ====================================================================== */
  ui.renderFiche = function () {
    var host = $('fiche-body'); if (!host) return;
    var m = A.selected();
    if (!m) {
      host.innerHTML = '<div class="fiche-empty">Sélectionne une matière du cabinet pour lire sa fiche : ' +
        'tempérament, composition (tria prima), état, pureté et particularités.</div>';
      return;
    }
    var tpl = m.matterId && A.MATTERS[m.matterId];
    var tagState = m.known ? (tpl && tpl.raw ? 'Minerai brut' : 'Préparation') : 'À identifier';
    host.innerHTML =
      // identité
      '<div class="fiche-id">' +
        '<div class="fiche-orb" style="color:' + m.col + '">' + m.sym + '</div>' +
        '<div class="fiche-id-txt">' +
          '<div class="fiche-name">' + m.name + '</div>' +
          '<div class="fiche-sub">' + (tpl && tpl.planet ? tpl.planet + ' · ' : '') + stateLabel(m.state) + '</div>' +
          '<div class="fiche-tag">' + tagState + (m.phase ? ' · ' + m.phase : '') + '</div>' +
        '</div>' +
        '<div class="fiche-val">' + matterValue(m) + ' fl<small>×' + m.qty + '</small></div>' +
      '</div>' +
      // composition
      '<div class="fiche-lbl">Composition · tria prima</div>' +
      compBar('🜍 Soufre · l’âme', m.comp.s, '#8a3618', '#d35a2e') +
      compBar('☿ Mercure · l’esprit', m.comp.m, '#3a6a7a', '#7db0c2') +
      compBar('□ Sel · le corps', m.comp.l, '#6e5a3a', '#c9b287') +
      // tempérament + pureté
      '<div class="fiche-2col">' +
        '<div><div class="fiche-lbl">Tempérament</div>' + temperPlane(m) + '</div>' +
        '<div class="fiche-rcol">' + statePicker(m) + purityBlock(m) + '</div>' +
      '</div>' +
      // particularités
      '<div class="fiche-lbl">Particularités</div>' +
      '<div class="fiche-traits">' + (m.traits.length ? m.traits.map(traitChip).join('') :
        '<span class="trait-chip muted">Aucune particularité notable.</span>') + '</div>' +
      (tpl ? '<div class="fiche-lore">' + tpl.lore + '</div>' : '');
  };

  function compBar(label, val, c1, c2) {
    return '<div class="comp"><div class="comp-top"><span>' + label + '</span><span>' + val + '</span></div>' +
      '<div class="comp-track"><div class="comp-fill" style="width:' + val + '%;background:linear-gradient(90deg,' + c1 + ',' + c2 + ')"></div></div></div>';
  }

  function temperPlane(m) {
    // x: gauche=sec(+) … droite=humide(-) ; y: haut=chaud(+) … bas=froid(-)
    var x = 50 - (m.dry / 100) * 42;
    var y = 50 - (m.heat / 100) * 42;
    var lbl = (m.heat >= 0 ? 'Chaud' : 'Froid') + '·' + (m.dry >= 0 ? 'Sec' : 'Humide');
    return '<div class="plane">' +
      '<span class="pl-c tl">🜂 Feu</span><span class="pl-c tr">🜁 Air</span>' +
      '<span class="pl-c bl">🜃 Terre</span><span class="pl-c br">🜄 Eau</span>' +
      '<div class="pl-ax-v"></div><div class="pl-ax-h"></div>' +
      '<div class="pl-marker" style="left:' + x + '%;top:' + y + '%"></div>' +
      '</div><div class="plane-lbl">' + lbl + '</div>';
  }

  function statePicker(m) {
    var states = [['solide', 'Solide'], ['liquide', 'Liquide'], ['calx', 'Calx'], ['esprit', 'Esprit'], ['gazeux', 'Gaz'], ['cire', 'Cire']];
    return '<div class="fiche-lbl">État</div><div class="state-row">' +
      states.filter(function (st) { return st[0] === m.state || ['solide', 'liquide', 'calx', 'esprit'].indexOf(st[0]) >= 0; })
        .map(function (st) {
          return '<span class="state-chip' + (st[0] === m.state ? ' on' : '') + '">' + st[1] + '</span>';
        }).join('') + '</div>';
  }

  function purityBlock(m) {
    var col = m.purity >= 80 ? '#5e8a4a' : m.purity >= 50 ? '#c8951e' : '#c46a30';
    var note = m.purity >= 85 ? 'Pur — propre aux opérations fines.'
      : m.purity >= 55 ? 'Acceptable — quelques scories.'
      : 'Impur — calcination conseillée.';
    return '<div class="fiche-lbl pure-lbl">Pureté <span style="color:' + col + '">' + m.purity + ' / 100</span></div>' +
      '<div class="comp-track"><div class="comp-fill" style="width:' + m.purity + '%;background:linear-gradient(90deg,#6e4a1c,' + col + ')"></div></div>' +
      '<div class="pure-note">' + note + '</div>';
  }

  function traitChip(t) {
    var tr = A.TRAITS[t]; if (!tr) return '<span class="trait-chip">' + t + '</span>';
    return '<span class="trait-chip" title="' + tr.desc + '" style="color:' + tr.col + '">' + tr.name + '</span>';
  }

  /* ======================================================================
     COMMANDES
     ====================================================================== */
  ui.renderCommandes = function () {
    var host = $('commande-body'); if (!host) return;
    var s = A.state;
    var actives = s.ordersActive.map(function (id) {
      return A.ORDERS.filter(function (o) { return o.id === id; })[0];
    }).filter(Boolean);
    if (!actives.length) { host.innerHTML = '<div class="fiche-empty">Aucune commande en cours. Le grimoire et le Grand Œuvre t’attendent.</div>'; return; }
    host.innerHTML = actives.map(function (o) {
      var can = A.engine.canDeliver(o);
      var targetName = A.MATTERS[o.target] ? A.MATTERS[o.target].name : o.target;
      return '<div class="order' + (can ? ' ready' : '') + '">' +
        '<div class="order-top"><div class="order-ico">' + o.sym + '</div>' +
        '<div class="order-id"><div class="order-title">' + o.title + '</div>' +
        '<div class="order-client">' + o.client + '</div></div>' +
        '<div class="order-reward">+' + o.reward.florins + ' fl<small>+ réput.</small></div></div>' +
        '<div class="order-desc">' + o.desc + '</div>' +
        '<div class="order-target">Cible : <b>' + targetName + '</b>' +
          (A.isDiscovered(o.target) ? '' : ' <span class="muted">(à découvrir)</span>') + '</div>' +
        '<div class="order-hint">💡 ' + o.hint + '</div>' +
        (can ? '<button class="btn-primary order-deliver" data-ord="' + o.id + '">✦ Livrer</button>' : '') +
        '</div>';
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('.order-deliver'), function (b) {
      b.addEventListener('click', function () {
        var o = A.ORDERS.filter(function (x) { return x.id === b.getAttribute('data-ord'); })[0];
        A.engine.deliver(o);
        ui.refresh();
      });
    });
  };

  /* ======================================================================
     BARRE DU GRIMOIRE
     ====================================================================== */
  ui.renderGrimoireBar = function () {
    var host = $('grimoire-body'); if (!host) return;
    var c = A.grimoireCompletion();
    host.innerHTML =
      '<div class="grim-ico">📖</div>' +
      '<div class="grim-mid"><div class="grim-top"><span>Grimoire du maître</span><span>' + c.pct + ' %</span></div>' +
      '<div class="comp-track"><div class="comp-fill" style="width:' + c.pct + '%;background:linear-gradient(90deg,#6e5a3a,#d9a93a)"></div></div>' +
      '<div class="grim-sub">' + c.found + ' / ' + c.total + ' substances · phase : ' +
      (A.state.oeuvrePhase >= 0 ? A.GRAND_OEUVRE[A.state.oeuvrePhase].name : 'Œuvre non commencée') + '</div></div>' +
      '<button class="grim-open" id="grim-open">Ouvrir</button>';
    $('grim-open').addEventListener('click', ui.grimoireModal);
  };

  /* ======================================================================
     CADRANS (conditions)
     ====================================================================== */
  ui.renderCadrans = function () {
    var m = A.selected(), s = A.state;
    // Feu
    setCadran('cadran-feu', '🜂 Feu', s.charbon > 8 ? 'vive' : s.charbon > 0 ? 'tiède' : 'éteint',
      '<div class="cad-bar"><div class="cad-fill" style="width:' + Math.min(100, s.charbon / 30 * 100) + '%"></div></div>' +
      '<div class="cad-note">Charbon : <b style="color:#b89858">' + s.charbon.toFixed(0) + ' ℔</b></div>');
    // Temps
    var digs = s.digestions.length;
    setCadran('cadran-temps', '⧗ Temps', digs ? digs + ' veille(s)' : '— jr',
      '<div class="cad-note">' + (digs
        ? s.digestions.map(function (d) { return d.name + ' · <b>' + d.daysLeft + ' j</b>'; }).join('<br>')
        : 'Aucune digestion programmée.') + '</div>');
    // Vase
    setCadran('cadran-vase', '⚗ Vase', A.VESSELS[s.vessel].name,
      '<div class="cad-vessels">' + Object.keys(A.VESSELS).slice(0, 7).map(function (id) {
        return '<span class="cad-v' + (s.vessel === id ? ' on' : '') + '" data-v="' + id + '" title="' + A.VESSELS[id].name + '">' + A.VESSELS[id].sym + '</span>';
      }).join('') + '</div><div class="cad-note">' + A.VESSELS[s.vessel].desc + '</div>');
    // Dosage
    setCadran('cadran-dosage', '⚖ Dosage', m ? '1 ℥' : '—',
      '<div class="cad-note">' + (s.upgrades.balance ? 'Balance de précision · ±¼ ℈' : 'Balance d’apothicaire · ±1 ℈') + '</div>');
    // bind vessel chips
    Array.prototype.forEach.call(document.querySelectorAll('.cad-v'), function (c) {
      c.addEventListener('click', function () { A.state.vessel = c.getAttribute('data-v'); ui.refresh(); });
    });
  };

  function setCadran(id, title, value, bodyHtml) {
    var c = $(id); if (!c) return;
    c.innerHTML = '<div class="cad-head"><span>' + title + '</span><span class="cad-val">' + value + '</span></div>' + bodyHtml;
  }

  /* ======================================================================
     BARRE D'OUTILS
     ====================================================================== */
  ui.renderToolbar = function () {
    var host = $('toolbar'); if (!host || host._built) { if (host) updateToolbar(); return; }
    host._built = true;
    host.innerHTML =
      '<button data-act="grimoire" title="Grimoire">📖<span>Grimoire</span></button>' +
      '<button data-act="market" title="Marché">⚖<span>Marché</span></button>' +
      '<button data-act="oeuvre" title="Grand Œuvre">🜂<span>Grand Œuvre</span></button>' +
      '<button data-act="upgrades" title="Améliorations">🛠<span>Atelier</span></button>' +
      '<button data-act="advance" title="Passer un jour">🕰<span>Jour +</span></button>' +
      '<button data-act="journal" title="Journal">📜<span>Journal</span></button>' +
      '<button data-act="menu" title="Menu">⚙<span>Menu</span></button>';
    Array.prototype.forEach.call(host.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-act');
        if (a === 'grimoire') ui.grimoireModal();
        else if (a === 'market') ui.marketModal();
        else if (a === 'oeuvre') ui.oeuvreModal();
        else if (a === 'upgrades') ui.upgradesModal();
        else if (a === 'journal') ui.journalModal();
        else if (a === 'advance') { A.advanceDays(1); A.log('Un jour passe.', 'info'); ui.refresh(); }
        else if (a === 'menu') ui.menuModal();
      });
    });
  };
  function updateToolbar() {}

  /* ======================================================================
     MODALES
     ====================================================================== */
  function openModal(title, sym, inner, wide) {
    closeModal();
    var root = $('modal-root');
    var ov = elc('div', 'modal-ov');
    var box = elc('div', 'modal' + (wide ? ' wide' : ''));
    box.innerHTML = '<div class="modal-head"><span class="modal-sym">' + (sym || '') + '</span>' +
      '<span class="modal-title">' + title + '</span><button class="modal-x">✕</button></div>' +
      '<div class="modal-body"></div>';
    box.querySelector('.modal-body').appendChild(inner);
    ov.appendChild(box); root.appendChild(ov);
    box.querySelector('.modal-x').addEventListener('click', closeModal);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
    return box;
  }
  function closeModal() { var r = $('modal-root'); if (r) r.innerHTML = ''; }
  ui.closeModal = closeModal;

  /* --- Résultat d'opération --------------------------------------------- */
  ui.resultModal = function (procId, input, res, perf) {
    var proc = A.PROCEDURES[procId];
    var inner = elc('div', 'result');
    var q = Math.round((res.quality || 0) * 100);
    var qlabel = q >= 80 ? 'Magistral' : q >= 60 ? 'Bien mené' : q >= 40 ? 'Passable' : q >= 20 ? 'Bâclé' : 'Raté';
    var outs = res.outputs || [];
    inner.innerHTML =
      '<div class="result-q">Exécution : <b>' + qlabel + '</b> <span>(' + q + ' %)</span></div>' +
      (res.note ? '<div class="result-note">' + res.note + '</div>' : '') +
      '<div class="result-flow">' +
        miniMatter(input, 'Avant') +
        '<div class="result-arrow">' + proc.sym + '<small>' + proc.name + '</small>→</div>' +
        '<div class="result-outs">' + (outs.length ? outs.map(function (o) { return miniMatter(o, o.known ? o.name : 'Produit'); }).join('') : '<div class="result-fail">Rien n’a été produit.</div>') + '</div>' +
      '</div>' +
      (res.discoveries.length ? '<div class="result-disc">✦ Découverte : ' +
        res.discoveries.map(function (id) { return '<b>' + A.MATTERS[id].name + '</b>'; }).join(', ') +
        ' — inscrite au grimoire (+' + res.florins + ' fl).</div>' : '') +
      (res.nearHint ? '<div class="result-near">🔥 Le produit « chauffe » vers une région connue : <b>' + res.nearHint.name + '</b>. Affine ton chemin…</div>' : '') +
      (res.transmutation ? '<div class="result-disc">☉ Transmutation accomplie !</div>' : '') +
      '<button class="btn-primary result-ok">Poursuivre l’Œuvre</button>';
    var box = openModal('Au sortir du vase', proc.sym, inner);
    inner.querySelector('.result-ok').addEventListener('click', closeModal);
  };

  function miniMatter(m, label) {
    return '<div class="mini-matter"><div class="mini-label">' + label + '</div>' +
      '<div class="mini-orb" style="color:' + (m.col || '#cdb8a0') + '">' + (m.sym || '✷') + '</div>' +
      '<div class="mini-name">' + (m.name || 'Matière') + '</div>' +
      '<div class="mini-stats">Σ' + m.comp.s + ' ☿' + m.comp.m + ' □' + m.comp.l + '</div>' +
      '<div class="mini-pure">' + stateLabel(m.state) + ' · pureté ' + m.purity + '</div></div>';
  }

  /* --- Grimoire ---------------------------------------------------------- */
  ui.grimoireModal = function () {
    var inner = elc('div', 'grimoire');
    var c = A.grimoireCompletion();
    var groups = {};
    Object.keys(A.MATTERS).forEach(function (id) {
      var t = A.MATTERS[id]; (groups[t.group] = groups[t.group] || []).push(t);
    });
    var html = '<div class="grim-progress">Complétion : <b>' + c.pct + ' %</b> (' + c.found + '/' + c.total + ')</div>';
    GROUPS.forEach(function (g) {
      var arr = groups[g.id]; if (!arr) return;
      html += '<div class="grim-grouphdr">' + g.label + '</div><div class="grim-grid">';
      arr.forEach(function (t) {
        var known = A.isDiscovered(t.id);
        html += '<div class="grim-entry' + (known ? '' : ' locked') + '" data-m="' + t.id + '">' +
          '<span class="grim-sym" style="color:' + (known ? t.col : '#3a2b13') + '">' + (known ? t.sym : '?') + '</span>' +
          '<span class="grim-name">' + (known ? t.name : '◌◌◌◌') + '</span></div>';
      });
      html += '</div>';
    });
    // Decknamen
    html += '<div class="grim-grouphdr">Decknamen · noms-couvertures</div><div class="grim-deck">';
    A.DECKNAMEN.forEach(function (d) {
      var rev = A.isDiscovered(d.reveals);
      html += '<div class="deck' + (rev ? ' rev' : '') + '"><b>' + d.name + '</b> — ' +
        (rev ? d.text + ' <i>(→ ' + A.MATTERS[d.reveals].name + ')</i>' : '<span class="muted">déchiffre cette matière pour révéler le sens…</span>') + '</div>';
    });
    html += '</div>';
    inner.innerHTML = html;
    Array.prototype.forEach.call(inner.querySelectorAll('.grim-entry:not(.locked)'), function (e) {
      e.addEventListener('click', function () { ui.matterFicheModal(e.getAttribute('data-m')); });
    });
    openModal('Grimoire du maître', '📖', inner, true);
  };

  ui.matterFicheModal = function (id) {
    var t = A.MATTERS[id];
    var m = A.matterFrom(t, 1);
    var inner = elc('div', 'fiche-modal');
    inner.innerHTML =
      '<div class="fiche-id"><div class="fiche-orb" style="color:' + t.col + '">' + t.sym + '</div>' +
      '<div class="fiche-id-txt"><div class="fiche-name">' + t.name + '</div>' +
      '<div class="fiche-sub">' + (t.planet ? t.planet + ' · ' : '') + stateLabel(t.state) + '</div></div></div>' +
      compBar('🜍 Soufre', t.comp.s, '#8a3618', '#d35a2e') +
      compBar('☿ Mercure', t.comp.m, '#3a6a7a', '#7db0c2') +
      compBar('□ Sel', t.comp.l, '#6e5a3a', '#c9b287') +
      '<div class="fiche-2col"><div>' + temperPlane(m) + '</div><div class="fiche-rcol">' + purityBlock(m) + '</div></div>' +
      '<div class="fiche-traits">' + (t.traits || []).map(traitChip).join('') + '</div>' +
      '<div class="fiche-lore">' + t.lore + '</div>';
    openModal('Fiche · ' + t.name, t.sym, inner);
  };

  /* --- Marché ------------------------------------------------------------ */
  ui.marketModal = function () {
    var inner = elc('div', 'market');
    function buyList() {
      var rows = '<div class="market-sec">Acheter — matières premières</div><div class="market-grid">';
      rows += '<div class="market-item"><span class="mk-sym" style="color:#c8821e">🜂</span>' +
        '<span class="mk-name">Charbon de bois <small>10 ℔</small></span>' +
        '<button class="mk-buy" data-buy="charbon">28 fl</button></div>';
      Object.keys(A.MATTERS).forEach(function (id) {
        var t = A.MATTERS[id];
        var price = (t.raw && t.raw.price) || (t.buy && t.buy.price);
        if (!price) return;
        if (t.tier && t.tier > 1 && !A.isDiscovered(id) && !(t.raw)) return; // avancées : cachées tant que non découvertes
        rows += '<div class="market-item"><span class="mk-sym" style="color:' + t.col + '">' + t.sym + '</span>' +
          '<span class="mk-name">' + t.name + ' <small>' + stateLabel(t.state) + '</small></span>' +
          '<button class="mk-buy" data-buy="' + id + '">' + price + ' fl</button></div>';
      });
      return rows + '</div>';
    }
    function sellList() {
      var rows = '<div class="market-sec">Vendre — ton cabinet</div><div class="market-grid">';
      A.state.inventory.forEach(function (m) {
        var v = matterValue(m);
        rows += '<div class="market-item"><span class="mk-sym" style="color:' + m.col + '">' + m.sym + '</span>' +
          '<span class="mk-name">' + m.name + ' <small>×' + m.qty + '</small></span>' +
          '<button class="mk-sell" data-sell="' + m.uid + '">' + v + ' fl</button></div>';
      });
      return rows + '</div>';
    }
    inner.innerHTML = '<div class="market-head">Bourse : <b>' + A.state.florins + ' florins</b></div>' +
      '<div class="market-cols"><div class="market-col">' + buyList() + '</div>' +
      '<div class="market-col">' + sellList() + '</div></div>';
    var box = openModal('Le marché', '⚖', inner, true);
    function rebind() {
      Array.prototype.forEach.call(box.querySelectorAll('.mk-buy'), function (b) {
        b.addEventListener('click', function () { ui.buy(b.getAttribute('data-buy')); ui.marketModal(); });
      });
      Array.prototype.forEach.call(box.querySelectorAll('.mk-sell'), function (b) {
        b.addEventListener('click', function () { ui.sell(b.getAttribute('data-sell')); ui.marketModal(); });
      });
    }
    rebind();
  };

  ui.buy = function (what) {
    var s = A.state;
    if (what === 'charbon') {
      if (s.florins < 28) return ui.toast('Pas assez de florins.', 'bad');
      A.addFlorins(-28); A.addCharbon(10); ui.toast('+10 ℔ de charbon.', 'good'); ui.refresh(); return;
    }
    var t = A.MATTERS[what];
    var price = (t.raw && t.raw.price) || (t.buy && t.buy.price);
    if (s.florins < price) return ui.toast('Pas assez de florins.', 'bad');
    A.addFlorins(-price);
    A.addMatter(A.matterFrom(t, 1));
    A.discover(t.id);
    ui.toast('Acheté : ' + t.name + '.', 'good');
    ui.refresh();
  };

  ui.sell = function (uid) {
    var m = A.findMatter(uid); if (!m) return;
    var v = matterValue(m);
    A.consume(uid, 1); A.addFlorins(v);
    ui.toast('Vendu : ' + m.name + ' (+' + v + ' fl).', 'good');
    ui.refresh();
  };

  /* --- Améliorations / Atelier ------------------------------------------ */
  ui.upgradesModal = function () {
    var inner = elc('div', 'upgrades');
    inner.innerHTML = '<div class="market-head">Atelier — florins : <b>' + A.state.florins + '</b></div>' +
      A.UPGRADES.map(function (u) {
        var owned = A.state.upgrades[u.id];
        return '<div class="upg' + (owned ? ' owned' : '') + '"><div class="upg-ico">' + u.sym + '</div>' +
          '<div class="upg-mid"><div class="upg-name">' + u.name + '</div><div class="upg-desc">' + u.desc + '</div></div>' +
          (owned ? '<div class="upg-owned">acquis</div>' : '<button class="upg-buy" data-u="' + u.id + '">' + u.price + ' fl</button>') +
          '</div>';
      }).join('');
    var box = openModal('Améliorations du laboratoire', '🛠', inner, true);
    Array.prototype.forEach.call(box.querySelectorAll('.upg-buy'), function (b) {
      b.addEventListener('click', function () { ui.buyUpgrade(b.getAttribute('data-u')); ui.upgradesModal(); });
    });
  };

  ui.buyUpgrade = function (id) {
    var u = A.UPGRADES.filter(function (x) { return x.id === id; })[0];
    var s = A.state;
    if (s.upgrades[id]) return;
    if (s.florins < u.price) return ui.toast('Pas assez de florins.', 'bad');
    A.addFlorins(-u.price); s.upgrades[id] = true;
    if (u.effect.slots) s.slots += u.effect.slots;
    if (u.effect.maxHeat) s.maxHeat += u.effect.maxHeat;
    if (u.effect.assistant) s.assistants += u.effect.assistant;
    ui.toast('Acquis : ' + u.name + '.', 'good');
    ui.refresh();
  };

  /* --- Grand Œuvre ------------------------------------------------------- */
  ui.oeuvreModal = function () {
    var inner = elc('div', 'oeuvre');
    inner.innerHTML = '<div class="oeuvre-intro">« Solve et Coagula. » Le fil rouge : reconstituer le Grand Œuvre du maître, ' +
      'phase par phase, jusqu’à la Pierre.</div>' +
      '<div class="oeuvre-track">' + A.GRAND_OEUVRE.map(function (ph, i) {
        var done = A.state.oeuvrePhase >= i;
        var cur = A.state.oeuvrePhase + 1 === i;
        return '<div class="oeuvre-step' + (done ? ' done' : '') + (cur ? ' cur' : '') + '">' +
          '<div class="oeuvre-dot" style="background:' + (done ? ph.color : '#1a120b') + ';border-color:' + ph.color + '">' + ph.sym + '</div>' +
          '<div class="oeuvre-txt"><div class="oeuvre-name">' + ph.name + (done ? ' ✓' : '') + '</div>' +
          '<div class="oeuvre-desc">' + ph.desc + '</div>' +
          (done ? '<div class="oeuvre-reward">' + ph.reward + '</div>' : '<div class="oeuvre-req muted">À accomplir.</div>') +
          '</div></div>';
      }).join('') + '</div>' +
      '<div class="oeuvre-para">Paradigme courant : <b>' + A.PARADIGM[A.state.paradigm].name + '</b> — ' +
      A.PARADIGM[A.state.paradigm].note + '</div>';
    openModal('Le Grand Œuvre', '🜂', inner, true);
  };

  ui.oeuvreEvent = function (ph) {
    ui.bigModal(ph.name.toUpperCase(), ph.desc + '\n\n' + ph.reward, 'Contempler', closeModal, ph.color);
    A.log('Grand Œuvre — phase franchie : ' + ph.name + '.', 'good');
  };

  ui.paradigmModal = function () {
    ui.bigModal('Le voile se déchire', 'Tu as isolé l’air vital — l’OXYGÈNE. La calcination ne « chasse » pas le phlogistique : ' +
      'elle FIXE cet air, et la calx pèse plus que le métal ! Le grimoire se corrige de lui-même. ' +
      'Tes calcinations gagnent en rendement.', 'Recadrer la théorie', closeModal, '#bfe8ff');
  };

  /* --- Journal ----------------------------------------------------------- */
  ui.journalModal = function () {
    var inner = elc('div', 'journal');
    inner.innerHTML = A.state.log.length ? A.state.log.map(function (l) {
      return '<div class="jrnl ' + l.kind + '"><span class="jrnl-day">' + toRoman(l.day) + '</span> ' + l.msg + '</div>';
    }).join('') : '<div class="fiche-empty">Le journal est vierge.</div>';
    openModal('Journal du laboratoire', '📜', inner);
  };

  /* --- Menu -------------------------------------------------------------- */
  ui.menuModal = function () {
    var inner = elc('div', 'menu-modal');
    inner.innerHTML =
      '<button class="menu-btn" data-m="save">💾 Sauvegarder</button>' +
      '<button class="menu-btn" data-m="help">❔ Comment jouer</button>' +
      '<button class="menu-btn danger" data-m="new">🔥 Nouvelle partie</button>';
    var box = openModal('Menu', '⚙', inner);
    box.querySelector('[data-m="save"]').addEventListener('click', function () { A.save(); ui.toast('Partie sauvegardée.', 'good'); });
    box.querySelector('[data-m="help"]').addEventListener('click', ui.helpModal);
    box.querySelector('[data-m="new"]').addEventListener('click', function () {
      if (confirm('Tout recommencer ? La partie actuelle sera perdue.')) { A.newGame(); closeModal(); ui.refresh(); }
    });
  };

  ui.helpModal = function () {
    var inner = elc('div', 'help');
    inner.innerHTML =
      '<p><b>Athanor</b> n’est pas un jeu de recettes : on <b>transforme la matière</b>. ' +
      'Chaque substance porte des attributs (tempérament, tria prima Σ/☿/□, état, pureté) qui se déplacent à chaque opération.</p>' +
      '<ol>' +
      '<li>Choisis une <b>matière</b> dans le cabinet (à gauche).</li>' +
      '<li>Clique <b>« Opérer »</b> sur l’athanor, puis choisis un des <b>douze procédés</b>.</li>' +
      '<li>Règle le <b>vase</b> (cadran Vase) et joue le <b>mini-jeu</b> : c’est ta maîtrise qui décide du résultat.</li>' +
      '<li>Le produit obtenu peut tomber dans une <b>région connue</b> → découverte au <b>grimoire</b>.</li>' +
      '<li>Livre les <b>commandes</b> (panneau droit) pour des florins, baisse les <b>soupçons</b>, achète au <b>marché</b>.</li>' +
      '<li>Gravis le <b>Grand Œuvre</b> : nigredo → albedo → citrinitas → rubedo → la Pierre.</li>' +
      '</ol>' +
      '<p class="muted">Astuce : travailler un métal le <b>jour de sa planète</b> (calendrier) octroie un bonus. ' +
      'Le bon <b>solvant</b> est la clef de la dissolution : l’or ne cède qu’à l’eau royale. Surchauffer une calcination <b>tue l’âme</b> (Σ→0).</p>';
    openModal('Comment jouer', '❔', inner, true);
  };

  /* --- Grande modale narrative ------------------------------------------ */
  ui.bigModal = function (title, body, btn, cb, color) {
    closeModal();
    var root = $('modal-root');
    var ov = elc('div', 'modal-ov');
    var box = elc('div', 'big-modal');
    if (color) box.style.boxShadow = '0 0 60px ' + color + '55, inset 0 0 40px rgba(0,0,0,.6)';
    box.innerHTML = '<div class="big-title" ' + (color ? 'style="color:' + color + '"' : '') + '>' + title + '</div>' +
      '<div class="big-body">' + body.replace(/\n/g, '<br>') + '</div>' +
      '<button class="btn-primary big-btn">' + btn + '</button>';
    ov.appendChild(box); root.appendChild(ov);
    box.querySelector('.big-btn').addEventListener('click', function () { closeModal(); if (cb) cb(); });
  };

  /* ======================================================================
     TOASTS & EFFETS
     ====================================================================== */
  ui.toast = function (msg, kind) {
    var root = $('toast-root'); if (!root) return;
    var t = elc('div', 'toast ' + (kind || 'info'), msg);
    root.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400); }, 3600);
  };
  ui.renderLog = function () {};

  ui.flashDanger = function () {
    var f = elc('div', 'danger-flash'); document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 700);
  };

  /* ======================================================================
     UTILITAIRES
     ====================================================================== */
  function stateLabel(s) {
    return { solide: 'Solide', liquide: 'Liquide', gazeux: 'Gazeux', calx: 'Calx', esprit: 'Esprit', cire: 'Cire' }[s] || s;
  }
  ui.stateLabel = stateLabel;

  function toRoman(n) {
    if (n <= 0) return '0';
    var map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
      [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    var r = '';
    map.forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } });
    return r;
  }
  ui.toRoman = toRoman;

})(window.ATHANOR = window.ATHANOR || {});
