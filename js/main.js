/* ============================================================================
   main.js — Amorçage : écran-titre, mise à l'échelle du plateau 1440×900,
   chargement/sauvegarde, et lancement de la boucle de jeu.
   ========================================================================== */
(function (A) {
  'use strict';

  /* --- Mise à l'échelle responsive du plateau ---------------------------- */
  function fitBoard() {
    var board = document.getElementById('board');
    if (!board) return;
    var sx = window.innerWidth / 1440;
    var sy = window.innerHeight / 900;
    var s = Math.min(sx, sy);
    board.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fitBoard);

  /* --- Écran-titre ------------------------------------------------------- */
  function titleScreen(hasSave) {
    var root = document.getElementById('modal-root');
    var ov = document.createElement('div');
    ov.className = 'modal-ov title-ov';
    ov.innerHTML =
      '<div class="title-card">' +
        '<div class="title-crest">🜂</div>' +
        '<div class="title-name">Athanor</div>' +
        '<div class="title-sub">Le Grand Œuvre</div>' +
        '<div class="title-motto">« Solve et Coagula »</div>' +
        '<div class="title-blurb">Tu hérites du laboratoire d’un vieux maître disparu et de son grimoire ' +
          'incomplet. Calcine, distille, putréfie, fixe — transforme la matière, remplis les commandes, ' +
          'échappe aux soupçons de l’Inquisition, et poursuis la Pierre Philosophale.</div>' +
        '<div class="title-btns">' +
          (hasSave ? '<button class="btn-primary" id="t-continue">Reprendre l’Œuvre</button>' : '') +
          '<button class="' + (hasSave ? 'btn-secondary' : 'btn-primary') + '" id="t-new">Nouvelle partie</button>' +
          '<button class="btn-secondary" id="t-help">Comment jouer</button>' +
        '</div>' +
      '</div>';
    root.appendChild(ov);
    if (hasSave) document.getElementById('t-continue').addEventListener('click', function () {
      A.load(); root.innerHTML = ''; start();
    });
    document.getElementById('t-new').addEventListener('click', function () {
      A.newGame(); root.innerHTML = ''; start(true);
    });
    document.getElementById('t-help').addEventListener('click', function () { A.ui.helpModal(); });
  }

  function start(isNew) {
    A.ui.refresh();
    if (isNew) {
      A.log('Tu pousses la porte du laboratoire du maître. La poussière danse dans la lumière.', 'info');
      setTimeout(function () {
        A.ui.toast('Deux commandes t’attendent (panneau de droite). Commence par calciner du plomb.', 'info');
      }, 800);
    }
    // autosave périodique
    setInterval(function () { if (A.state) A.save(); }, 20000);
  }

  /* --- Démarrage --------------------------------------------------------- */
  function boot() {
    fitBoard();
    var hadSave = A.hasSave();
    if (hadSave) A.load();
    var ghost = false;
    // état neuf « fantôme » pour peupler l'arrière-plan derrière l'écran-titre
    if (!A.state) { A.newGame(); ghost = true; }
    A.ui.refresh();              // (peut écrire une sauvegarde)
    if (ghost) A.wipe();         // on ne conserve pas l'état fantôme
    titleScreen(hadSave);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})(window.ATHANOR = window.ATHANOR || {});
