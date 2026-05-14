# Le cabinet de l'astronome

Ce projet représente un cabinet d’astronome stylisé en WebGL. L’objectif n’est pas de reproduire une image existante, mais de créer une scène cohérente et interactive en utilisant les notions vues en cours : géométries, matériaux, textures, lumières, caméra, transformations, animation, transparence et picking.

La scène montre une table ancienne dans une pièce sombre. On y trouve un livre ouvert, un télescope en laiton orienté vers les étoiles, un globe lunaire lumineux, une horloge astronomique stylisée, une bougie chaude et plusieurs cartes astronomiques. Une fenêtre au fond laisse voir un ciel étoilé.

## Lancer le projet

```bash
python3 -m http.server 5173
```

Ouvrir ensuite `http://localhost:5173/`.

Three.js est chargé depuis un CDN dans `index.html`. Une connexion Internet est donc nécessaire au premier chargement.

## Fichiers principaux

- `index.html` : structure de la page, import map Three.js, titre, contrôles et panneau de sélection.
- `src/styles.css` : mise en page de l'interface et des panneaux.
- `src/main.js` : création de la scène Three.js, objets, lumières, animations et raycasting.

## Objets modélisés

- table ancienne en `BoxGeometry` avec texture bois générée en canvas ;
- livre ouvert avec pages inclinées, couverture et lignes de texte ;
- télescope ancien construit avec cylindres et supports, orienté vers la fenêtre étoilée ;
- globe lunaire lumineux avec sphère, anneau, halo et point light froide ;
- horloge astronomique stylisée avec cadran, anneaux en `TorusGeometry`, repères et aiguille animée ;
- bougie avec corps cylindrique, flamme animée et lumière chaude ;
- cartes astronomiques avec plans, cercles et annotations discrètes ;
- fenêtre avec ciel sombre et étoiles scintillantes.

## Notions WebGL / Three.js utilisées

- scène Three.js organisée avec plusieurs `THREE.Group` ;
- renderer WebGL avec antialiasing, tone mapping et shadow map ;
- caméra perspective et `OrbitControls` ;
- géométries primitives : `BoxGeometry`, `PlaneGeometry`, `CylinderGeometry`, `ConeGeometry`, `SphereGeometry`, `TorusGeometry` ;
- `TorusGeometry` pour les anneaux de l'horloge astronomique ;
- matériaux : `MeshStandardMaterial`, `MeshBasicMaterial`, `SpriteMaterial`, matériaux transparents ;
- textures procédurales générées avec `CanvasTexture` pour le bois et le papier ;
- transformations `position`, `rotation` et `scale` ;
- lumières : ambiante faible, point light chaude pour la bougie, point light froide pour le globe, directionnelle douce ;
- ombres avec `renderer.shadowMap.enabled`, `castShadow` et `receiveShadow` ;
- particules/sprites pour les étoiles dans la fenêtre ;
- animation avec `requestAnimationFrame` ;
- transparence pour les halos, les étoiles et la lentille du télescope ;
- interaction par raycasting/picking ;
- graphe de scène organisé en groupes : table, livre, télescope, globe, horloge, bougie, cartes et fenêtre.

## Interactions

Cliquer sur un objet affiche son nom et une courte description dans le panneau en bas à droite :

- Livre : “Livre d’observations” ;
- Télescope ancien : “Instrument orienté vers la fenêtre pour observer les étoiles.” ;
- Globe lunaire : “Globe lunaire lumineux” ;
- Horloge astronomique : “Instrument stylisé représentant le passage du temps et l’observation du ciel.” ;
- Bougie : “Bougie” ;
- Carte : “Carte astronomique” ;
- Fenêtre étoilée : “Ouverture vers le ciel nocturne et les étoiles.”.

Le bouton **Reset caméra** restaure le cadrage initial.

## Animations

- vacillement de la flamme ;
- variation légère de l'intensité de la bougie ;
- scintillement des étoiles ;
- rotation lente de l'aiguille de l'horloge astronomique ;
- rotation lente du globe lunaire.

## Contrôles

Le panneau de contrôle permet d'ajuster :

- l'intensité de la bougie ;
- l'intensité du globe ;
- la vitesse de l'aiguille de l'horloge ;
- l'affichage des étoiles.
