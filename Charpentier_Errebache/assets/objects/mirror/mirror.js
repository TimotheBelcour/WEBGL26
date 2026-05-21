import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export function createMirror(
    position = { x: 0, y: 0, z: 0 },
    rotation = { x: 0, y: 0, z: 0 }
) {

    const geometry = new THREE.PlaneGeometry(5, 5);

    const mirror = new Reflector(
        geometry,
        {
            textureWidth: window.innerWidth * window.devicePixelRatio,
            textureHeight: window.innerHeight * window.devicePixelRatio,

            color: 0xb5b5b5
        }
    );

    mirror.position.set(
        position.x,
        position.y,
        position.z
    );

    mirror.rotation.set(
        rotation.x * Math.PI / 180,
        rotation.y * Math.PI / 180,
        rotation.z * Math.PI / 180
    )


    return mirror;
}