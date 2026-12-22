/* 主路由、弹窗、星空与省域详情。所有页面由 hash 路由串联，可静态托管。 */
(() => {
  "use strict";
  const DATA = window.ATLAS_DATA;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x],
    );
  let current = "welcome",
    globe,
    map,
    globePromise,
    mapPromise,
    toastTimer;
  const climateStats = [
    [11, 13, 450, 650],
    [12, 14, 500, 650],
    [0, 15, 300, 800],
    [4, 14, 350, 700],
    [-5, 10, 50, 600],
    [5, 11, 450, 1100],
    [2, 7, 350, 1000],
    [-5, 5, 400, 750],
    [15, 17, 1000, 1400],
    [13, 17, 750, 1400],
    [15, 19, 1000, 2000],
    [10, 17, 700, 2200],
    [15, 22, 1000, 2200],
    [14, 20, 1300, 2000],
    [11, 15, 550, 950],
    [12, 17, 500, 1400],
    [8, 18, 800, 1600],
    [16, 19, 1200, 1800],
    [19, 24, 1300, 2500],
    [16, 23, 1000, 2000],
    [22, 27, 900, 2400],
    [14, 19, 1000, 1400],
    [-3, 18, 250, 1600],
    [10, 20, 800, 1600],
    [-4, 25, 600, 2200],
    [-10, 17, 50, 2000],
    [7, 16, 300, 1300],
    [-5, 15, 40, 800],
    [-8, 8, 20, 700],
    [5, 10, 150, 650],
    [-5, 15, 20, 700],
    [8, 26, 1000, 4500],
    [22, 24, 2000, 2600],
    [22, 24, 1700, 2300],
  ];
  const dialects = [
    "北京官话为主，传统京味口语与戏曲、胡同生活相联系。",
    "天津话属冀鲁官话系统；口音与周边北京话有明显差异。",
    "冀鲁官话分布广，北部有北京官话，西部部分地区有晋语。",
    "晋语分布广，南部部分地区使用中原官话，各片方言差异明显。",
    "汉语方言包括晋语、东北官话等；蒙古语在蒙古族聚居地区使用。",
    "东北官话、胶辽官话均有分布，沿海与内陆口音有差别。",
    "东北官话广泛使用；朝鲜族聚居地区也使用朝鲜语。",
    "东北官话为主；赫哲、鄂伦春、鄂温克等民族保留各自语言文化。",
    "上海话属吴语太湖片，现代都市中普通话与多语交流广泛。",
    "北部多中原官话及江淮官话，南部广泛使用吴语。",
    "吴语占主体，南部与局部地区还分布闽语、徽语、客家话等。",
    "江淮官话、中原官话、赣语、吴语和徽语等多种方言交汇。",
    "闽东、闽南、闽北等闽语以及客家话等并存，方言内部差异较大。",
    "赣语为主要方言之一，南部广布客家话，北部和东北部也有其他方言。",
    "冀鲁官话、中原官话、胶辽官话分布于不同区域。",
    "中原官话广泛使用，豫北局部使用晋语。",
    "西南官话、江淮官话、赣语等并存，东部与西部差异明显。",
    "湘语分布突出，另有西南官话、赣语、客家话与多种民族语言。",
    "粤语、客家话和闽语中的潮州话等分布广，三者不能相互简单等同。",
    "壮语、粤语、桂柳官话、平话、客家话及多种民族语言并存。",
    "海南闽语、黎语等使用广，另有临高话及其他语言。",
    "西南官话为主，重庆城口等地口音与周边区域有差异。",
    "西南官话广布，藏语、彝语、羌语等在民族聚居区使用。",
    "西南官话与苗语、侗语、布依语等民族语言并存。",
    "西南官话与彝语、白语、傣语、哈尼语、纳西语等多语言共存。",
    "藏语为主要民族语言，内部包括卫藏、康、安多等方言。",
    "关中多中原官话，陕北多晋语，陕南包括西南官话等。",
    "兰银官话、中原官话与藏语、东乡语等并存。",
    "中原官话、兰银官话与藏语、土族语、蒙古语等交织。",
    "北部多兰银官话，南部多中原官话。",
    "维吾尔语、哈萨克语、汉语等多种语言共存。",
    "台湾闽南语、客家话、普通话以及原住民族语言并存。",
    "粤语广泛使用，英语、普通话及多元社群语言常见。",
    "粤语为主要日常语言，另有普通话、葡语及多元社群语言。",
  ];
  const transportNotes = [
    "全国铁路、航空的重要枢纽；首都职能、京津冀协同发展与周边山口通道共同影响区位。",
    "港口、铁路与海河河口联动，是京津冀通向渤海的重要门户。",
    "环绕京津，多条南北干线与渤海港口联系内陆；山前与平原利于聚落和交通展开。",
    "汾河谷地串联主要城市；资源型产业与晋陕、京津冀之间的交通往来密切。",
    "横跨北方农牧交错地带，草原铁路、公路和沿边口岸连接华北、东北与蒙古高原。",
    "沈阳是东北交通枢纽，大连、营口等港口将东北腹地连接海洋。",
    "长春、吉林等城市沿东北铁路与高速通道分布，边境口岸连接东北亚。",
    "哈尔滨连通东北南北干线，东部与北部口岸承担边境贸易。",
    "国际港口与航空枢纽，依托长江口联系长江经济带和长三角城市群。",
    "沿江、沿海和大运河形成复合运输网络，位于长三角核心联系区。",
    "杭州湾、宁波舟山港与沿海铁路联系长三角腹地和东海航线。",
    "长江、淮河通道横贯，合肥等枢纽连接长三角与中部地区。",
    "沿海港湾面向台湾海峡，山区通道连接内陆河谷和港口城市。",
    "南昌串联南北铁路，赣江与鄱阳湖水路连通长江干流。",
    "半岛港口联通黄渤海，铁路与平原陆路连接华北和华东。",
    "郑州位于重要南北、东西铁路干线交会处，内陆综合交通枢纽优势突出。",
    "武汉处在长江、汉江交汇处，水运与全国铁路、公路和航空相接。",
    "长沙及湘江谷地串联南北通道，连接长江中游与华南。",
    "珠江三角洲港口、航空和城市交通密集，联系粤港澳大湾区及国际海运。",
    "南宁与北部湾港口联动，西南陆路通向海湾，面向东盟的区位明显。",
    "岛屿区位使港口和航空格外重要；海口、洋浦等与琼州海峡交通相连。",
    "长江上游水运、铁路与公路枢纽，联系成渝地区双城经济圈及中西部。",
    "成都平原集聚城市和交通，山区铁路、公路通过隧道与桥梁跨越高差。",
    "地处西南内陆，多山促使桥梁、隧道和高原交通通道密集建设。",
    "昆明为区域交通枢纽，面向南亚、东南亚的铁路与公路跨境联系显著。",
    "交通沿河谷、高原通道与山口布设，拉萨等中心与外部经铁路、公路及航空连接。",
    "西安是关中交通核心，秦岭隧道与陕北走廊联通南北地区。",
    "兰州与河西走廊串联东西交通，是连接中原与新疆的重要通道。",
    "西宁与河湟谷地集聚交通，青藏铁路和公路连接高原内部。",
    "银川与黄河灌区串联区域城镇，铁路、公路连接陕甘蒙等邻区。",
    "乌鲁木齐与绿洲城镇沿盆地边缘串联，口岸铁路、公路连接中亚。",
    "西部平原城市和交通较集中，东部山地使沿海及穿山通道更为重要。",
    "国际航空、航运与城市轨道密集，连接粤港澳大湾区与全球贸易网络。",
    "依托珠江口区位和跨境陆海联系，连接珠海、香港及大湾区其他城市。",
  ];
  const hydrology = {
    japan: "山地河流多短急、落差大；降雨丰沛，山区局部有融雪洪水。",
    india: "恒河及布拉马普特拉河径流季节差异大，季风雨与喜马拉雅冰雪共同补给。",
    thailand: "湄南河是中部平原主要水系，流量随雨季明显增加。",
    indonesia: "山地短河多，热带降水补给充足，火山岛河流坡陡流急。",
    russia: "鄂毕河、叶尼塞河、勒拿河多向北流；封冻期长，春汛与凌汛显著。",
    france: "塞纳河、卢瓦尔河与罗讷河连接内陆；阿尔卑斯山河流冰雪补给明显。",
    uk: "泰晤士河等河流水流相对平缓，降水均匀，多数河段常年不冻。",
    germany: "莱茵河、多瑙河和易北河连接欧洲水运网络，雨雪补给兼具。",
    italy: "波河集水区连接阿尔卑斯山与亚得里亚海，半岛河流季节变化明显。",
    spain: "埃布罗河、塔霍河等径流季节差异显著，干旱期水资源调配重要。",
    egypt: "尼罗河贯穿沙漠，在河谷及三角洲形成绿洲农业带，水量受上游工程调控。",
    southafrica: "奥兰治河等河流多穿越高原，水资源分布不均，干旱区径流稀少。",
    morocco: "河流多起源于阿特拉斯山；山地降雨融雪补给，下游季节变化明显。",
    usa: "密西西比—密苏里河形成巨大流域，五大湖是重要淡水资源。",
    canada: "湖泊密集；圣劳伦斯河、麦肯齐河流域广阔，北部封冻期长。",
    mexico: "大部分河流受雨季支配；干旱北部地表径流有限，地下水利用重要。",
    brazil: "亚马孙河流域广阔、径流量巨大，热带雨林与水循环密切相连。",
    argentina: "巴拉那河和拉普拉塔河水系支撑航运，西部山区冰雪补水重要。",
    peru: "东部河流汇入亚马孙；西侧河流短急，冰雪及山地降水为重要补给。",
    australia: "墨累—达令河是重要流域，内陆临时河与盐湖多，水量年际变化大。",
    newzealand: "山地河流短急，降雨和冰雪补给丰富，湖泊与水能资源突出。",
    southkorea: "汉江、洛东江等汛期受季风和台风影响，山区河流水量季节变化明显。",
    turkey: "幼发拉底河、底格里斯河源区位于东部高地，降雪和春季融水重要。",
    saudi: "常年地表河流稀少，干涸河道在暴雨时形成径流，地下水与海水淡化重要。",
    kazakhstan: "额尔齐斯河、锡尔河等跨境水系和内陆湖泊是重要水资源，部分流域较干旱。",
    mongolia: "北部河流注入贝加尔湖水系，南部内流湖盆多，冬季河流封冻。",
  };
  const countryPeople = {
    japan: "日语与假名书写并行；能剧、歌舞伎和神社祭礼延续地方传统。",
    india: "印地语、英语及多种邦级语言并用；排灯节、洒红节、香料烹饪和宝莱坞影响广泛。",
    thailand: "泰语为通用语；佛教寺院、泼水节和水灯节与河流生活相连。",
    indonesia: "印尼语连接数百种地方语言；蜡染、甘美兰音乐与群岛多元宗教传统并存。",
    russia: "俄语与众多民族语言并存；文学、古典音乐、东正教节庆和铁路城市文化影响深远。",
    france: "法语为通用语，布列塔尼语等保有地方传承；文学、博物馆和地区餐饮文化鲜明。",
    uk: "英语通行，威尔士语等仍在使用；剧院、苏格兰风笛与地方音乐传统各具特色。",
    germany: "德语为通用语；地区口音、圣诞市场、合唱和啤酒节传统鲜明。",
    italy: "意大利语和众多地区方言并存；古罗马遗产、文艺复兴艺术、歌剧和地方饮食影响深远。",
    spain: "西班牙语与加泰罗尼亚语、巴斯克语等共同使用；安达卢西亚弗拉明戈特色鲜明。",
    egypt: "阿拉伯语为通用语，科普特社群保有独特传统；伊斯兰节庆和尼罗河生活相连。",
    southafrica: "有 12 种官方语言，包括祖鲁语、科萨语、南非语与英语；多社群音乐传统并存。",
    morocco: "阿拉伯语、阿马齐格语为官方语言；柏柏尔编织、麦地那市集和地方饮食文化鲜明。",
    usa: "英语广泛使用，西班牙语及原住民族语言也重要；原住民、黑人与移民社群共同塑造多元文化。",
    canada: "英语和法语并为官方语言，魁北克文化与第一民族、因纽特及移民传统并存。",
    mexico: "西班牙语和原住民族语言并存；亡灵节、玛雅遗产、壁画艺术和玉米饮食传统鲜明。",
    brazil: "葡萄牙语为通用语；非洲裔与原住民传统影响桑巴、狂欢节和地区饮食。",
    argentina: "西班牙语与意大利移民历史深厚；探戈源于河口城市生活，草原牧场传统鲜明。",
    peru: "西班牙语、克丘亚语和艾马拉语均有重要地位；安第斯织布、印加遗产和山地节庆相连。",
    australia: "英语为通用语，原住民语言与托雷斯海峡岛民文化持续传承。",
    newzealand: "英语和毛利语为官方语言；毛利会堂、雕刻与哈卡舞展示原住民传统。",
    southkorea: "韩语为通用语；韩屋、传统音乐和农历新年、秋夕家庭节日保存地方文化。",
    turkey: "土耳其语为通用语，库尔德语等亦在使用；咖啡、地毯和跨欧亚城市文化多样。",
    saudi: "阿拉伯语和伊斯兰传统影响节庆；朝觐汇聚各地信众，海岸与内陆传统各异。",
    kazakhstan: "哈萨克语为国家语言，俄语广泛使用；毡房、冬不拉和游牧传统仍在乡村传承。",
    mongolia: "蒙古语为通用语；那达慕、摔跤、赛马、长调和马头琴文化与草原生活相连。",
  };
  const soilNotes = [
    "平原以潮土、褐土和城市建设用地为主，山地土壤受坡度与水土保持影响。",
    "滨海平原常见潮土和盐渍化土，低洼地排水与地下水位影响明显。",
    "平原以褐土、潮土为主，坝上和山地土层较薄，风蚀与水蚀差异明显。",
    "黄土覆盖区土层深厚但易侵蚀，山地褐土和棕壤随海拔变化。",
    "草原土、栗钙土和荒漠土沿水分梯度分布，河套灌区有灌淤土。",
    "平原以黑土和棕壤为主，辽东山地森林土较多。",
    "黑土区耕地肥力较高，长白山地有暗棕壤和火山土。",
    "黑土、白浆土和森林土并存，寒冷冻融影响成土过程。",
    "三角洲冲积土和水稻土广布，滨海软土工程敏感。",
    "黄淮平原潮土、水稻土与湖沼土并存，盐碱化受排水影响。",
    "红壤、黄壤和水稻土较常见，山地土层受坡度侵蚀影响。",
    "黄棕壤、红壤及水稻土随南北水热条件变化。",
    "红壤、黄壤和山地森林土并存，沿海土壤受盐雾影响。",
    "红壤、黄壤和水稻土广布，丘陵坡地水土保持重要。",
    "褐土、棕壤与滨海盐土并存，黄河三角洲土壤演化快。",
    "黄土、褐土和潮土并存，坡耕地侵蚀治理重要。",
    "水稻土、红壤和山地黄壤随江汉平原与鄂西山地变化。",
    "红壤、黄壤和水稻土为主，洞庭湖湿地土受水位变化影响。",
    "红壤、赤红壤和水稻土较多，丘陵坡地需防侵蚀。",
    "红壤、黄壤及喀斯特薄层土并存，石漠化区土层恢复慢。",
    "热带砖红壤、红壤和水稻土分布，海岸沙土与盐土局部出现。",
    "紫色土是盆地丘陵特色土壤，山地还有黄壤和森林土。",
    "黄壤、红壤和喀斯特石灰土并存，土层空间差异大。",
    "红壤、黄壤、紫色土和高山土壤沿海拔变化。",
    "高寒草甸土、寒漠土和河谷冲积土成土缓慢。",
    "黄土、褐土和秦巴山地森林土并存，沟壑区侵蚀明显。",
    "荒漠土、灰漠土与绿洲灌淤土并存，灌溉盐碱化需控制。",
    "高寒草甸土、盐土和湖滨沉积土并存，植被恢复较慢。",
    "灰钙土、荒漠土与灌淤土并存，灌区排盐十分关键。",
    "荒漠土、灰棕漠土和绿洲灌淤土并存，土壤水分是限制因素。",
    "红壤、黄壤和高山土壤沿海拔递变，农地多为水稻土。",
    "山地森林土、冲积土和城市填土并存，坡地排水影响明显。",
    "花岗岩风化土与填海沉积土并存，城市地基差异较大。",
  ];
  const requestJSON = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("资源加载失败：" + response.status);
    return response.json();
  };
  function toast(message) {
    const node = $("#toast");
    node.textContent = message;
    node.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("is-visible"), 4200);
  }
  function route(path) {
    const hash = path === "welcome" ? "" : "#/" + path;
    if (location.hash === hash) syncRoute();
    else location.hash = hash;
  }
  async function syncRoute() {
    let path = decodeURIComponent(location.hash.replace(/^#\/?/, "")) || "welcome";
    const province = path.startsWith("province/")
      ? DATA.provinces.find((p) => p.short === path.split("/")[1])
      : null;
    const next = province
      ? "province"
      : ["earth", "china", "welcome"].includes(path)
        ? path
        : "welcome";
    if (next === "province") renderProvince(province);
    $$("dialog[open]").forEach((d) => d.close());
    $$(".screen").forEach((screen) => {
      const active = screen.id === next;
      screen.classList.toggle("active", active);
      screen.inert = !active;
      screen.setAttribute("aria-hidden", String(!active));
    });
    current = next;
    document.body.dataset.page = next;
    if (globe) globe.setActive(next === "earth");
    if (next === "earth") {
      if (!globePromise)
        globePromise = import("./globe.js")
          .then(async (module) => {
            globe = await module.createGlobe({
              canvas: $("#globe"),
              container: $("#earth-stage"),
              data: DATA.countries,
              onSelect: openCountry,
              toast,
            });
            $("#earth-loading").classList.add("is-hidden");
            globe.setActive(current === "earth");
            return globe;
          })
          .catch((error) => {
            console.error(error);
            $("#earth-loading").innerHTML =
              '<button class="text-button" id="retry-earth">地球加载失败，点击重试</button>';
            $("#retry-earth").onclick = () => {
              globePromise = null;
              syncRoute();
            };
            toast("三维资源暂时不可用，仍可通过「世界索引」浏览各国。");
          });
    }
    if (next === "china") {
      if (!mapPromise)
        mapPromise = import("./map.js")
          .then((module) =>
            module.createChinaMap({
              container: $("#china-map"),
              onSelect: (p) => route("province/" + p.short),
              provinces: DATA.provinces,
            }),
          )
          .then((result) => {
            map = result;
            $("#map-load").classList.add("is-hidden");
            setTimeout(() => map.resize(), 100);
            return map;
          })
          .catch((error) => {
            console.error(error);
            $("#map-load").innerHTML =
              '<button class="text-button" id="retry-map">地图加载失败，点击重试</button>';
            $("#retry-map").onclick = () => {
              mapPromise = null;
              syncRoute();
            };
          });
      else if (map) setTimeout(() => map.resize(), 100);
    }
    if (next === "province") $("#province").scrollTop = 0;
    const titles = {
      welcome: "山海之间 · 世界与中国地理志",
      earth: "蓝色星球 · 山海之间",
      china: "九州山河 · 山海之间",
      province: (province?.name || "省域") + " · 山海之间",
    };
    document.title = titles[next];
  }

  function openCountry(country) {
    if (country.id === "china") return $("#china-dialog").showModal();
    if (country.id === "antarctica") return openAntarctica();
    $("#country-title").textContent = country.name;
    const labels = {
      position: "地理位置",
      terrain: "地形与地貌",
      climate: "气候特征",
      water: "河流水文",
      culture: "人文与生活",
    };
    const facts = {
      ...country.facts,
      water: hydrology[country.id] || "河流径流受降水、地形与人类用水共同影响。",
      culture: countryPeople[country.id] || "当地语言与文化传统多样。",
    };
    $("#country-facts").innerHTML = Object.entries(facts)
      .map(
        ([key, value]) =>
          '<div class="country-fact"><span>' +
          labels[key] +
          "</span><p>" +
          escape(value) +
          "</p></div>",
      )
      .join("");
    $("#country-photo").innerHTML = [0, 1, 2]
      .map(
        (i) =>
          '<div class="country-photo-item"><img src="assets/countries/' +
          country.id +
          "-" +
          i +
          '.webp" alt="' +
          escape(country.name) +
          " · " +
          escape(DATA.landmarks?.[country.id]?.[i] || "景点照片待补") +
          " " +
          (i + 1) +
          '" loading="lazy" onerror="this.onerror=null;this.src=&quot;assets/photo-pending.webp&quot;" decoding="async"><span class="photo-source-label">实景照片待补</span></div>',
      )
      .join("");
    $("#country-dialog").showModal();
  }

  function openAntarctica() {
    const polar = DATA.antarctica;
    $("#polar-photos").innerHTML = polar.photos
      .map(
        (name, i) =>
          '<figure><img src="assets/countries/antarctica-' +
          i +
          '.webp" alt="' +
          escape(name) +
          '实景照片" loading="lazy"><figcaption>' +
          escape(name) +
          "</figcaption></figure>",
      )
      .join("");
    $("#polar-facts").innerHTML = polar.facts
      .map(
        ([label, text]) =>
          "<article><strong>" + escape(label) + "</strong><p>" + escape(text) + "</p></article>",
      )
      .join("");
    $("#polar-dialog").showModal();
  }

  function contentFor(p, index) {
    const stats = climateStats[index];
    const north = index < 8 || [14, 15, 25, 26, 27, 28, 29, 30].includes(index);
    const annual =
      "各地年均温约 " +
      stats[0] +
      "～" +
      stats[1] +
      "℃，年降水量约 " +
      stats[2] +
      "～" +
      stats[3] +
      " mm。";
    return {
      position: [
        [
          "经纬与热量带",
          "图示行政中心坐标：" + p.coord.replace(",", "°E / ") + "°N。主要处于" + p.zone + "。",
        ],
        ["海陆位置", p.region],
        ["相对位置", p.region + "；相邻山地、平原或河流关系见地图与地形描述。"],
        ["交通与聚落", p.city + "为行政中心。" + transportNotes[index]],
      ],
      landform: [
        ["地形与地势", p.terrain],
        ...( /海|岛|湾|沿岸|滨海/.test(p.region + p.terrain)
          ? [["海岸与岛屿", "沿海地貌受海浪、潮汐、河口沉积和风暴过程影响；请结合地图辨认湾、岛、半岛或三角洲。"]]
          : []),
      ],
      climate: [
        ["气候类型与季节", p.climate],
        ["温度和雨量概况", annual],
        ...( /台风|雾|寒潮|季风/.test(p.climate)
          ? [["风与特殊天气", p.climate]]
          : []),
      ],
      hydrology: [["水系、补给与汛期", p.water]],
      ecology: [["植被类型", p.green], ["土壤概况", soilNotes[index]]],
      geology: [["岩石、构造与灾害", p.rock]],
      culture: [
        ["方言与语言", dialects[index]],
        ["地域文化", (DATA.people?.[index] || "") + " " + p.culture],
        ["城市与交通", transportNotes[index]],
      ],
    };
  }

  function renderProvince(p) {
    const index = DATA.provinces.indexOf(p);
    const content = contentFor(p, index);
    const places = p.places.slice(0, 2);
    const existing = $("#detail-layout").dataset.province;
    if (existing === p.short) return;
    $("#detail-layout").dataset.province = p.short;
    $("#detail-layout").innerHTML =
      '<article class="province-editorial"><span class="province-kicker">CHINA · ' +
      String(index + 1).padStart(2, "0") +
      ' / 34</span><h1 class="province-heading">' +
      escape(p.short) +
      '</h1><p class="province-heading-sub">' +
      escape(p.name) +
      " · " +
      escape(p.zone) +
      '</p><p class="province-summary">' +
      escape(p.terrain) +
      '</p><div class="province-landscape-grid">' +
      places
        .map(
          (place, i) =>
            '<button class="landscape-card" type="button" data-photo="' +
            i +
            '" aria-label="放大查看' +
            escape(place.name) +
            '风景照片"><span class="landscape-photo-wrap"><img class="landscape-photo" src="assets/places/' +
            index +
            "-" +
            i +
            '.webp" loading="lazy" onerror="this.onerror=null;this.src=&quot;assets/photo-pending.webp&quot;" decoding="async" alt="' +
            escape(place.name) +
            '景点实景"><span class="photo-source-label">实景照片待补</span></span><span class="landscape-meta"><strong>' +
            escape(place.name) +
            "</strong><small>" +
            escape(place.description) +
            "</small></span></button>",
        )
        .join("") +
      '</div><p class="gallery-note">点击图片放大 · 实景照片待补充，按清单替换</p><div class="mini-tags"><span>' +
      escape(p.city) +
      "</span><span>" +
      escape(p.coord.replace(",", "°E · ")) +
      "°N</span><span>" +
      escape(p.zone) +
      '</span></div></article><section class="info-panel" aria-label="省份地理信息"><header class="info-panel-top"><span class="info-region-label">REGIONAL GEOGRAPHY / FIELD NOTES</span><h2 class="info-panel-title">读懂一方水土</h2><p class="info-panel-deck">七个维度，认识' +
      escape(p.short) +
      '的自然与人文。</p></header><div class="info-tabs" role="tablist" aria-label="地理专题">' +
      DATA.categories
        .map(
          (c, i) =>
            '<button class="info-tab" id="tab-' +
            c.id +
            '" role="tab" aria-controls="info-content" aria-selected="' +
            (i === 0) +
            '" tabindex="' +
            (i === 0 ? 0 : -1) +
            '" data-category="' +
            c.id +
            '">' +
            c.name +
            "</button>",
        )
        .join("") +
      '</div><div id="info-content" class="info-content" role="tabpanel" aria-labelledby="tab-position" tabindex="0"></div></section>';
    function showCategory(id, focus = false) {
      $$(".info-tab").forEach((t) => {
        const selected = t.dataset.category === id;
        t.setAttribute("aria-selected", selected);
        t.tabIndex = selected ? 0 : -1;
        if (selected && focus) t.focus();
      });
      const panel = $("#info-content");
      panel.setAttribute("aria-labelledby", "tab-" + id);
      panel.innerHTML =
        "<ol>" +
        content[id]
          .map(
            ([label, text]) =>
              "<li><strong>" + escape(label) + "：</strong>" + escape(text) + "</li>",
          )
          .join("") +
        "</ol>";
    }
    showCategory("position");
    $$(".info-tab").forEach((tab, i) => {
      tab.onclick = () => showCategory(tab.dataset.category);
      tab.onkeydown = (event) => {
        let next = i;
        if (event.key === "ArrowRight") next = (i + 1) % 7;
        else if (event.key === "ArrowLeft") next = (i + 6) % 7;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = 6;
        else return;
        event.preventDefault();
        showCategory(DATA.categories[next].id, true);
      };
    });
    $$("[data-photo]").forEach(
      (button) =>
        (button.onclick = () => {
          const i = Number(button.dataset.photo),
            place = places[i];
          $("#lightbox-image").src = "assets/places/" + index + "-" + i + ".webp";
          $("#lightbox-image").alt = place.name + "实景照片";
          $("#lightbox-caption").textContent = place.name + " · " + place.description;
          $("#lightbox-dialog").showModal();
        }),
    );
  }

  // 保留原生 dialog 的 Escape、焦点约束与键盘操作；点击遮罩可退出。
  $$("dialog").forEach((dialog) => {
    $$("[data-close]", dialog).forEach((button) => (button.onclick = () => dialog.close()));
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (
        event.clientX < b.left ||
        event.clientX > b.right ||
        event.clientY < b.top ||
        event.clientY > b.bottom
      )
        dialog.close();
    });
  });
  $("#welcome").addEventListener("click", () => route("earth"));
  $("#find-china").onclick = () => openCountry(DATA.countries[0]);
  $("#start-china").onclick = () => route("china");
  $("#stay-world").onclick = () => $("#china-dialog").close();
  $("#back-earth").onclick = () => route("earth");
  $("#back-map").onclick = () => route("china");
  $("#country-index").onclick = () => $("#index-dialog").showModal();
  $("#country-index-grid").innerHTML = [
    ...DATA.countries,
    { id: "antarctica", name: "南极洲", tag: "南极 · 科考大陆" },
  ]
    .map(
      (c) =>
        '<button type="button" data-country="' +
        c.id +
        '"><span>' +
        escape(c.name) +
        "</span><small>" +
        escape(c.tag) +
        "</small></button>",
    )
    .join("");
  $$("[data-country]").forEach(
    (button) =>
      (button.onclick = () => {
        $("#index-dialog").close();
        const country =
          DATA.countries.find((c) => c.id === button.dataset.country) ||
          (button.dataset.country === "antarctica"
            ? { id: "antarctica", name: "南极洲", facts: {} }
            : null);
        if (country) openCountry(country);
      }),
  );
  $("#zoom-in").onclick = () => globe?.zoom(0.83);
  $("#zoom-out").onclick = () => globe?.zoom(1.2);
  $("#reset-globe").onclick = () => globe?.reset();
  window.addEventListener("hashchange", syncRoute);
  window.addEventListener(
    "pagehide",
    () => {
      globe?.dispose();
      map?.dispose();
    },
    { once: true },
  );

  import("./stars.js").then(({ createStarfield }) => createStarfield($(".starfield")));
  syncRoute();
})();

