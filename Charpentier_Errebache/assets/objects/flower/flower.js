import * as THREE from 'three';

export function createFlower(
    position = { x: 0, y: 0, z: 0 },
    rotation = { x: 0, y: 0, z: 0 }
) {

    const flower = new THREE.Group();

    const stemHeight = 1.8;
    const stemRadius = 0.025;
    const heartRadius = 0.055;
    const petalCount = 16;
    const petalHalfLength = 0.10;
    const petalSmallRadius = 0.015;
    const petalLargeRadius = 0.03;
    const headRotationX = Math.PI / 5;
    const petalCurlAngle = Math.PI / 12;

    const stemMaterial = new THREE.MeshStandardMaterial({
        color: 0x0f5f0a,
    });

    const heartMaterial = new THREE.MeshStandardMaterial({
        color: 0xa43f1d,
    });

    const petalMaterial = new THREE.MeshStandardMaterial({
        color: 0xf5cf11,
        roughness: 0.7,
        metalness: 0
    });


    const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(stemRadius, stemRadius, stemHeight, 8),
        stemMaterial
    );

    stem.position.y = stemHeight / 2;
    stem.castShadow = true;
    stem.receiveShadow = true;
    flower.add(stem);

    const head = new THREE.Group();
    head.position.y = stemHeight;
    head.rotation.x = headRotationX;
    flower.add(head);

    const heart = new THREE.Mesh(
        new THREE.SphereGeometry(heartRadius, 16, 16),
        heartMaterial
    );

    heart.castShadow = true;
    heart.receiveShadow = true;
    head.add(heart);


    for (let i = 0; i < petalCount; i++) {

        const angle = (i / petalCount) * Math.PI * 2;
        const petal = new THREE.Group();

        const innerPart = new THREE.Mesh(
            new THREE.CylinderGeometry(
                petalSmallRadius,
                petalLargeRadius,
                petalHalfLength,
                16
            ),
            petalMaterial
        );

        const outerPart = new THREE.Mesh(
            new THREE.CylinderGeometry(
                petalLargeRadius,
                petalSmallRadius,
                petalHalfLength,
                16
            ),
            petalMaterial
        );

        innerPart.rotation.z = Math.PI / 2;
        outerPart.rotation.z = Math.PI / 2;

        innerPart.position.x = heartRadius + petalHalfLength / 2;
        outerPart.position.x = heartRadius + petalHalfLength * 1.5;

        innerPart.castShadow = true;
        outerPart.castShadow = true;
        innerPart.receiveShadow = true;
        outerPart.receiveShadow = true;

        petal.add(innerPart);
        petal.add(outerPart);

        petal.rotation.y = angle;
        petal.rotation.z = petalCurlAngle;

        head.add(petal);
    }


    flower.position.set(
        position.x,
        position.y,
        position.z
    );

    flower.rotation.set(
        rotation.x * Math.PI / 180,
        rotation.y * Math.PI / 180,
        rotation.z * Math.PI / 180
    );

    return flower;
}
