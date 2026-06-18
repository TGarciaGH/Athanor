/* ============================================================================
   engine.js — Le cœur alchimique.
   • Transforme la matière selon le procédé et la PERFORMANCE du mini-jeu.
   • Identifie les produits par RÉGION CIBLE (découverte → grimoire).
   • Gère solvants, dangers (explosions, fumées, toxicité), Grand Œuvre.

   Un procédé ne « fabrique » pas un objet : il DÉPLACE les attributs, ou
   SCINDE la matière, ou FIXE un caractère. « Solve et Coagula. »
   ========================================================================== */
(function (A) {
  'use strict';

  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  A.clamp = clamp;

  function normalizeComp(c) {
    c.s = Math.max(0, c.s); c.m = Math.max(0, c.m); c.l = Math.max(0, c.l);
    var t = c.s + c.m + c.l;
    if (t <= 0) { c.s = 0; c.m = 0; c.l = 100; return c; }
    c.s = Math.round(c.s / t * 100);
    c.m = Math.round(c.m / t * 100);
    c.l = 100 - c.s - c.m;
    if (c.l < 0) { c.l = 0; var t2 = c.s + c.m; c.s = Math.round(c.s / t2 * 100); c.m = 100 - c.s; }
    return c;
  }
  A.normalizeComp = normalizeComp;

  /* --- Clone d'une matière (instance d'inventaire) ----------------------- */
  function clone(m) {
    return {
      uid: A.uid(),
      matterId: null, name: 'Matière obscure', sym: '✷', col: '#7e673c',
      group: 'composes', state: m.state,
      heat: m.heat, dry: m.dry,
      comp: { s: m.comp.s, m: m.comp.m, l: m.comp.l },
      purity: m.purity, traits: m.traits.slice(),
      phase: m.phase || null, qty: 1, known: false,
      potency: m.potency || 1,
      origin: m.origin || m.matterId || null,
      originChain: (m.originChain || []).concat(m.matterId ? [m.matterId] : [])
    };
  }

  /* ======================================================================
     IDENTIFICATION — une recette est une RÉGION dans l'espace d'attributs.
     ====================================================================== */
  function regionScore(m, r) {
    var pen = 0, n = 0;
    function axis(val, range) {
      n++;
      if (val < range[0]) pen += (range[0] - val);
      else if (val > range[1]) pen += (val - range[1]);
    }
    if (r.s) axis(m.comp.s, r.s);
    if (r.m) axis(m.comp.m, r.m);
    if (r.l) axis(m.comp.l, r.l);
    if (r.pur) axis(m.purity, r.pur);
    if (r.heat) axis(m.heat, r.heat);
    if (r.dry) axis(m.dry, r.dry);

    var stateOk = true;
    if (r.state) {
      var arr = Array.isArray(r.state) ? r.state : [r.state];
      stateOk = arr.indexOf(m.state) >= 0;
    }
    var traitsOk = true;
    if (r.traits) traitsOk = r.traits.every(function (t) { return m.traits.indexOf(t) >= 0; });

    var fromOk = true;
    if (r.from) {
      fromOk = (m.origin === r.from) ||
               (m.originChain && m.originChain.indexOf(r.from) >= 0);
    }
    var inside = stateOk && traitsOk && fromOk && pen === 0;
    var dist = pen / ((n * 100) || 1);
    if (!stateOk) dist += 0.6;
    if (!traitsOk) dist += 0.6;
    if (!fromOk) dist += 0.3;
    return { inside: inside, dist: dist, spec: countConstraints(r) };
  }

  function countConstraints(r) {
    var c = 0;
    ['s', 'm', 'l', 'pur', 'heat', 'dry'].forEach(function (k) { if (r[k]) c++; });
    if (r.state) c++;
    if (r.traits) c += r.traits.length;
    if (r.from) c += 2;
    return c;
  }

  // Renvoie { match: matterId|null, nearest: matterId, nearestDist }
  function identify(m) {
    var best = null, bestSpec = -1;
    var nearest = null, nearestDist = 1e9;
    Object.keys(A.MATTERS).forEach(function (id) {
      var tpl = A.MATTERS[id];
      if (!tpl.region) return;
      var rs = regionScore(m, tpl.region);
      if (rs.dist < nearestDist) { nearestDist = rs.dist; nearest = id; }
      if (rs.inside && rs.spec > bestSpec) { best = id; bestSpec = rs.spec; }
    });
    return { match: best, nearest: nearest, nearestDist: nearestDist };
  }
  A.identify = identify;

  // Applique l'identité d'un modèle à une instance produite (sans écraser ses
  // valeurs numériques réelles : on adopte le NOM, pas les chiffres).
  function adoptIdentity(m, tplId) {
    var tpl = A.MATTERS[tplId];
    m.matterId = tpl.id;
    m.name = tpl.name; m.sym = tpl.sym; m.col = tpl.col; m.group = tpl.group;
    m.phase = tpl.phase || m.phase;
    m.known = true;
    // Union des particularités définitoires
    (tpl.traits || []).forEach(function (t) {
      if (['pierre', 'pigment', 'medicinal', 'ferment', 'irise', 'toxique',
           'amalgame', 'incorruptible', 'catalyseur'].indexOf(t) >= 0 &&
          m.traits.indexOf(t) < 0) m.traits.push(t);
    });
  }

  // Finalise un produit : identification, découverte, hint de proximité.
  function finalize(m, results) {
    var id = identify(m);
    if (id.match) {
      adoptIdentity(m, id.match);
      // Une phase du Grand Œuvre peut-elle être franchie ? (à chaque obtention)
      var ph = A.checkOeuvre(m);
      if (ph) results.oeuvre = ph;
      var isNew = A.discover(id.match);
      if (isNew) {
        results.discoveries.push(id.match);
        // Bonus de première découverte (§8) — appliqué par l'appelant.
        var tpl = A.MATTERS[id.match];
        var bonus = 12 + (tpl.tier || 0) * 8;
        results.florins += bonus;
        // Paradigme : découvrir l'oxygène bascule la théorie
        if (id.match === 'oxygene' && A.state.paradigm !== 'oxygene') {
          A.state.paradigm = 'oxygene';
          results.paradigmShift = true;
        }
      }
    } else if (id.nearest && id.nearestDist < 0.18) {
      // « Ça chauffe » vers une région connue
      results.nearHint = A.MATTERS[id.nearest];
      results.nearDist = id.nearestDist;
    }
    return m;
  }

  /* ======================================================================
     CONDITIONS — vase, astre, améliorations modulent la performance.
     ====================================================================== */
  function effScore(proc, perf, input, cond) {
    var q = perf.score != null ? perf.score : 0.5;
    // Bonus de vase adéquat (§5.2)
    if (cond && cond.vessel) {
      if (proc.vessels && proc.vessels.indexOf(cond.vessel) >= 0) q += 0.08;
      else q -= 0.10;
    }
    // Bonus planétaire (§9)
    q += A.planetaryBonus(input);
    // Améliorations
    var s = A.state;
    if (s.upgrades.mortier && (proc.id === 'calcination' || proc.id === 'dissolution')) q += 0.06;
    if (s.upgrades.refroidisseur && proc.id === 'coagulation') q += 0.10;
    if (s.upgrades.balance) q += 0.04;
    // Trait saturnin : ralentit (rendement un peu moindre mais plus de marge)
    if (input.traits.indexOf('saturnin') >= 0) q -= 0.03;
    return clamp(q, 0, 1);
  }

  /* ======================================================================
     SOLVANTS — quel solvant dissout quoi (§6.4).
     ====================================================================== */
  function canDissolve(target, solvent) {
    var sv = solvent.traits;
    // Le vif-argent ne dissout pas : il amalgame les métaux.
    if (solvent.matterId === 'vifargent' || sv.indexOf('amalgame') >= 0) {
      return (target.group === 'metaux');
    }
    // L'or et le platine : seule l'eau royale.
    if (target.matterId === 'or' || target.traits.indexOf('incorruptible') >= 0 ||
        target.traits.indexOf('infusible') >= 0) {
      return sv.indexOf('dissoutor') >= 0;
    }
    // L'argent : aqua fortis ou regia.
    if (target.matterId === 'argent' || target.traits.indexOf('lunaire') >= 0) {
      return sv.indexOf('dissoutargent') >= 0 || sv.indexOf('dissoutor') >= 0;
    }
    // Le reste : tout acide ou esprit dissout sels, calx et métaux vils.
    return sv.indexOf('acide') >= 0 || sv.indexOf('esprit') >= 0;
  }
  A.canDissolve = canDissolve;

  /* ======================================================================
     LES TRANSFORMATIONS (une par procédé)
     Chaque fn(m, q, perf, cond, results) renvoie un tableau de sorties.
     ====================================================================== */
  var T = {};

  T.calcination = function (m, q, perf, cond, res) {
    var o = clone(m);
    o.state = 'calx';
    var over = perf.overheat;
    var paraBonus = A.PARADIGM[A.state.paradigm].calcinationBonus || 0;
    o.comp.l += 20 * q;
    o.comp.m -= 10 * q;
    o.comp.s -= (over ? 22 : 8) * q;
    o.purity += 24 * q + paraBonus * 30 - (over ? 8 : 0);
    o.dry += 14 * q;
    o.heat = clamp(o.heat + 6 * q, -100, 100);
    if (over && q < 0.45) o.comp.s = 0; // surchauffe : l'âme brûle
    normalizeComp(o.comp);
    o.purity = clamp(Math.round(o.purity), 0, 100);
    if (o.comp.s <= 2 && o.traits.indexOf('morte') < 0) {
      o.traits = o.traits.filter(function (t) {
        return ['pigment', 'medicinal', 'combustible'].indexOf(t) < 0;
      });
      o.traits.push('morte');
      res.note = 'La matière est morte : son âme (Σ) a brûlé.';
    }
    // Fumées → soupçon (aggravé pour soufre/toxiques)
    var smoke = 2 + (m.traits.indexOf('combustible') >= 0 ? 2 : 0) +
                (m.traits.indexOf('toxique') >= 0 ? 2 : 0);
    res.suspicion += smoke;
    if (m.traits.indexOf('toxique') >= 0) res.health -= 3;
    res.charbon = 4;
    return [o];
  };

  T.coagulation = function (m, q, perf, cond, res) {
    var o = clone(m);
    o.state = 'solide';
    o.comp.l += 16 * q;
    o.comp.m -= 6 * q;
    o.purity += 18 * q - (perf.overcool ? 12 : 0);
    o.dry += 8 * q;
    normalizeComp(o.comp);
    o.purity = clamp(Math.round(o.purity), 0, 100);
    if (perf.overcool) { res.note = 'Refroidissement trop vif : cristaux fêlés.'; }
    res.charbon = 1;
    return [o];
  };

  T.fixation = function (m, q, perf, cond, res) {
    if (perf.explode) {
      res.explosion = true;
      res.charbon = 4; res.suspicion += 6; res.health -= 8;
      res.note = 'Le vase a éclaté ! Le laboratoire tremble.';
      A.state.stats.explosions++;
      return [];
    }
    var o = clone(m);
    o.state = 'solide';
    o.comp.m -= 24 * q;     // l'esprit est lié
    o.comp.l += 22 * q;     // dans le corps
    o.purity += 8 * q;
    o.traits = o.traits.filter(function (t) { return t !== 'volatil'; });
    normalizeComp(o.comp);
    o.purity = clamp(Math.round(o.purity), 0, 100);
    res.charbon = 3;
    return [o];
  };

  T.dissolution = function (m, q, perf, cond, res) {
    var solvent = cond.solventMatter;
    if (!solvent) { res.fail = 'Aucun solvant choisi.'; return []; }
    if (!canDissolve(m, solvent)) {
      res.fail = 'Le solvant ne mord pas cette matière : rien ne se dissout.';
      res.consumeSolvent = false;
      return [];
    }
    var amalg = (solvent.matterId === 'vifargent' || solvent.traits.indexOf('amalgame') >= 0);
    var o = clone(m);
    o.state = 'liquide';
    o.comp.m += (amalg ? 30 : 18) * q;     // l'esprit du solvant entre
    o.comp.l -= 8 * q;
    o.heat = clamp(Math.round((o.heat + solvent.heat) / 2), -100, 100);
    o.dry = clamp(Math.round((o.dry + solvent.dry) / 2), -100, 100);
    o.purity = clamp(Math.round(o.purity * (0.7 + 0.3 * q)), 0, 100);
    normalizeComp(o.comp);
    if (amalg) { if (o.traits.indexOf('amalgame') < 0) o.traits.push('amalgame'); }
    else if (solvent.traits.indexOf('acide') >= 0 && o.traits.indexOf('acide') < 0) {
      // la solution est mordante
    }
    res.consumeSolvent = true;
    res.charbon = 0;
    return [o];
  };

  T.distillation = function (m, q, perf, cond, res) {
    var cap = perf.captured || 'coeur';
    // Distillat (volatil) — le cœur si bien capté
    var d = clone(m);
    d.state = (m.state === 'esprit' || m.comp.m > 45) ? 'esprit' : 'liquide';
    d.comp.m += 28 * q; d.comp.l -= 16 * q; d.comp.s -= 6 * q;
    d.purity += 26 * q;
    if (cap === 'tetes') { d.purity -= 18; d.traits.push('toxique'); res.note = 'Têtes captées : distillat âcre.'; }
    if (cap === 'queues') { d.purity -= 14; d.comp.l += 14; res.note = 'Queues captées : distillat lourd.'; }
    d.heat = clamp(d.heat + 8 * q, -100, 100);
    d.dry = clamp(d.dry - 10 * q, -100, 100);
    normalizeComp(d.comp);
    d.purity = clamp(Math.round(d.purity), 0, 100);

    // Résidu fixe — caput mortuum
    var r = clone(m);
    r.state = 'calx';
    r.comp.l += 26 * q; r.comp.m -= 24 * q; r.comp.s += 4 * q;
    r.purity = clamp(Math.round(r.purity * (0.8 + 0.2 * q)), 0, 100);
    r.dry = clamp(r.dry + 16 * q, -100, 100);
    normalizeComp(r.comp);
    res.charbon = 3;
    res.secondary = r;
    return [d, r];
  };

  T.sublimation = function (m, q, perf, cond, res) {
    var o = clone(m);
    o.state = (m.state === 'calx') ? 'calx' : 'solide';
    o.purity += 28 * q;
    // concentre le principe dominant volatil
    if (m.comp.s >= m.comp.m) o.comp.s += 12 * q; else o.comp.m += 14 * q;
    o.comp.l -= 10 * q;
    if (m.traits.indexOf('toxique') >= 0) res.health -= 2;
    normalizeComp(o.comp);
    o.purity = clamp(Math.round(o.purity), 0, 100);
    if (perf.melted) { o.purity -= 20; res.note = 'La matière a fondu au lieu de sublimer.'; o.purity = clamp(o.purity, 0, 100); }
    res.charbon = 3;
    return [o];
  };

  T.separation = function (m, q, perf, cond, res) {
    // Récupère le composant solide (le précieux) + la liqueur clarifiée.
    var solid = clone(m);
    solid.state = 'solide';
    solid.comp.l += 16 * q; solid.comp.m -= 14 * q;
    solid.purity += 16 * q;
    solid.dry = clamp(solid.dry + 10 * q, -100, 100);
    normalizeComp(solid.comp);
    solid.purity = clamp(Math.round(solid.purity), 0, 100);

    var liquor = clone(m);
    liquor.state = 'liquide';
    liquor.comp.m += 12 * q;
    liquor.purity = clamp(Math.round(liquor.purity * 0.85), 0, 100);
    normalizeComp(liquor.comp);
    if (perf.score < 0.4) res.note = 'Le dépôt a été remué : les deux fractions sont souillées.';
    res.secondary = liquor;
    res.charbon = 0;
    return [solid, liquor];
  };

  T.ceration = function (m, q, perf, cond, res) {
    var o = clone(m);
    o.state = 'cire';
    o.comp.m += 10 * q; o.comp.l -= 4 * q;
    o.traits = o.traits.filter(function (t) { return t !== 'morte'; });
    if (o.traits.indexOf('fusible') < 0) o.traits.push('fusible');
    o.purity += 6 * q;
    normalizeComp(o.comp);
    o.purity = clamp(Math.round(o.purity), 0, 100);
    if (cond.solventMatter) res.consumeSolvent = true;
    res.charbon = 2;
    return [o];
  };

  T.digestion = function (m, q, perf, cond, res) {
    // Procédé lent : programmé dans le calendrier. (voir scheduleSlow)
    return null; // géré à part
  };

  T.putrefaction = function (m, q, perf, cond, res) {
    if (perf.contaminated) {
      res.fail = 'Contamination ! La matière est entièrement perdue.';
      return [];
    }
    var o = clone(m);
    o.state = 'calx';
    o.comp.s += 14 * q; o.comp.m -= 10 * q;
    o.purity = clamp(Math.round(o.purity - 22 * q), 0, 100); // noircissement
    o.heat = clamp(o.heat + 6 * q, -100, 100);
    o.dry = clamp(o.dry + 12 * q, -100, 100);
    o.phase = 'nigredo';
    normalizeComp(o.comp);
    res.charbon = 3; res.suspicion += 1;
    return [o];
  };

  T.multiplication = function (m, q, perf, cond, res) {
    if (m.traits.indexOf('pierre') < 0) { res.fail = 'Il faut un germe de Pierre.'; return []; }
    if (perf.cracked) { res.fail = 'La Pierre s’est fendue !'; res.note = 'Multiplication ratée.'; return []; }
    var o = clone(m);
    o.purity = clamp(Math.round(o.purity + 2 * q), 0, 100);
    o.potency = (m.potency || 1) + 1;
    o.qty = 1 + Math.round(q * 2);  // amplification
    adoptIdentity(o, m.matterId);   // reste la même Pierre, plus puissante
    o.known = true;
    res.charbon = 4;
    res.skipFinalize = true;
    return [o];
  };

  T.conjonction = function (m, q, perf, cond, res) {
    var other = cond.secondMatter;
    if (!other) { res.fail = 'Aucune seconde matière à conjoindre.'; return []; }
    var p = (perf.dose != null) ? perf.dose : 0.5;  // proportion de m vs other
    var o = clone(m);
    o.comp.s = m.comp.s * p + other.comp.s * (1 - p);
    o.comp.m = m.comp.m * p + other.comp.m * (1 - p);
    o.comp.l = m.comp.l * p + other.comp.l * (1 - p);
    o.heat = Math.round(m.heat * p + other.heat * (1 - p));
    o.dry = Math.round(m.dry * p + other.dry * (1 - p));
    o.purity = Math.round(Math.min(m.purity, other.purity) * (0.65 + 0.35 * q));
    o.state = (/(liquide|esprit)/.test(m.state) || /(liquide|esprit)/.test(other.state)) ? 'liquide' : 'solide';
    other.traits.forEach(function (t) { if (o.traits.indexOf(t) < 0) o.traits.push(t); });
    o.originChain = (o.originChain || []).concat(other.matterId ? [other.matterId] : []);
    // toxicité d'un mauvais couple
    if (m.traits.indexOf('toxique') >= 0 || other.traits.indexOf('toxique') >= 0) res.suspicion += 1;
    // non-linéaire : deux volatils se fixent
    if (m.comp.m > 50 && other.comp.m > 50) {
      o.comp.m -= 20 * q; o.comp.l += 20 * q;
      if (q > 0.5) o.traits = o.traits.filter(function (t) { return t !== 'volatil'; });
      res.note = 'Deux volatils se fixent l’un l’autre.';
    }
    // LES NOCES CHYMIQUES : l'union des principes engendre la Pierre (§9.2)
    var ids = [m.matterId, other.matterId];
    var princ = ids.filter(function (x) { return ['soufrephilo', 'mercurephilo', 'selphilo'].indexOf(x) >= 0; });
    if (princ.length >= 2 && q > 0.45) {
      ['pierre', 'ferment', 'incorruptible', 'catalyseur'].forEach(function (t) { if (o.traits.indexOf(t) < 0) o.traits.push(t); });
      if (ids.indexOf('soufrephilo') >= 0 && q > 0.78) { o.comp = { s: 48, m: 30, l: 22 }; o.purity = Math.max(o.purity, 98); }
      else { o.comp = { s: 25, m: 30, l: 45 }; o.purity = Math.max(o.purity, 95); }
      res.note = 'Les noces chymiques : le Roi et la Reine s’unissent. ✦';
    }
    normalizeComp(o.comp);
    o.purity = clamp(Math.round(o.purity), 0, 100);
    res.charbon = 2;
    res.consumeSecond = true;
    return [o];
  };

  T.projection = function (m, q, perf, cond, res) {
    var stone = cond.stoneMatter;
    if (!stone) { res.fail = 'Aucune Pierre à projeter.'; return []; }
    // métal vil fondu → noble
    var rouge = stone.matterId === 'pierrerouge';
    var targetTpl = A.MATTERS[rouge ? 'or' : 'argent'];
    var o = A.matterFrom(targetTpl, Math.max(1, Math.round((stone.potency || 1) * q)));
    o.purity = clamp(Math.round(85 + 14 * q), 0, 100);
    res.transmutation = true;
    res.consumeStone = (q < 0.34); // ratage gaspille la pierre
    res.charbon = 5;
    res.skipFinalize = true;
    A.state.stats.transmutations++;
    return [o];
  };

  /* ======================================================================
     APPLICATION PUBLIQUE
     ====================================================================== */
  // perf : objet renvoyé par le mini-jeu. cond : { vessel, solventMatter, stoneMatter, ... }
  A.engine = A.engine || {};

  A.engine.apply = function (procId, input, perf, cond) {
    var proc = A.PROCEDURES[procId];
    cond = cond || {};
    var res = {
      outputs: [], discoveries: [], florins: 0, suspicion: 0, health: 0,
      charbon: 0, note: null, fail: null, oeuvre: null, explosion: false,
      transmutation: false, paradigmShift: false, nearHint: null
    };
    var q = effScore(proc, perf, input, cond);
    res.quality = q;

    var outs = T[procId](input, q, perf, cond, res);
    if (res.fail) return res;
    if (!outs) return res; // (digestion gérée à part)

    // Lignage / découverte
    outs.forEach(function (o) {
      if (!res.skipFinalize) finalize(o, res);
      else { o.known = true; }
    });
    res.outputs = outs;
    return res;
  };

  // Programme un procédé lent (digestion / putréfaction) dans le calendrier.
  A.engine.scheduleSlow = function (procId, input, cond, days) {
    var s = A.state;
    var job = {
      id: 'dig' + A.uid(), procId: procId, name: input.name,
      matterSnapshot: JSON.parse(JSON.stringify(input)),
      daysLeft: days, totalDays: days, vessel: cond.vessel || 'pelican',
      assisted: s.assistants > 0
    };
    A.consume(input.uid, 1);
    s.digestions.push(job);
    A.log('Digestion lancée : ' + input.name + ' (' + days + ' j).', 'info');
    A.save();
    return job;
  };

  // Résout un procédé lent arrivé à terme.
  A.engine.resolveSlow = function (job) {
    var snap = job.matterSnapshot;
    var input = {
      state: snap.state, heat: snap.heat, dry: snap.dry,
      comp: { s: snap.comp.s, m: snap.comp.m, l: snap.comp.l },
      purity: snap.purity, traits: snap.traits.slice(),
      matterId: snap.matterId, origin: snap.origin,
      originChain: snap.originChain, name: snap.name, potency: snap.potency
    };
    var perf, cond = { vessel: job.vessel };
    if (job.procId === 'putrefaction') {
      perf = { score: 0.6 + Math.random() * 0.25, contaminated: Math.random() < 0.12 };
    } else {
      perf = { score: 0.7 + Math.random() * 0.2 };
    }
    var res;
    if (job.procId === 'digestion') {
      // maturation : +pureté, léger glissement
      var o = clone(input);
      o.purity = clamp(Math.round(o.purity + 16), 0, 100);
      o.comp.m += 4; normalizeComp(o.comp);
      res = { outputs: [o], discoveries: [], florins: 0, suspicion: 0, health: 0, charbon: 0 };
      finalize(o, res);
    } else {
      res = A.engine.apply(job.procId, input, perf, cond);
    }
    if (res.fail) { A.log('Veille : ' + job.name + ' — ' + res.fail, 'bad'); A.save(); return; }
    res.outputs.forEach(function (o) { A.addMatter(o); });
    A.addFlorins(res.florins);
    A.addSuspicion(res.suspicion);
    A.addHealth(res.health);
    var msg = 'Veille achevée : ' + job.name + ' → ' +
      res.outputs.map(function (o) { return o.name; }).join(' + ');
    A.log(msg, 'good');
    if (res.oeuvre && A.ui.oeuvreEvent) A.ui.oeuvreEvent(res.oeuvre);
    A.save();
  };

  /* --- Quels procédés sont applicables à la matière sélectionnée ? ------- */
  A.engine.availableProcedures = function (m) {
    if (!m) return [];
    var s = A.state;
    return Object.keys(A.PROCEDURES).map(function (id) { return A.PROCEDURES[id]; })
      .filter(function (p) {
        if (p.inputs.indexOf(m.state) < 0) return false;
        if (p.needsTrait && m.traits.indexOf(p.needsTrait) < 0) return false;
        // la conjonction exige une seconde matière disponible
        if (p.needsSecond && A.state.inventory.filter(function (x) { return x.uid !== m.uid; }).length < 1) return false;
        // la projection : un métal vil sélectionné + une Pierre en réserve
        if (p.needsStoneInInventory) {
          if (m.traits.indexOf('pierre') >= 0) return false; // pas la Pierre elle-même
          if (m.group !== 'metaux') return false;             // un métal à transmuter
          if (!A.state.inventory.some(function (x) { return x.traits.indexOf('pierre') >= 0; })) return false;
        }
        return true;
      });
  };

  /* --- Livraison d'une commande ----------------------------------------- */
  A.engine.canDeliver = function (order) {
    return A.state.inventory.some(function (m) { return m.matterId === order.target && m.qty > 0; });
  };

  A.engine.deliver = function (order) {
    var s = A.state;
    var m = s.inventory.filter(function (x) { return x.matterId === order.target && x.qty > 0; })[0];
    if (!m) return false;
    A.consume(m.uid, 1);
    A.addFlorins(order.reward.florins);
    s.suspicion = clamp(s.suspicion - order.reward.reputation, 0, 100); // réputation ↓ soupçon
    s.ordersDone[order.id] = true;
    s.ordersActive = s.ordersActive.filter(function (id) { return id !== order.id; });
    A.log('Commande livrée à ' + order.client + ' : +' + order.reward.florins + ' florins.', 'good');
    // Propose une nouvelle commande s'il en reste
    var pending = A.ORDERS.filter(function (o) {
      return !s.ordersDone[o.id] && s.ordersActive.indexOf(o.id) < 0;
    });
    if (pending.length) s.ordersActive.push(pending[0].id);
    A.save();
    return true;
  };

})(window.ATHANOR = window.ATHANOR || {});
