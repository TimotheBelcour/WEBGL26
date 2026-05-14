import * as THREE from 'three';

export function createOrange( position = { x: 0, y: 0, z: 0 } ) {
    
    const geometry = new THREE.SphereGeometry(0.2, 32, 32);


    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load('./assets/objects/orange/T_orange.jpg');
    const normalTexture = textureLoader.load('./assets/objects/orange/T_orange_normal.jpg');


    const material = new THREE.MeshStandardMaterial({
        color: 0xff9000,
        map: texture,
        normalMap: normalTexture,
        roughness: 0.3
    });


    const orange = new THREE.Mesh(
        geometry,
        material
    );


    orange.position.set(
        position.x,
        position.y,
        position.z
    );


    orange.castShadow = true;


    return orange;
}