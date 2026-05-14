import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { dat } from "./../lib/dat.gui.min.js";
import { Reflector } from "three/addons/objects/Reflector.js";

function init() {
  // 1. Création de la scène
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb); // Bleu ciel clair

  // On cible le rectangle blanc créé dans le HTML
  const container = document.getElementById('webGL');

  // 2. Caméra (adaptée à la taille du rectangle, plus à celle de l'écran entier)
  const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(0, 5, 15);
  camera.lookAt(0, 5, 0);

  // 3. Renderer (le moteur de rendu)
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
    
  // On met la 3D DANS le rectangle blanc, et plus à la fin du body
  container.appendChild(renderer.domElement);

  // Activation des ombres
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Ajout du contrôle à la souris
  const controls = new OrbitControls(camera, renderer.domElement);

  // Lumière ambiante (lumière de base pour que tout soit visible)
  const ambientLight = new THREE.AmbientLight(0xffffff, 1.8);
  scene.add(ambientLight);

  // Lumière soleil (celle qui projette les ombres)
  const sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
  sunLight.position.set(5, 20, 5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  scene.add(sunLight);

  // --- CRÉATION DES ÉLÉMENTS DU TABLEAU ---

  // Le Sol / Terrasse (couleur saumon)
  const groundGeometry = new THREE.PlaneGeometry(25, 10);
  const groundMaterial = new THREE.MeshLambertMaterial({ color: 0xe3a081 });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2; // On l'allonge à l'horizontale
  scene.add(ground);
  ground.receiveShadow = true;

  // La Piscine (bleu)
  const poolGeometry = new THREE.PlaneGeometry(25, 8);
  const poolMaterial = new THREE.MeshLambertMaterial({ color: 0x3081a3 }); // bleu plus foncé que le ciel
  const pool = new THREE.Mesh(poolGeometry, poolMaterial);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -0.1; // Légèrement sous le sol pour éviter le clignotement
  pool.position.z = 9; // Placée devant la terrasse
  scene.add(pool);
  pool.receiveShadow = true;

  // --- BORD DE LA PISCINE ---
  const poolEdgeGeo = new THREE.BoxGeometry(25, 0.15, 0.3);
  const poolEdgeMat = new THREE.MeshLambertMaterial({ color: 0xf5f0e0 }); // blanc cassé
  const poolEdge = new THREE.Mesh(poolEdgeGeo, poolEdgeMat);
  poolEdge.position.set(0, 0.05, 5.1); // sur le bord entre la terrasse et la piscine
  poolEdge.castShadow = true;
  poolEdge.receiveShadow = true;
  scene.add(poolEdge);

  // La Maison (Bâtiment rose/saumon)
  const houseGeometry = new THREE.BoxGeometry(10, 5, 0.5); // Largeur, Hauteur, Épaisseur
  const houseMaterial = new THREE.MeshLambertMaterial({ color: 0xdb856d }); // couleur plus foncé que la terrasse
  const house = new THREE.Mesh(houseGeometry, houseMaterial);

  house.position.set(2, 2.5, -4.5); // On la place au fond de la terrasse
  scene.add(house);
  house.castShadow = true;
  house.receiveShadow = true;

  // --- PLONGEOIR ---
  const divingBoardGeo = new THREE.BoxGeometry(1, 0.2, 6);

  // 1. Chargement des textures
  const textureLoader = new THREE.TextureLoader();
  const woodTexture = textureLoader.load("bois.png"); 
  const woodNormal = textureLoader.load("bois_normal.png"); // Ton image bleue générée

  // On étire la texture pour qu'elle suive la longueur de la planche
  woodTexture.wrapS = THREE.RepeatWrapping;
  woodTexture.wrapT = THREE.RepeatWrapping;
  woodTexture.repeat.set(1, 4);
  
  woodNormal.wrapS = THREE.RepeatWrapping;
  woodNormal.wrapT = THREE.RepeatWrapping;
  woodNormal.repeat.set(1, 4);

  // 2. Nouveau matériau avec relief (MeshStandardMaterial)
  const divingBoardMat = new THREE.MeshStandardMaterial({ 
      color: 0xf1c40f,      // Le fameux jaune vif de Hockney
      map: woodTexture,     // La texture avec les veines
      normalMap: woodNormal,// Le relief des veines
      roughness: 0.75       // Aspect légèrement mat du bois
  }); 

  const divingBoard = new THREE.Mesh(divingBoardGeo, divingBoardMat);

  divingBoard.position.set(2, 1, 13); // Positionné sur le bord droit
  scene.add(divingBoard);

  // PALMIER 1 (Celui de Droite)
  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.12, 12); // plus haut et plus fin
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0xbe9b7b });

  const palmTrunk1 = new THREE.Mesh(trunkGeo, trunkMat);
  palmTrunk1.position.set(8.5, 6, -6);
  palmTrunk1.castShadow = true;
  scene.add(palmTrunk1);

  const leaves1 = new THREE.Group();
  const leafGeo = new THREE.ConeGeometry(0.4, 2.5, 3); // plus fin et plus long
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x2d5a27 });

  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const angle = ((Math.PI * 2) / 6) * i;
    leaf.rotation.z = Math.PI / 2.7;
    leaf.rotation.y = angle;
    leaf.translateY(1.25); // pointe remontée vers le sommet du tronc
    leaf.position.x += Math.cos(angle) * 0.5;
    leaf.position.z += Math.sin(angle) * 0.5;
    leaf.castShadow = true;
    leaves1.add(leaf);
  }
  leaves1.position.set(8.5, 12, -6);
  scene.add(leaves1);

  // PALMIER 2 (Celui de Gauche)
  const palmTrunk2 = palmTrunk1.clone();
  palmTrunk2.position.set(6.5, 6, -6);
  scene.add(palmTrunk2);

  const leaves2 = leaves1.clone();
  leaves2.position.set(6.5, 12, -6);
  scene.add(leaves2);
  // --- GROUPE FENÊTRE (Baie vitrée gauche) ---
  const windowGroup = new THREE.Group();

  // 1. La Vitre (Le fond sombre)
  // On fait une vitre de 12 unités de large et 4 de haut
  const glass = new Reflector(new THREE.PlaneGeometry(12, 5), {
    color: new THREE.Color(0x1a2530), // plus sombre
    textureWidth: window.innerWidth * window.devicePixelRatio,
    textureHeight: window.innerHeight * window.devicePixelRatio,
    mixStrength: 0.05, // reflet plus subtil
    clipBias: 0.003,
  });
  windowGroup.add(glass);

  // 2. Le Matériau du cadre (Blanc)
  const frameMat = new THREE.MeshLambertMaterial({ color: 0xffffff });

  // 3. Les bordures Horizontales (Haut et Bas)
  const horizontalGeo = new THREE.BoxGeometry(12, 0.15, 0.15); // Un peu plus large que la vitre (6.2)

  const topFrame = new THREE.Mesh(horizontalGeo, frameMat);
  topFrame.position.y = 2.5; // Tout en haut (Hauteur/2)
  windowGroup.add(topFrame);

  const bottomFrame = new THREE.Mesh(horizontalGeo, frameMat);
  bottomFrame.position.y = -2.5; // Tout en bas
  windowGroup.add(bottomFrame);

  // 4. Les bordures Verticales (Gauche, Droite et les 2 séparateurs)
  // Pour couper en 6 parties égales une largeur de 12
  const verticalGeo = new THREE.BoxGeometry(0.15, 5, 0.1);
  const positionsX = [-6, -4, -2, 0, 2, 4, 6];

  positionsX.forEach((posX) => {
    const bar = new THREE.Mesh(verticalGeo, frameMat);
    bar.position.set(posX, 0, 0);
    windowGroup.add(bar);
  });

  // 5. Placement final sur la maison
  // On place le groupe devant la partie gauche de la maison
  windowGroup.position.set(-5, 2.5, -4.2);
  scene.add(windowGroup);

  // --- RIDEAUX ---
  const curtainMat = new THREE.MeshLambertMaterial({
    color: 0xd4c5a9, // beige crème
    side: THREE.DoubleSide,
  });

  // Rideau gauche
  const curtainLeftGeo = new THREE.PlaneGeometry(1.2, 5);
  const curtainLeft = new THREE.Mesh(curtainLeftGeo, curtainMat);
  curtainLeft.position.set(-5.7, 2.5, -4.1);
  scene.add(curtainLeft);

  // Rideau droit
  const curtainRightGeo = new THREE.PlaneGeometry(1.2, 5);
  const curtainRight = new THREE.Mesh(curtainRightGeo, curtainMat);
  curtainRight.position.set(0.3, 2.5, -4.1);
  scene.add(curtainRight);

  // --- TOIT ---
  const roofGeo = new THREE.BoxGeometry(18.03, 0.3, 7);
  const roofMat = new THREE.MeshLambertMaterial({ color: 0xf5f0e0 }); // blanc cassé
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(-2, 5.15, -6.0); // légèrement au dessus de la maison et avancé
  scene.add(roof);
  roof.castShadow = true;
  roof.receiveShadow = true;

  // --- BLOC SUR LE TOIT ---
  const roofBlockGeo = new THREE.BoxGeometry(3.5, 0.5, 0.5);
  const roofBlockMat = new THREE.MeshLambertMaterial({ color: 0xf5f0e0 });
  const roofBlock = new THREE.Mesh(roofBlockGeo, roofBlockMat);
  roofBlock.position.set(4, 5.45, -3.5);
  scene.add(roofBlock);
  roofBlock.castShadow = true;
  roofBlock.receiveShadow = true;

  //Création de l'herbe
  const grassGroup = new THREE.Group();
  const bladeGeo = new THREE.CylinderGeometry(0.005, 0.02, 1); // Très fin en haut, un peu plus large en bas
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0x1a3c15 }); // Vert très foncé

  // On augmente le nombre à 300 pour créer de la densité
  for (let i = 0; i < 700; i++) {
    const blade = new THREE.Mesh(bladeGeo, bladeMat);

    // 1. Dispersion en longueur (X)
    const posX = (Math.random() - 0.5) * 5; // Ajusté pour la largeur du mur rose

    // 2. Dispersion en PROFONDEUR (Z) - C'est ça qui donne l'épaisseur
    const posZ = (Math.random() - 0.5) * 0.4; // Épaisseur de la touffe

    // 3. Hauteur IRRÉGULIÈRE (Y)
    const scaleY = 0.2 + Math.random() * 0.6;
    blade.scale.set(1, scaleY, 1);

    // Positionnement (On centre le groupe devant le mur rose)
    // x: 4.5 (centre du mur rose), y: base au sol, z: collé au mur
    blade.position.set(3.5 + posX, scaleY / 2, -4.2 + posZ);

    // 4. Inclinaison aléatoire (pour le côté "sauvage")
    blade.rotation.x = (Math.random() - 0.5) * 0.3;
    blade.rotation.z = (Math.random() - 0.5) * 0.3;

    grassGroup.add(blade);
  }
  scene.add(grassGroup);

  // --- CHAISE DE METTEUR EN SCÈNE ---
  const chairGroup = new THREE.Group();
  const metalMat = new THREE.MeshLambertMaterial({ color: 0x8b8b83 });
  const fabricMat = new THREE.MeshLambertMaterial({ color: 0xf5f0e0 });

  const legGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.1);
  legGeo.translate(0, -0.55, 0);

  // Pied avant gauche - part du coin haut gauche vers bas droite
  const legFL = new THREE.Mesh(legGeo, metalMat);
  legFL.position.set(-0.15, 0.55, 0.2); // plus centré en X
  legFL.rotation.z = 0.55;
  chairGroup.add(legFL);

  // Pied avant droit - part du coin haut droit vers bas gauche
  const legFR = new THREE.Mesh(legGeo, metalMat);
  legFR.position.set(0.15, 0.55, 0.2); // plus centré en X
  legFR.rotation.z = -0.55;
  chairGroup.add(legFR);

  // Pied arrière gauche
  const legBL = new THREE.Mesh(legGeo, metalMat);
  legBL.position.set(-0.15, 0.55, -0.2);
  legBL.rotation.z = 0.55;
  chairGroup.add(legBL);

  // Pied arrière droit
  const legBR = new THREE.Mesh(legGeo, metalMat);
  legBR.position.set(0.15, 0.55, -0.2);
  legBR.rotation.z = -0.55;
  chairGroup.add(legBR);

  // Assise
  const seatGeo = new THREE.BoxGeometry(0.75, 0.05, 0.45);
  const seat = new THREE.Mesh(seatGeo, fabricMat);
  seat.position.set(0, 0.6, 0);
  chairGroup.add(seat);

  // Montants verticaux du dossier
  const postGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.7);

  const postLeft = new THREE.Mesh(postGeo, metalMat);
  postLeft.position.set(-0.35, 0.95, -0.3);
  chairGroup.add(postLeft);

  const postRight = new THREE.Mesh(postGeo, metalMat);
  postRight.position.set(0.35, 0.95, -0.3);
  chairGroup.add(postRight);

  // Dossier
  const backGeo = new THREE.BoxGeometry(0.75, 0.45, 0.04);
  const back = new THREE.Mesh(backGeo, fabricMat);
  back.position.set(0, 1.05, -0.3);
  chairGroup.add(back);

  // Accoudoirs
  const armGeo = new THREE.BoxGeometry(0.04, 0.04, 0.5);

  // Accoudoir gauche - rectangle vertical
  const armSideGeo = new THREE.BoxGeometry(0.04, 0.35, 0.04); // vertical !
  const armLeftPost = new THREE.Mesh(armSideGeo, metalMat);
  armLeftPost.position.set(-0.35, 0.77, 0.2); // montant avant
  chairGroup.add(armLeftPost);

  const armLeftTop = new THREE.Mesh(armGeo, metalMat); // barre horizontale du dessus
  armLeftTop.position.set(-0.35, 0.95, -0.05);
  chairGroup.add(armLeftTop);

  // Accoudoir droit - rectangle vertical
  const armRightPost = new THREE.Mesh(armSideGeo, metalMat);
  armRightPost.position.set(0.35, 0.77, 0.2);
  chairGroup.add(armRightPost);

  const armRightTop = new THREE.Mesh(armGeo, metalMat);
  armRightTop.position.set(0.35, 0.95, -0.05);
  chairGroup.add(armRightTop);

  // Barre horizontale centrale
  const crossBarGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.7);
  crossBarGeo.rotateZ(Math.PI / 2);
  const crossBar = new THREE.Mesh(crossBarGeo, metalMat);
  crossBar.position.set(0, 0.55, 0);
  chairGroup.add(crossBar);

  chairGroup.scale.set(0.8, 0.8, 0.8);
  chairGroup.position.set(-3.5, 0, -2.5);
  chairGroup.rotation.y = Math.PI * 0.15;
  chairGroup.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  scene.add(chairGroup);

  // Chargement de la texture (utiliser une image de splash en PNG transparent)
  const loader = new THREE.TextureLoader();
  const splashTexture = loader.load("Splash.png");

  const spriteMaterial = new THREE.SpriteMaterial({
    map: splashTexture,
    transparent: true,
    alphaTest: 0.5,
  });

  const splash = new THREE.Sprite(spriteMaterial);
  splash.scale.set(3, 3, 1);
  splash.position.set(2, 1, 9); // Juste au bout du plongeoir
  scene.add(splash);

  // --- MENU GUI INTERACTIF ---
  // On utilise "dat" qui a été importé tout en haut du fichier
  const gui = new dat.GUI();

  // Dossier pour régler la lumière de base
  const ambientFolder = gui.addFolder('Lumière Ambiante');
  ambientFolder.add(ambientLight, 'intensity', 0, 3).name('Intensité').step(0.1);
  ambientFolder.open();

  // Dossier pour régler le Soleil et les Ombres
  const sunFolder = gui.addFolder('Soleil (Ombres)');
  sunFolder.add(sunLight, 'intensity', 0, 3).name('Intensité').step(0.1);
  sunFolder.add(sunLight.position, 'x', -20, 20).name('Position X');
  sunFolder.add(sunLight.position, 'y', 5, 30).name('Hauteur Y');
  sunFolder.add(sunLight.position, 'z', -20, 20).name('Position Z');
  sunFolder.open();
  
  // --- BOUCLE D'ANIMATION ---
  function animate() {
  requestAnimationFrame(animate);
  
  // On récupère le temps en secondes
  const time = Date.now() * 0.001; 

  // On fait osciller les feuilles très légèrement
  // Le chiffre 0.1 est la force (très faible), le 2 est la vitesse
  leaves1.rotation.z = Math.sin(time * 2) * 0.1;
  leaves2.rotation.z = Math.sin(time * 2) * 0.1;

  renderer.render(scene, camera);
  }
  // --- LANCEMENT ---
  animate(); // On lance la boucle de mouvement
}
init(); // On lance la création