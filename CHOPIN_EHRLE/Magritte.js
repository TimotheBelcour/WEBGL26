import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from './../lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
import {Coordinates} from './../lib/Coordinates.js';

var cameraControls;
var clock = new THREE.Clock();

//charger l'item 3D green_apple.obj
function drawApple() {
    var loader = new OBJLoader();
    var textureLoader = new THREE.TextureLoader();
    
    // Charger les textures
    var baseColorTexture = textureLoader.load("assets/lambert2SG_baseColor.png");
    var normalTexture = textureLoader.load("assets/lambert2SG_normal.png");
    
    // Créer la material avec les textures
    var material = new THREE.MeshLambertMaterial({
        map: baseColorTexture,
        normalMap: normalTexture
        
    });
    
    loader.load( 'assets/green_apple.obj', function ( object ) {
        object.traverse( function ( child ) {
            if ( child instanceof THREE.Mesh ) {
                child.material = material;
            }
        } );
        object.scale.set(10, 10, 10);
        object.position.set(0, 0, 0);
        object.receiveShadow = true;
        object.castShadow = true;
        window.scene.add( object );
    } );

}

//construire une table pour la poser sur la pomme
function drawTable(){
    //todo
}

function fillScene() {
    // LIGHTS
	window.scene.add( new THREE.AmbientLight( 0x333333 ) );

	var light = new THREE.DirectionalLight( 0xFFFFFF, 0.9 );
	light.position.set( -1300, 700, 1240 );

	window.scene.add( light );

	light = new THREE.DirectionalLight( 0xFFFFFF, 0.7 );
	light.position.set( 1000, -500, -1200 );

	window.scene.add( light );

    // load a cube texture and apply it as scene background; add a fallback and logging
    var cubeLoader = new THREE.CubeTextureLoader().setPath('assets/skybox/');
    cubeLoader.load(
        ['sky.jpg','sky.jpg','sky.jpg','sky.jpg','sky.jpg','sky.jpg'],
        function(cubeTex){
            window.scene.background = cubeTex;
            console.log('Cube skybox loaded');
        },
        undefined,
        function(err){
            console.warn('CubeTextureLoader failed:', err);
            // fallback: load single texture and use equirectangular mapping
            var texLoader = new THREE.TextureLoader();
            texLoader.load('assets/skybox/sky.jpg', function(tex){
                tex.mapping = THREE.EquirectangularReflectionMapping;
                window.scene.background = tex;
                console.log('Fallback single texture sky loaded');
            }, undefined, function(){
                console.error('Fallback sky texture failed to load. Check asset path and server.');
            });
        }
    );
    

    drawApple();
    drawTable();
}

function init() {
    var canvasWidth = 846;
    var canvasHeight = 494;
    var canvasRatio = canvasWidth / canvasHeight;
    // LIGHTS
     window.scene.add( new THREE.AmbientLight( 0xffffff, 0.8 ) );
     var directionalLight = new THREE.DirectionalLight( 0xffffff, 1 );
     directionalLight.position.set( 100, 200, 100 );
     window.scene.add( directionalLight );

    // RENDERER
    renderer = new THREE.WebGLRenderer( { antialias: true } );
    renderer.gammaInput = true;
    renderer.gammaOutput = true;
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.setClearColor( 0xFFFFFF, 1 );



    // CAMERA
    camera = new THREE.PerspectiveCamera( 45, canvasRatio, 1, 4000 );
    camera.position.set( -200, 200, -150 );
    // CONTROLS
    cameraControls = new OrbitControls( camera, renderer.domElement );
    cameraControls.target.set(0,0,0);
}

function animate() {
    requestAnimationFrame(animate);
    render();
}

function render() {
    var delta = clock.getDelta();
    cameraControls.update(delta);
    renderer.render( window.scene, camera);
}

// Ajout du rendu à la page web
function addToDOM() {
    var container = document.getElementById("webGL");
    container.appendChild( renderer.domElement );
}


init();
fillScene();
animate();
addToDOM()

