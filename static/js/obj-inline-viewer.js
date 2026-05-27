import * as THREE from '../../js/three.module.js';
import { OrbitControls } from '../../js/OrbitControls.js';

const OBJ_COLOR_GAIN = 0.62;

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
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const box = geometry.boundingBox;
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = 1.6 / maxDim;
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(scale, scale, scale);
  geometry.computeBoundingSphere();

  return geometry;
}

function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMappingExposure = 0.72;
  renderer.domElement.className = 'ik-inline-viewer-canvas';
  container.appendChild(renderer.domElement);
  return renderer;
}

function blockTableDrag(container) {
  ['mousedown', 'mousemove', 'mouseup', 'mouseleave', 'click'].forEach((eventName) => {
    container.addEventListener(eventName, (event) => {
      event.stopPropagation();
    });
  });
}

export async function mountObjInlineViewer(container, modelUrl, altText) {
  container.classList.add('ik-inline-viewer');
  container.setAttribute('aria-label', altText);

  const loading = document.createElement('div');
  loading.className = 'ik-inline-viewer-status';
  loading.textContent = 'Loading 3D...';
  container.replaceChildren(loading);

  blockTableDrag(container);

  try {
    const response = await fetch(modelUrl);
    if (!response.ok) {
      throw new Error(`Failed to load ${modelUrl}`);
    }

    const objText = await response.text();
    const geometry = parseObj(objText);

    container.replaceChildren();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f1f1);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 3.2);

    const renderer = createRenderer(container);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 1.8;
    controls.maxDistance = 6;

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.98,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    scene.add(new THREE.AmbientLight(0xffffff, 0.32));

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8dee8, 0.42);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.48);
    keyLight.position.set(2.5, 3, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.14);
    fillLight.position.set(-3, 1.8, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.08);
    rimLight.position.set(0, -2, -3);
    scene.add(rimLight);

    const resize = () => {
      const width = container.clientWidth || 1;
      const height = container.clientHeight || 1;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    const animate = () => {
      controls.update();
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();
  } catch (error) {
    container.replaceChildren();
    const fallback = document.createElement('div');
    fallback.className = 'ik-inline-viewer-status';
    fallback.textContent = '3D preview unavailable';
    container.appendChild(fallback);
    console.error(error);
  }
}
