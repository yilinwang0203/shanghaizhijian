import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/** The geographic conversion matches the equirectangular NASA earth texture. */
const unit = ([longitude, latitude], radius = 1) => {
  const phi = (latitude * Math.PI) / 180,
    theta = (longitude * Math.PI) / 180;
  return new THREE.Vector3(
    radius * Math.cos(phi) * Math.cos(theta),
    radius * Math.sin(phi),
    -radius * Math.cos(phi) * Math.sin(theta),
  );
};
function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i],
      [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function contains(lon, lat, geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some(
    (p) => pointInRing(lon, lat, p[0]) && !p.slice(1).some((r) => pointInRing(lon, lat, r)),
  );
}
const names = {
  china: ["China", "Taiwan"],
  japan: ["Japan"],
  india: ["India"],
  thailand: ["Thailand"],
  indonesia: ["Indonesia"],
  russia: ["Russia", "Russian Federation"],
  france: ["France"],
  uk: ["United Kingdom"],
  germany: ["Germany"],
  italy: ["Italy"],
  spain: ["Spain"],
  egypt: ["Egypt"],
  southafrica: ["South Africa"],
  morocco: ["Morocco"],
  usa: ["United States of America", "United States"],
  canada: ["Canada"],
  mexico: ["Mexico"],
  brazil: ["Brazil"],
  argentina: ["Argentina"],
  peru: ["Peru"],
  australia: ["Australia"],
  newzealand: ["New Zealand"],
  southkorea: ["South Korea", "Republic of Korea"],
  turkey: ["Turkey", "Türkiye"],
  saudi: ["Saudi Arabia"],
  kazakhstan: ["Kazakhstan"],
  mongolia: ["Mongolia"],
};

export async function createGlobe({ canvas, container, data, onSelect, toast }) {
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: devicePixelRatio < 2,
      powerPreference: "low-power",
    });
  } catch (error) {
    throw new Error("WebGL 初始化失败，请通过世界索引继续浏览。", { cause: error });
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const radius = 1.78;
  camera.position.copy(unit([100, 25], 5.7));
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.autoRotate = false;
  controls.enablePan = false;
  controls.minDistance = 3.9;
  controls.maxDistance = 9.8;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.65;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI - 0.08;
  scene.add(new THREE.AmbientLight(0x9cc5e5, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
  scene.add(sun);
  const group = new THREE.Group();
  scene.add(group);
  const loader = new THREE.TextureLoader();
  const textures = await Promise.all([
    loader.loadAsync("assets/earth-surface.webp"),
    loader.loadAsync("assets/earth-clouds.webp"),
  ]);
  textures[0].colorSpace = THREE.SRGBColorSpace;
  textures[1].colorSpace = THREE.SRGBColorSpace;
  textures.forEach(
    (texture) => (texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())),
  );
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 96, 64),
    new THREE.MeshPhongMaterial({ map: textures[0], shininess: 8, specular: 0x182b42 }),
  );
  group.add(globe);
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.007, 80, 48),
    new THREE.MeshPhongMaterial({
      map: textures[1],
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(clouds);
  // Fresnel rim: subtle atmosphere, with no fabricated terrain overlay.
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.025, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { glowColor: { value: new THREE.Color(0x4c91cb) } },
      vertexShader:
        "varying vec3 vNormal; varying vec3 vView; void main(){vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
      fragmentShader:
        "uniform vec3 glowColor;varying vec3 vNormal;varying vec3 vView;void main(){float f=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),3.8);gl_FragColor=vec4(glowColor,f*.34);}",
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    }),
  );
  group.add(atmosphere);
  const polarCountry = data.find((country) => country.id === "antarctica") || {
    id: "antarctica",
    name: "南极洲",
    tag: "南极 · 科考大陆",
    xy: [0, -81],
    facts: {},
  };
  let features = [];
  try {
    const response = await fetch("assets/world.geojson");
    if (response.ok) {
      const world = await response.json();
      features = world.features
        .map((feature) => {
          const name =
            feature.properties.name || feature.properties.ADMIN || feature.properties.NAME;
          const country =
            data.find((c) => names[c.id]?.includes(name)) ||
            (name === "Antarctica" ? polarCountry : null);
          return country ? { country, geometry: feature.geometry } : null;
        })
        .filter(Boolean);
      const linePoints = [];
      for (const feature of features) {
        const polygons =
          feature.geometry.type === "Polygon"
            ? [feature.geometry.coordinates]
            : feature.geometry.coordinates;
        for (const polygon of polygons)
          for (const ring of polygon)
            for (let i = 1; i < ring.length; i++) {
              const a = unit(ring[i - 1], radius * 1.003),
                b = unit(ring[i], radius * 1.003);
              if (a.distanceTo(b) < 0.55) linePoints.push(a, b);
            }
      }
      const lineGeometry = new THREE.BufferGeometry().setFromPoints(linePoints);
      group.add(
        new THREE.LineSegments(
          lineGeometry,
          new THREE.LineBasicMaterial({
            color: 0xcdc3a8,
            transparent: true,
            opacity: 0.2,
            depthWrite: false,
          }),
        ),
      );
    }
  } catch (error) {
    console.warn("国家边界加载失败", error);
    toast("国家边界暂未载入，可点击光点或使用世界索引。");
  }
  const labelRoot = document.querySelector("#globe-labels"),
    dotGeometry = new THREE.SphereGeometry(0.012, 8, 6),
    dotMaterial = new THREE.MeshBasicMaterial({ color: 0xf0d39a });
  const exploreData = data.some((country) => country.id === "antarctica")
    ? data
    : [
        ...data,
        { id: "antarctica", name: "南极洲", tag: "南极 · 科考大陆", xy: [0, -81], facts: {} },
      ];
  const labels = exploreData.map((country) => {
    const node = document.createElement("button");
    node.className = "globe-country-label";
    node.type = "button";
    node.textContent = country.name;
    node.setAttribute("aria-label", "探索" + country.name);
    node.addEventListener("click", () => onSelect(country));
    labelRoot.append(node);
    const position = unit(country.xy, radius * 1.017);
    const dot = new THREE.Mesh(dotGeometry, dotMaterial);
    dot.position.copy(position);
    group.add(dot);
    return { node, position, country, dot };
  });
  const currentRoot = document.querySelector("#current-labels");
  const currents = [
    {
      name: "湾流",
      route: [
        [-80, 25],
        [-55, 35],
        [-35, 42],
        [-20, 48],
      ],
      color: 0xffc56d,
    },
    {
      name: "黑潮",
      route: [
        [135, 20],
        [145, 28],
        [155, 35],
        [165, 40],
      ],
      color: 0xff9a68,
    },
    {
      name: "秘鲁寒流",
      route: [
        [-80, -35],
        [-82, -20],
        [-80, -5],
      ],
      color: 0x75d9e8,
    },
    {
      name: "加利福尼亚寒流",
      route: [
        [-120, 18],
        [-125, 30],
        [-130, 45],
      ],
      color: 0x78d8e5,
    },
    {
      name: "巴西暖流",
      route: [
        [-40, -40],
        [-38, -25],
        [-35, -8],
      ],
      color: 0xffa773,
    },
    {
      name: "本格拉寒流",
      route: [
        [12, -35],
        [10, -20],
        [8, -8],
      ],
      color: 0x75d9e8,
    },
    {
      name: "东澳大利亚暖流",
      route: [
        [155, -12],
        [156, -25],
        [153, -38],
      ],
      color: 0xffb276,
    },
    {
      name: "西风漂流",
      route: [
        [-180, -52],
        [-120, -53],
        [-60, -51],
        [0, -52],
        [60, -54],
        [120, -52],
        [180, -50],
      ],
      color: 0x8bd8ff,
    },
  ].map((flow) => {
    const points = [];
    for (let i = 1; i < flow.route.length; i++) {
      const start = unit(flow.route[i - 1]).normalize();
      const end = unit(flow.route[i]).normalize();
      for (let step = i === 1 ? 0 : 1; step <= 12; step++) {
        const point = start
          .clone()
          .lerp(end, step / 12)
          .normalize()
          .multiplyScalar(radius * 1.014);
        points.push(point);
      }
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: flow.color,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    );
    group.add(line);
    const particle = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 6),
      new THREE.MeshBasicMaterial({ color: flow.color }),
    );
    group.add(particle);
    const node = document.createElement("span");
    node.className = "current-name";
    node.textContent = flow.name;
    currentRoot?.append(node);
    return { ...flow, points, particle, node, phase: Math.random() };
  });
  let active = true,
    raf = 0,
    last = 0,
    width = 1,
    height = 1,
    disposed = false,
    gesture = null,
    needsRender = true;
  const onControlsChange = () => {
    needsRender = true;
  };
  controls.addEventListener("change", onControlsChange);
  const raycaster = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  const projected = new THREE.Vector3(),
    towardCamera = new THREE.Vector3();
  function fit() {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (width < 600 && camera.position.length() < 6.7) camera.position.setLength(7.4);
    render();
  }
  function updateLabels() {
    const accepted = [];
    towardCamera.copy(camera.position).normalize();
    for (const label of labels) {
      projected.copy(label.position).project(camera);
      const facing = label.position.clone().normalize().dot(towardCamera);
      const x = (projected.x * 0.5 + 0.5) * width,
        y = (-projected.y * 0.5 + 0.5) * height;
      const gap = width < 600 ? 42 : 52;
      const visible =
        facing > 0.4 &&
        projected.z < 1 &&
        x > 22 &&
        x < width - 22 &&
        y > 20 &&
        y < height - 25 &&
        !accepted.some((p) => Math.hypot(p[0] - x, p[1] - y) < gap);
      label.node.hidden = !visible;
      label.node.tabIndex = visible ? 0 : -1;
      label.dot.visible = facing > 0.1;
      label.node.classList.toggle("is-visible", visible);
      if (visible) {
        accepted.push([x, y]);
        label.node.style.left = x + "px";
        label.node.style.top = y - 15 + "px";
      }
    }
    for (const flow of currents) {
      const t = (elapsedFlow * 0.000035 + flow.phase) % 1;
      const index = t * (flow.points.length - 1),
        i = Math.floor(index),
        f = index - i;
      flow.particle.position.lerpVectors(
        flow.points[i],
        flow.points[Math.min(i + 1, flow.points.length - 1)],
        f,
      );
      const projectedFlow = flow.particle.position.clone().project(camera),
        face = flow.particle.position.clone().normalize().dot(towardCamera);
      const fx = (projectedFlow.x * 0.5 + 0.5) * width,
        fy = (-projectedFlow.y * 0.5 + 0.5) * height;
      flow.node.hidden = face < 0.25 || projectedFlow.z > 1;
      flow.node.style.left = fx + "px";
      flow.node.style.top = fy + "px";
    }
  }
  function render() {
    if (disposed || !active || document.hidden) return;
    sun.position.copy(camera.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.6);
    sun.position.y += 3;
    renderer.render(scene, camera);
    updateLabels();
  }
  let elapsedFlow = 0;
  function tick(time) {
    if (disposed || !active || document.hidden) {
      raf = 0;
      return;
    }
    // Idle globe stays static; only re-render while controls or size change.
    if (time - last > 30) {
      elapsedFlow += time - last;
      const changed = controls.update();
      if (changed || needsRender || currents.length) {
        render();
        needsRender = false;
      }
      last = time;
    }
    raf = requestAnimationFrame(tick);
  }
  function resume() {
    if (!raf && active && !document.hidden && !disposed) raf = requestAnimationFrame(tick);
  }
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(container);
  const visibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else resume();
  };
  document.addEventListener("visibilitychange", visibility);
  const pointerDown = (event) => {
    gesture = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
      multi: event.isPrimary === false,
    };
  };
  const pointerUp = (event) => {
    if (
      !gesture ||
      gesture.multi ||
      performance.now() - gesture.time > 650 ||
      Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 6
    )
      return;
    const b = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - b.left) / b.width) * 2 - 1,
      (-(event.clientY - b.top) / b.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObject(globe, false)[0];
    if (!hit) return;
    const local = group.worldToLocal(hit.point.clone()).normalize();
    const lon = (Math.atan2(-local.z, local.x) * 180) / Math.PI,
      lat = (Math.asin(local.y) * 180) / Math.PI;
    const found = features.find((f) => contains(lon, lat, f.geometry));
    if (found) onSelect(found.country);
  };
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    toast("图形环境暂时不可用，可通过世界索引继续浏览。");
  });
  fit();
  resume();
  return {
    setActive(value) {
      active = value;
      controls.enabled = value;
      if (value) {
        needsRender = true;
        fit();
        resume();
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    zoom(factor) {
      camera.position.setLength(
        Math.min(
          controls.maxDistance,
          Math.max(controls.minDistance, camera.position.length() * factor),
        ),
      );
      controls.update();
      render();
    },
    reset() {
      camera.position.copy(unit([100, 25], width < 600 ? 7.4 : 5.7));
      controls.target.set(0, 0, 0);
      controls.update();
      render();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      controls.dispose();
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointerup", pointerUp);
      labels.forEach((l) => l.node.remove());
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => m.dispose());
        }
      });
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
