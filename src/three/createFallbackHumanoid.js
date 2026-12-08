import * as THREE from 'three';

/**
 * Builds a sleek, stylized 3D humanoid bust with articulated Spine, Neck, and Head
 * groups so the exact same bone-tracking pipeline works out of the box before the
 * user drops in their own downloaded .glb file.
 */
export function createFallbackHumanoid(accentHex = 0x34d399) {
  const root = new THREE.Group();
  root.name = 'FallbackHumanoidRoot';

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x101820,
    metalness: 0.45,
    roughness: 0.28,
    clearcoat: 0.7,
    clearcoatRoughness: 0.2,
  });

  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b2836,
    metalness: 0.6,
    roughness: 0.22,
    clearcoat: 0.85,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.3,
  });

  const pinkGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfbcfe8,
    emissive: 0xfbcfe8,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x05090e,
    metalness: 0.9,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  // Lower torso anchor
  const hips = new THREE.Group();
  hips.position.set(0, -0.75, 0);
  root.add(hips);

  // Spine / upper torso
  const spine = new THREE.Group();
  spine.name = 'Spine';
  spine.position.set(0, 0.35, 0);
  hips.add(spine);

  const torsoGeo = new THREE.CylinderGeometry(0.44, 0.3, 0.92, 32);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0, 0.12, 0);
  torso.scale.set(1.18, 1, 0.76);
  spine.add(torso);

  // Chest plate
  const chestGeo = new THREE.SphereGeometry(0.46, 32, 24);
  const chest = new THREE.Mesh(chestGeo, armorMat);
  chest.position.set(0, 0.36, 0.04);
  chest.scale.set(1.18, 0.72, 0.72);
  spine.add(chest);

  // Glowing chest core arc
  const coreGeo = new THREE.TorusGeometry(0.14, 0.018, 16, 48);
  const core = new THREE.Mesh(coreGeo, pinkGlowMat);
  core.position.set(0, 0.34, 0.35);
  spine.add(core);

  // Shoulders & subtle upper arms
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), armorMat);
    shoulder.position.set(side * 0.58, 0.48, 0);
    shoulder.scale.set(1.05, 0.9, 0.9);
    spine.add(shoulder);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.56, 12, 20), bodyMat);
    arm.position.set(side * 0.65, 0.05, 0.02);
    arm.rotation.z = side * 0.14;
    spine.add(arm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 12, 32), accentMat);
    cuff.position.set(side * 0.61, 0.32, 0.01);
    cuff.rotation.x = Math.PI / 2;
    cuff.rotation.y = side * 0.14;
    spine.add(cuff);
  });

  // Collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 16, 48), accentMat);
  collar.position.set(0, 0.68, 0.02);
  collar.rotation.x = Math.PI / 2 + 0.12;
  spine.add(collar);

  // Neck
  const neck = new THREE.Group();
  neck.name = 'Neck';
  neck.position.set(0, 0.7, 0);
  spine.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.24, 24), bodyMat);
  neckMesh.position.set(0, 0.1, 0);
  neck.add(neckMesh);

  // Head
  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.24, 0);
  neck.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), armorMat);
  cranium.position.set(0, 0.24, 0);
  cranium.scale.set(0.88, 1.08, 0.96);
  head.add(cranium);

  // Chin / jaw contour
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.13, 0.24, 24), bodyMat);
  jaw.position.set(0, 0.09, 0.05);
  jaw.scale.set(0.9, 1, 0.95);
  head.add(jaw);

  // Visor face shield
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 32, 24, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.28, Math.PI * 0.38),
    visorMat
  );
  visor.position.set(0, 0.23, 0.045);
  visor.rotation.y = Math.PI / 2;
  visor.scale.set(1.02, 0.95, 0.92);
  head.add(visor);

  // Glowing eyes inside visor
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 16), pinkGlowMat);
    eye.position.set(side * 0.095, 0.24, 0.285);
    eye.scale.set(1.25, 0.68, 0.6);
    head.add(eye);
  });

  // Ear / side audio pods
  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 20), armorMat);
    pod.position.set(side * 0.28, 0.23, -0.01);
    pod.rotation.z = Math.PI / 2;
    head.add(pod);

    const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.01, 12, 28), accentMat);
    podRing.position.set(side * 0.312, 0.23, -0.01);
    podRing.rotation.y = Math.PI / 2;
    head.add(podRing);
  });

  return {
    scene: root,
    accentMaterial: accentMat,
    dispose: () => {
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
    },
  };
}
