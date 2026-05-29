import * as THREE from '../../js/three.module.js';
import { GLTFLoader } from '../../js/GLTFLoader.js';

const OBJ_COLOR_GAIN = 0.62;
const CAMERA_NEAR = 0.01;
const CAMERA_FAR = 20;
const DEFAULT_BG = 0xf4f4f4;

function parseFaceVertex(token) {
  const indexToken = token.split('/')[0];
  return Number.parseInt(indexToken, 10) - 1;
}

function parseObj(text) {
  const positions = [];
  const colors = [];
  const facePositions = [];
  const faceColors = [];

  const lines = text.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const parts = line.split(/\s+/);
    if (parts[0] === 'v' && parts.length >= 4) {
      positions.push(
        Number.parseFloat(parts[1]),
        Number.parseFloat(parts[2]),
        Number.parseFloat(parts[3])
      );

      if (parts.length >= 7) {
        colors.push(
          Number.parseFloat(parts[4]) * OBJ_COLOR_GAIN,
          Number.parseFloat(parts[5]) * OBJ_COLOR_GAIN,
          Number.parseFloat(parts[6]) * OBJ_COLOR_GAIN
        );
      } else {
        colors.push(0.52, 0.52, 0.52);
      }
      continue;
    }

    if (parts[0] === 'f' && parts.length >= 4) {
      const indices = parts.slice(1).map(parseFaceVertex).filter((index) => index >= 0);
      for (let i = 1; i < indices.length - 1; i += 1) {
        const tri = [indices[0], indices[i], indices[i + 1]];
        tri.forEach((vertexIndex) => {
          const base = vertexIndex * 3;
          facePositions.push(
            positions[base],
            positions[base + 1],
            positions[base + 2]
          );
          faceColors.push(
            colors[base],
            colors[base + 1],
            colors[base + 2]
          );
        });
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(facePositions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(faceColors, 3));
  geometry.computeVertexNormals();

  return {
    geometry,
    points: new Float32Array(positions),
  };
}

function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMappingExposure = 0.92;
  renderer.domElement.className = 'ik-inline-viewer-canvas';
  container.appendChild(renderer.domElement);
  return renderer;
}

function blockTableDrag(container) {
  ['mousedown', 'mousemove', 'mouseup', 'mouseleave', 'click', 'pointerdown', 'pointermove', 'pointerup'].forEach((eventName) => {
    container.addEventListener(eventName, (event) => {
      event.stopPropagation();
    });
  });
}

function applyProjectionMatrix(camera, intrinsics, width, height) {
  const fx = intrinsics[0][0];
  const fy = intrinsics[1][1];
  const cx = intrinsics[0][2];
  const cy = intrinsics[1][2];

  const left = (-cx * CAMERA_NEAR) / fx;
  const right = ((width - cx) * CAMERA_NEAR) / fx;
  const top = (cy * CAMERA_NEAR) / fy;
  const bottom = (-(height - cy) * CAMERA_NEAR) / fy;

  camera.projectionMatrix.makePerspective(left, right, top, bottom, CAMERA_NEAR, CAMERA_FAR);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function quantile(values, ratio) {
  if (!values.length) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const lastIndex = sorted.length - 1;
  const index = Math.max(0, Math.min(lastIndex, Math.round(lastIndex * ratio)));
  return sorted[index];
}

function computeProjectedBounds(points, cameraConfig) {
  const projectedX = [];
  const projectedY = [];
  const {
    intrinsics,
    imageWidth,
    imageHeight,
    clipPadding = 0.08,
    quantileRatio = 0.02,
  } = cameraConfig;
  const [fx, , cx] = intrinsics[0];
  const [, fy, cy] = intrinsics[1];
  const minVisibleX = -imageWidth * clipPadding;
  const maxVisibleX = imageWidth * (1 + clipPadding);
  const minVisibleY = -imageHeight * clipPadding;
  const maxVisibleY = imageHeight * (1 + clipPadding);

  for (let index = 0; index < points.length; index += 3) {
    const x = points[index];
    const y = points[index + 1];
    const z = points[index + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || z <= 1e-4) {
      continue;
    }
    const u = (fx * x) / z + cx;
    const v = (fy * y) / z + cy;
    if (u < minVisibleX || u > maxVisibleX || v < minVisibleY || v > maxVisibleY) {
      continue;
    }
    projectedX.push(u);
    projectedY.push(v);
  }

  if (!projectedX.length || !projectedY.length) {
    return {
      minX: imageWidth * 0.2,
      maxX: imageWidth * 0.8,
      minY: imageHeight * 0.2,
      maxY: imageHeight * 0.8,
    };
  }

  return {
    minX: quantile(projectedX, quantileRatio),
    maxX: quantile(projectedX, 1 - quantileRatio),
    minY: quantile(projectedY, quantileRatio),
    maxY: quantile(projectedY, 1 - quantileRatio),
  };
}

function computeCropIntrinsics(points, cameraConfig, width, height) {
  const bounds = computeProjectedBounds(points, cameraConfig);
  const bboxWidth = Math.max(bounds.maxX - bounds.minX, 1);
  const bboxHeight = Math.max(bounds.maxY - bounds.minY, 1);
  const aspect = Math.max(width / Math.max(height, 1), 1e-4);
  const padding = cameraConfig.cropPadding ?? 1.12;

  let cropWidth = bboxWidth * padding;
  let cropHeight = bboxHeight * padding;
  if (cropWidth / cropHeight > aspect) {
    cropHeight = cropWidth / aspect;
  } else {
    cropWidth = cropHeight * aspect;
  }

  const cropCenterX = (bounds.minX + bounds.maxX) * 0.5;
  const cropCenterY = (bounds.minY + bounds.maxY) * 0.5;
  const scale = width / cropWidth;
  const cropLeft = cropCenterX - cropWidth * 0.5;
  const cropTop = cropCenterY - cropHeight * 0.5;

  return [
    [
      cameraConfig.intrinsics[0][0] * scale,
      0,
      (cameraConfig.intrinsics[0][2] - cropLeft) * scale,
    ],
    [
      0,
      cameraConfig.intrinsics[1][1] * scale,
      (cameraConfig.intrinsics[1][2] - cropTop) * scale,
    ],
    [0, 0, 1],
  ];
}

function computePointCenter(points) {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;

  for (let index = 0; index < points.length; index += 3) {
    const x = points[index];
    const y = points[index + 1];
    const z = points[index + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      continue;
    }
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    maxZ = Math.max(maxZ, z);
  }

  return new THREE.Vector3(
    (minX + maxX) * 0.5,
    (minY + maxY) * 0.5,
    (minZ + maxZ) * 0.5
  );
}

function collectScenePoints(root) {
  root.updateMatrixWorld(true);
  const points = [];

  root.traverse((node) => {
    if (!node.isMesh || !node.geometry?.attributes?.position) {
      return;
    }
    const { position } = node.geometry.attributes;
    for (let index = 0; index < position.count; index += 1) {
      const point = new THREE.Vector3().fromBufferAttribute(position, index);
      point.applyMatrix4(node.matrixWorld);
      points.push(point.x, point.y, point.z);
    }
  });

  return new Float32Array(points);
}

function sanitizeMaterials(root) {
  root.traverse((node) => {
    if (!node.isMesh || !node.material) {
      return;
    }
    const materialList = Array.isArray(node.material) ? node.material : [node.material];
    materialList.forEach((material) => {
      if ('roughness' in material) {
        material.roughness = Math.max(material.roughness ?? 0, 0.88);
      }
      if ('metalness' in material) {
        material.metalness = Math.min(material.metalness ?? 0, 0.08);
      }
      if ('emissiveIntensity' in material) {
        material.emissiveIntensity = 0;
      }
      material.side = THREE.DoubleSide;
      material.needsUpdate = true;
    });
  });
}

function createObjScene(parsedObj) {
  const mesh = new THREE.Mesh(
    parsedObj.geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.98,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const root = new THREE.Group();
  root.add(mesh);
  return {
    root,
    points: parsedObj.points,
  };
}

function createPivotedRoot(assetRoot, center) {
  const pivot = new THREE.Group();
  const transformedCenter = new THREE.Vector3(center.x, -center.y, -center.z);

  assetRoot.rotation.x = Math.PI;
  assetRoot.position.set(-transformedCenter.x, -transformedCenter.y, -transformedCenter.z);
  pivot.position.copy(transformedCenter);
  pivot.add(assetRoot);

  return pivot;
}

function attachLights(scene) {
  scene.add(new THREE.AmbientLight(0xffffff, 0.54));

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe6ebf2, 0.42);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 0.52);
  keyLight.position.set(0.2, 0.8, 1.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.2);
  fillLight.position.set(-1.2, 0.4, 1.1);
  scene.add(fillLight);
}

function enablePointerRotation({
  container,
  pivot,
  swayConfig,
}) {
  let isDragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let userYaw = 0;
  let userPitch = 0;
  let swayEnabled = true;

  const rotationState = {
    yaw: 0,
    pitch: 0,
  };

  const stopSway = () => {
    swayEnabled = false;
  };

  container.addEventListener('pointerdown', (event) => {
    stopSway();
    isDragging = true;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    container.setPointerCapture(event.pointerId);
  });

  container.addEventListener('pointermove', (event) => {
    if (!isDragging || event.pointerId !== pointerId) {
      return;
    }
    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;
    startX = event.clientX;
    startY = event.clientY;
    userYaw += deltaX * 0.012;
    userPitch = THREE.MathUtils.clamp(userPitch + deltaY * 0.009, -0.95, 0.95);
  });

  const releasePointer = (event) => {
    if (event.pointerId !== pointerId) {
      return;
    }
    isDragging = false;
    pointerId = null;
    if (container.hasPointerCapture(event.pointerId)) {
      container.releasePointerCapture(event.pointerId);
    }
  };

  container.addEventListener('pointerup', releasePointer);
  container.addEventListener('pointercancel', releasePointer);
  container.addEventListener('wheel', stopSway, { passive: true, once: true });

  return (time) => {
    const swayYaw = swayEnabled ? Math.sin(time * swayConfig.speed) * swayConfig.yaw : 0;
    const swayPitch = swayEnabled ? Math.cos(time * swayConfig.speed * 0.8) * swayConfig.pitch : 0;
    rotationState.yaw = userYaw + swayYaw;
    rotationState.pitch = userPitch + swayPitch;
    pivot.rotation.set(rotationState.pitch, rotationState.yaw, 0, 'YXZ');
  };
}

async function loadGlbAsset(modelUrl) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(modelUrl);
  sanitizeMaterials(gltf.scene);
  return {
    root: gltf.scene,
    points: collectScenePoints(gltf.scene),
  };
}

async function loadObjAsset(modelUrl) {
  const response = await fetch(modelUrl);
  if (!response.ok) {
    throw new Error(`Failed to load ${modelUrl}`);
  }
  const objText = await response.text();
  const parsedObj = parseObj(objText);
  return createObjScene(parsedObj);
}

async function loadAsset(modelUrl) {
  if (modelUrl.toLowerCase().endsWith('.glb')) {
    return loadGlbAsset(modelUrl);
  }
  return loadObjAsset(modelUrl);
}

export async function mountInlineAssetViewer(container, modelUrl, altText, cameraConfig) {
  container.classList.add('ik-inline-viewer');
  container.setAttribute('aria-label', altText);

  const loading = document.createElement('div');
  loading.className = 'ik-inline-viewer-status';
  loading.textContent = 'Loading 3D...';
  container.replaceChildren(loading);

  blockTableDrag(container);

  try {
    const { root, points } = await loadAsset(modelUrl);
    const resolvedCameraConfig = cameraConfig || {
      imageWidth: 840,
      imageHeight: 600,
      intrinsics: [
        [720, 0, 420],
        [0, 720, 300],
        [0, 0, 1],
      ],
    };
    const center = computePointCenter(points);

    container.replaceChildren();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(DEFAULT_BG);

    const camera = new THREE.PerspectiveCamera(45, 1, CAMERA_NEAR, CAMERA_FAR);
    camera.position.set(0, 0, 0);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, -1);

    const renderer = createRenderer(container);
    const pivot = createPivotedRoot(root, center);
    scene.add(pivot);
    attachLights(scene);

    const updateRotation = enablePointerRotation({
      container: renderer.domElement,
      pivot,
      swayConfig: {
        yaw: THREE.MathUtils.degToRad(resolvedCameraConfig.swayYawDeg ?? 5.5),
        pitch: THREE.MathUtils.degToRad(resolvedCameraConfig.swayPitchDeg ?? 1.4),
        speed: resolvedCameraConfig.swaySpeed ?? 0.001,
      },
    });

    const resize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height, false);
      const croppedIntrinsics = computeCropIntrinsics(points, resolvedCameraConfig, width, height);
      applyProjectionMatrix(camera, croppedIntrinsics, width, height);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    const animate = (time) => {
      updateRotation(time);
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate(0);
  } catch (error) {
    container.replaceChildren();
    const fallback = document.createElement('div');
    fallback.className = 'ik-inline-viewer-status';
    fallback.textContent = '3D preview unavailable';
    container.appendChild(fallback);
    console.error(error);
  }
}
