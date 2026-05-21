import * as THREE from 'three';

export function createTable(
    position = { x: 0, y: 0, z: 0 },
    rotation = { x: 0, y: 0, z: 0 }
) {

    const geometry = new THREE.BoxGeometry(12, 0.8, 5);

    const textureLoader = new THREE.TextureLoader();
    const tableTexture = textureLoader.load('./assets/objects/table/T_tableCloth.jpg');
    const normalTexture = textureLoader.load('./assets/objects/table/T_tableCloth_normal.jpg');
    

    const material = new THREE.MeshStandardMaterial({
        map: tableTexture,
        normalMap: normalTexture,
        roughness: 0.7,
        metalness: 0.1
    });

    const table = new THREE.Mesh(
        geometry,
        material
    );

    table.position.set(
        position.x,
        position.y,
        position.z
    );

    table.rotation.set(
        rotation.x,
        rotation.y,
        rotation.z
    );

    table.receiveShadow = true;

    return table;
}