'use client';
import { useEffect, useRef } from 'react';

/** Boule à facettes Three.js (chargée à la demande, jamais en mode allégé). */
export function DiscoBall({ size = 320 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop = false; let cleanup = () => {};
    (async () => {
      const THREE = await import('three');
      const cv = ref.current; if (!cv || stop) return;
      const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(size, size, false);
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50); cam.position.z = 6;
      const geo = new THREE.IcosahedronGeometry(1.5, 3).toNonIndexed();
      const n = geo.attributes.position.count; const col = new Float32Array(n * 3); const c = new THREE.Color();
      for (let f = 0; f < n; f += 3) {
        c.setHSL(0.7 + Math.random() * 0.2, 0.15, 0.45 + Math.random() * 0.5);
        for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.22, flatShading: true });
      const ball = new THREE.Mesh(geo, mat); scene.add(ball);
      scene.add(new THREE.AmbientLight(0x6a4aa0, 0.8));
      const l1 = new THREE.PointLight(0xff007f, 60, 20); const l2 = new THREE.PointLight(0x00d9ff, 60, 20); const l3 = new THREE.PointLight(0xffd700, 30, 20);
      scene.add(l1, l2, l3);
      let t = 0; let raf = 0;
      const loop = () => {
        raf = requestAnimationFrame(loop); if (document.hidden) return;
        t += 0.016; ball.rotation.y += 0.008; ball.rotation.x = Math.sin(t * 0.4) * 0.1;
        l1.position.set(Math.cos(t) * 4, Math.sin(t * 0.7) * 3, 3); l2.position.set(Math.cos(t + 2.1) * 4, Math.sin(t * 0.9 + 1) * 3, 3);
        l3.position.set(Math.cos(t + 4) * 3, 3, Math.sin(t) * 3);
        renderer.render(scene, cam);
      };
      loop();
      cleanup = () => { cancelAnimationFrame(raf); geo.dispose(); mat.dispose(); renderer.dispose(); };
    })().catch(() => { /* WebGL indisponible : l'intro reste lisible sans la boule */ });
    return () => { stop = true; cleanup(); };
  }, [size]);
  return <canvas ref={ref} width={size} height={size} style={{ width: size, height: size, maxWidth: '70vw', maxHeight: '70vw' }} aria-hidden="true" />;
}
