import * as THREE from 'three';
import { OrbitControls } from 'https://unpkg.com/three@0.128.0/examples/jsm/controls/OrbitControls.js';
import { OBJLoader } from 'https://unpkg.com/three@0.128.0/examples/jsm/loaders/OBJLoader.js';

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false;
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2.4;
controls.minAzimuthAngle = -0.5;
controls.maxAzimuthAngle = 0.5;
controls.minDistance = 3;
controls.maxDistance = 8;


// Fixe tout mouvement vertical
const target = new THREE.Vector3(0, 0, 0);
const direction = new THREE.Vector3().subVectors(camera.position, target).normalize();
const currentPolarAngle = Math.acos(direction.y);
controls.minPolarAngle = currentPolarAngle;
controls.maxPolarAngle = currentPolarAngle;


const textureLoader = new THREE.TextureLoader();
const texture = textureLoader.load('https://axel-l.me/img/italie-winalist.jpg');
texture.mapping = THREE.EquirectangularReflectionMapping;
texture.minFilter = THREE.LinearMipmapLinearFilter;
texture.magFilter = THREE.LinearFilter;
texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
texture.generateMipmaps = true;

scene.background = texture;

const planeGeometry = new THREE.PlaneGeometry(20, 20);
const planeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.1 });
const plane = new THREE.Mesh(planeGeometry, planeMaterial);
plane.rotation.x = -Math.PI / 2;
plane.position.y = -1;

const ambientLight = new THREE.AmbientLight(0x404060);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(5, 10, 7);
scene.add(dirLight);

// Info texte
const infoDiv = document.getElementById('info');
infoDiv.textContent = 'Kettab-Coe | Schweitzer | Lalaut';


let sprite;
const loader = new THREE.TextureLoader();
loader.load('./assets/sprite.png', (texture) => {
    const material = new THREE.SpriteMaterial({ map: texture });
    sprite = new THREE.Sprite(material);
    camera.add(sprite);
    scene.add(camera);

    function positionSprite() {
        if (!sprite) return;

        const dist = -1;
        const vFov = (camera.fov * Math.PI) / 180;
        const viewH = 2 * Math.tan(vFov / 2) * Math.abs(dist);
        const viewW = viewH * camera.aspect;

        // L'image couvre toute la largeur et la moitié haute de l'écran
        const spriteW = viewW;
        const spriteH = viewH / 2;

        sprite.scale.set(spriteW, spriteH, 1);

        // Centré horizontalement, aligné en haut
        sprite.position.set(
            0,                        // centré en X
            viewH / 2 - spriteH / 2, // aligné en haut
            dist
        );
    }

    positionSprite();
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        positionSprite();
    });
});

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
animate();

function createGlass(height) {
    var cupMaterial = new THREE.MeshPhongMaterial({ color: 0x0, specular: 0xFFFFFF, shininess: 100, opacity: 0.3, transparent: true });
    var waterMaterial = new THREE.MeshLambertMaterial({
        color: 0x1F8BAF
        //opacity: 0.7,
        //transparent: true
    });

    var glassGeometry = new THREE.CylinderGeometry(120, 100, height, 32);
    var glassMesh = new THREE.Mesh(glassGeometry, cupMaterial);
    var glassObject = new THREE.Object3D();
    glassObject.add(glassMesh);

    var glassWater = new THREE.Mesh(new THREE.CylinderGeometry(120, 100, height, 32), waterMaterial);
    glassWater.scale.set(0.1, 0.1, 0.1);
    glassWater.position.set(0, 0, 0);
    glassObject.add(glassWater);
    return glassObject;
}

function fillScene() {

    const loader = new OBJLoader();
    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load('./assets/Wine_Bottle.jpg');

    loader.load('./assets/Wine_Bottle.obj', function (object) {
        object.traverse(function (child) {
            if (child.isMesh) {
                child.material = new THREE.MeshStandardMaterial({ map: texture });
            }
        });
        object.position.x = 20;
        object.position.y = -85;
        object.position.z = -100;
        object.scale.set(1, 1, 1);
        object.rotation.x = -Math.PI / 2;
        scene.add(object);
    }
    );

    const texture2 = textureLoader.load('./assets/table.jpg');
    loader.load('./assets/table.obj', function (object2) {
        object2.traverse(function (child) {
            if (child.isMesh) {
                child.material = new THREE.MeshStandardMaterial({ map: texture2 });
            }
        });
        object2.position.x = 0;
        object2.position.y = -100;
        object2.position.z = -100;

        object2.scale.set(150, 30, 40);
        scene.add(object2);
    }
    );

    const texture3 = textureLoader.load('./assets/Wooden_Barrel.jpg');
    loader.load('./assets/Wooden_Barrel.obj', function (object3) {
        object3.traverse(function (child) {
            if (child.isMesh) {
                child.material = new THREE.MeshStandardMaterial({ map: texture3 });
            }
        });
        object3.position.x = -25;
        object3.position.y = -56;
        object3.position.z = -100;

        object3.scale.set(25, 25, 25);
        object3.rotation.x = -Math.PI / 2;
        object3.rotation.z = Math.PI / 3.5;
        scene.add(object3);
    }
    );

    var glass = createGlass(100);
    glass.scale.set(0.1, 0.1, 0.1);
	glass.position.set(20, -20, -100);
	scene.add(glass);
}

fillScene();