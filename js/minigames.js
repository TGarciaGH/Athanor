/* ============================================================================
   minigames.js — Les douze procédés, douze gameplays (§6).
   Chaque mini-jeu module la qualité du déplacement d'attributs via un objet
   PERFORMANCE renvoyé à l'engine. L'overlay se monte sur la scène de l'athanor.
   ========================================================================== */
(function (A) {
  'use strict';

  var M = A.minigames = {};
  var host = null, raf = 0, cleanupFns = [];

  /* --- petits utilitaires DOM ------------------------------------------- */
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function on(node, ev, fn) { node.addEventListener(ev, fn); cleanupFns.push(function () { node.removeEventListener(ev, fn); }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerpColor(c1, c2, t) {
    function h(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
    var a1 = h(c1), a2 = h(c2);
    var r = Math.round(a1[0] + (a2[0] - a1[0]) * t),
        g = Math.round(a1[1] + (a2[1] - a1[1]) * t),
        b = Math.round(a1[2] + (a2[2] - a1[2]) * t);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function mount(title, sym, sensation, bodyNode, tip) {
    unmount();
    host = el('div', 'mg-overlay');
    var panel = el('div', 'mg-panel');
    var head = el('div', 'mg-head');
    head.innerHTML = '<span class="mg-sym">' + sym + '</span>' +
      '<span class="mg-title">' + title + '</span>' +
      '<span class="mg-sensation">' + sensation + '</span>';
    var abort = el('button', 'mg-abort', '✕');
    head.appendChild(abort);
    on(abort, 'click', function () { M.cancel(); });
    var body = el('div', 'mg-body'); body.appendChild(bodyNode);
    var foot = el('div', 'mg-foot'); foot.innerHTML = tip || '';
    panel.appendChild(head); panel.appendChild(body); panel.appendChild(foot);
    host.appendChild(panel);
    document.getElementById('minigame-root').appendChild(host);
    return { panel: panel, body: body, foot: foot };
  }

  function unmount() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    cleanupFns.forEach(function (f) { try { f(); } catch (e) {} });
    cleanupFns = [];
    if (host && host.parentNode) host.parentNode.removeChild(host);
    host = null;
  }
  M.unmount = unmount;

  var _onDone = null, _ctx = null;
  M.cancel = function () { unmount(); if (_onDone) { var f = _onDone; _onDone = null; f(null); } };

  function finish(perf) {
    unmount();
    var f = _onDone; _onDone = null;
    if (f) f(perf);
  }

  /* --- boucle temps-réel partagée --------------------------------------- */
  function loop(step) {
    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (step(dt) === false) return;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ======================================================================
     LANCEUR
     ====================================================================== */
  M.launch = function (procId, input, cond, onDone) {
    _onDone = onDone; _ctx = { input: input, cond: cond, proc: A.PROCEDURES[procId] };
    var fn = games[procId];
    if (!fn) { finish({ score: 0.6 }); return; }
    fn(input, cond);
  };

  var games = {};

  /* ======================================================================
     1. CALCINATION — tension de chauffe (la signature)
     ====================================================================== */
  games.calcination = function (input) {
    bandHold(input, {
      label: 'Calcination', sym: '🜂', sensation: 'Tension de chauffe',
      band: [0.52, 0.74], duration: 18, meltAbove: null, overheatAbove: 0.90,
      coldColor: input.col, hotColor: '#f4d27a', deadColor: '#5a4a36',
      tip: 'Maintiens la braise dans la <b>bande visée</b>. <b>Maintiens [Espace] ou le bouton Souffler</b>. Trop haut brûle l’âme (Σ).'
    }, function (st) {
      var overheat = st.overTime > 3.2;
      finish({ score: st.score, overheat: overheat });
    });
  };

  /* ======================================================================
     7. SUBLIMATION — capture verticale (bande étroite, risque de fonte)
     ====================================================================== */
  games.sublimation = function (input) {
    bandHold(input, {
      label: 'Sublimation', sym: '🜊', sensation: 'Capture verticale',
      band: [0.58, 0.70], duration: 16, meltAbove: 0.80, overheatAbove: 0.80,
      coldColor: '#3a4a52', hotColor: '#e8e0c0', deadColor: '#5a4a36', vertical: true,
      tip: 'Bande <b>étroite</b> : sublime sans fondre. Au-dessus du seuil, la matière <b>fond</b> (raté).'
    }, function (st) {
      finish({ score: st.score, melted: st.melted });
    });
  };

  // moteur commun « tenir une bande de chaleur »
  function bandHold(input, cfg, done) {
    var body = el('div', 'mg-thermo-wrap');
    body.innerHTML =
      '<div class="mg-thermo">' +
        '<div class="mg-thermo-band" style="bottom:' + (cfg.band[0] * 100) + '%;height:' + ((cfg.band[1] - cfg.band[0]) * 100) + '%"></div>' +
        (cfg.meltAbove ? '<div class="mg-thermo-melt" style="bottom:' + (cfg.meltAbove * 100) + '%"></div>' : '') +
        '<div class="mg-thermo-fill"></div>' +
        '<div class="mg-thermo-needle"></div>' +
      '</div>' +
      '<div class="mg-thermo-side">' +
        '<div class="mg-matter-swatch"></div>' +
        '<div class="mg-readout"><span class="mg-temp-lbl">tiède</span></div>' +
        '<div class="mg-bar"><div class="mg-bar-fill mg-progress"></div></div>' +
        '<div class="mg-substat">Qualité <b class="mg-q">0%</b> · Charbon <b class="mg-coal"></b></div>' +
        '<button class="mg-btn mg-blow">⊙ Souffler</button>' +
      '</div>';
    var r = mount(cfg.label, cfg.sym, cfg.sensation, body, cfg.tip);
    var fill = body.querySelector('.mg-thermo-fill');
    var needle = body.querySelector('.mg-thermo-needle');
    var swatch = body.querySelector('.mg-matter-swatch');
    var tempLbl = body.querySelector('.mg-temp-lbl');
    var progEl = body.querySelector('.mg-progress');
    var qEl = body.querySelector('.mg-q');
    var coalEl = body.querySelector('.mg-coal');
    var blowBtn = body.querySelector('.mg-blow');

    var temp = 0.12, blowing = false, elapsed = 0, inBand = 0, overTime = 0, melted = false, progress = 0;
    var coal = A.state.charbon;

    function setBlow(v) { blowing = v; blowBtn.classList.toggle('active', v); }
    on(blowBtn, 'pointerdown', function (e) { e.preventDefault(); setBlow(true); });
    on(window, 'pointerup', function () { setBlow(false); });
    on(window, 'keydown', function (e) { if (e.code === 'Space') { e.preventDefault(); setBlow(true); } });
    on(window, 'keyup', function (e) { if (e.code === 'Space') setBlow(false); });

    var stable = A.state.upgrades.four2 ? 0.6 : 1;
    loop(function (dt) {
      if (blowing && coal > 0) { temp += 0.5 * dt; coal -= 0.45 * dt; }
      else temp -= 0.30 * dt;
      temp += (Math.random() - 0.5) * 0.06 * stable * dt * 12;
      temp = clamp(temp, 0, 1.08);
      if (coal < 0) coal = 0;

      var within = temp >= cfg.band[0] && temp <= cfg.band[1];
      if (within) { inBand += dt; progress += dt; }
      if (cfg.overheatAbove && temp > cfg.overheatAbove) overTime += dt;
      if (cfg.meltAbove && temp > cfg.meltAbove) melted = true;

      // visuel
      var pct = clamp(temp, 0, 1) * 100;
      fill.style.height = pct + '%';
      needle.style.bottom = pct + '%';
      needle.classList.toggle('hot', temp > (cfg.overheatAbove || 0.9));
      var ct = clamp(temp / 0.95, 0, 1);
      var matCol = melted ? cfg.deadColor : lerpColor(cfg.coldColor, cfg.hotColor, ct);
      swatch.style.background = 'radial-gradient(circle at 38% 32%, ' + matCol + ', #1a120b 80%)';
      swatch.style.boxShadow = '0 0 ' + Math.round(ct * 26) + 'px rgba(216,140,40,' + (ct * 0.7) + ')';
      tempLbl.textContent = temp < 0.3 ? 'couvé' : temp < 0.5 ? 'tiède' : temp < 0.75 ? 'ardent' : temp < 0.9 ? 'rouge' : 'blanc';
      tempLbl.style.color = lerpColor('#9c7f4a', '#f4d27a', ct);
      var qv = clamp(progress / (cfg.duration * 0.6), 0, 1);
      progEl.style.width = (qv * 100) + '%';
      qEl.textContent = Math.round(qv * 100) + '%';
      coalEl.textContent = coal.toFixed(1) + ' ℔';

      elapsed += dt;
      if (elapsed >= cfg.duration || coal <= 0) {
        A.state.charbon = Math.max(0, coal);
        var score = clamp(progress / (cfg.duration * 0.62), 0, 1);
        if (melted) score *= 0.4;
        done({ score: score, overTime: overTime, melted: melted });
        return false;
      }
    });
  }

  /* ======================================================================
     2. CONGÉLATION / COAGULATION — croissance cristalline
     ====================================================================== */
  games.coagulation = function (input) {
    var body = el('div', 'mg-cryo');
    body.innerHTML =
      '<div class="mg-cryo-vessel"><div class="mg-crystal"></div><div class="mg-liquid"></div></div>' +
      '<div class="mg-cryo-side">' +
        '<div class="mg-readout">Vitesse de refroidissement</div>' +
        '<div class="mg-rate"><div class="mg-rate-band"></div><div class="mg-rate-needle"></div></div>' +
        '<div class="mg-substat">Cristal <b class="mg-q">0%</b> · Temp <b class="mg-tt">chaud</b></div>' +
        '<div class="mg-cryo-ctrls"><button class="mg-btn mg-cooldn">− lent</button><button class="mg-btn mg-coolup">+ vif</button></div>' +
      '</div>';
    mount('Congélation', '❄', 'Croissance cristalline', body,
      'Garde la <b>vitesse</b> dans la bande douce. Trop vif → cristaux fêlés ; trop lent → impuretés.');
    var crystal = body.querySelector('.mg-crystal');
    var liquid = body.querySelector('.mg-liquid');
    var needle = body.querySelector('.mg-rate-needle');
    var qEl = body.querySelector('.mg-q');
    var tt = body.querySelector('.mg-tt');

    var temp = 1, rate = 0.18, target = [0.12, 0.30], grow = 0, good = 0, t = 0, overcool = 0;
    var ctl = A.state.upgrades.refroidisseur ? 0.7 : 1;
    on(body.querySelector('.mg-cooldn'), 'click', function () { rate = clamp(rate - 0.05, 0, 0.6); });
    on(body.querySelector('.mg-coolup'), 'click', function () { rate = clamp(rate + 0.05, 0, 0.6); });

    loop(function (dt) {
      rate += (Math.random() - 0.5) * 0.02;
      rate = clamp(rate, 0.02, 0.6);
      temp = clamp(temp - rate * dt * ctl, 0, 1);
      var within = rate >= target[0] && rate <= target[1];
      if (within && temp < 0.92) { grow += dt; good += dt; }
      else if (rate > target[1]) { overcool += dt; grow += dt * 0.4; }
      else grow += dt * 0.2;

      liquid.style.height = (temp * 70 + 8) + '%';
      crystal.style.height = clamp(grow / 12, 0, 1) * 70 + '%';
      crystal.style.opacity = clamp(0.3 + grow / 12, 0, 1);
      needle.style.left = (rate / 0.6 * 100) + '%';
      needle.classList.toggle('hot', rate > target[1]);
      var qv = clamp(good / 9, 0, 1);
      qEl.textContent = Math.round(qv * 100) + '%';
      tt.textContent = temp > 0.6 ? 'chaud' : temp > 0.3 ? 'tiède' : temp > 0.05 ? 'froid' : 'figé';

      t += dt;
      if (temp <= 0.02 || t > 16) {
        var score = clamp(good / 9, 0, 1);
        finish({ score: score, overcool: overcool > 3 });
        return false;
      }
    });
  };

  /* ======================================================================
     4. DISSOLUTION — le bon solvant + l'agitation
     ====================================================================== */
  games.dissolution = function (input, cond) {
    var solvents = A.state.inventory.filter(function (m) {
      return m.state === 'liquide' || m.state === 'esprit' || m.matterId === 'vifargent';
    });
    var body = el('div', 'mg-dissolve');
    var pick = el('div', 'mg-solvent-pick');
    pick.innerHTML = '<div class="mg-step-lbl">1 · Choisis le solvant</div>';
    var grid = el('div', 'mg-solvent-grid');
    solvents.forEach(function (sv) {
      var b = el('button', 'mg-solvent', '<span style="color:' + sv.col + '">' + sv.sym + '</span> ' + sv.name +
        '<small>' + sv.qty + ' en stock</small>');
      on(b, 'click', function () { chosen(sv); });
      grid.appendChild(b);
    });
    if (!solvents.length) grid.innerHTML = '<div class="mg-warn">Aucun solvant en stock. Achète-en au marché.</div>';
    pick.appendChild(grid);
    body.appendChild(pick);
    var stir = el('div', 'mg-stir'); stir.style.display = 'none';
    stir.innerHTML =
      '<div class="mg-step-lbl">2 · Agite au bon rythme</div>' +
      '<div class="mg-beaker"><div class="mg-beaker-solid"></div><div class="mg-beaker-swirl"></div></div>' +
      '<div class="mg-agit"><div class="mg-agit-band"></div><div class="mg-agit-fill"></div></div>' +
      '<div class="mg-substat">Dissolution <b class="mg-q">0%</b></div>' +
      '<button class="mg-btn mg-stir-btn">↻ Tourner</button>';
    body.appendChild(stir);
    mount('Dissolution', '🜄', 'Chimie du bon solvant', body,
      'Le solvant juste dissout la cible sans la décomposer. <b>L’or</b> ne cède qu’à l’eau royale ; <b>l’argent</b> à l’aqua fortis.');

    function chosen(sv) {
      if (!A.canDissolve(input, sv)) {
        pick.querySelector('.mg-step-lbl').innerHTML =
          '1 · <span class="mg-warn">' + sv.name + ' ne mord pas ' + input.name + '. Essaie un autre.</span>';
        return;
      }
      _ctx.cond.solventMatter = sv;
      pick.style.display = 'none'; stir.style.display = '';
      runStir(sv);
    }

    function runStir(sv) {
      var solid = stir.querySelector('.mg-beaker-solid');
      var swirl = stir.querySelector('.mg-beaker-swirl');
      var agitFill = stir.querySelector('.mg-agit-fill');
      var qEl = stir.querySelector('.mg-q');
      var btn = stir.querySelector('.mg-stir-btn');
      var agit = 0, dissolve = 0, decomp = 0, t = 0, band = [0.45, 0.78];
      on(btn, 'click', function () { agit = clamp(agit + 0.16, 0, 1.1); });
      loop(function (dt) {
        agit = clamp(agit - 0.35 * dt, 0, 1.1);
        var within = agit >= band[0] && agit <= band[1];
        if (within) dissolve += dt * 0.14;
        else if (agit > band[1]) { decomp += dt; dissolve += dt * 0.05; }
        dissolve = clamp(dissolve, 0, 1);
        solid.style.height = (1 - dissolve) * 70 + '%';
        solid.style.opacity = (1 - dissolve);
        swirl.style.opacity = agit;
        swirl.style.transform = 'rotate(' + (t * 360 * (0.5 + agit)) + 'deg)';
        agitFill.style.width = (agit / 1.1 * 100) + '%';
        agitFill.classList.toggle('hot', agit > band[1]);
        qEl.textContent = Math.round(dissolve * 100) + '%';
        t += dt;
        if (dissolve >= 0.99 || t > 18) {
          var score = clamp(dissolve - decomp * 0.08, 0, 1);
          finish({ score: score, solventOk: true });
          return false;
        }
      });
    }
  };

  /* ======================================================================
     6. DISTILLATION — séparation par volatilité (capture de fractions)
     ====================================================================== */
  games.distillation = function (input) {
    var body = el('div', 'mg-distill');
    body.innerHTML =
      '<div class="mg-still"><div class="mg-still-flask"><div class="mg-still-boil"></div></div>' +
      '<div class="mg-still-arm"></div><div class="mg-still-drop"></div></div>' +
      '<div class="mg-distill-side">' +
        '<div class="mg-frac-bar">' +
          '<span class="mg-frac tetes">têtes</span><span class="mg-frac coeur">cœur</span><span class="mg-frac queues">queues</span>' +
          '<div class="mg-frac-marker"></div></div>' +
        '<div class="mg-readout">Fraction : <b class="mg-frac-now">—</b></div>' +
        '<div class="mg-substat">Récolte cœur <b class="mg-q">0%</b> · Souillure <b class="mg-cont">0%</b></div>' +
        '<button class="mg-btn mg-recv">⚗ Récolter (récepteur)</button>' +
        '<div class="mg-recv-state">Récepteur : <b class="mg-rs">rebut</b></div>' +
      '</div>';
    mount('Distillation', '🜈', 'Séparation par volatilité', body,
      'Monte le feu : passent d’abord les <b>têtes</b>, puis le <b>cœur</b> (à récolter), puis les <b>queues</b>. Bascule le récepteur au bon moment.');
    var marker = body.querySelector('.mg-frac-marker');
    var fracNow = body.querySelector('.mg-frac-now');
    var qEl = body.querySelector('.mg-q'), contEl = body.querySelector('.mg-cont');
    var boil = body.querySelector('.mg-still-boil');
    var drop = body.querySelector('.mg-still-drop');
    var rsEl = body.querySelector('.mg-rs');

    var pos = 0, collecting = false, coeur = 0, cont = 0, t = 0;
    var zones = [[0, 0.28, 'têtes'], [0.28, 0.66, 'cœur'], [0.66, 1, 'queues']];
    on(body.querySelector('.mg-recv'), 'click', function () {
      collecting = !collecting; rsEl.textContent = collecting ? 'récolte' : 'rebut';
      rsEl.style.color = collecting ? '#e3c178' : '#9c7f4a';
    });
    loop(function (dt) {
      pos = clamp(pos + dt / 14, 0, 1);
      var z = zones.filter(function (zz) { return pos >= zz[0] && pos < zz[1]; })[0] || zones[2];
      fracNow.textContent = z[2];
      marker.style.left = (pos * 100) + '%';
      boil.style.opacity = 0.4 + 0.6 * Math.abs(Math.sin(t * 6));
      drop.style.opacity = collecting ? (0.5 + 0.5 * Math.abs(Math.sin(t * 9))) : 0.1;
      if (collecting) {
        if (z[2] === 'cœur') coeur += dt; else cont += dt;
      }
      qEl.textContent = Math.round(clamp(coeur / 5.3, 0, 1) * 100) + '%';
      contEl.textContent = Math.round(clamp(cont / 3, 0, 1) * 100) + '%';
      t += dt;
      if (pos >= 1) {
        var score = clamp(coeur / 5.3 - cont * 0.06, 0, 1);
        var captured = coeur > cont ? 'coeur' : (pos < 0.5 ? 'tetes' : 'queues');
        if (coeur < 0.6 && cont > coeur) captured = (cont > 0 && pos > 0.6) ? 'queues' : 'tetes';
        finish({ score: score, captured: coeur >= cont ? 'coeur' : captured });
        return false;
      }
    });
  };

  /* ======================================================================
     8. SÉPARATION — décantation (dextérité d'angle)
     ====================================================================== */
  games.separation = function (input) {
    var body = el('div', 'mg-decant');
    body.innerHTML =
      '<div class="mg-decant-stage">' +
        '<div class="mg-pour-vessel"><div class="mg-pour-liquid"></div><div class="mg-pour-sed"></div><div class="mg-pour-stream"></div></div>' +
        '<div class="mg-recv-vessel"><div class="mg-recv-liquid"></div></div>' +
      '</div>' +
      '<div class="mg-decant-side">' +
        '<div class="mg-readout">Angle d’inclinaison</div>' +
        '<input type="range" min="0" max="100" value="0" class="mg-angle">' +
        '<div class="mg-substat">Clair récupéré <b class="mg-q">0%</b> · Trouble <b class="mg-turb">0%</b></div>' +
        '<div class="mg-warn mg-stop" style="display:none">Le dépôt approche — cesse de verser !</div>' +
      '</div>';
    mount('Séparation', '🝞', 'Décantation : sépare le subtil de l’épais', body,
      'Incline pour transvaser le <b>liquide clair</b> sans remuer le <b>dépôt</b>. Trop raide = turbulence ; arrête avant la lie.');
    var liquid = body.querySelector('.mg-pour-liquid');
    var stream = body.querySelector('.mg-pour-stream');
    var recvL = body.querySelector('.mg-recv-liquid');
    var angle = body.querySelector('.mg-angle');
    var qEl = body.querySelector('.mg-q'), turbEl = body.querySelector('.mg-turb');
    var stopWarn = body.querySelector('.mg-stop');
    var vessel = body.querySelector('.mg-pour-vessel');

    var level = 1, clear = 0, turb = 0, t = 0;
    loop(function (dt) {
      var a = (+angle.value) / 100;
      vessel.style.transform = 'rotate(' + (a * 38) + 'deg)';
      var flow = a > 0.12 ? a * 0.5 : 0;
      if (level > 0.001 && flow > 0) {
        var amt = flow * dt;
        level = clamp(level - amt, 0, 1);
        // turbulence si trop raide OU si proche du dépôt
        var near = level < 0.32;
        var rough = a > 0.72 || (near && a > 0.4);
        if (rough) { turb += amt; }
        else { clear += amt; }
      }
      stopWarn.style.display = level < 0.34 ? '' : 'none';
      liquid.style.height = clamp(level * 70, 0, 70) + '%';
      stream.style.opacity = flow > 0 && level > 0.001 ? 0.8 : 0;
      recvL.style.height = clamp((clear + turb) * 60, 0, 60) + '%';
      recvL.style.background = turb > 0.05 ? 'linear-gradient(180deg,#6a5a40,#3a2c1c)' : 'linear-gradient(180deg,#7da0b0,#3a5060)';
      qEl.textContent = Math.round(clear * 100) + '%';
      turbEl.textContent = Math.round(turb * 100) + '%';
      t += dt;
      if (level <= 0.30 || t > 22) {
        var score = clamp(clear / 0.62 - turb * 0.5, 0, 1);
        finish({ score: score });
        return false;
      }
    });
  };

  /* ======================================================================
     3. FIXATION — maîtriser l'esprit captif (pression / purge)
     ====================================================================== */
  games.fixation = function (input) {
    var body = el('div', 'mg-fixation');
    body.innerHTML =
      '<div class="mg-sealed"><div class="mg-spirit"></div></div>' +
      '<div class="mg-fix-side">' +
        '<div class="mg-readout">Pression du vase</div>' +
        '<div class="mg-press"><div class="mg-press-fill"></div><div class="mg-press-danger"></div></div>' +
        '<div class="mg-substat">Liaison <b class="mg-q">0%</b></div>' +
        '<div class="mg-fix-ctrls"><button class="mg-btn mg-pulse">🔥 Impulsion</button><button class="mg-btn mg-purge">⇡ Purger</button></div>' +
      '</div>';
    mount('Fixation', '🜔', 'Maîtriser l’esprit captif', body,
      'Donne des <b>impulsions</b> de chaleur pour lier l’esprit au corps, mais <b>purge</b> avant que la pression n’éclate le vase.');
    var spirit = body.querySelector('.mg-spirit');
    var pressFill = body.querySelector('.mg-press-fill');
    var qEl = body.querySelector('.mg-q');
    var press = 0.1, bind = 0, t = 0, exploded = false, by = 30;
    on(body.querySelector('.mg-pulse'), 'click', function () { press = clamp(press + 0.16, 0, 1.2); bind = clamp(bind + 0.09, 0, 1); });
    on(body.querySelector('.mg-purge'), 'click', function () { press = clamp(press - 0.28, 0, 1.2); });
    loop(function (dt) {
      press += 0.05 * dt;
      press = clamp(press, 0, 1.25);
      by += dt * (120 + press * 240);
      spirit.style.left = (10 + 70 * Math.abs(Math.sin(by / 60))) + '%';
      spirit.style.top = (10 + 60 * Math.abs(Math.cos(by / 45))) + '%';
      pressFill.style.height = clamp(press, 0, 1) * 100 + '%';
      pressFill.classList.toggle('hot', press > 0.8);
      qEl.textContent = Math.round(bind * 100) + '%';
      t += dt;
      if (press >= 1.2) { exploded = true; finish({ score: bind * 0.5, explode: true }); return false; }
      if (bind >= 0.99 || t > 22) { finish({ score: clamp(bind, 0, 1), explode: false }); return false; }
    });
  };

  /* ======================================================================
     9. CÉRATION — trouver la consistance (point de cire)
     ====================================================================== */
  games.ceration = function (input, cond) {
    // solvant requis : prend le premier liquide doux dispo
    var sv = A.state.inventory.filter(function (m) { return m.state === 'liquide' && m.traits.indexOf('acide') < 0; })[0]
          || A.state.inventory.filter(function (m) { return m.state === 'liquide' || m.state === 'esprit'; })[0];
    if (sv) _ctx.cond.solventMatter = sv;
    var body = el('div', 'mg-ceration');
    body.innerHTML =
      '<div class="mg-paste"><div class="mg-paste-blob"></div></div>' +
      '<div class="mg-cer-side">' +
        '<div class="mg-readout">Consistance</div>' +
        '<div class="mg-consist"><span>sec</span><div class="mg-consist-band"></div><div class="mg-consist-needle"></div><span>liquide</span></div>' +
        '<div class="mg-substat">Cire <b class="mg-q">0%</b></div>' +
        '<div class="mg-cer-ctrls"><button class="mg-btn mg-knead">✊ Pétrir</button><button class="mg-btn mg-add">💧 Ajouter</button></div>' +
      '</div>';
    mount('Cération', '🜜', 'Trouver la consistance', body,
      'Vise le <b>point de cire</b> (bande centrale) : ajoute du liquide goutte à goutte, pétris pour assécher.');
    var blob = body.querySelector('.mg-paste-blob');
    var needle = body.querySelector('.mg-consist-needle');
    var qEl = body.querySelector('.mg-q');
    var c = 0.05, wax = 0, t = 0, band = [0.42, 0.62];
    on(body.querySelector('.mg-add'), 'click', function () { c = clamp(c + 0.12, 0, 1); });
    on(body.querySelector('.mg-knead'), 'click', function () { c = clamp(c - 0.08, 0, 1); });
    loop(function (dt) {
      c = clamp(c - 0.02 * dt, 0, 1); // sèche doucement
      var within = c >= band[0] && c <= band[1];
      if (within) wax += dt * 0.16;
      needle.style.left = (c * 100) + '%';
      needle.classList.toggle('good', within);
      blob.style.borderRadius = (10 + c * 40) + '%';
      blob.style.background = lerpColor('#8a7142', '#d9b96a', c);
      qEl.textContent = Math.round(clamp(wax, 0, 1) * 100) + '%';
      t += dt;
      if (wax >= 1 || t > 20) { finish({ score: clamp(wax, 0, 1) }); return false; }
    });
  };

  /* ======================================================================
     10. PUTRÉFACTION — entretenir le vivant (culture, nigredo)
     ====================================================================== */
  games.putrefaction = function (input) {
    var body = el('div', 'mg-putre');
    body.innerHTML =
      '<div class="mg-rot"><div class="mg-rot-mass"></div></div>' +
      '<div class="mg-putre-side">' +
        '<div class="mg-readout">Chaleur</div>' +
        '<div class="mg-rate"><div class="mg-rate-band warm"></div><div class="mg-rate-needle h-need"></div></div>' +
        '<div class="mg-readout">Humidité</div>' +
        '<div class="mg-rate"><div class="mg-rate-band warm"></div><div class="mg-rate-needle u-need"></div></div>' +
        '<div class="mg-substat">Nigredo <b class="mg-q">0%</b> · Contamination <b class="mg-cont">0%</b></div>' +
        '<div class="mg-putre-ctrls"><button class="mg-btn mg-h">🔥 Chaleur</button><button class="mg-btn mg-u">💧 Humecter</button></div>' +
      '</div>';
    mount('Putréfaction', '🜏', 'Entretenir le vivant', body,
      'Garde chaleur et humidité dans la <b>bande vivante</b>. La masse noircit (nigredo). Si la contamination déborde, tout est perdu.');
    var mass = body.querySelector('.mg-rot-mass');
    var hN = body.querySelector('.h-need'), uN = body.querySelector('.u-need');
    var qEl = body.querySelector('.mg-q'), contEl = body.querySelector('.mg-cont');
    var heat = 0.5, hum = 0.5, black = 0, cont = 0, t = 0, band = [0.4, 0.7];
    on(body.querySelector('.mg-h'), 'click', function () { heat = clamp(heat + 0.12, 0, 1); });
    on(body.querySelector('.mg-u'), 'click', function () { hum = clamp(hum + 0.12, 0, 1); });
    loop(function (dt) {
      heat = clamp(heat - 0.05 * dt, 0, 1);
      hum = clamp(hum - 0.05 * dt, 0, 1);
      var hg = heat >= band[0] && heat <= band[1];
      var ug = hum >= band[0] && hum <= band[1];
      if (hg && ug) black += dt * 0.1; else cont += dt * 0.09;
      hN.style.left = (heat * 100) + '%'; hN.classList.toggle('hot', !hg);
      uN.style.left = (hum * 100) + '%'; uN.classList.toggle('hot', !ug);
      mass.style.background = lerpColor('#7a5a3a', '#15110c', clamp(black, 0, 1));
      qEl.textContent = Math.round(clamp(black, 0, 1) * 100) + '%';
      contEl.textContent = Math.round(clamp(cont, 0, 1) * 100) + '%';
      t += dt;
      if (cont >= 1) { finish({ score: 0, contaminated: true }); return false; }
      if (black >= 1 || t > 22) { finish({ score: clamp(black, 0, 1), contaminated: false }); return false; }
    });
  };

  /* ======================================================================
     5. DIGESTION — le processus de fond (programmé dans le calendrier)
     ====================================================================== */
  games.digestion = function (input, cond) {
    // pas de mini-jeu temps réel : on planifie une veille
    var body = el('div', 'mg-slow');
    body.innerHTML =
      '<div class="mg-slow-ico">♨</div>' +
      '<div class="mg-slow-txt">La digestion mûrit sur la durée du calendrier. ' +
      'Choisis le nombre de <b>jours</b> ; elle se résoudra seule (un apprenti veille si tu en as un).</div>' +
      '<div class="mg-slow-ctrls">' +
        '<label>Durée : <b class="mg-days">5</b> j</label>' +
        '<input type="range" min="2" max="20" value="5" class="mg-days-range">' +
        '<button class="mg-btn mg-launch-slow">Lancer la digestion</button>' +
      '</div>';
    mount('Digestion', '♨', 'Le processus de fond', body,
      'La patience récompensée : +Pureté et glissement lent de composition. Avance le calendrier pour la voir aboutir.');
    var daysB = body.querySelector('.mg-days');
    var range = body.querySelector('.mg-days-range');
    on(range, 'input', function () { daysB.textContent = range.value; });
    on(body.querySelector('.mg-launch-slow'), 'click', function () {
      var days = +range.value;
      unmount();
      A.engine.scheduleSlow('digestion', input, _ctx.cond, days);
      _onDone = null;
      A.ui.refresh();
    });
  };

  /* ======================================================================
     11. MULTIPLICATION — moteur d'amplification (endgame, manche de précision)
     ====================================================================== */
  games.multiplication = function (input) {
    precisionRounds('Multiplication', '✶', 'Moteur d’amplification', 3,
      'Relance le cycle compressé : arrête le balancier dans la zone d’or à chaque manche.',
      function (score, fails) { finish({ score: score, cracked: fails >= 2 }); });
  };

  /* ======================================================================
     12. PROJECTION — l'apothéose (timing de la pincée)
     ====================================================================== */
  games.projection = function (input, cond) {
    // sélectionne une Pierre de l'inventaire
    var stone = A.state.inventory.filter(function (m) { return m.traits.indexOf('pierre') >= 0; })[0];
    if (!stone) { finish({ score: 0 }); return; }
    _ctx.cond.stoneMatter = stone;
    var body = el('div', 'mg-projection');
    body.innerHTML =
      '<div class="mg-melt"><div class="mg-melt-pool"></div><div class="mg-pinch">✦</div></div>' +
      '<div class="mg-proj-side">' +
        '<div class="mg-readout">Métal vil en fusion : <b>' + input.name + '</b></div>' +
        '<div class="mg-sweep"><div class="mg-sweep-win"></div><div class="mg-sweep-cur"></div></div>' +
        '<button class="mg-btn mg-throw">Projeter la pincée</button>' +
        '<div class="mg-substat">Pierre : <b style="color:' + stone.col + '">' + stone.name + '</b> · puissance ×' + (stone.potency || 1) + '</div>' +
      '</div>';
    mount('Projection', '☉', 'L’apothéose : précision et dosage', body,
      'Projette la poudre de Pierre <b>au moment exact</b> où le curseur traverse la fenêtre d’or.');
    var cur = body.querySelector('.mg-sweep-cur');
    var pool = body.querySelector('.mg-melt-pool');
    var pinch = body.querySelector('.mg-pinch');
    var pos = 0, dir = 1, t = 0, win = [0.44, 0.56], done = false;
    on(body.querySelector('.mg-throw'), 'click', function () {
      if (done) return; done = true;
      var center = 0.5, d = Math.abs(pos - center);
      var score = clamp(1 - d / 0.5, 0, 1);
      pinch.style.opacity = 1; pinch.style.transform = 'translateY(40px) scale(1.6)';
      pool.style.background = score > 0.5
        ? 'radial-gradient(circle,#f4d27a,#caa45a 60%,#6e4a1c)'
        : 'radial-gradient(circle,#c8541e,#7a2c10)';
      setTimeout(function () { finish({ score: score }); }, 650);
    });
    loop(function (dt) {
      if (done) return;
      pos += dir * dt * 0.6;
      if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
      cur.style.left = (pos * 100) + '%';
      cur.classList.toggle('in', pos >= win[0] && pos <= win[1]);
      t += dt;
      if (t > 14) { finish({ score: 0.2 }); return false; }
    });
  };

  /* ======================================================================
     13. CONJONCTION — les noces des contraires (choix + dosage)
     ====================================================================== */
  games.conjonction = function (input, cond) {
    var others = A.state.inventory.filter(function (m) { return m.uid !== input.uid; });
    var body = el('div', 'mg-dissolve');
    var pick = el('div', 'mg-solvent-pick');
    pick.innerHTML = '<div class="mg-step-lbl">1 · Quelle matière unir à ' + input.name + ' ?</div>';
    var grid = el('div', 'mg-solvent-grid');
    others.forEach(function (sv) {
      var b = el('button', 'mg-solvent', '<span style="color:' + sv.col + '">' + sv.sym + '</span> ' + sv.name +
        '<small>' + stateLbl(sv.state) + ' · ×' + sv.qty + '</small>');
      on(b, 'click', function () { chosen(sv); });
      grid.appendChild(b);
    });
    if (!others.length) grid.innerHTML = '<div class="mg-warn">Aucune autre matière à conjoindre.</div>';
    pick.appendChild(grid); body.appendChild(pick);

    var balance = el('div', 'mg-precision'); balance.style.display = 'none';
    balance.innerHTML =
      '<div class="mg-step-lbl">2 · Dose l’union — arrête le balancier dans la zone d’or</div>' +
      '<div class="mg-sweep big"><div class="mg-sweep-win"></div><div class="mg-sweep-cur"></div></div>' +
      '<div class="mg-substat">Justesse <b class="mg-q">0%</b></div>' +
      '<button class="mg-btn mg-stop-btn">Verser &amp; sceller</button>';
    body.appendChild(balance);
    mount('Conjonction', '🜸', 'Les noces des contraires', body,
      'Mêler n’est pas additionner : le résultat dépend du dosage. <b>Unir les principes philosophiques</b> engendre la Pierre.');

    function chosen(sv) {
      _ctx.cond.secondMatter = sv;
      pick.style.display = 'none'; balance.style.display = '';
      var cur = balance.querySelector('.mg-sweep-cur');
      var qEl = balance.querySelector('.mg-q');
      var pos = 0, dir = 1, locked = false, win = [0.42, 0.58];
      on(balance.querySelector('.mg-stop-btn'), 'click', function () {
        if (locked) return; locked = true;
        var d = Math.abs(pos - 0.5), sc = clamp(1 - d / 0.5, 0, 1);
        qEl.textContent = Math.round(sc * 100) + '%';
        setTimeout(function () { finish({ score: sc, dose: 0.5 }); }, 300);
      });
      loop(function (dt) {
        if (locked) return;
        pos += dir * dt * 0.7; if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
        cur.style.left = (pos * 100) + '%';
        cur.classList.toggle('in', pos >= win[0] && pos <= win[1]);
      });
    }
  };
  function stateLbl(s) { return A.ui ? A.ui.stateLabel(s) : s; }

  /* --- moteur « manches de précision » (multiplication / fallback) ------- */
  function precisionRounds(title, sym, sensation, rounds, tip, done) {
    var body = el('div', 'mg-precision');
    body.innerHTML =
      '<div class="mg-prec-round">Manche <b class="mg-r">1</b> / ' + rounds + '</div>' +
      '<div class="mg-sweep big"><div class="mg-sweep-win"></div><div class="mg-sweep-cur"></div></div>' +
      '<div class="mg-substat">Score <b class="mg-q">0%</b> · Ratés <b class="mg-f">0</b></div>' +
      '<button class="mg-btn mg-stop-btn">Arrêter le balancier</button>';
    mount(title, sym, sensation, body, tip);
    var cur = body.querySelector('.mg-sweep-cur');
    var rEl = body.querySelector('.mg-r'), qEl = body.querySelector('.mg-q'), fEl = body.querySelector('.mg-f');
    var pos = 0, dir = 1, round = 1, total = 0, fails = 0, locked = false, win = [0.42, 0.58];
    on(body.querySelector('.mg-stop-btn'), 'click', function () {
      if (locked) return; locked = true;
      var d = Math.abs(pos - 0.5), sc = clamp(1 - d / 0.5, 0, 1);
      if (sc < 0.4) fails++;
      total += sc; fEl.textContent = fails;
      qEl.textContent = Math.round(total / round * 100) + '%';
      round++;
      if (round > rounds) { setTimeout(function () { done(total / rounds, fails); }, 300); return; }
      rEl.textContent = round; setTimeout(function () { locked = false; }, 250);
    });
    loop(function (dt) {
      if (locked) return;
      pos += dir * dt * (0.55 + round * 0.08);
      if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
      cur.style.left = (pos * 100) + '%';
      cur.classList.toggle('in', pos >= win[0] && pos <= win[1]);
    });
  }

})(window.ATHANOR = window.ATHANOR || {});
