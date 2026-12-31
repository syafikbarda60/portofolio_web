"use client";

import { useEffect, useRef } from "react";

/**
 * A project's own 3D object (the one it shows in the home page's ring), for
 * the top of its case study. three.js and the model code load only here.
 * It turns slowly and runs its own animation; drag sideways to turn it. Vertical drags and
 * the wheel are left to the page, so it never captures the scroll.
 */
export function ProjectObject({ slug, className }: { slug: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let dead = false;
    let cleanup = () => {};

    Promise.all([
      import("three"),
      import("three/examples/jsm/environments/RoomEnvironment.js"),
      import("./project-models.js"),
    ])
      .then(([THREE, { RoomEnvironment }, { buildProject, projectModels }]) => {
        if (dead || !(slug in projectModels)) return;
        const canvas = document.createElement("canvas");
        canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";
        box.replaceChildren(canvas);
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
        camera.position.set(0, 0.6, 9);
        camera.lookAt(0, 0, 0);
        const pmrem = new THREE.PMREMGenerator(renderer);
        const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = env.texture;
        scene.environmentIntensity = 0.6;
        const key = new THREE.DirectionalLight("#fff3e6", 2.4);
        key.position.set(-4, 6, 7);
        const rim = new THREE.DirectionalLight("#ffffff", 1.4);
        rim.position.set(6, 2, -4);
        scene.add(key, rim);

        // Centred and sized to fill the frame, whatever the model's own scale.
        const { node, animate } = buildProject(slug);
        const spin = new THREE.Group();
        spin.add(node);
        scene.add(spin);
        const bounds = new THREE.Box3().setFromObject(node);
        const size = bounds.getSize(new THREE.Vector3());
        node.position.sub(bounds.getCenter(new THREE.Vector3()));
        spin.scale.setScalar(3.4 / Math.max(size.x, size.y, size.z));
        spin.rotation.x = 0.22;

        const resize = () => {
          const w = box.clientWidth, h = box.clientHeight || 1;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        const ro = new ResizeObserver(resize);
        ro.observe(box);
        resize();

        // Drag to turn, with a little momentum.
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        let drag: number | null = null;
        let vel = 0;
        let angle = 0.5;
        const down = (e: PointerEvent) => {
          drag = e.clientX;
          canvas.setPointerCapture(e.pointerId);
          canvas.style.cursor = "grabbing";
        };
        const move = (e: PointerEvent) => {
          if (drag === null) return;
          vel = (e.clientX - drag) * 0.012;
          angle += vel;
          drag = e.clientX;
        };
        const up = () => {
          drag = null;
          canvas.style.cursor = "grab";
        };
        canvas.addEventListener("pointerdown", down);
        canvas.addEventListener("pointermove", move);
        canvas.addEventListener("pointerup", up);
        canvas.addEventListener("pointercancel", up);

        let frame = 0;
        let last = performance.now();
        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (drag === null) {
            vel *= 0.94;
            angle += vel + (calm ? 0 : dt * 0.35);
          }
          spin.rotation.y = angle;
          animate(calm ? 0.6 : now / 1000); // the object's own life: the ship rocks, the heart beats
          spin.position.y = calm ? 0 : Math.sin(now / 1100) * 0.06;
          renderer.render(scene, camera);
        };
        frame = requestAnimationFrame(tick);

        cleanup = () => {
          cancelAnimationFrame(frame);
          ro.disconnect();
          scene.traverse((o) => {
            const m = o as import("three").Mesh;
            m.geometry?.dispose();
            [m.material].flat().forEach((mat) => mat?.dispose());
          });
          env.dispose();
          pmrem.dispose();
          renderer.dispose();
        };
      })
      .catch((error) => console.warn(error));

    return () => {
      dead = true;
      cleanup();
    };
  }, [slug]);

  return <div ref={host} aria-hidden className={className} />;
}
