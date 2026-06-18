/* ============================================================================
   ATHANOR — Le Grand Œuvre
   data.js — Le socle : matières, principes, procédés, recettes, commandes,
   phases du Grand Œuvre, paradigme phlogistique→oxygène, marché.

   Toute la matière du jeu est "stateful" : chaque substance porte des
   attributs continus (tempérament, composition tria prima, état, pureté,
   particularités) qui se déplacent à chaque opération. Une « recette » n'est
   pas une combinaison A+B=C : c'est une RÉGION CIBLE dans l'espace d'attributs.
   ========================================================================== */
(function (A) {
  'use strict';

  A.VERSION = '1.0.0';

  /* --- Unités d'apothicaire & de temps (§7) ------------------------------ */
  A.UNITS = {
    poids: [
      { sym: '℔', name: 'Livre', eq: '12 onces' },
      { sym: '℥', name: 'Once', eq: '8 gros' },
      { sym: 'ʒ', name: 'Gros', eq: '3 scrupules' },
      { sym: '℈', name: 'Scrupule', eq: '20 grains' }
    ],
    temps: [
      { sym: 'M', name: 'Mois' },
      { sym: 'J', name: 'Jour' },
      { sym: 'H', name: 'Heure' }
    ]
  };

  /* --- Jours planétaires (§9 astrologie opérative) ----------------------- */
  // index 0 = Dimanche … 6 = Samedi
  A.PLANETARY_DAYS = [
    { day: 'Dimanche', planet: 'Soleil', sym: '☉', metal: 'or', color: '#e8c258' },
    { day: 'Lundi', planet: 'Lune', sym: '☽', metal: 'argent', color: '#d8dde2' },
    { day: 'Mardi', planet: 'Mars', sym: '♂', metal: 'fer', color: '#d35a36' },
    { day: 'Mercredi', planet: 'Mercure', sym: '☿', metal: 'vif-argent', color: '#c8cdd2' },
    { day: 'Jeudi', planet: 'Jupiter', sym: '♃', metal: 'etain', color: '#b9c2c7' },
    { day: 'Vendredi', planet: 'Vénus', sym: '♀', metal: 'cuivre', color: '#5fa07e' },
    { day: 'Samedi', planet: 'Saturne', sym: '♄', metal: 'plomb', color: '#cdb8a0' }
  ];

  /* --- Particularités (traits qui débordent du système chiffré) ---------- */
  A.TRAITS = {
    saturnin:      { name: 'Saturnin', desc: 'Lourd ; ralentit les réactions.', col: '#cdb8a0' },
    lourd:         { name: 'Lourd', desc: 'Dense, peu volatil.', col: '#9c8a6a' },
    depart:        { name: 'Départ de la transmutation', desc: 'Le point de départ du Grand Œuvre.', col: '#b07a52' },
    fusible:       { name: 'Fusible', desc: 'Fond aisément à basse chaleur.', col: '#b9c2c7' },
    martial:       { name: 'Martial', desc: 'Réactif et vigoureux.', col: '#d35a36' },
    corrode:       { name: 'Corrosif au repos', desc: 'Rouille s’il est mal conservé.', col: '#9c6b52' },
    venusien:      { name: 'Vénusien', desc: 'Donne sels et pigments verts/bleus.', col: '#5fa07e' },
    volatil:       { name: 'Volatil', desc: 'Fuit à la moindre chaleur ; s’évapore au repos.', col: '#c8cdd2' },
    toxique:       { name: 'Toxique', desc: 'Fumées et poisons : santé & soupçon.', col: '#9c5a52' },
    amalgame:      { name: 'Amalgamation', desc: 'Lie le mercure aux métaux.', col: '#c8cdd2' },
    lunaire:       { name: 'Lunaire', desc: 'Noble, photosensible.', col: '#d8dde2' },
    noble:         { name: 'Noble', desc: 'Résiste aux acides communs.', col: '#e8c258' },
    incorruptible: { name: 'Incorruptible', desc: 'Immunisé à la corrosion ; ferment du Grand Œuvre.', col: '#e8c258' },
    combustible:   { name: 'Combustible', desc: 'Brûle et dégage des fumées.', col: '#d9c24a' },
    comburant:     { name: 'Comburant', desc: 'Entretient le feu.', col: '#cfc0a0' },
    reversible:    { name: 'Réversible', desc: 'Se défait et se recompose.', col: '#c46a48' },
    loupgris:      { name: 'Le loup gris', desc: 'Dévore les métaux vils, purifie l’or.', col: '#9c8a6a' },
    catalyseur:    { name: 'Catalyseur', desc: 'Accélère sans se consumer.', col: '#d9a93a' },
    acide:         { name: 'Acide', desc: 'Mordant ; dissout et déshydrate.', col: '#c4502e' },
    dissoutargent: { name: 'Dissout l’argent', desc: 'Mais épargne l’or.', col: '#c4502e' },
    dissoutor:     { name: 'Dissout l’or', desc: 'Le solvant royal.', col: '#d9a93a' },
    esprit:        { name: 'Esprit inflammable', desc: 'Solvant doux des teintures.', col: '#cdb0d0' },
    sublimable:    { name: 'Sublimable', desc: 'Passe du solide à la vapeur sans fondre.', col: '#cfc0a0' },
    luminescent:   { name: 'Luminescent', desc: 'Brille dans l’ombre ; s’enflamme à l’air.', col: '#a6e0a0' },
    infusible:     { name: 'Infusible', desc: 'Résiste au feu ordinaire ; exige un four supérieur.', col: '#cdd2d6' },
    morte:         { name: 'Matière morte', desc: 'L’âme (Σ) a été brûlée ; inutile aux teintures.', col: '#6f5a34' },
    irise:         { name: 'Irisé', desc: 'Reflets de la queue de paon — pureté visuelle.', col: '#b0e0d0' },
    ferment:       { name: 'Ferment', desc: 'Déclenche la fermentation du Grand Œuvre.', col: '#e8c258' },
    pierre:        { name: 'Pierre Philosophale', desc: 'Transmute les métaux vils.', col: '#e0483a' },
    medicinal:     { name: 'Médicinal', desc: 'Entre dans les remèdes et panacées.', col: '#5e8a4a' },
    pigment:       { name: 'Pigment', desc: 'Recherché des peintres.', col: '#c46a48' }
  };

  /* --- Les quatre qualités → quatre éléments + quintessence -------------- */
  // Plan tempéramental : heat (+chaud/-froid), dry (+sec/-humide), -100..100
  A.ELEMENTS = {
    feu:   { name: 'Feu', sym: '🜂', heat: 1, dry: 1, col: '#c46a30' },
    air:   { name: 'Air', sym: '🜁', heat: 1, dry: -1, col: '#8a7142' },
    eau:   { name: 'Eau', sym: '🜄', heat: -1, dry: -1, col: '#5f8aa0' },
    terre: { name: 'Terre', sym: '🜃', heat: -1, dry: 1, col: '#7e673c' },
    quinte:{ name: 'Quintessence', sym: '🜀', heat: 0, dry: 0, col: '#d8c39a' }
  };

  /* ------------------------------------------------------------------------
     MATIÈRES — le catalogue complet (~50).
     Champs :
       id, name, sym, col, group, state,
       heat,dry (-100..100), comp {s,m,l} (Σ/☿/□, somme=100), purity(0..100),
       traits[], lore,
       raw{qty,price}      — disponible/achetable d'emblée (matière première)
       buy{price}          — achetable au marché (mais non en stock au départ)
       region{...}         — DÉCOUVRABLE : région cible qui révèle la fiche
       phase               — couleur du Grand Œuvre (le cas échéant)
       tier                — palier de savoir requis (0 = de base)
       paradigm            — 'phlogistique' | 'oxygene' (révélations)
     Une région est un ensemble de contraintes [min,max] sur :
       s,m,l,pur,heat,dry  + state (string|array) + traits[] (requis) + not[]
     ---------------------------------------------------------------------- */
  A.MATTERS = {

    /* ===== Les sept métaux planétaires (§4.4) ===== */
    plomb: { id:'plomb', name:'Plomb', sym:'♄', col:'#cdb8a0', group:'metaux',
      state:'solide', heat:-55, dry:55, comp:{s:30,m:10,l:60}, purity:40,
      traits:['saturnin','lourd','depart'], planet:'Saturne', day:6,
      lore:'Saturne. Le plus vil des métaux, lourd et froid ; tout le Grand Œuvre commence par lui.',
      raw:{qty:4, price:8} },

    etain: { id:'etain', name:'Étain', sym:'♃', col:'#b9c2c7', group:'metaux',
      state:'solide', heat:-40, dry:-35, comp:{s:35,m:20,l:45}, purity:55,
      traits:['fusible'], planet:'Jupiter', day:4,
      lore:'Jupiter. Le « cri de l’étain » sous le pliage ; très fusible.',
      raw:{qty:2, price:12} },

    fer: { id:'fer', name:'Fer', sym:'♂', col:'#9c6b52', group:'metaux',
      state:'solide', heat:55, dry:45, comp:{s:50,m:10,l:40}, purity:45,
      traits:['martial','corrode'], planet:'Mars', day:2,
      lore:'Mars. Réactif et vigoureux, mais se corrode si mal conservé.',
      raw:{qty:6, price:6} },

    cuivre: { id:'cuivre', name:'Cuivre', sym:'♀', col:'#5fa07e', group:'metaux',
      state:'solide', heat:5, dry:-40, comp:{s:45,m:25,l:30}, purity:50,
      traits:['venusien'], planet:'Vénus', day:5,
      lore:'Vénus. Donne les sels et pigments verts et bleus.',
      raw:{qty:3, price:10} },

    vifargent: { id:'vifargent', name:'Vif-argent', sym:'☿', col:'#c8cdd2', group:'metaux',
      state:'liquide', heat:-45, dry:-55, comp:{s:5,m:80,l:15}, purity:70,
      traits:['amalgame','volatil','toxique'], planet:'Mercure', day:3,
      lore:'Mercure. Métal liquide, volatil et toxique ; pivot de mille transmutations.',
      raw:{qty:2, price:22} },

    argent: { id:'argent', name:'Argent', sym:'☽', col:'#d8dde2', group:'metaux',
      state:'solide', heat:-35, dry:-25, comp:{s:20,m:35,l:45}, purity:65,
      traits:['lunaire','noble'], planet:'Lune', day:1,
      lore:'Lune. Noble et photosensible ; cible de la Pierre blanche.',
      raw:{qty:2, price:40} },

    or: { id:'or', name:'Or', sym:'☉', col:'#e8c258', group:'metaux',
      state:'solide', heat:0, dry:0, comp:{s:33,m:33,l:34}, purity:85,
      traits:['incorruptible','noble'], planet:'Soleil', day:0,
      lore:'Soleil. Incorruptible et parfait ; ferment du Grand Œuvre, cible de la Pierre rouge.',
      raw:{qty:1, price:80} },

    /* ===== Minéraux & métaux ultérieurs (§4.5) ===== */
    antimoine: { id:'antimoine', name:'Antimoine', sym:'♁', col:'#9c8a6a', group:'mineraux',
      state:'solide', heat:20, dry:20, comp:{s:40,m:20,l:40}, purity:55,
      traits:['loupgris','catalyseur','toxique'], tier:1,
      lore:'Le loup gris : dévore les métaux vils et purifie l’or. Toxique mais médicinal.',
      raw:{qty:2, price:18} },

    arsenic: { id:'arsenic', name:'Arsenic', sym:'🜺', col:'#b8c0a8', group:'mineraux',
      state:'solide', heat:25, dry:30, comp:{s:35,m:35,l:30}, purity:50,
      traits:['sublimable','toxique'], tier:1,
      lore:'Blanchit les métaux ; sublimable et poison redoutable.',
      buy:{price:16} },

    soufre: { id:'soufre', name:'Soufre', sym:'🜍', col:'#d9c24a', group:'mineraux',
      state:'solide', heat:60, dry:50, comp:{s:80,m:10,l:10}, purity:60,
      traits:['combustible','toxique'], tier:0,
      lore:'La base du principe Σ. Très combustible ; ses fumées attirent les soupçons.',
      raw:{qty:3, price:7} },

    zinc: { id:'zinc', name:'Zinc', sym:'🜎', col:'#aeb6be', group:'mineraux',
      state:'solide', heat:15, dry:25, comp:{s:30,m:30,l:40}, purity:55,
      traits:[], tier:2,
      lore:'Son oxyde est la lana philosophica ; entre dans le laiton.',
      buy:{price:14} },

    bismuth: { id:'bismuth', name:'Bismuth', sym:'🜘', col:'#c2b0c0', group:'mineraux',
      state:'solide', heat:-20, dry:30, comp:{s:25,m:15,l:60}, purity:60,
      traits:['irise'], tier:2,
      lore:'Longtemps confondu avec l’étain et le plomb ; cristaux irisés.',
      buy:{price:20} },

    phosphore: { id:'phosphore', name:'Phosphore', sym:'🜳', col:'#a6e0a0', group:'mineraux',
      state:'solide', heat:40, dry:20, comp:{s:70,m:20,l:10}, purity:65,
      traits:['luminescent','toxique'], tier:3,
      lore:'Luminescent ; s’enflamme à l’air. Découverte tardive et spectaculaire.',
      buy:{price:55} },

    platine: { id:'platine', name:'Platine', sym:'🜨', col:'#cdd2d6', group:'mineraux',
      state:'solide', heat:-10, dry:10, comp:{s:30,m:10,l:60}, purity:70,
      traits:['infusible','noble'], tier:3,
      lore:'Infusible au feu ordinaire — exige un athanor de haut niveau. Déroute la théorie.',
      buy:{price:70} },

    /* ===== Sels & minéraux (Cabinet) ===== */
    vitriolvert: { id:'vitriolvert', name:'Vitriol vert', sym:'🜖', col:'#5e8a4a', group:'mineraux',
      state:'solide', heat:-20, dry:-30, comp:{s:35,m:25,l:40}, purity:65,
      traits:['acide'], tier:0,
      lore:'Le lion vert : source de l’huile de vitriol, des sels et des encres.',
      raw:{qty:2, price:9} },

    selcommun: { id:'selcommun', name:'Sel commun', sym:'🜔', col:'#b8b0a0', group:'mineraux',
      state:'solide', heat:0, dry:40, comp:{s:10,m:10,l:80}, purity:75,
      traits:[], tier:0,
      lore:'Le corps. Fixe et stable ; entre dans nombre de préparations.',
      raw:{qty:5, price:4} },

    cinabre: { id:'cinabre', name:'Cinabre', sym:'🜓', col:'#c46a48', group:'mineraux',
      state:'solide', heat:30, dry:10, comp:{s:45,m:40,l:15}, purity:60,
      traits:['reversible','pigment','toxique'], tier:1,
      lore:'Réversible : chauffé, il rend vif-argent et soufre ; recombiné, le rouge vermillon.',
      raw:{qty:1, price:15} },

    salpetre: { id:'salpetre', name:'Salpêtre', sym:'🜕', col:'#cfc0a0', group:'mineraux',
      state:'solide', heat:35, dry:30, comp:{s:25,m:15,l:60}, purity:70,
      traits:['comburant'], tier:0,
      lore:'Le nitre comburant ; entre dans l’aqua fortis et les « feux ».',
      raw:{qty:3, price:8} },

    selammoniac: { id:'selammoniac', name:'Sel ammoniac', sym:'🜹', col:'#d2cab8', group:'mineraux',
      state:'solide', heat:10, dry:-10, comp:{s:20,m:45,l:35}, purity:65,
      traits:['sublimable','volatil'], tier:1,
      lore:'Le salmiac : volatil et sublimable ; fondant qui nettoie et active les métaux.',
      buy:{price:13} },

    /* ===== Esprits & solvants (Cabinet) ===== */
    aquafortis: { id:'aquafortis', name:'Aqua fortis', sym:'🜅', col:'#c4502e', group:'solvants',
      state:'liquide', heat:20, dry:-60, comp:{s:20,m:55,l:25}, purity:80,
      traits:['acide','dissoutargent'], tier:0,
      lore:'L’acide nitrique : dissout l’argent mais non l’or — sert au départ des métaux.',
      raw:{qty:3, price:14} },

    aquaregia: { id:'aquaregia', name:'Aqua regia', sym:'🜆', col:'#d9a93a', group:'solvants',
      state:'liquide', heat:30, dry:-60, comp:{s:25,m:55,l:20}, purity:80,
      traits:['acide','dissoutor'], tier:1,
      lore:'L’eau royale : le seul dissolvant de l’or. Indispensable à la transmutation.',
      raw:{qty:1, price:30},
      region:{ state:'liquide', traits:['dissoutor'], pur:[70,100] } },

    eaudevie: { id:'eaudevie', name:'Eau-de-vie', sym:'🜈', col:'#cdb0d0', group:'solvants',
      state:'esprit', heat:25, dry:-40, comp:{s:40,m:50,l:10}, purity:75,
      traits:['esprit','combustible'], tier:0,
      lore:'L’aqua vitae : esprit inflammable, solvant doux des teintures végétales.',
      raw:{qty:5, price:11} },

    vinaigre: { id:'vinaigre', name:'Vinaigre', sym:'🜊', col:'#c9a85e', group:'solvants',
      state:'liquide', heat:5, dry:-30, comp:{s:30,m:40,l:30}, purity:60,
      traits:['acide'], tier:0,
      lore:'Solvant doux ; distillé, il devient un mordant concentré.',
      raw:{qty:3, price:5} },

    /* ===== Composés découvrables (§4.6) ===== */
    huilevitriol: { id:'huilevitriol', name:'Huile de vitriol', sym:'🜂', col:'#caa45a', group:'composes',
      state:'liquide', heat:35, dry:-50, comp:{s:30,m:40,l:30}, purity:85,
      traits:['acide'], tier:1,
      lore:'L’acide sulfurique : déshydrate violemment ; solvant et réactif-clé.',
      region:{ state:'liquide', traits:['acide'], pur:[78,100], m:[30,60], from:'vitriolvert' } },

    vinaigredistille: { id:'vinaigredistille', name:'Vinaigre distillé', sym:'🜊', col:'#dcc188', group:'composes',
      state:'liquide', heat:10, dry:-25, comp:{s:30,m:55,l:15}, purity:85,
      traits:['acide'], tier:1,
      lore:'Le vinaigre rectifié, mordant et concentré.',
      region:{ state:'liquide', traits:['acide'], pur:[78,100], from:'vinaigre' } },

    amalgame: { id:'amalgame', name:'Amalgame d’or', sym:'🜭', col:'#cabb7a', group:'composes',
      state:'liquide', heat:-20, dry:-30, comp:{s:20,m:55,l:25}, purity:70,
      traits:['amalgame'], tier:1,
      lore:'Le mercure lié à l’or : pâte de dorure et intermédiaire de transmutation.',
      region:{ state:['liquide','calx'], traits:['amalgame'], m:[40,75] } },

    soufrenoir: { id:'soufrenoir', name:'Soufre noir', sym:'🜏', col:'#3a352c', group:'oeuvre',
      state:'calx', heat:20, dry:55, comp:{s:60,m:5,l:35}, purity:35,
      traits:['combustible'], tier:1, phase:'nigredo',
      lore:'Le soufre cru et sombre, rattaché à la nigredo — le point bas du Grand Œuvre.',
      region:{ state:['calx','solide'], s:[45,100], pur:[0,45], dry:[20,100] } },

    /* ===== Calx & produits de procédés ===== */
    calxplomb: { id:'calxplomb', name:'Calx de plomb', sym:'🝁', col:'#d8c8a8', group:'composes',
      state:'calx', heat:-30, dry:70, comp:{s:12,m:5,l:83}, purity:72,
      traits:['lourd'], tier:0,
      lore:'La chaux de plomb : intermédiaire commun, pure et fixe.',
      region:{ state:'calx', s:[0,22], l:[62,100], pur:[58,100], from:'plomb' } },

    minium: { id:'minium', name:'Minium', sym:'🝂', col:'#c4502e', group:'composes',
      state:'calx', heat:-15, dry:75, comp:{s:8,m:3,l:89}, purity:78,
      traits:['pigment','lourd'], tier:1,
      lore:'La mine orange : calx de plomb poussée plus loin, pigment éclatant.',
      region:{ state:'calx', s:[0,12], l:[80,100], pur:[70,100], dry:[55,100], from:'calxplomb' } },

    capmortuum: { id:'capmortuum', name:'Caput mortuum', sym:'🜠', col:'#6b3a2a', group:'composes',
      state:'calx', heat:10, dry:60, comp:{s:25,m:3,l:72}, purity:55,
      traits:[], tier:1,
      lore:'La « tête morte » : résidu fixe abandonné par la distillation.',
      region:{ state:['calx','solide'], m:[0,12], l:[58,100], pur:[0,85] } },

    espritdevin: { id:'espritdevin', name:'Esprit-de-vin', sym:'🜈', col:'#e0c8d8', group:'composes',
      state:'esprit', heat:30, dry:-35, comp:{s:30,m:62,l:8}, purity:90,
      traits:['esprit','combustible'], tier:1,
      lore:'L’eau-de-vie rectifiée : esprit ardent et limpide.',
      region:{ state:'esprit', m:[55,81], pur:[82,93] } },

    fleurssoufre: { id:'fleurssoufre', name:'Fleurs de soufre', sym:'🜍', col:'#e8d84a', group:'composes',
      state:'calx', heat:50, dry:45, comp:{s:88,m:6,l:6}, purity:92,
      traits:['combustible','medicinal'], tier:1,
      lore:'Le soufre sublimé en fleurs : poudre fine, pure et médicinale.',
      region:{ state:['calx','solide'], s:[80,100], pur:[82,92], from:'soufre' } },

    sublimecorrosif: { id:'sublimecorrosif', name:'Sublimé corrosif', sym:'🜓', col:'#d6d2cc', group:'composes',
      state:'solide', heat:20, dry:35, comp:{s:25,m:50,l:25}, purity:88,
      traits:['toxique','sublimable'], tier:2,
      lore:'Sublimé de mercure et de sels : caustique violent, à manier avec crainte.',
      region:{ state:'solide', m:[40,70], pur:[80,100], traits:['toxique'], from:'cinabre' } },

    seldargent: { id:'seldargent', name:'Sel d’argent', sym:'🜛', col:'#dde2e6', group:'composes',
      state:'solide', heat:-30, dry:30, comp:{s:15,m:30,l:55}, purity:88,
      traits:['lunaire','photo'], tier:1,
      lore:'Cristal lunaire tiré de la dissolution de l’argent ; noircit à la lumière.',
      region:{ state:'solide', l:[45,75], pur:[80,100], from:'argent' } },

    solutionargent: { id:'solutionargent', name:'Dissolution d’argent', sym:'☽', col:'#c0c8d0', group:'composes',
      state:'liquide', heat:0, dry:-50, comp:{s:18,m:45,l:37}, purity:75,
      traits:['lunaire'], tier:1,
      lore:'L’argent dissous dans l’aqua fortis ; liqueur d’où naissent ses sels.',
      region:{ state:'liquide', pur:[60,100], from:'argent' } },

    vermillon: { id:'vermillon', name:'Vermillon', sym:'🜓', col:'#d83a2a', group:'composes',
      state:'solide', heat:25, dry:15, comp:{s:50,m:38,l:12}, purity:90,
      traits:['pigment'], tier:1,
      lore:'Le rouge éclatant recomposé du soufre et du vif-argent : pigment des maîtres.',
      region:{ state:'solide', s:[40,60], m:[28,48], pur:[80,100], from:'cinabre' } },

    vertdegris: { id:'vertdegris', name:'Vert-de-gris', sym:'🜖', col:'#3aa07e', group:'composes',
      state:'calx', heat:0, dry:20, comp:{s:35,m:20,l:45}, purity:80,
      traits:['pigment','venusien'], tier:1,
      lore:'Le sel vert du cuivre : pigment vif des enlumineurs.',
      region:{ state:['calx','solide'], pur:[70,100], from:'cuivre', traits:['venusien'] } },

    laitonphilo: { id:'laitonphilo', name:'Lana philosophica', sym:'🜎', col:'#e6e0cc', group:'composes',
      state:'calx', heat:-10, dry:40, comp:{s:20,m:20,l:60}, purity:85,
      traits:[], tier:2,
      lore:'La « laine des philosophes » : oxyde floconneux du zinc.',
      region:{ state:'calx', l:[55,100], pur:[78,100], from:'zinc' } },

    /* ===== Principes philosophiques raffinés (§4.2) ===== */
    soufrephilo: { id:'soufrephilo', name:'Soufre philosophique', sym:'🜍', col:'#f0c020', group:'principes',
      state:'esprit', heat:70, dry:60, comp:{s:90,m:6,l:4}, purity:96,
      traits:['catalyseur','combustible'], tier:3,
      lore:'L’âme isolée : porte la couleur et le pouvoir de transmutation.',
      region:{ state:['esprit','liquide','calx'], s:[82,100], pur:[93,100] } },

    mercurephilo: { id:'mercurephilo', name:'Mercure philosophique', sym:'☿', col:'#bfe0e8', group:'principes',
      state:'esprit', heat:-40, dry:-60, comp:{s:4,m:90,l:6}, purity:96,
      traits:['catalyseur','volatil'], tier:3,
      lore:'L’esprit isolé : solvant noble qui dissout et vivifie.',
      region:{ state:['esprit','liquide'], m:[82,100], pur:[92,100] } },

    selphilo: { id:'selphilo', name:'Sel philosophique', sym:'🜔', col:'#f0e8d0', group:'principes',
      state:'solide', heat:0, dry:50, comp:{s:6,m:4,l:90}, purity:96,
      traits:['catalyseur'], tier:3,
      lore:'Le corps isolé : fixe l’esprit dans la matière.',
      region:{ state:['solide','calx'], l:[82,100], pur:[92,100] } },

    /* ===== Essences élémentaires (§4.3) ===== */
    essencefeu: { id:'essencefeu', name:'Essence de Feu', sym:'🜂', col:'#e0702a', group:'essences',
      state:'esprit', heat:90, dry:80, comp:{s:70,m:20,l:10}, purity:88,
      traits:['catalyseur','combustible'], tier:2,
      lore:'Réactif de réglage : échauffe et active la matière.',
      region:{ state:'esprit', heat:[60,100], dry:[40,100], pur:[80,100] } },

    essenceeau: { id:'essenceeau', name:'Essence d’Eau', sym:'🜄', col:'#4f8ab0', group:'essences',
      state:'esprit', heat:-80, dry:-80, comp:{s:10,m:70,l:20}, purity:88,
      traits:['catalyseur'], tier:2,
      lore:'Réactif de réglage : dissout et refroidit.',
      region:{ state:'esprit', heat:[-100,-50], dry:[-100,-40], pur:[80,100] } },

    quintessence: { id:'quintessence', name:'Quintessence', sym:'🜀', col:'#f4ecd0', group:'essences',
      state:'esprit', heat:0, dry:0, comp:{s:33,m:34,l:33}, purity:99,
      traits:['catalyseur','incorruptible'], tier:4,
      lore:'La cinquième essence : ultra-pure, catalyseur d’endgame, extraite par rectifications répétées.',
      region:{ pur:[97,100], state:['esprit','liquide'] } },

    /* ===== Le Grand Œuvre — produits de campagne ===== */
    materiaprima: { id:'materiaprima', name:'Materia prima', sym:'🜕', col:'#5a4a3a', group:'oeuvre',
      state:'calx', heat:0, dry:0, comp:{s:33,m:33,l:34}, purity:30,
      traits:[], tier:1,
      lore:'La matière première du Grand Œuvre : confuse, à réduire au noir.',
      region:{ pur:[0,40], s:[25,42], m:[25,42] } },

    pierreblanche: { id:'pierreblanche', name:'Pierre blanche', sym:'⚪', col:'#f4f4f0', group:'oeuvre',
      state:'solide', heat:0, dry:20, comp:{s:25,m:30,l:45}, purity:97,
      traits:['pierre','ferment','medicinal'], tier:4, phase:'albedo',
      lore:'La Pierre au blanc : transmute les métaux en argent. Premier grand succès.',
      region:{ pur:[94,100], l:[35,60], traits:['pierre'] } },

    pierrerouge: { id:'pierrerouge', name:'Pierre rouge', sym:'🔴', col:'#e0483a', group:'oeuvre',
      state:'solide', heat:40, dry:30, comp:{s:45,m:30,l:25}, purity:99,
      traits:['pierre','ferment','medicinal','incorruptible'], tier:5, phase:'rubedo',
      lore:'La Pierre au rouge : transmute en or et sert d’élixir de vie. L’apothéose.',
      region:{ pur:[97,100], s:[38,60], traits:['pierre'] } },

    /* ===== Révélation tardive (§11.1) ===== */
    oxygene: { id:'oxygene', name:'Oxygène', sym:'🜂', col:'#bfe8ff', group:'essences',
      state:'gazeux', heat:30, dry:-10, comp:{s:5,m:80,l:15}, purity:95,
      traits:['comburant','catalyseur'], tier:4, paradigm:'oxygene',
      lore:'L’air vital : recadre la combustion et la calcination, corrige le grimoire.',
      region:{ state:'gazeux', m:[60,100], pur:[85,100] } }
  };

  /* ------------------------------------------------------------------------
     LES DOUZE PROCÉDÉS (§6) — un gameplay chacun.
     minigame : 'calcination' | 'distillation' | 'dissolution' | 'separation'
              | 'coagulation' | 'sublimation' | 'fixation' | 'digestion'
              | 'ceration' | 'putrefaction' | 'multiplication' | 'projection'
     inputs   : états acceptés en entrée
     vessels  : vases conseillés (bonus)
     tier     : palier de déblocage
     ---------------------------------------------------------------------- */
  A.PROCEDURES = {
    calcination: { id:'calcination', name:'Calcination', sym:'🜂', tier:0, minigame:'calcination',
      sensation:'Tension de chauffe', inputs:['solide','calx'], vessels:['creuset','oeuf'],
      desc:'Au soufflet, amener la matière dans une bande de chaleur et l’y maintenir. La couleur vire en temps réel.',
      effet:'Solide → Calx ; +Sel, −Mercure, +Pureté (scories chassées), mais −Soufre si surchauffe.',
      risque:'« Mort » de la matière (Σ→0), gaspillage de charbon, fumées (soupçon).' },

    coagulation: { id:'coagulation', name:'Congélation', sym:'❄', tier:0, minigame:'coagulation',
      sensation:'Croissance cristalline', inputs:['liquide'], vessels:['cucurbite','cornue'],
      desc:'Piloter la vitesse de refroidissement d’un liquide pour faire croître de grands cristaux purs.',
      effet:'Liquide → Solide ; +Sel/fixité ; qualité du cristal selon le contrôle.',
      risque:'Trop rapide → cristaux fêlés ; trop lent → impuretés réintroduites.' },

    fixation: { id:'fixation', name:'Fixation', sym:'🜔', tier:1, minigame:'fixation',
      sensation:'Maîtriser l’esprit captif', inputs:['esprit','liquide','gazeux'], vessels:['pelican','oeuf'],
      desc:'L’esprit volatil rebondit dans un vase scellé ; appliquer des impulsions de chaleur au bon moment pour le lier, en surveillant la pression.',
      effet:'Une matière volatile devient fixe (☿ → □), capable de survivre aux fortes chaleurs.',
      risque:'Rupture du vase (explosion → dégâts du labo).' },

    dissolution: { id:'dissolution', name:'Dissolution', sym:'🜄', tier:0, minigame:'dissolution',
      sensation:'Le bon solvant + l’agitation', inputs:['solide','calx'], vessels:['cucurbite','cornue'], needsSolvent:true,
      desc:'Choisir le solvant adéquat puis doser et agiter au bon rythme jusqu’à dissolution complète, sans décomposer.',
      effet:'Solide → solution liquide ; les propriétés du solvant interagissent avec la matière. C’est le solve.',
      risque:'Mauvais solvant = rien ne se dissout ; sur-agitation = décomposition.' },

    digestion: { id:'digestion', name:'Digestion', sym:'♨', tier:1, minigame:'digestion',
      sensation:'Le processus de fond', inputs:['solide','liquide','calx','esprit'], vessels:['pelican','oeuf'], slow:true,
      desc:'Régler une chaleur douce et constante, laisser mûrir sur la durée du calendrier en relançant le feu.',
      effet:'Maturation graduelle, +Pureté, glissement lent de composition.',
      risque:'Peu de risque, mais consomme du temps et du charbon.' },

    distillation: { id:'distillation', name:'Distillation', sym:'🜈', tier:0, minigame:'distillation',
      sensation:'Séparation par volatilité', inputs:['liquide','esprit'], vessels:['alambic','cornue'],
      desc:'Monter le feu de palier en palier ; changer le vase récepteur au bon instant pour capter le cœur (jeter têtes et queues). Répéter = rectifier.',
      effet:'Scinde en distillat volatil (+☿, +Pureté) et résidu fixe (caput mortuum, +□).',
      risque:'Capter les têtes/queues souille le produit ; surchauffe = perte.' },

    sublimation: { id:'sublimation', name:'Sublimation', sym:'🜊', tier:1, minigame:'sublimation',
      sensation:'Capture verticale', inputs:['solide','calx'], vessels:['aludel'],
      desc:'Dans l’aludel, chauffer un solide pour qu’il sublime sans fondre (bande étroite) ; récolter le dépôt cristallin supérieur.',
      effet:'+Pureté forte, concentration du principe volatil ; idéal pour sels, soufre, salmiac, mercure, arsenic.',
      risque:'Trop chaud = fusion (raté) ; trop froid = pas de montée.' },

    separation: { id:'separation', name:'Séparation', sym:'🝞', tier:0, minigame:'separation',
      sensation:'Dextérité du tri', inputs:['liquide','calx'], vessels:['cornue','cucurbite'],
      desc:'Décanter : incliner pour transvaser le liquide sans remuer le dépôt. Filtration et départ chimique selon les cas.',
      effet:'Divise un mélange en composants distincts, chacun gardant ses attributs.',
      risque:'Verser trop vite remue le dépôt et souille les deux fractions.' },

    ceration: { id:'ceration', name:'Cération', sym:'🜜', tier:2, minigame:'ceration',
      sensation:'Trouver la consistance', inputs:['calx','solide'], vessels:['creuset'], needsSolvent:true,
      desc:'Ajouter peu à peu un liquide à une poudre sèche sous chaleur douce, en pétrissant, jusqu’à l’état de cire.',
      effet:'Rend un corps sec/fixe fusible et malléable (état cire, légère hausse de ☿).',
      risque:'Trop sec = friable ; trop liquide = noyé.' },

    putrefaction: { id:'putrefaction', name:'Putréfaction', sym:'🜏', tier:2, minigame:'putrefaction',
      sensation:'Entretenir le vivant', inputs:['solide','liquide','calx'], vessels:['oeuf','pelican'], slow:true,
      desc:'Laisser la matière se décomposer au chaud, dans l’ombre et le clos ; elle noircit (nigredo). Éviter la mauvaise contamination.',
      effet:'L’étape de mort : porte d’entrée des phases colorées du Grand Œuvre. −Pureté, virage au noir.',
      risque:'Contamination = perte totale. Haut risque / haute récompense.' },

    multiplication: { id:'multiplication', name:'Multiplication', sym:'✶', tier:5, minigame:'multiplication',
      sensation:'Moteur d’amplification', inputs:['solide'], vessels:['oeuf'], needsTrait:'pierre',
      desc:'À partir d’un germe de Pierre, « nourrir » la matière et relancer un cycle compressé pour multiplier quantité et puissance.',
      effet:'Plus de Pierre, et Pierre plus puissante (tier supérieur).',
      risque:'Un ratage peut fendre la Pierre.' },

    projection: { id:'projection', name:'Projection', sym:'☉', tier:5, minigame:'projection',
      sensation:'L’apothéose, précision et dosage', inputs:['solide'], vessels:['creuset'], needsStoneInInventory:true,
      desc:'Fondre un métal vil, puis projeter une pincée mesurée de poudre de Pierre au moment exact.',
      effet:'Transmute le métal vil → argent (Pierre blanche) ou or (Pierre rouge).',
      risque:'Trop = gaspillage de Pierre ; trop peu = transmutation partielle.' },

    conjonction: { id:'conjonction', name:'Conjonction', sym:'🜸', tier:1, minigame:'conjonction',
      sensation:'Les noces des contraires', inputs:['solide','liquide','calx','esprit','gazeux','cire'],
      vessels:['pelican','oeuf'], needsSecond:true,
      desc:'Mêler deux matières — non une addition, mais une union non linéaire selon le dosage, l’état et la pureté.',
      effet:'Fond les attributs des deux matières ; deux volatils peuvent donner un fixe. L’union des principes engendre la Pierre.',
      risque:'Le mauvais couple peut produire des fumées toxiques ou rater.' }
  };

  /* ------------------------------------------------------------------------
     VASES (§5.2) — chaque vase autorise ou optimise certains procédés.
     ---------------------------------------------------------------------- */
  A.VESSELS = {
    creuset:   { id:'creuset', name:'Creuset', sym:'⚱', desc:'Calcination, fusion, projection.', owned:true },
    alambic:   { id:'alambic', name:'Alambic', sym:'⚗', desc:'Distillation des esprits et acides.', owned:true },
    aludel:    { id:'aludel', name:'Aludel', sym:'🜨', desc:'Sublimation : capture verticale.', owned:true },
    pelican:   { id:'pelican', name:'Pélican', sym:'🜼', desc:'Circulation, fixation, digestion.', owned:true },
    cornue:    { id:'cornue', name:'Cornue', sym:'⚗', desc:'Distillation sèche, séparation.', owned:true },
    cucurbite: { id:'cucurbite', name:'Cucurbite', sym:'🝧', desc:'Dissolution, congélation.', owned:true },
    oeuf:      { id:'oeuf', name:'Œuf philosophique', sym:'🥚', desc:'Le vase scellé du Grand Œuvre.', owned:true }
  };

  /* ------------------------------------------------------------------------
     COMMANDES (§9.1) — chaque commande vise un produit découvrable.
     reward : { florins, reputation }   target : id de matière à livrer
     ---------------------------------------------------------------------- */
  A.ORDERS = [
    { id:'ord_calx', client:'L’émailleur', sym:'🝁', title:'Chaux pour l’émailleur',
      desc:'« Une once de calx de plomb bien blanche, sans scorie, pour mes émaux. »',
      target:'calxplomb', reward:{ florins:45, reputation:4 }, intro:true,
      hint:'Calcine du plomb en tenant la bande de chaleur : le Sel monte, les scories partent.' },

    { id:'ord_orfevre', client:'Maître orfèvre', sym:'⚜', title:'Départ de l’orfèvre',
      desc:'« Séparez mon or de mon argent, puis tirez-moi un beau sel d’argent. »',
      target:'seldargent', reward:{ florins:90, reputation:6 },
      hint:'Dissous l’argent dans l’aqua fortis, sépare, puis congèle la liqueur en cristaux.' },

    { id:'ord_peintre', client:'Le peintre', sym:'🎨', title:'Le rouge du peintre',
      desc:'« Du vermillon, le plus vif que vous puissiez tirer du cinabre. »',
      target:'vermillon', reward:{ florins:70, reputation:5 },
      hint:'Sublime puis recompose le cinabre — le rouge renaît du soufre et du vif-argent.' },

    { id:'ord_medecin', client:'Le médecin', sym:'⚕', title:'Remède du médecin',
      desc:'« Des fleurs de soufre, pures et fines, pour mes onguents. »',
      target:'fleurssoufre', reward:{ florins:60, reputation:5 },
      hint:'Sublime le soufre dans l’aludel : la fleur pure se dépose en haut.' },

    { id:'ord_acide', client:'Le graveur', sym:'🜅', title:'L’acide du graveur',
      desc:'« De l’huile de vitriol, mordante à souhait, pour mes plaques. »',
      target:'huilevitriol', reward:{ florins:95, reputation:7 },
      hint:'Distille le vitriol vert : l’huile lourde reste, l’eau s’en va.' },

    { id:'ord_noble', client:'Le noble', sym:'☉', title:'La dorure du noble',
      desc:'« Dorez-moi cette coupe : un amalgame d’or, puis chassez le mercure. »',
      target:'amalgame', reward:{ florins:120, reputation:8 },
      hint:'Lie un peu d’or au vif-argent ; la calcination douce chassera ensuite le mercure.' }
  ];

  /* ------------------------------------------------------------------------
     LE GRAND ŒUVRE (§9.2) — les phases colorées.
     Chaque phase a une condition de franchissement (produit ou état atteint).
     ---------------------------------------------------------------------- */
  A.GRAND_OEUVRE = [
    { id:'materia', name:'Materia prima', color:'#5a4a3a', sym:'🜕',
      desc:'Rassembler et confondre la matière première — impure, indistincte.',
      requires:{ matter:'materiaprima' },
      reward:'Le Grand Œuvre commence.' },
    { id:'nigredo', name:'Nigredo', color:'#1a1510', sym:'🜏',
      desc:'Le noircissement : réduire la matière par putréfaction à une masse noire.',
      requires:{ matter:'soufrenoir' },
      reward:'L’œuvre au noir est accomplie. Le corbeau paraît.' },
    { id:'cauda', name:'Cauda pavonis', color:'#2a8a7a', sym:'🦚',
      desc:'La queue de paon : reflets irisés — la purification commence.',
      requires:{ trait:'irise' },
      reward:'Les couleurs du paon annoncent l’albedo.' },
    { id:'albedo', name:'Albedo', color:'#e8e8e0', sym:'⚪',
      desc:'Le blanchiment : purifier et laver jusqu’à la Pierre blanche.',
      requires:{ matter:'pierreblanche' },
      reward:'La Pierre blanche transmute en argent.' },
    { id:'citrinitas', name:'Citrinitas', color:'#e0b020', sym:'🜍',
      desc:'Le jaunissement : montée du Soufre, fixation de l’or-ferment.',
      requires:{ matter:'soufrephilo' },
      reward:'L’aube solaire se lève.' },
    { id:'rubedo', name:'Rubedo', color:'#c01818', sym:'🔴',
      desc:'Le rougissement : les noces du Soufre et du Mercure → la Pierre rouge.',
      requires:{ matter:'pierrerouge' },
      reward:'Le Grand Œuvre est accompli. La Pierre rouge transmute en or.' }
  ];

  /* ------------------------------------------------------------------------
     PARADIGME (§11.1) — phlogistique → oxygène.
     Au départ, le grimoire explique la combustion par le phlogistique (faux).
     Découvrir l'oxygène recadre la chauffe : meilleurs rendements de calcination.
     ---------------------------------------------------------------------- */
  A.PARADIGM = {
    phlogistique: {
      name:'Phlogistique',
      note:'La calcination « expulse le phlogistique » du métal. Théorie du début de partie — en réalité fausse.',
      calcinationBonus: 0
    },
    oxygene: {
      name:'Oxygène',
      note:'La calcination FIXE l’air vital : la calx pèse plus que le métal. Le grimoire est corrigé ; rendements supérieurs.',
      calcinationBonus: 0.18,
      trigger:'oxygene' // découvrir la matière 'oxygene' bascule le paradigme
    }
  };

  /* ------------------------------------------------------------------------
     AMÉLIORATIONS (§10.4) — fours, vases, outils, apprentis.
     ---------------------------------------------------------------------- */
  A.UPGRADES = [
    { id:'four2', name:'Athanor renforcé', sym:'🔥', price:180,
      desc:'Chaleur plus haute et stable ; +1 créneau ; requis pour le platine.',
      effect:{ maxHeat:+20, slots:+1, heatStability:+0.25 } },
    { id:'balance', name:'Balance de précision', sym:'⚖', price:120,
      desc:'Dosage plus fin : moins de ratés, meilleure qualité.',
      effect:{ doseAccuracy:+0.3 } },
    { id:'mortier', name:'Moulin & mortier', sym:'🜲', price:80,
      desc:'Broyage fin : la calcination et la dissolution gagnent en pureté.',
      effect:{ grindBonus:+0.12 } },
    { id:'refroidisseur', name:'Appareil de refroidissement', sym:'❄', price:140,
      desc:'Congélation maîtrisée : cristaux plus grands et plus purs.',
      effect:{ coolControl:+0.3 } },
    { id:'apprenti', name:'Apprenti', sym:'🧑‍🔬', price:200,
      desc:'Veille à votre place les digestions et putréfactions ; allège la micro-gestion.',
      effect:{ assistant:+1 } },
    { id:'bibliotheque', name:'Bibliothèque', sym:'📚', price:160,
      desc:'Indices plus riches ; déchiffrage des Decknamen accéléré.',
      effect:{ hintLevel:+1 } }
  ];

  /* Liste des Decknamen à déchiffrer (§8) — pur lore/indices. */
  A.DECKNAMEN = [
    { name:'Le lion vert', reveals:'vitriolvert', text:'« Le lion vert dévore le soleil… » — le vitriol attaque les métaux.' },
    { name:'Le loup gris', reveals:'antimoine', text:'« Le loup gris purifie le roi. » — l’antimoine raffine l’or.' },
    { name:'Le corbeau', reveals:'soufrenoir', text:'« Quand paraît le corbeau, la matière est morte. » — la nigredo.' },
    { name:'La queue de paon', reveals:'pierreblanche', text:'« Après le noir, mille couleurs. » — l’approche de l’albedo.' },
    { name:'Le mercure des philosophes', reveals:'mercurephilo', text:'Non le vif-argent commun, mais l’esprit isolé et purifié.' },
    { name:'L’aigle', reveals:'sublimecorrosif', text:'« L’aigle s’élève » — la sublimation du mercure.' }
  ];

})(window.ATHANOR = window.ATHANOR || {});
