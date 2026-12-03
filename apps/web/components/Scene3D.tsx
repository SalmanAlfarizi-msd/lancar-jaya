"use client";
import { useEffect, useRef, useState } from "react";
import type { Configuration } from "../../../packages/domain";
import { colors, storageRows } from "../../../packages/domain";
export default function Scene3D({
  configuration: c,
  onError,
}: {
  configuration: Configuration;
  onError: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    setLoading(true);
    Promise.all([
      import("three"),
      import("three/examples/jsm/controls/OrbitControls.js"),
    ])
      .then(([T, { OrbitControls }]) => {
        if (disposed || !host.current) return;
        const el = host.current;
        const scene = new T.Scene();
        scene.background = new T.Color("#e9e8e1");
        const camera = new T.PerspectiveCamera(35, 1, 0.01, 50);
        camera.position.set(3.8, 2.5, 4.2);
        const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
        renderer.domElement.setAttribute(
          "aria-label",
          "Preview 3D interaktif. Geser untuk memutar. Gunakan mode diagram untuk alternatif keyboard.",
        );
        renderer.domElement.setAttribute("role", "img");
        el.appendChild(renderer.domElement);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enablePan = false;
        controls.minDistance = 1.5;
        controls.maxDistance = 8;
        controls.maxPolarAngle = Math.PI / 2;
        const material = new T.MeshStandardMaterial({
          color: colors[c.colorId],
          roughness: 0.75,
        });
        const metal = new T.MeshStandardMaterial({
          color: "#544638",
          roughness: 0.6,
        });
        const floorMaterial = new T.MeshStandardMaterial({
          color: "#e9e8e1",
          roughness: 1,
        });
        const geometries: InstanceType<typeof T.BoxGeometry>[] = [];
        const add = (
          w: number,
          h: number,
          d: number,
          x: number,
          y: number,
          z: number,
          mat = material,
        ) => {
          const g = new T.BoxGeometry(w, h, d);
          geometries.push(g);
          const m = new T.Mesh(g, mat);
          m.position.set(x, y, z);
          m.castShadow = mat !== floorMaterial;
          m.receiveShadow = true;
          scene.add(m);
        };
        add(200, 0.02, 200, 0, -0.025, 0, floorMaterial);
        if (c.kind === "storage") {
          const w = c.dimensionsMm.width / 1000,
            h = c.dimensionsMm.height / 1000,
            d = c.dimensionsMm.depth / 1000,
            th = 0.018,
            l = c.base === "legs" ? 0.12 : 0.04,
            rows = storageRows(c);
          for (let j = 0; j <= rows; j++)
            add(w, th, d, 0, l + (j * h) / rows, 0);
          for (let j = 0; j <= c.sections; j++)
            add(th, h, d, -w / 2 + (j * w) / c.sections, l + h / 2, 0);
          if (c.backPanel) add(w, h, 0.009, 0, l + h / 2, -d / 2);
          for (let j = 0; j < c.sections; j++) {
            const v = c.compartments[j];
            if (v !== "open") {
              if (v === "door")
                add(
                  w / c.sections - 0.025,
                  h - 0.03,
                  0.018,
                  -w / 2 + ((j + 0.5) * w) / c.sections,
                  l + h / 2,
                  d / 2,
                );
              else
                for (let row = 0; row < 2; row++)
                  add(
                    w / c.sections - 0.025,
                    h / 2 - 0.025,
                    0.018,
                    -w / 2 + ((j + 0.5) * w) / c.sections,
                    l + ((row + 0.5) * h) / 2,
                    d / 2,
                  );
            }
          }
          for (const x of [-w / 2 + 0.05, w / 2 - 0.05])
            for (const z of [-d / 2 + 0.05, d / 2 - 0.05])
              add(0.04, l, 0.04, x, l / 2, z, metal);
          controls.target.set(0, h / 2, 0);
        } else {
          const maxX = Math.max(...c.modules.map((m) => m.x));
          for (const m of c.modules) {
            const x = (m.x - maxX / 2) * 0.8,
              z = m.y * 0.8,
              d = c.dimensionsMm.depth / 1000;
            add(0.79, 0.28, d, x, 0.4, z);
            add(0.79, 0.4, 0.15, x, 0.7, z - d / 2 + 0.075);
            if ((c.armrest === "left" || c.armrest === "both") && m.x === 0)
              add(0.12, 0.38, d, x - 0.34, 0.6, z);
            if ((c.armrest === "right" || c.armrest === "both") && m.x === maxX)
              add(0.12, 0.38, d, x + 0.34, 0.6, z);
          }
          if (c.accessories.includes("ottoman"))
            add(0.7, 0.4, 0.7, 0, 0.3, 1.8);
          if (c.accessories.includes("cushion")) add(0.4, 0.3, 0.12, 0, 0.7, 0);
          controls.target.set(0, 0.5, 0);
        }
        scene.add(new T.HemisphereLight(0xffffff, 0x68614b, 3));
        const sun = new T.DirectionalLight(0xffffff, 4);
        sun.position.set(4, 6, 4);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.left = -4;
        sun.shadow.camera.right = 4;
        sun.shadow.camera.top = 4;
        sun.shadow.camera.bottom = -4;
        sun.shadow.normalBias = 0.025;
        scene.add(sun);
        const render = () => {
          if (!disposed) renderer.render(scene, camera);
        };
        const resize = () => {
          const width = el.clientWidth,
            height = el.clientHeight || 420;
          renderer.setSize(width, height);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          render();
        };
        controls.addEventListener("change", render);
        const observer = new ResizeObserver(resize);
        observer.observe(el);
        controls.update();
        resize();
        const lost = (event: Event) => {
          event.preventDefault();
          onError();
        };
        renderer.domElement.addEventListener("webglcontextlost", lost);
        setLoading(false);
        cleanup = () => {
          observer.disconnect();
          controls.removeEventListener("change", render);
          controls.dispose();
          geometries.forEach((g) => g.dispose());
          material.dispose();
          metal.dispose();
          floorMaterial.dispose();
          sun.shadow.map?.dispose();
          renderer.domElement.removeEventListener("webglcontextlost", lost);
          renderer.dispose();
          renderer.domElement.remove();
        };
      })
      .catch(() => {
        if (!disposed) onError();
      });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [c, onError]);
  return (
    <div className="scene3d" ref={host}>
      {loading && <span role="status">Menyiapkan preview 3D…</span>}
    </div>
  );
}
