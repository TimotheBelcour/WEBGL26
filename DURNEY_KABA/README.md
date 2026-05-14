# Nature morte WebGL

Projet Three.js representant une nature morte inspiree d'une photo de reference :
un grand vase noir, un petit vase en verre cotele, un pissenlit, une branche a
feuilles rouges et des feuilles mortes posees sur une table sombre.

## Lancement

Depuis le dossier du projet :

```bash
python3 -m http.server 8000
```

Puis ouvrir :

```text
http://localhost:8000
```

Le projet utilise des modules ES et un import map vers Three.js, il doit donc
etre lance depuis un serveur local plutot qu'en ouvrant directement le fichier
HTML.

## Reference visuelle

Un overlay temporaire affiche `assets/img.jpg` par-dessus le canvas pour aider
au cadrage. Le bouton `Afficher / masquer reference` permet de le masquer, et le
slider ajuste son opacite. Le rendu WebGL ne depend pas de cette image.

## Choix techniques

- Le grand vase noir utilise une `LatheGeometry` construite a partir d'un profil
  2D pour obtenir une silhouette plus elegante.
- Le petit vase utilise aussi une forme tournee, un materiau transparent, des
  cannelures verticales et des reflets discrets.
- Les feuilles utilisent `assets/feuille.png` comme texture avec transparence,
  variations de couleur, rotation, echelle et inclinaison.
- La branche est composee de courbes `CatmullRomCurve3` rendues avec
  `TubeGeometry`.
- Le pissenlit combine une tige fine, un centre beige, des lignes, petites
  particules et sprites a faible opacite.
- Le fond et la table sont generes par textures canvas pour garder un rendu
  sombre et photographique sans plaquer la photo de reference.

## Notions WebGL / Three.js visibles

- scene, camera perspective et boucle de rendu ;
- geometries : `LatheGeometry`, `PlaneGeometry`, `TubeGeometry`,
  `BufferGeometry`, `SphereGeometry`, `CylinderGeometry` ;
- materiaux : `MeshPhysicalMaterial`, `MeshPhongMaterial`,
  `MeshLambertMaterial`, `MeshStandardMaterial`, `SpriteMaterial` ;
- transformations : position, rotation, scale et groupes nommes ;
- lumieres : hemisphere, ambient, directional et point lights ;
- textures : image PNG, textures canvas, sprites et transparence ;
- tone mapping avec `ACESFilmicToneMapping` ;
- controles camera avec `OrbitControls`.
