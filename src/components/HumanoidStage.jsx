import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import gsap from 'gsap';
import { MODEL_CONFIG, FLAVOR_THEMES } from '../data/portfolioData';
import { createFallbackHumanoid } from '../three/createFallbackHumanoid';

function flipGeometryWinding(geometry) {
  if (geometry.index) {
    const idx = geometry.index;
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      idx.setX(i + 1, c);
      idx.setX(i + 2, b);
    }
    idx.needsUpdate = true;
  }
  const normal = geometry.attributes.normal;
  if (normal) {
    for (let i = 0; i < normal.count; i += 1) {
      normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
    }
    normal.needsUpdate = true;
  }
}

/**
 * Repairs Sketchfab FBX->GLB exports where sibling dummy nodes (Object_6, Object_8, ...)
 * hold per-part Blender scales while all SkinnedMeshes (Object_7, Object_9, ...) share one
 * inverseBindMatrix scaled to the first mesh (Object_6).
 */
function repairSplitSkinnedSubmeshes(rootObj) {
  const firstDummy = rootObj.getObjectByName('Object_6');
  const firstMesh = rootObj.getObjectByName('Object_7');
  const secondMesh = rootObj.getObjectByName('Object_9');
  if (!firstDummy || !firstMesh?.isSkinnedMesh || !secondMesh?.isSkinnedMesh) return;

  const s0 = firstDummy.scale.x;
  if (s0 <= 10) return;

  secondMesh.geometry.computeBoundingBox();
  const b2 = secondMesh.geometry.boundingBox;
  if (!b2 || Math.max(Math.abs(b2.min.y), Math.abs(b2.max.y)) < 50) return;

  for (let idx = 8; ; idx += 2) {
    const dummy = rootObj.getObjectByName(`Object_${idx}`);
    const mesh = rootObj.getObjectByName(`Object_${idx + 1}`);
    if (!dummy || !mesh?.isSkinnedMesh) break;

    const denomX = s0 - 1 - dummy.scale.x;
    const denomY = s0 - 1 - dummy.scale.y;
    const denomZ = s0 - 1 - dummy.scale.z;
    if (Math.abs(denomX) < 1e-4 || Math.abs(denomY) < 1e-4 || Math.abs(denomZ) < 1e-4) continue;

    let sx = -dummy.scale.x / (s0 * denomX);
    let sy = -dummy.scale.y / (s0 * denomY);
    let sz = -dummy.scale.z / (s0 * denomZ);

    // BODY (Object_9) vertices were exported in 100-cm height space despite non-uniform dummy scale
    const isBodyMesh = idx === 8;
    if (isBodyMesh) {
      sy = -1 / s0;
      sz = -0.0056;
    }

    mesh.geometry.scale(sx, sy, sz);
    if (isBodyMesh) {
      mesh.geometry.translate(0, -0.87, 0);
    }
    if (sx * sy * sz < 0) {
      flipGeometryWinding(mesh.geometry);
    }
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (mat) mat.side = THREE.DoubleSide;
    });
  }
}

function sanitizeModel(rootObj) {
  rootObj.traverse((obj) => {
    if (obj.isLight || obj.isCamera) {
      obj.visible = false;
    }
    if (obj.isMesh) {
      // Prevent Three.js from frustum-culling skinned meshes whose raw bind bounds are offset
      obj.frustumCulled = false;
      const matNames = Array.isArray(obj.material)
        ? obj.material.map((m) => m?.name || '').join(' ')
        : obj.material?.name || '';
      if (/mmd_tools_rigid|collider/i.test(obj.name || '') || /mmd_tools_rigid/i.test(matNames)) {
        obj.visible = false;
      }
    }
  });
}

function computeVisibleBounds(rootObj) {
  rootObj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const bonePos = new THREE.Vector3();
  let boneCount = 0;

  // For rigged characters, skeleton joint world positions reliably reflect the true posed bounds
  // even when SkinnedMesh geometry/bind bounds are skewed by FBX->GLB export transforms.
  rootObj.traverse((obj) => {
    if (obj.isBone) {
      obj.getWorldPosition(bonePos);
      box.expandByPoint(bonePos);
      boneCount += 1;
    }
  });

  if (boneCount >= 6 && !box.isEmpty()) {
    const size = new THREE.Vector3();
    box.getSize(size);
    const padY = size.y * 0.08;
    box.min.y -= padY * 0.4;
    box.max.y += padY * 0.6;
    return box;
  }

  box.makeEmpty();
  const meshBox = new THREE.Box3();

  rootObj.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.geometry) return;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    if (!obj.geometry.boundingBox) return;

    meshBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    box.union(meshBox);
  });

  if (box.isEmpty()) {
    box.setFromObject(rootObj);
  }
  return box;
}

function findPrimaryChildBone(node, excludePatterns) {
  if (!node || !node.children) return null;
  return (
    node.children.find((child) => {
      const name = child.name || '';
      if (excludePatterns.some((re) => re.test(name))) return false;
      return child.isBone || child.type === 'Object3D' || child.type === 'Group';
    }) || null
  );
}

function walkMmdArmChain(shoulderRoot, excludePatterns) {
  if (!shoulderRoot) return { arm: null, forearm: null, hand: null };
  let cur = shoulderRoot;
  const chain = [cur];
  for (let i = 0; i < 6; i += 1) {
    const next = findPrimaryChildBone(cur, excludePatterns);
    if (!next) break;
    chain.push(next);
    cur = next;
  }

  const shoulderCIdx = chain.findIndex((n) => /C\.(?:L|R)/i.test(n.name || ''));
  const armIdx = shoulderCIdx >= 0 ? shoulderCIdx + 1 : Math.min(3, chain.length - 1);

  return {
    arm: chain[armIdx] || null,
    forearm: chain[armIdx + 1] || null,
    hand: chain[armIdx + 2] || null,
  };
}

function findHumanoidRig(root) {
  const nodes = [];
  root.traverse((obj) => {
    if (obj.isBone || obj.type === 'Group' || obj.type === 'Object3D') {
      nodes.push(obj);
    }
  });

  const excludePatterns = [
    /collider/i,
    /const/i,
    /sphere/i,
    /capsule/i,
    /rigid/i,
    /shadow/i,
    /twist/i,
    /end/i,
    /top/i,
    /leaf/i,
    /lash/i,
    /brow/i,
  ];

  const matchNode = (patterns) =>
    nodes.find((node) => {
      const name = node.name || '';
      if (excludePatterns.some((re) => re.test(name))) return false;
      return patterns.some((re) => re.test(name));
    }) || null;

  let head = matchNode([/^head$/i, /mixamorig.*head(?:_\d+)?$/i, /bip.*head/i, /cc_base_head/i, /head/i]);
  let neck = matchNode([/^neck$/i, /mixamorig.*neck(?:_\d+)?$/i, /bip.*neck/i, /cc_base_neck/i, /neck/i]);
  let spine = matchNode([
    /mixamorig.*spine2(?:_\d+)?$/i,
    /upperchest/i,
    /spine2/i,
    /spine_02/i,
    /chest/i,
    /mixamorig.*spine1(?:_\d+)?$/i,
    /spine1/i,
    /^spine$/i,
  ]);
  const leftEye = matchNode([/lefteye/i, /eye_l/i, /eye\.l/i, /l_eye/i]);
  const rightEye = matchNode([/righteye/i, /eye_r/i, /eye\.r/i, /r_eye/i]);

  const leftShoulder = matchNode([/mixamorig.*leftshoulder(?:_\d+)?$/i, /clavicle_l/i]);
  const rightShoulder = matchNode([/mixamorig.*rightshoulder(?:_\d+)?$/i, /clavicle_r/i]);

  let leftArm = matchNode([
    /mixamorig.*leftarm(?:_\d+)?$/i,
    /upperarm_l/i,
    /leftupperarm/i,
    /^arm_l$/i,
  ]);
  let leftForearm = matchNode([
    /mixamorig.*leftforearm(?:_\d+)?$/i,
    /lowerarm_l/i,
    /leftlowerarm/i,
    /forearm_l/i,
  ]);
  let leftHand = matchNode([/mixamorig.*lefthand(?:_\d+)?$/i, /^hand_l$/i, /lefthand/i]);

  let rightArm = matchNode([
    /mixamorig.*rightarm(?:_\d+)?$/i,
    /upperarm_r/i,
    /rightupperarm/i,
    /^arm_r$/i,
  ]);
  let rightForearm = matchNode([
    /mixamorig.*rightforearm(?:_\d+)?$/i,
    /lowerarm_r/i,
    /rightlowerarm/i,
    /forearm_r/i,
  ]);
  let rightHand = matchNode([/mixamorig.*righthand(?:_\d+)?$/i, /^hand_r$/i, /righthand/i]);

  // Fallback for MMD / non-ASCII rigs (walks up from face/eye anchor to Head -> Neck -> Chest)
  if (!head) {
    const faceAnchor = nodes.find((node) =>
      /^(?:face\s*\(merge\)|face|eye|bs)_?/i.test(node.name || '')
    );
    if (faceAnchor) {
      let cur = faceAnchor;
      while (cur && /^(?:face|eye|bs)/i.test(cur.name || '')) {
        cur = cur.parent;
      }
      if (cur && cur.isBone) {
        head = cur;
        if (!neck && head.parent?.isBone) neck = head.parent;
        if (!spine && neck?.parent?.isBone) spine = neck.parent;
      }
    }
  }

  // Fallback for MMD arm chains under UpperChest (P.R / P.L)
  if (!rightArm) {
    const rightShoulderP = matchNode([/P\.R/i]);
    if (rightShoulderP) {
      const mmdRight = walkMmdArmChain(rightShoulderP, excludePatterns);
      rightArm = mmdRight.arm;
      rightForearm = mmdRight.forearm;
      rightHand = mmdRight.hand;
    }
  }

  if (!leftArm) {
    const leftShoulderP = matchNode([/P\.L/i]);
    if (leftShoulderP) {
      const mmdLeft = walkMmdArmChain(leftShoulderP, excludePatterns);
      leftArm = mmdLeft.arm;
      leftForearm = mmdLeft.forearm;
      leftHand = mmdLeft.hand;
    }
  }

  const hairBones = nodes.filter(
    (node) =>
      node.isBone &&
      /^EX_(?:Back|Left_CS|Right_CS|Left_BS|Right_BS)_hair_01/i.test(node.name || '')
  );

  return {
    head,
    neck,
    spine,
    leftEye,
    rightEye,
    leftShoulder,
    rightShoulder,
    leftArm,
    leftForearm,
    leftHand,
    rightArm,
    rightForearm,
    rightHand,
    hairBones,
  };
}

function applyCharSpaceEulerDelta(
  node,
  restLocalQuat,
  rootQuat,
  invRootQuat,
  rx,
  ry,
  rz,
  tempObjects
) {
  if (!node || !restLocalQuat) return;
  const {
    euler,
    qChar,
    deltaWorldQuat,
    parentWorldQuat,
    restWorldQuat,
    targetWorldQuat,
    invParentQuat,
  } = tempObjects;

  euler.set(rx, ry, rz, 'YXZ');
  qChar.setFromEuler(euler);
  deltaWorldQuat.copy(rootQuat).multiply(qChar).multiply(invRootQuat);

  if (node.parent) {
    node.parent.getWorldQuaternion(parentWorldQuat);
    restWorldQuat.copy(parentWorldQuat).multiply(restLocalQuat);
    targetWorldQuat.copy(deltaWorldQuat).multiply(restWorldQuat);
    invParentQuat.copy(parentWorldQuat).invert();
    node.quaternion.copy(invParentQuat).multiply(targetWorldQuat);
  } else {
    node.quaternion.copy(deltaWorldQuat).multiply(restLocalQuat);
  }
}

function detectArmDropInfo(armBone, forearmBone) {
  if (!armBone || !forearmBone) return { needsDrop: false, sign: 1 };
  const pArm = new THREE.Vector3();
  const pElbow = new THREE.Vector3();
  armBone.getWorldPosition(pArm);
  forearmBone.getWorldPosition(pElbow);
  const diff = pElbow.sub(pArm);
  const len = diff.length();
  if (len < 0.001) return { needsDrop: false, sign: 1 };
  const needsDrop = Math.abs(diff.y) / len < 0.4;
  const sign = diff.x < 0 ? 1 : -1;
  return { needsDrop, sign };
}

function applyIdolArmGroove(
  bones,
  rest,
  dropInfo,
  hasClipAnimation,
  params,
  rootQuat,
  invRootQuat,
  elapsed,
  bounce,
  sway,
  swayCos,
  tempObjects
) {
  if (!bones.arm) return;
  const s = dropInfo.sign;

  // Shoulder groove (subtle cheerful idol rhythm)
  if (bones.shoulder) {
    const baseShoulder = hasClipAnimation ? bones.shoulder.quaternion.clone() : rest.shoulder;
    if (baseShoulder) {
      applyCharSpaceEulerDelta(
        bones.shoulder,
        baseShoulder,
        rootQuat,
        invRootQuat,
        0,
        0,
        s * (-bounce * 0.035 + params.breathSign * sway * 0.025),
        tempObjects
      );
      bones.shoulder.updateMatrixWorld(true);
    }
  }

  const baseArm = hasClipAnimation ? bones.arm.quaternion.clone() : rest.arm;
  if (!baseArm) return;

  if (!hasClipAnimation && dropInfo.needsDrop) {
    // Relax T-pose into an energetic Japanese idol stance
    const armDropZ = s * (params.dropAngle + params.breathSign * sway * 0.045 - bounce * 0.035);
    const armForwardX = params.forwardBase + params.breathSign * sway * 0.045;
    const armYaw = s * (params.yawBase + params.breathSign * swayCos * 0.03);

    applyCharSpaceEulerDelta(
      bones.arm,
      baseArm,
      rootQuat,
      invRootQuat,
      armForwardX,
      armYaw,
      armDropZ,
      tempObjects
    );
  } else if (hasClipAnimation) {
    // Layer gentle rhythmic idol bounce on top of Mixamo idle animation
    applyCharSpaceEulerDelta(
      bones.arm,
      baseArm,
      rootQuat,
      invRootQuat,
      params.breathSign * sway * 0.035,
      0,
      s * (-bounce * 0.045 + params.breathSign * swayCos * 0.025),
      tempObjects
    );
  }
  bones.arm.updateMatrixWorld(true);

  if (bones.forearm) {
    const baseForearm = hasClipAnimation ? bones.forearm.quaternion.clone() : rest.forearm;
    if (baseForearm) {
      const pulse = Math.sin(elapsed * 5.5 + params.phase) * 0.05;
      if (!hasClipAnimation && dropInfo.needsDrop) {
        applyCharSpaceEulerDelta(
          bones.forearm,
          baseForearm,
          rootQuat,
          invRootQuat,
          params.forearmPitch,
          s * (params.elbowBase + pulse),
          s * params.forearmInward,
          tempObjects
        );
      } else if (hasClipAnimation) {
        applyCharSpaceEulerDelta(
          bones.forearm,
          baseForearm,
          rootQuat,
          invRootQuat,
          pulse * 0.6,
          s * (bounce * 0.05),
          0,
          tempObjects
        );
      }
      bones.forearm.updateMatrixWorld(true);
    }
  }

  if (bones.hand) {
    const baseHand = hasClipAnimation ? bones.hand.quaternion.clone() : rest.hand;
    if (baseHand) {
      const wristPop = Math.sin(elapsed * 5.5 + params.phase + 0.6) * 0.075;
      applyCharSpaceEulerDelta(
        bones.hand,
        baseHand,
        rootQuat,
        invRootQuat,
        wristPop * 0.5,
        s * 0.04,
        s * (wristPop - (hasClipAnimation ? 0 : 0.12)),
        tempObjects
      );
    }
  }
}

export default function HumanoidStage({
  activeThemeId,
  customModelUrl,
  customFileName,
  switchTrigger,
  onModelStatus,
}) {
  const containerRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const heroCenterRef = useRef(null);

  const stateRef = useRef({
    switchSpinRad: 0,
    rimLight: null,
    keyLight: null,
    fallbackAccentMat: null,
    isSpinning: false,
    swapToThemeModel: null,
    activeThemeId,
  });

  stateRef.current.activeThemeId = activeThemeId;

  // Handle choreographed 720° spin + motion blur + model swap at peak when switching cards
  useEffect(() => {
    if (switchTrigger === 0) return;

    const theme = FLAVOR_THEMES[activeThemeId];
    const canvasWrap = canvasWrapRef.current;
    const spinObj = { val: 0, blur: 0 };

    stateRef.current.isSpinning = true;

    gsap.killTweensOf(spinObj);
    gsap.to(spinObj, {
      val: Math.PI * 2,
      blur: 15,
      duration: 0.6,
      ease: 'power2.in',
      onUpdate: () => {
        stateRef.current.switchSpinRad = spinObj.val;
        if (canvasWrap) canvasWrap.style.filter = `blur(${spinObj.blur}px)`;
      },
      onComplete: () => {
        if (!customModelUrl && stateRef.current.swapToThemeModel) {
          stateRef.current.swapToThemeModel(activeThemeId);
        }

        const nextColor = new THREE.Color(theme.colors.lightHex);
        if (stateRef.current.rimLight) {
          gsap.to(stateRef.current.rimLight.color, {
            r: nextColor.r,
            g: nextColor.g,
            b: nextColor.b,
            duration: 0.6,
          });
        }
        if (stateRef.current.fallbackAccentMat) {
          stateRef.current.fallbackAccentMat.color.copy(nextColor);
          stateRef.current.fallbackAccentMat.emissive.copy(nextColor);
        }

        gsap.to(spinObj, {
          val: Math.PI * 4,
          blur: 0,
          duration: 1.5,
          ease: 'back.out(0.7)',
          onUpdate: () => {
            stateRef.current.switchSpinRad = spinObj.val;
            if (canvasWrap) canvasWrap.style.filter = `blur(${spinObj.blur}px)`;
          },
          onComplete: () => {
            stateRef.current.switchSpinRad = 0;
            stateRef.current.isSpinning = false;
            if (canvasWrap) canvasWrap.style.filter = 'none';
          },
        });
      },
    });
  }, [switchTrigger, activeThemeId, customModelUrl]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 5.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x09161b, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(2.5, 3.5, 4);
    scene.add(keyLight);

    const initialColor = new THREE.Color(FLAVOR_THEMES[stateRef.current.activeThemeId].colors.lightHex);
    const rimLight = new THREE.DirectionalLight(initialColor, 2.2);
    rimLight.position.set(-3.2, 1.8, -2.5);
    scene.add(rimLight);

    const pinkFill = new THREE.PointLight(0xfbcfe8, 2.0, 12);
    pinkFill.position.set(2.4, -0.4, 2.6);
    scene.add(pinkFill);

    stateRef.current.rimLight = rimLight;
    stateRef.current.keyLight = keyLight;

    const modelPivot = new THREE.Group();
    scene.add(modelPivot);

    let activeModel = null;
    let fallbackInstance = null;
    let mixer = null;
    let rig = {};
    let restPose = {};
    let armDrop = {
      right: { needsDrop: false, sign: 1 },
      left: { needsDrop: false, sign: -1 },
    };
    let hasHeadRig = false;
    let hasClipAnimation = false;
    let disposed = false;

    const preloadedThemeModels = {};

    const setupModel = (rootObj, animations = [], meta = {}) => {
      if (disposed) return;

      while (modelPivot.children.length > 0) {
        modelPivot.remove(modelPivot.children[0]);
      }

      if (!rootObj.userData.__normalized) {
        repairSplitSkinnedSubmeshes(rootObj);
      }

      sanitizeModel(rootObj);

      const prevSpin = modelPivot.rotation.clone();
      modelPivot.rotation.set(0, 0, 0);
      modelPivot.add(rootObj);

      // Evaluate animation clip at t=0 BEFORE measuring visible bounds so displaced root hips center accurately
      if (animations.length > 0) {
        mixer = new THREE.AnimationMixer(rootObj);
        const idleClip =
          animations.find((clip) => /idle|mixamo|breath|stand/i.test(clip.name)) || animations[0];
        mixer.clipAction(idleClip).play();
        mixer.update(0);
        hasClipAnimation = true;
      } else {
        mixer = null;
        hasClipAnimation = false;
      }

      if (!rootObj.userData.__normalized) {
        const box = computeVisibleBounds(rootObj);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);

        const safeHeight = size.y > 0.001 ? size.y : 1;
        const scale = MODEL_CONFIG.targetHeight / safeHeight;
        rootObj.scale.multiplyScalar(scale);

        const scaledBox = computeVisibleBounds(rootObj);
        scaledBox.getCenter(center);
        rootObj.position.x -= center.x;
        rootObj.position.z -= center.z;
        rootObj.position.y -= center.y - MODEL_CONFIG.verticalOffset;
        rootObj.userData.__normalized = true;
      }

      modelPivot.updateMatrixWorld(true);
      activeModel = rootObj;

      rig = findHumanoidRig(rootObj);
      hasHeadRig = Boolean(rig.head || rig.neck);

      if (!rootObj.userData.__restPose) {
        rootObj.userData.__restPose = {
          head: rig.head ? rig.head.quaternion.clone() : null,
          neck: rig.neck ? rig.neck.quaternion.clone() : null,
          spine: rig.spine ? rig.spine.quaternion.clone() : null,
          leftEye: rig.leftEye ? rig.leftEye.quaternion.clone() : null,
          rightEye: rig.rightEye ? rig.rightEye.quaternion.clone() : null,
          leftShoulder: rig.leftShoulder ? rig.leftShoulder.quaternion.clone() : null,
          rightShoulder: rig.rightShoulder ? rig.rightShoulder.quaternion.clone() : null,
          leftArm: rig.leftArm ? rig.leftArm.quaternion.clone() : null,
          leftForearm: rig.leftForearm ? rig.leftForearm.quaternion.clone() : null,
          leftHand: rig.leftHand ? rig.leftHand.quaternion.clone() : null,
          rightArm: rig.rightArm ? rig.rightArm.quaternion.clone() : null,
          rightForearm: rig.rightForearm ? rig.rightForearm.quaternion.clone() : null,
          rightHand: rig.rightHand ? rig.rightHand.quaternion.clone() : null,
          hair: rig.hairBones.map((hb) => hb.quaternion.clone()),
        };
        rootObj.userData.__armDrop = {
          right: detectArmDropInfo(rig.rightArm, rig.rightForearm),
          left: detectArmDropInfo(rig.leftArm, rig.leftForearm),
        };
      }

      restPose = rootObj.userData.__restPose;
      armDrop = rootObj.userData.__armDrop;
      modelPivot.rotation.copy(prevSpin);

      onModelStatus?.({
        isFallback: Boolean(meta.isFallback),
        rigged: hasHeadRig,
        fileName: meta.fileName || 'humanoid.glb',
        error: meta.error || null,
      });
    };

    const loadFallback = (errorMsg = null) => {
      const themeColor = FLAVOR_THEMES[stateRef.current.activeThemeId].colors.lightHex;
      fallbackInstance = createFallbackHumanoid(themeColor);
      stateRef.current.fallbackAccentMat = fallbackInstance.accentMaterial;
      setupModel(fallbackInstance.scene, [], {
        isFallback: true,
        fileName: 'Built-in Humanoid',
        error: errorMsg,
      });
    };

    const gltfLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    gltfLoader.setDRACOLoader(dracoLoader);

    const activateThemeEntry = (themeId) => {
      const cached = preloadedThemeModels[themeId];
      if (!cached) return false;
      stateRef.current.fallbackAccentMat = null;
      setupModel(cached.scene, cached.animations, {
        isFallback: false,
        fileName: cached.fileName,
      });
      return true;
    };

    stateRef.current.swapToThemeModel = (themeId) => {
      if (activateThemeEntry(themeId)) return;
      const themeUrl = FLAVOR_THEMES[themeId]?.modelUrl || MODEL_CONFIG.humanoidUrl;
      const fileName = themeUrl.split('/').pop();
      gltfLoader.load(
        themeUrl,
        (gltf) => {
          preloadedThemeModels[themeId] = {
            scene: gltf.scene,
            animations: gltf.animations || [],
            fileName,
          };
          if (stateRef.current.activeThemeId === themeId) {
            activateThemeEntry(themeId);
          }
        },
        undefined,
        () => loadFallback()
      );
    };

    if (customModelUrl) {
      const displayName = customFileName || customModelUrl.split('/').pop();
      gltfLoader.load(
        customModelUrl,
        (gltf) => {
          stateRef.current.fallbackAccentMat = null;
          setupModel(gltf.scene, gltf.animations || [], {
            isFallback: false,
            fileName: displayName,
          });
        },
        undefined,
        () => loadFallback('Could not parse selected .glb file.')
      );
    } else {
      Object.values(FLAVOR_THEMES).forEach((theme) => {
        const url = theme.modelUrl || MODEL_CONFIG.humanoidUrl;
        const fileName = url.split('/').pop();
        gltfLoader.load(
          url,
          (gltf) => {
            if (disposed) return;
            preloadedThemeModels[theme.id] = {
              scene: gltf.scene,
              animations: gltf.animations || [],
              fileName,
            };
            if (stateRef.current.activeThemeId === theme.id) {
              activateThemeEntry(theme.id);
            }
          },
          undefined,
          () => {
            if (stateRef.current.activeThemeId === theme.id && !activeModel) {
              loadFallback();
            }
          }
        );
      });
    }

    // Mouse tracking
    const mouse = { x: 0, y: 0 };
    const smoothMouse = { x: 0, y: 0 };

    const handlePointerMove = (e) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
    };

    const handleTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        mouse.x = e.touches[0].clientX / window.innerWidth - 0.5;
        mouse.y = e.touches[0].clientY / window.innerHeight - 0.5;
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const tempObjects = {
      euler: new THREE.Euler(),
      qChar: new THREE.Quaternion(),
      invRootQuat: new THREE.Quaternion(),
      deltaWorldQuat: new THREE.Quaternion(),
      parentWorldQuat: new THREE.Quaternion(),
      restWorldQuat: new THREE.Quaternion(),
      targetWorldQuat: new THREE.Quaternion(),
      invParentQuat: new THREE.Quaternion(),
    };

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      smoothMouse.x += (mouse.x - smoothMouse.x) * 0.06;
      smoothMouse.y += (mouse.y - smoothMouse.y) * 0.06;

      if (mixer) {
        mixer.update(dt * 1.08);
      }

      if (activeModel) {
        // Japanese idol stage rhythm (~105 BPM beat bounce + half-time sway)
        const bounce = Math.sin(elapsed * 5.5) * 0.5 + 0.5;
        const sway = Math.sin(elapsed * 2.75);
        const swayCos = Math.cos(elapsed * 2.75);

        modelPivot.position.y = -bounce * 0.036 + Math.sin(elapsed * 1.1) * 0.025;

        const bodyYaw = hasHeadRig
          ? smoothMouse.x * MODEL_CONFIG.bodyMaxYaw * 2
          : smoothMouse.x * MODEL_CONFIG.headMaxYaw * 2;
        const bodyPitch = hasHeadRig
          ? smoothMouse.y * MODEL_CONFIG.bodyMaxPitch * 2
          : smoothMouse.y * MODEL_CONFIG.headMaxPitch * 2;

        modelPivot.rotation.y = bodyYaw + stateRef.current.switchSpinRad + sway * 0.075;
        modelPivot.rotation.x = bodyPitch + (bounce - 0.5) * 0.022;
        // Static unrigged models get gentle stage hip/shoulder sway on the root pivot
        modelPivot.rotation.z = hasHeadRig ? sway * 0.015 : sway * 0.045;
        modelPivot.updateMatrixWorld(true);

        const rootQuat = modelPivot.quaternion;
        tempObjects.invRootQuat.copy(rootQuat).invert();

        const targetYaw = smoothMouse.x * MODEL_CONFIG.headMaxYaw * 2;
        const targetPitch = smoothMouse.y * MODEL_CONFIG.headMaxPitch * 2;

        // 1. Torso idol bounce & side-to-side groove
        if (rig.spine) {
          const baseSpine = hasClipAnimation ? rig.spine.quaternion.clone() : restPose.spine;
          if (baseSpine) {
            const spinePitch = targetPitch * 0.14 + (bounce - 0.5) * 0.04;
            const spineYaw = targetYaw * 0.16 + sway * 0.065;
            const spineRoll = swayCos * 0.04;
            applyCharSpaceEulerDelta(
              rig.spine,
              baseSpine,
              rootQuat,
              tempObjects.invRootQuat,
              spinePitch,
              spineYaw,
              spineRoll,
              tempObjects
            );
            rig.spine.updateMatrixWorld(true);
          }
        }

        // 2. Arms, shoulders, forearms, and wrists idol groove
        applyIdolArmGroove(
          {
            shoulder: rig.rightShoulder,
            arm: rig.rightArm,
            forearm: rig.rightForearm,
            hand: rig.rightHand,
          },
          {
            shoulder: restPose.rightShoulder,
            arm: restPose.rightArm,
            forearm: restPose.rightForearm,
            hand: restPose.rightHand,
          },
          armDrop.right,
          hasClipAnimation,
          {
            dropAngle: 1.05,
            breathSign: 1,
            forwardBase: 0.12,
            yawBase: -0.1,
            elbowBase: 0.48,
            forearmPitch: 0.08,
            forearmInward: 0.12,
            phase: 0.4,
          },
          rootQuat,
          tempObjects.invRootQuat,
          elapsed,
          bounce,
          sway,
          swayCos,
          tempObjects
        );

        applyIdolArmGroove(
          {
            shoulder: rig.leftShoulder,
            arm: rig.leftArm,
            forearm: rig.leftForearm,
            hand: rig.leftHand,
          },
          {
            shoulder: restPose.leftShoulder,
            arm: restPose.leftArm,
            forearm: restPose.leftForearm,
            hand: restPose.leftHand,
          },
          armDrop.left,
          hasClipAnimation,
          {
            dropAngle: 1.12,
            breathSign: -1,
            forwardBase: 0.06,
            yawBase: -0.06,
            elbowBase: 0.34,
            forearmPitch: 0.04,
            forearmInward: 0.08,
            phase: 1.5,
          },
          rootQuat,
          tempObjects.invRootQuat,
          elapsed,
          bounce,
          sway,
          swayCos,
          tempObjects
        );

        // 3. Cute idol head tilt + cursor gaze tracking layered cleanly on top
        if (hasHeadRig) {
          const baseNeck = hasClipAnimation && rig.neck ? rig.neck.quaternion.clone() : restPose.neck;
          const baseHead = hasClipAnimation && rig.head ? rig.head.quaternion.clone() : restPose.head;
          const baseLeftEye =
            hasClipAnimation && rig.leftEye ? rig.leftEye.quaternion.clone() : restPose.leftEye;
          const baseRightEye =
            hasClipAnimation && rig.rightEye ? rig.rightEye.quaternion.clone() : restPose.rightEye;

          if (rig.neck && baseNeck) {
            applyCharSpaceEulerDelta(
              rig.neck,
              baseNeck,
              rootQuat,
              tempObjects.invRootQuat,
              targetPitch * 0.35 - (bounce - 0.5) * 0.025,
              targetYaw * 0.35 - sway * 0.03,
              sway * 0.025,
              tempObjects
            );
            rig.neck.updateMatrixWorld(true);
          }

          if (rig.head && baseHead) {
            const headTiltZ = sway * 0.075 - smoothMouse.x * 0.08;
            applyCharSpaceEulerDelta(
              rig.head,
              baseHead,
              rootQuat,
              tempObjects.invRootQuat,
              targetPitch * 0.65 - (bounce - 0.5) * 0.03,
              targetYaw * 0.65,
              headTiltZ,
              tempObjects
            );
            rig.head.updateMatrixWorld(true);
          }

          if (rig.leftEye && baseLeftEye) {
            applyCharSpaceEulerDelta(
              rig.leftEye,
              baseLeftEye,
              rootQuat,
              tempObjects.invRootQuat,
              targetPitch * 0.25,
              targetYaw * 0.25,
              0,
              tempObjects
            );
          }
          if (rig.rightEye && baseRightEye) {
            applyCharSpaceEulerDelta(
              rig.rightEye,
              baseRightEye,
              rootQuat,
              tempObjects.invRootQuat,
              targetPitch * 0.25,
              targetYaw * 0.25,
              0,
              tempObjects
            );
          }
        }

        // 4. Secondary hair sway if hair root bones exist
        if (!hasClipAnimation && rig.hairBones?.length) {
          rig.hairBones.forEach((hairBone, idx) => {
            const baseHair = restPose.hair?.[idx];
            if (!baseHair) return;
            const phase = elapsed * 2.75 + idx * 1.1;
            const hairX = Math.sin(phase) * 0.04 + bounce * 0.02;
            const hairZ = Math.cos(phase * 0.85) * 0.05;
            applyCharSpaceEulerDelta(
              hairBone,
              baseHair,
              rootQuat,
              tempObjects.invRootQuat,
              hairX,
              0,
              hairZ,
              tempObjects
            );
          });
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      stateRef.current.swapToThemeModel = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('resize', handleResize);
      dracoLoader.dispose();
      fallbackInstance?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [customModelUrl, customFileName]);

  const theme = FLAVOR_THEMES[activeThemeId];

  return (
    <div
      ref={heroCenterRef}
      className="hero-center"
      style={{
        background: `radial-gradient(circle at center, ${theme.colors.glow} 0%, transparent 70%)`,
      }}
    >
      <div ref={canvasWrapRef} className="humanoid-canvas-wrap">
        <div ref={containerRef} className="humanoid-canvas-mount" />
      </div>
    </div>
  );
}
