# 山海之间 · 世界与中国地理志

原生 HTML5 / CSS3 / JavaScript 静态单页站点。按「星空引言 → 交互地球 → 中国确认 → 中国地形 → 省域地理」组织。无需后端、数据库、npm 安装或打包。

## 本机预览

在本目录打开终端，运行：

    node preview.cjs

然后访问 http://localhost:4173 。仅使用 Node.js 内置模块，无第三方本地依赖。安装了 Python 也可运行：

    python -m http.server 4173

不能用 file:// 双击入口代替 HTTP 服务器：浏览器会限制 ES Module 与 GeoJSON 的本地读取。

## 发布为一个公网 URL

把本目录的 index.html、src/、assets/ 原样上传至静态托管平台的根目录；不需要构建命令。

- Netlify：手动部署入口上传本目录，即可获得 HTTPS 网址。
- Cloudflare Pages：Direct Upload 上传本目录内容或 ZIP 包。
- GitHub Pages：内容放在仓库根目录，启用 Pages；也支持项目子路径部署。
- 普通 Web 服务器：按静态文件提供服务，.js 使用 JavaScript MIME 类型。

SPA 使用 hash 路由，不需要服务器 rewrite，刷新详情不会产生 404。

示例路由：

    /                     开场引言
    /#/earth              交互地球
    /#/china              中国地图
    /#/province/四川      四川详情

## 文件结构

    index.html                  页面结构、弹窗、CDN import map
    src/site.css                视觉、响应式布局、动效
    src/app.js                  路由、星空、弹窗、省域交互
    src/globe.js                Three.js、OrbitControls、地理拾取
    src/map.js                  Leaflet 地形、省界和地图交互
    src/data.js                 34 省级行政区、27 个代表性国家
    assets/china-provinces.geojson    34 省级行政区边界
    assets/china-provinces.raw.geojson 原始数据，含海域界线要素
    assets/world.geojson             世界国家边界
    assets/china-relief.webp          实际地形晕渲和海陆设色
    assets/world-relief.webp          竖屏及地图外缘的低分辨率背景
    assets/earth-surface.webp         地球地表纹理
    assets/earth-clouds.webp          云层纹理
    assets/intro-calligraphy.woff2    开场书法字体子集（约 20 KB）
    assets/south-china-sea.svg        真实边界数据生成的南海概览
    assets/places/                   34 省份的实景照片待补充占位图
    assets/countries/                代表性国家与南极洲的实景照片待补充占位图
    assets/image-sources.json        已核对的历史资源记录；当前图片统一为待补占位图
    assets/OFL-font.txt              字体许可证
    preview.cjs                      可选的无依赖预览服务器
    LICENSE                          原创代码许可证

## 交互与性能

- 开场必须主动点击或键盘激活按钮进入，不自动跳转。
- Canvas 2D 星空限制粒子数量和像素倍率；后台暂停，遵循减少动态效果偏好。
- Three.js 0.188.0 和同版本 OrbitControls 经 CDN 导入；进入地球时才加载。
- 地球无自动旋转，支持鼠标、手指、滚轮、捏合及缩放上下限。
- 由球面交点换算经纬度，再用 GeoJSON 多边形判断国家，避免以一块矩形冒充国界。
- 世界索引提供 27 国的大点击目标；仅代表性国家有交互。
- 中国独立确认弹窗；其他国家展示图像、位置、地形、气候、水文。
- Leaflet 1.9.4 按需加载；EPSG:4326 保证影像与省界在同一地理坐标系叠合。
- 34 个省级行政区均有标签、边界和详情入口，含港澳台。
- 拖拽、缩放、悬停高亮、省名提示；索引方便手机与键盘选择小区域。
- 每省 2 图、7 专题。标签支持方向键、Home、End；图片可放大。
- 原生 dialog 支持 Esc、焦点约束与遮罩关闭。
- 返回页面保留浏览状态；屏宽明显改变时地图重新适配范围。
- 销毁时释放纹理、几何体、事件与观察器；所有图片均为本地 WebP，按需加载。

## 内容与图片说明

**配图：**当前版本所有地点图片统一为“实景照片待补充”占位图，不展示卫星图或未经核对的自动抓取图。请按照 [实景照片清单.md](实景照片清单.md) 自行寻找并替换，替换时保留景点名称、来源 URL 和授权信息。

**地图：**真实地形晕渲叠加省界，不使用随机省份色块冒充海拔。它是一幅交互科普地图，不提供海拔值查询、测绘或导航。正式制图出版应使用相应合规地图数据。

**科普：**温度和降水是区域近似范围，山地、河谷和城市差异可较大，不代表某站点的 30 年气候常年值。水文、植被、地质和人文是通用概述，不是实时灾害预警或详查成果。

## 来源与署名

- Three.js：MIT，https://threejs.org/ ，版本固定于 HTML import map。
- Leaflet：BSD-2-Clause，https://leafletjs.com/ 。
- 中国边界：阿里云 DataV，https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json 。34 个有名称要素用于交互，附加海域界线用于南海概览。
- 世界边界：https://github.com/johan/world.geo.json ，Natural Earth 来源。见该仓库与 Natural Earth 数据条款。
- 地形底图：Esri World Physical Map，https://services.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer ，Esri / USGS / NOAA 等来源，页面保留署名。
- 配图：当前版本不内置景点照片，全部使用待补占位图；替换时请按实景照片清单记录来源和授权。
- 地球纹理：Three.js 示例地球地表与云层纹理，https://threejs.org/examples/textures/planets/ ，NASA 地球影像来源。
- 书法字体：Google Fonts 的 Ma Shan Zheng（马善政楷书），SIL Open Font License 1.1。仅保留引言字形子集；修改引言需重新子集化或使用完整字体。原始字体：https://github.com/google/fonts/tree/main/ofl/mashanzheng 。
- 地理概述参考通用自然地理与区域地理常识。进一步查询：中国气象局 https://www.cma.gov.cn/ 、中国国家地理 https://www.dili360.com/ 和各省官方气象、水文、自然资源资料。

第三方字体、地理数据和影像保留各自来源与使用条款，项目代码许可证不替代它们的条款。

## 验证与兼容性

Chromium 桌面及移动视口检查覆盖 320、390、768、1440、3840 像素宽度；检查完整页面流程、34 省份的 238 个专题切换、图片预览、返回导航。使用现代 Web API，面向现代 Chrome、Edge、Safari、Firefox。

未在全部品牌真机上测试 GPU 性能，因此不宣称所有设备恒定帧率。运行时需要 CDN 加载 Three.js、Leaflet；字体、影像、地球纹理、地图数据随项目保存。CDN 暂不可用时提供重试和世界索引入口。





详情页按位置、地形与地貌、气候、水文、土壤与植被、地质、人文七个维度展示；没有可靠数值的项目不填入虚构数据。

