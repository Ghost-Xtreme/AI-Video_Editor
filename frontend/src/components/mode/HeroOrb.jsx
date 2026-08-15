import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function HeroOrb() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.18, 6),
      new THREE.MeshStandardMaterial({
        color: 0x16d8cf,
        emissive: 0x087c85,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.5,
        flatShading: true,
      })
    );
    group.add(core);

    const wireframe = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.18, 1),
      new THREE.MeshBasicMaterial({ color: 0x9cfff6, wireframe: true, transparent: true, opacity: 0.25 })
    );
    wireframe.scale.setScalar(1.13);
    group.add(wireframe);

    const ringSpecs = [
      { radius: 1.62, color: 0x7cfbf0, opacity: 0.7, rotation: [Math.PI / 2.4, 0.1, 0.2] },
      { radius: 1.83, color: 0x4d8dff, opacity: 0.42, rotation: [Math.PI / 2, -0.2, 0.6] },
      { radius: 2.02, color: 0x38bde8, opacity: 0.3, rotation: [0.3, Math.PI / 2.1, -0.4] },
    ];
    ringSpecs.forEach(({ radius, color, opacity, rotation }) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.01, 10, 128),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
      );
      ring.rotation.set(...rotation);
      group.add(ring);
    });

    function makeSparkles(count, spread, size, color) {
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        positions[i * 3] = (Math.random() - 0.5) * spread;
        positions[i * 3 + 1] = (Math.random() - 0.5) * spread;
        positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        color,
        size,
        transparent: true,
        opacity: 0.85,
        sizeAttenuation: true,
      });
      return new THREE.Points(geometry, material);
    }

    const sparklesA = makeSparkles(90, 5.4, 0.045, 0xb8fff7);
    const sparklesB = makeSparkles(32, 3.8, 0.07, 0x35b9e6);
    scene.add(sparklesA, sparklesB);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const lightA = new THREE.PointLight(0x70fff1, 16, 8);
    lightA.position.set(3, 3, 4);
    const lightB = new THREE.PointLight(0x477dff, 12, 7);
    lightB.position.set(-4, -2, 3);
    scene.add(lightA, lightB);

    const pointer = { x: 0, y: 0 };
    function handlePointerMove(event) {
      const bounds = mount.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
    }
    window.addEventListener("pointermove", handlePointerMove);

    function resize() {
      const { clientWidth, clientHeight } = mount;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    }
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    let frameId;
    const clock = new THREE.Clock();
    let reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function tick() {
      frameId = requestAnimationFrame(tick);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      if (!reduceMotion) {
        group.rotation.y += delta * 0.2;
        group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, pointer.y * 0.16, 0.035);
        group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, -pointer.x * 0.14, 0.035);
        core.scale.setScalar(1 + Math.sin(elapsed * 1.7) * 0.035);
        sparklesA.rotation.y += delta * 0.02;
        sparklesB.rotation.y -= delta * 0.03;
      }

      renderer.render(scene, camera);
    }
    tick();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      mount.removeChild(renderer.domElement);
      renderer.dispose();
      [core, wireframe, ...group.children, sparklesA, sparklesB].forEach((object) => {
        object.geometry?.dispose?.();
        object.material?.dispose?.();
      });
    };
  }, []);

  return <div className="hero-orb__canvas" ref={mountRef} aria-hidden="true" />;
}
