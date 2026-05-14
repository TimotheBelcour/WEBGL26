import * as THREE from 'three';

export function createMainLight(
    position = { x: 0, y: 0, z: 0 },
    target = { x: 0, y: 0, z: 0 },
    intensity = 2
) {

    const light = new THREE.SpotLight(
        0xffffff,
        intensity
    );

    light.position.set(
        position.x,
        position.y,
        position.z
    );

    light.target.position.set(
        target.x,
        target.y,
        target.z
    );

    light.castShadow = true;

    light.shadow.mapSize.width = 2048;
    light.shadow.mapSize.height = 2048;

    light.angle = Math.PI / 6;
    light.penumbra = 0;
    light.decay = 0;
    light.distance = 0;

    return light;
}