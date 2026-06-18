# Athanor — Le Grand Œuvre

> « Solve et Coagula » — *Dissous, puis coagule.*

Un jeu de **craft alchimique** où l'on ne combine pas des objets : **on transforme la matière.**
Renaissance, fin du XVIᵉ siècle. Tu hérites du laboratoire d'un vieux maître disparu et de son
grimoire incomplet. Calcine, distille, putréfie, fixe — découvre des dizaines de substances,
remplis les commandes de tes commanditaires, échappe aux soupçons de l'Inquisition, et poursuis
la quête ultime : le Grand Œuvre et la **Pierre Philosophale**.

Ce dépôt transforme la maquette statique de l'interface en **jeu jouable**, fidèle au *game design
document*. Pur **HTML / CSS / JavaScript** — aucune dépendance, aucun build.

---

## Jouer

Ouvre simplement **`index.html`** dans un navigateur (double-clic), ou sers le dossier :

```bash
python3 -m http.server 8000      # puis http://localhost:8000
```

> Astuce : les belles fontes d'enluminure (UnifrakturCook, EB Garamond) se chargent depuis Google
> Fonts ; hors-ligne, le jeu retombe élégamment sur une serif système.

La progression est **sauvegardée automatiquement** (localStorage du navigateur).

---

## La boucle de jeu

1. **Choisis une matière** dans le *Cabinet* (à gauche) — sa **fiche** apparaît à droite :
   tempérament (les 4 qualités d'Aristote), composition *tria prima* (Soufre Σ / Mercure ☿ / Sel □),
   état, pureté, particularités.
2. Clique **« Opérer »** sur l'athanor, puis choisis l'un des **douze procédés**.
3. Règle les **conditions** (vase, dosage, astre) et joue le **mini-jeu** du procédé :
   c'est ta maîtrise qui décide de la qualité du résultat.
4. Le produit obtenu a des **attributs déplacés**. S'il tombe dans une **région connue**, le jeu le
   nomme et l'inscrit au **grimoire** (bonus de première découverte).
5. **Livre les commandes** (panneau droit) pour des florins et de la réputation ; achète matières,
   charbon et **améliorations** au marché.
6. Gravis le **Grand Œuvre** : *nigredo → albedo → citrinitas → rubedo* → la Pierre, puis
   **multiplie**-la et **projette**-la sur le plomb pour le changer en or.

> Le cœur du jeu : **lire un profil → viser un profil → l'atteindre par le bon enchaînement bien
> exécuté.** Une recette n'est pas une formule unique : plusieurs chemins mènent au même produit.

---

## Ce qui est implémenté (tout le GDD)

- **Système de matières *stateful*** (~50 substances) : tempérament 2D, *tria prima*, état
  (solide / liquide / gazeux / calx / esprit / cire), pureté, particularités spéciales.
- **Les 12 procédés**, chacun avec son **mini-jeu distinct** + la **Conjonction** (les noces) :
  Calcination (tension de chauffe au soufflet), Congélation (croissance cristalline),
  Fixation (pression/purge), Dissolution (bon solvant + agitation), Digestion (veille au calendrier),
  Distillation (capture de fractions), Sublimation (bande étroite), Séparation (décantation),
  Cération (point de cire), Putréfaction (culture vivante → nigredo), Multiplication, Projection.
- **Découverte & grimoire** : régions cibles, indices « ça chauffe », *Decknamen* à déchiffrer.
- **Économie & risque** : florins, jauge de **soupçon/Inquisition**, **santé** (toxiques),
  charbon, explosions, fumées.
- **Commandes** des commanditaires (orfèvre, médecin, peintre, graveur, noble…).
- **Calendrier & astrologie opérative** : jours planétaires → bonus de rendement.
- **Le Grand Œuvre** complet (nigredo → rubedo) et son endgame (Pierre, multiplication, projection).
- **Marché & améliorations** : athanor renforcé, balance de précision, apprentis (veille des
  digestions), bibliothèque, etc.
- **Changement de paradigme** historique : **phlogistique → oxygène** (la découverte de l'oxygène
  recadre la calcination et corrige le grimoire).

---

## Architecture

Scripts classiques (pas de modules) partageant un espace de noms global `window.ATHANOR`, chargés
dans l'ordre par `index.html`.

| Fichier | Rôle |
|---|---|
| `js/data.js` | Le socle : matières, particularités, procédés, recettes (régions cibles), commandes, phases du Grand Œuvre, paradigme, marché, améliorations. |
| `js/state.js` | État du jeu, inventaire, calendrier, économie, **sauvegarde** locale. |
| `js/engine.js` | Cœur alchimique : **transformations** par procédé, **identification** par région, découverte, solvants, dangers. |
| `js/minigames.js` | Les **mini-jeux** des douze procédés + la conjonction. |
| `js/ui.js` | Rendu de tous les panneaux et modales (marché, grimoire, Grand Œuvre, résultat…). |
| `js/main.js` | Amorçage, écran-titre, mise à l'échelle responsive du plateau 1440×900. |
| `styles.css` | Toute l'esthétique d'enluminure (sépia, ors, rouges) et les mini-jeux. |

---

*Ora et labora.* Bon Œuvre.
