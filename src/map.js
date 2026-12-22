/* Leaflet 1.9: EPSG:4326 keeps the geographic raster and province GeoJSON aligned. */
export async function createChinaMap({ container, onSelect, provinces }) {
  if (!window.L)
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error("Leaflet CDN 连接失败"));
      };
      document.head.append(script);
    });
  const L = window.L;
  if (!L) throw new Error("Leaflet CDN 尚未加载");
  const response = await fetch("assets/china-provinces.geojson");
  if (!response.ok) throw new Error("省级行政区 GeoJSON 无法读取");
  const data = await response.json();
  const map = L.map(container, {
    crs: L.CRS.EPSG4326,
    zoomControl: false,
    attributionControl: true,
    minZoom: 2.3,
    maxZoom: 8.5,
    zoomSnap: 0.1,
    zoomDelta: 0.6,
    maxBounds: [
      [8, 63],
      [61, 146],
    ],
    maxBoundsViscosity: 0.75,
    scrollWheelZoom: true,
    dragging: true,
    touchZoom: true,
    keyboard: true,
  });
  L.control
    .zoom({ position: "topleft", zoomInTitle: "放大地图", zoomOutTitle: "缩小地图" })
    .addTo(map);
  L.control.scale({ position: "bottomleft", imperial: false, maxWidth: 90 }).addTo(map);
  map.attributionControl.setPrefix(
    '<a href="https://leafletjs.com/" target="_blank" rel="noopener">Leaflet</a>',
  );
  // Lower-resolution worldwide relief fills the extra space on portrait screens.
  L.imageOverlay(
    "assets/world-relief.webp",
    [
      [-90, -180],
      [90, 180],
    ],
    {
      interactive: false,
      opacity: 1,
    },
  ).addTo(map);
  const image = L.imageOverlay(
    "assets/china-relief.webp",
    [
      [16, 72],
      [55, 136],
    ],
    {
      opacity: 1,
      className: "relief-overlay",
      interactive: false,
      attribution: "地形 © Esri / USGS / NOAA · 边界：DataV",
    },
  ).addTo(map);
  const baseStyle = {
    color: "#704d70",
    weight: 0.8,
    opacity: 0.62,
    fillColor: "#f4dc8e",
    fillOpacity: 0.012,
  };
  let selected = null;
  const provinceLayer = L.geoJSON(data, {
    style: baseStyle,
    onEachFeature(feature, layer) {
      const p = provinces.find((item) => item.name === feature.properties.name);
      if (!p) return;
      layer.bindTooltip(p.name, {
        sticky: true,
        direction: "top",
        className: "province-hover-tooltip",
      });
      layer.on("mouseover", () => {
        selected = layer;
        layer.setStyle({
          weight: 1.8,
          opacity: 1,
          color: "#83515a",
          fillColor: "#efb85f",
          fillOpacity: 0.28,
        });
        layer.bringToFront();
        container.style.cursor = "pointer";
      });
      layer.on("mouseout", () => {
        layer.setStyle(baseStyle);
        selected = null;
        container.style.cursor = "";
      });
      layer.on("click", () => onSelect(p));
      const path = layer.getElement();
      if (path) {
        path.setAttribute("aria-label", p.name);
        path.setAttribute("role", "button");
        path.setAttribute("tabindex", "0");
      }
    },
  }).addTo(map);
  provinceLayer.eachLayer((layer) => {
    const path = layer.getElement();
    if (path) {
      path.setAttribute("tabindex", "0");
      path.setAttribute("role", "button");
      path.setAttribute("aria-label", "探索" + layer.feature.properties.name);
      path.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          const p = provinces.find((p) => p.name === layer.feature.properties.name);
          if (p) onSelect(p);
        }
      });
    }
  });

  const displayCenters = {
    北京市: [40.5, 116.5],
    天津市: [39.0, 118.2],
    河北省: [38.8, 114.4],
    上海市: [31.25, 122.0],
    江苏省: [33.1, 119.35],
    浙江省: [29.15, 120.3],
    香港特别行政区: [21.45, 115.5],
    澳门特别行政区: [21.0, 112.2],
    海南省: [19.05, 109.8],
    台湾省: [23.65, 121.45],
    重庆市: [29.55, 107.6],
  };
  const markers = [];
  for (const feature of data.features) {
    const p = provinces.find((item) => item.name === feature.properties.name);
    if (!p) continue;
    const coordinates = feature.properties.centroid || feature.properties.center;
    const pos =
      displayCenters[p.name] ||
      (coordinates ? [coordinates[1], coordinates[0]] : L.geoJSON(feature).getBounds().getCenter());
    const label = L.marker(pos, {
      interactive: true,
      keyboard: true,
      zIndexOffset: 1000,
      title: p.name,
      alt: p.name,
      icon: L.divIcon({
        className: "province-name-marker",
        html:
          '<button type="button" class="province-label-button" aria-label="探索' +
          p.name +
          '">' +
          p.short +
          "</button>",
        iconSize: [66, 26],
        iconAnchor: [33, 13],
      }),
    })
      .addTo(map)
      .on("click", () => onSelect(p));
    markers.push(label);
  }

  // Keyboard-accessible province directory also gives small regions a large touch target.
  const directory = L.control({ position: "topright" });
  directory.onAdd = () => {
    const root = L.DomUtil.create("div", "map-directory leaflet-bar");
    const label = document.createElement("label");
    label.textContent = "省域索引";
    label.htmlFor = "province-directory";
    const select = document.createElement("select");
    select.id = "province-directory";
    select.setAttribute("aria-label", "选择 34 个省级行政区");
    select.innerHTML =
      '<option value="">选择省级行政区</option>' +
      provinces.map((p, i) => '<option value="' + i + '">' + p.name + "</option>").join("");
    root.append(label, select);
    select.onchange = () => {
      if (select.value !== "") {
        onSelect(provinces[Number(select.value)]);
        select.value = "";
      }
    };
    L.DomEvent.disableClickPropagation(root);
    L.DomEvent.disableScrollPropagation(root);
    return root;
  };
  directory.addTo(map);
  let initialized = false,
    previousWidth = 0;
  function resize() {
    map.invalidateSize({ pan: false });
    if (!initialized || Math.abs(previousWidth - container.clientWidth) > 100) {
      const mobile = container.clientWidth < 650;
      map.fitBounds(
        [
          [18, 73],
          [53.6, 135],
        ],
        { padding: mobile ? [12, 20] : [42, 30], animate: false },
      );
      initialized = true;
      previousWidth = container.clientWidth;
    }
  }
  const observer = new ResizeObserver(() => {
    if (container.clientWidth > 0 && container.closest(".screen")?.classList.contains("active"))
      resize();
  });
  observer.observe(container);
  resize();
  return {
    map,
    resize,
    dispose() {
      observer.disconnect();
      map.remove();
    },
  };
}
