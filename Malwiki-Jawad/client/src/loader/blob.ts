import * as THREE from "three";

export interface BlobController {
  start: () => void;
  stop: () => void;
}

export function createBlobScene(
  canvas: HTMLCanvasElement,
): BlobController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(window.devicePixelRatio || 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.z = 6;

  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  };

  const geometry = new THREE.SphereGeometry(1.4, 64, 64);
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x00e5ff),
    emissive: new THREE.Color(0x00e5ff),
    emissiveIntensity: 0.6,
    metalness: 0.2,
    roughness: 0.3,
    transparent: true,
    opacity: 0.95,
  });

  const blob = new THREE.Mesh(geometry, material);
  scene.add(blob);

  const light1 = new THREE.PointLight(0x00e5ff, 1.6, 15);
  light1.position.set(3, 2, 4);
  scene.add(light1);

  const light2 = new THREE.PointLight(0x9b66ff, 1.2, 15);
  light2.position.set(-3, -2, 3);
  scene.add(light2);

  const ambient = new THREE.AmbientLight(0x202020, 0.6);
  scene.add(ambient);

  let time = 0;
  let animationFrame: number | null = null;
  let running = false;

  const updateBlob = (delta: number) => {
    const position = geometry.attributes.position;
    const vertex = new THREE.Vector3();

    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position as THREE.BufferAttribute, i);
      const offset = geometry.parameters.radius;

      const noise =
        Math.sin(vertex.x * 3 + time * 1.2) *
          Math.cos(vertex.y * 3.4 + time * 0.9) +
        Math.sin(vertex.z * 4 + time * 1.5);

      const displacement = 0.14 * noise;
      vertex
        .normalize()
        .multiplyScalar(1.4 + displacement + Math.sin(time * 0.8) * 0.03);

      position.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }

    position.needsUpdate = true;
    geometry.computeVertexNormals();

    blob.rotation.y += delta * 0.2;
    blob.rotation.x += delta * 0.08;
  };

  const render = () => {
    if (!running) return;
    const now = performance.now() / 1000;
    const delta = 0.016;
    time = now;

    updateBlob(delta);
    renderer.render(scene, camera);

    animationFrame = window.requestAnimationFrame(render);
  };

  const handleResize = () => {
    resize();
  };

  const start = () => {
    if (running) return;
    running = true;
    resize();
    window.addEventListener("resize", handleResize);
    animationFrame = window.requestAnimationFrame(render);
  };

  const stop = () => {
    running = false;
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    window.removeEventListener("resize", handleResize);
    renderer.dispose();
    geometry.dispose();
    material.dispose();
  };

  return { start, stop };
}


