"use strict";

import * as THREE from "three";

export function addPainting(scene) {
    const textureLoader = new THREE.TextureLoader();
    const paintingTexture = textureLoader.load("medieval_tableau.png");
    paintingTexture.colorSpace = THREE.SRGBColorSpace;

    const paintingGroup = new THREE.Group();

    const canvasWidth = 8;
    const canvasHeight = 5;

    const canvas = new THREE.Mesh(
        new THREE.PlaneGeometry(canvasWidth, canvasHeight),
        new THREE.MeshStandardMaterial({ map: paintingTexture })
    );
    canvas.position.z = 0.03;
    paintingGroup.add(canvas);

    const frameDepth = 0.25;
    const frameMaterial = new THREE.MeshStandardMaterial({
        color: 0x6b3e1f,
        roughness: 0.6,
        metalness: 0.1
    });

    const horizontalFrame = new THREE.BoxGeometry(canvasWidth + 0.7, 0.35, frameDepth);
    const verticalFrame = new THREE.BoxGeometry(0.35, canvasHeight + 0.7, frameDepth);

    const topFrame = new THREE.Mesh(horizontalFrame, frameMaterial);
    const bottomFrame = new THREE.Mesh(horizontalFrame, frameMaterial);
    const leftFrame = new THREE.Mesh(verticalFrame, frameMaterial);
    const rightFrame = new THREE.Mesh(verticalFrame, frameMaterial);

    topFrame.position.set(0, canvasHeight / 2 + 0.17, 0);
    bottomFrame.position.set(0, -canvasHeight / 2 - 0.17, 0);
    leftFrame.position.set(-canvasWidth / 2 - 0.17, 0, 0);
    rightFrame.position.set(canvasWidth / 2 + 0.17, 0, 0);

    paintingGroup.add(topFrame, bottomFrame, leftFrame, rightFrame);
    paintingGroup.position.set(0, 11, -5.85);
    scene.add(paintingGroup);

    return paintingGroup;
}