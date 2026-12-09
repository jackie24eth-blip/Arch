// Bilingual UI dictionary (Chinese & English)
window.SKYPORT_I18N = {
  zh: {
    pageTitle: 'SKYPORT 2049 · 360° 全景交互探索',
    brandSub: '黄昏云港 · 全景交互空间',
    compassTitle: '点击或拖动画面改变朝向',
    scanTitle: '发射全景空间扫描波 (快捷键 Space)',
    scanBtn: '空间扫描',
    progressTitle: '已发现的地标数量',
    progressLabel: '探索进度',
    langTitle: '切换中英文 / Switch Language',
    audioTitle: '切换环境音效',
    cinemaTitle: '纯净沉浸模式 (快捷键 H)',
    exitCinema: '退出沉浸模式 (H)',
    prevLandmark: '← 上一个',
    nextLandmark: '下一个地标 →',
    deletePin: '删除此自定义标记',
    directoryTitle: '地标索引',
    minimapTitle: '全景雷达图',
    minimapHint: '点击跳转视角',
    modeNormal: '360° 环视',
    modeNormalTitle: '标准 360° 第一人称视角',
    modePlanet: '小行星',
    modePlanetTitle: '小行星球面投影视角',
    autoRotate: '自动巡航',
    autoRotateTitle: '开启/暂停自动巡航 (快捷键 R)',
    guidedTour: '导览漫游',
    tourTitle: '开启地标自动导览',
    hotspots: '地标',
    hotspotsTitle: '显示/隐藏地标锚点',
    addPin: '+ 标记',
    addPinTitle: '在全景中放置自定义标记',
    loadHd: '高清原图',
    loadHdTitle: '导入本地 4K/8K 原图无损渲染（也可直接拖入画面）',
    dropTitle: '松开以加载无损高清 360° 全景原图',
    dropSub: '支持 4K / 8K / 16K 全景 JPG、PNG、WebP，全程本地加载零压缩',
    toastHdLoaded: (w, h) => `✨ 已加载高清原图：${w}×${h}`,
    toastHdInvalid: '请拖入或选择图片文件（JPG / PNG / WebP）',
    filterGroupTitle: '切换视觉滤镜',
    filterDusk: '黄昏原色',
    filterCyber: '赛博霓虹',
    filterThermal: '热感扫描',
    filterBlueprint: '建筑蓝图',
    zoomInTitle: '拉近视野 (+)',
    zoomOutTitle: '拉远视野 (-)',
    resetTitle: '重置视角',
    fullscreenTitle: '全屏探索',
    pinBannerText: '标记模式已开启：点击画面中任意位置放置你的专属标记',
    exitPinMode: '退出标记',
    pinModalTitle: '添加全景自定义标记',
    pinTitleLabel: '标题',
    pinTitlePlaceholder: '例如：落日航道 / 绝佳机位',
    pinDescLabel: '备注内容',
    pinDescPlaceholder: '记录你在这里发现的细节...',
    cancel: '取消',
    savePin: '保存标记',
    hintDrag: '🖱️ 拖拽 360° 环视',
    hintZoom: '🔍 滚轮缩放',
    hintKeys: '⌨️ WASD / 方向键漫游',
    hintClick: '✨ 点击光点探索地标',
    customCategory: '自定义标记',
    customDefaultDesc: '你在全景中留下的专属探索标记。',
    noDesc: '暂无备注描述。',
    metricAzimuth: '方位角',
    metricElevation: '仰俯角',
    coordsFmt: (deg, card, pitch) => `方位 ${deg}° ${card} · 仰角 ${pitch >= 0 ? '+' : ''}${pitch}°`,
    toastAllFound: (total) => `🎉 恭喜！你已探索完 SKYPORT 2049 全部 ${total} 处地标`,
    toastFound: (title, found, total) => `已发现新地标：${title} (${found}/${total})`,
    toastTourStart: '已启动自动地标导览 · 随时拖动画面可手动接管',
    toastTourStop: '已停止自动导览',
    toastPinSaved: (title) => `已保存自定义标记：${title}`,
    toastPinDeleted: '已删除自定义标记',
    toastPlanet: '已切换至小行星球面投影视角',
    toastAutoOn: '自动巡航已开启',
    toastAutoOff: '自动巡航已暂停',
    toastScan: '正在发射 360° 空间雷达扫描波...',
    toastAudioOn: '环境音景已开启',
    toastAudioOff: '环境音景已静音',
    toastLangSwitched: '已切换为中文界面'
  },
  en: {
    pageTitle: 'SKYPORT 2049 · 360° Interactive Explorer',
    brandSub: 'Twilight 360° Skyport',
    compassTitle: 'Drag the viewport to change heading',
    scanTitle: 'Emit 360° spatial radar scan wave (Space)',
    scanBtn: 'Scan',
    progressTitle: 'Discovered landmarks count',
    progressLabel: 'Found',
    langTitle: 'Switch Language / 切换中英文',
    audioTitle: 'Toggle ambient soundscape',
    cinemaTitle: 'Immersive Cinema Mode (H)',
    exitCinema: 'Exit Cinema Mode (H)',
    prevLandmark: '← Previous',
    nextLandmark: 'Next Landmark →',
    deletePin: 'Delete Custom Pin',
    directoryTitle: 'Landmarks',
    minimapTitle: '360° Radar',
    minimapHint: 'Click to jump',
    modeNormal: '360° View',
    modeNormalTitle: 'Standard 360° first-person perspective',
    modePlanet: 'Planet',
    modePlanetTitle: 'Stereographic Little Planet projection',
    autoRotate: 'Orbit',
    autoRotateTitle: 'Toggle auto-orbit rotation (R)',
    guidedTour: 'Tour',
    tourTitle: 'Start automated landmark tour',
    hotspots: 'Pins',
    hotspotsTitle: 'Show or hide 3D landmark pins',
    addPin: '+ Pin',
    addPinTitle: 'Place your own custom pin anywhere in 360°',
    loadHd: 'Load HD',
    loadHdTitle: 'Load local uncompressed 4K/8K panorama (or drag & drop)',
    dropTitle: 'Drop to Load Uncompressed HD 360° Panorama',
    dropSub: 'Supports 4K / 8K / 16K JPG, PNG, WebP locally with zero compression',
    toastHdLoaded: (w, h) => `✨ Loaded HD Panorama: ${w}×${h}`,
    toastHdInvalid: 'Please choose an image file (JPG / PNG / WebP)',
    filterGroupTitle: 'Switch real-time shader filters',
    filterDusk: 'Dusk',
    filterCyber: 'Cyber',
    filterThermal: 'Thermal',
    filterBlueprint: 'Blueprint',
    zoomInTitle: 'Zoom In (+)',
    zoomOutTitle: 'Zoom Out (-)',
    resetTitle: 'Reset View',
    fullscreenTitle: 'Fullscreen',
    pinBannerText: 'Pin Mode Active: Click anywhere in the 360° scene to drop your custom note',
    exitPinMode: 'Exit Pin Mode',
    pinModalTitle: 'Add Custom 360° Pin',
    pinTitleLabel: 'Title',
    pinTitlePlaceholder: 'e.g., Sunset Corridor / Best Vantage',
    pinDescLabel: 'Notes',
    pinDescPlaceholder: 'Write down what you spotted here...',
    cancel: 'Cancel',
    savePin: 'Save Pin',
    hintDrag: '🖱️ Drag to Look 360°',
    hintZoom: '🔍 Scroll to Zoom',
    hintKeys: '⌨️ WASD / Arrows to Roam',
    hintClick: '✨ Click Orbs to Explore',
    customCategory: 'Custom Pin',
    customDefaultDesc: 'A custom waypoint you placed in the 360° panorama.',
    noDesc: 'No description provided.',
    metricAzimuth: 'Azimuth',
    metricElevation: 'Elevation',
    coordsFmt: (deg, card, pitch) => `Azimuth ${deg}° ${card} · Pitch ${pitch >= 0 ? '+' : ''}${pitch}°`,
    toastAllFound: (total) => `🎉 Complete! You explored all ${total} SKYPORT 2049 landmarks`,
    toastFound: (title, found, total) => `Discovered: ${title} (${found}/${total})`,
    toastTourStart: 'Guided Tour started · Drag anytime to take control',
    toastTourStop: 'Guided Tour paused',
    toastPinSaved: (title) => `Saved custom pin: ${title}`,
    toastPinDeleted: 'Custom pin deleted',
    toastPlanet: 'Switched to Little Planet stereographic view',
    toastAutoOn: 'Auto-Orbit enabled',
    toastAutoOff: 'Auto-Orbit paused',
    toastScan: 'Emitting 360° spatial radar scan wave...',
    toastAudioOn: 'Ambient soundscape enabled',
    toastAudioOff: 'Ambient soundscape muted',
    toastLangSwitched: 'Switched to English'
  }
};

// Curated 360° landmarks aligned to equirectangular (u, v) coordinates
// u in [0, 1] left-to-right, v in [0, 1] top-to-bottom
window.SKYPORT_LANDMARKS = [
  {
    id: 'tower-core',
    code: '01',
    subtitle: 'VERTIPORT CORE · SECTOR 07',
    u: 0.678,
    v: 0.555,
    fov: 54,
    zh: {
      title: '模块化空中塔楼中枢',
      category: '核心建筑',
      description:
        '一座正在持续向上生长的垂直城市综合体。外骨骼钢桁架以色彩区分功能层：蓝灰层为垂直起降停机坪，暖橙桁架为悬浮物流廊道，中段高密度脚手架正装配新一代生态居住舱。',
      metrics: [
        { label: '当前高度', value: '386 m' },
        { label: '装配进度', value: '74.2%' },
        { label: '停机泊位', value: '18 个' },
        { label: '结构体系', value: '模块化外骨骼' }
      ]
    },
    en: {
      title: 'Modular Sky-Tower Core',
      category: 'Megastructure',
      description:
        'A vertical metropolis complex continuously growing skyward. Its color-coded exoskeleton steel trusses define distinct functional decks: slate-blue vertiport landing pads, warm-orange aerial logistics corridors, and dense mid-tier scaffolding assembling modular habitat pods.',
      metrics: [
        { label: 'Current Height', value: '386 m' },
        { label: 'Assembly', value: '74.2%' },
        { label: 'Vertiport Bays', value: '18 Pads' },
        { label: 'Structure', value: 'Modular Exo-Truss' }
      ]
    }
  },
  {
    id: 'tower-apex',
    code: '02',
    subtitle: 'APEX CRANE & HELICAL CORE',
    u: 0.665,
    v: 0.270,
    fov: 46,
    zh: {
      title: '塔顶吊机与螺旋红核',
      category: '高空工程',
      description:
        '矗立在云端施工前沿的双联重型塔吊，正围绕鲜红色螺旋能源与交通核心筒吊装顶部观景穹顶组件。这里也是全城视野最开阔的高空风洞观测点。',
      metrics: [
        { label: '吊装高度', value: '412 m' },
        { label: '高空风速', value: '9.4 m/s' },
        { label: '核心类型', value: '螺旋热交换塔' },
        { label: '作业状态', value: '暮色精密吊装' }
      ]
    },
    en: {
      title: 'Apex Cranes & Helical Core',
      category: 'High-Altitude Ops',
      description:
        'Twin heavy-lift tower cranes perched at the cloud-level frontier, hoisting crown observatory modules around the crimson helical energy and transit core.',
      metrics: [
        { label: 'Hoist Altitude', value: '412 m' },
        { label: 'Wind Speed', value: '9.4 m/s' },
        { label: 'Core Type', value: 'Helical Thermal Core' },
        { label: 'Status', value: 'Precision Dusk Lift' }
      ]
    }
  },
  {
    id: 'evtol-alpha',
    code: '03',
    subtitle: 'eVTOL AIR TAXI · UNIT A-01',
    u: 0.152,
    v: 0.320,
    fov: 44,
    zh: {
      title: '重型四环载客飞行器',
      category: '空中交通',
      description:
        '近景悬停的四环倾转涵道载客无人机（eVTOL），采用全景玻璃客舱与静音分布式电推进系统，正在沿高空航路进近云港停机坪。',
      metrics: [
        { label: '巡航高度', value: '245 m' },
        { label: '巡航速度', value: '168 km/h' },
        { label: '推进方式', value: '四环电涵道' },
        { label: '航线编号', value: 'LA-SKY-04' }
      ]
    },
    en: {
      title: 'Quad-Ring eVTOL Air Taxi',
      category: 'Aerial Transit',
      description:
        'A foreground quad-ring ducted passenger eVTOL hovering in smooth approach toward the skyport pads, equipped with a panoramic glass cabin and whisper-quiet distributed electric propulsion.',
      metrics: [
        { label: 'Cruise Alt', value: '245 m' },
        { label: 'Airspeed', value: '168 km/h' },
        { label: 'Propulsion', value: 'Quad-Ring Electric' },
        { label: 'Route ID', value: 'LA-SKY-04' }
      ]
    }
  },
  {
    id: 'drone-squad',
    code: '04',
    subtitle: 'AUTONOMOUS DRONE SQUADRON',
    u: 0.583,
    v: 0.345,
    fov: 45,
    zh: {
      title: '高空编队巡航机群',
      category: '编队调度',
      description:
        '悬停于摩天塔楼西侧空域的自动调度编队，由中央空管 AI 统一分配高度层与避让路径，负责向高空施工平台转运精密构件与工程人员。',
      metrics: [
        { label: '空域密度', value: '6 架 / km²' },
        { label: '调度延迟', value: '4.2 ms' },
        { label: '空管协议', value: 'UTM-v5' },
        { label: '气象等级', value: '优 · 轻风' }
      ]
    },
    en: {
      title: 'Autonomous Drone Squadron',
      category: 'Airspace Control',
      description:
        'An autonomous fleet holding formation west of the sky-tower. Coordinated by central AI traffic management, they ferry precision assemblies and engineering crews to elevated work decks.',
      metrics: [
        { label: 'Airspace Density', value: '6 units / km²' },
        { label: 'Dispatch Latency', value: '4.2 ms' },
        { label: 'Protocol', value: 'UTM-v5 Mesh' },
        { label: 'Weather', value: 'Clear · Light Wind' }
      ]
    }
  },
  {
    id: 'ritz-shuttle',
    code: '05',
    subtitle: 'RITZ-CARLTON · SKYBRIDGE CORRIDOR',
    u: 0.858,
    v: 0.602,
    fov: 48,
    zh: {
      title: '丽思卡尔顿与低空穿梭机',
      category: '城市地标',
      description:
        '幕墙映照暮色的现代玻璃摩天楼前，一架低空穿梭飞行器正掠过屋顶泳池露台。传统都会核心区与未来立体空运网络在此无缝融合。',
      metrics: [
        { label: '建筑立面', value: '全幕墙低反射' },
        { label: '接驳时间', value: '3 分钟直达' },
        { label: '低空走廊', value: '120 m 高度层' },
        { label: '商业活力', value: '晚高峰 92%' }
      ]
    },
    en: {
      title: 'Ritz-Carlton & Low-Alt Shuttle',
      category: 'Urban District',
      description:
        'A low-altitude passenger shuttle glides past the twilight-lit glass tower and its glowing rooftop pool deck, seamlessly connecting classic metropolitan towers with next-generation aerial mobility.',
      metrics: [
        { label: 'Facade', value: 'Low-Glare Glass' },
        { label: 'Transfer Time', value: '3 min Direct' },
        { label: 'Corridor', value: '120 m Deck' },
        { label: 'District Activity', value: 'Peak 92%' }
      ]
    }
  },
  {
    id: 'dtla-skyline',
    code: '06',
    subtitle: 'DOWNTOWN SKYLINE CLUSTER',
    u: 0.568,
    v: 0.490,
    fov: 46,
    zh: {
      title: '市中心暮色天际线',
      category: '远景城市',
      description:
        '远方错落起伏的城市金融核心建筑群在晚霞与华灯初上的交界处勾勒出剪影，展现出新旧两代摩天建筑的时代对话。',
      metrics: [
        { label: '视距范围', value: '1.8 km' },
        { label: '照明状态', value: '黄昏切换中' },
        { label: '能见度', value: '22 km' },
        { label: '空域类型', value: '观光限高区' }
      ]
    },
    en: {
      title: 'Downtown Twilight Skyline',
      category: 'City Horizon',
      description:
        'The distant financial core rises in silhouette between fading sunset skies and emerging city lights, framing a visual dialogue between legacy skyscrapers and modular vertical architecture.',
      metrics: [
        { label: 'Range', value: '1.8 km' },
        { label: 'Lighting', value: 'Dusk Transition' },
        { label: 'Visibility', value: '22 km' },
        { label: 'Zone', value: 'Scenic Ceiling' }
      ]
    }
  },
  {
    id: 'freeway-hub',
    code: '07',
    subtitle: 'TWILIGHT FREEWAY INTERCHANGE',
    u: 0.435,
    v: 0.785,
    fov: 62,
    zh: {
      title: '暮色立体高速枢纽',
      category: '地面动脉',
      description:
        '脚下蜿蜒舒展的多车道城市高架高速，在全景球面透视下划出壮丽的弧线。川流不息的车灯与高空静音飞行器构成双层立体交通奇观。',
      metrics: [
        { label: '双向车道', value: '12 车道' },
        { label: '地面车流', value: '畅通 · 72 km/h' },
        { label: '立交层级', value: '3 层互通' },
        { label: '俯瞰倾角', value: '-51°' }
      ]
    },
    en: {
      title: 'Twilight Freeway Interchange',
      category: 'Surface Artery',
      description:
        'Sweeping multi-lane elevated highways curve dramatically beneath the aerial horizon. Flowing ground headlights and silent skyward eVTOL lanes form a two-tier urban mobility symphony.',
      metrics: [
        { label: 'Lanes', value: '12 Lanes' },
        { label: 'Traffic Flow', value: 'Smooth · 72 km/h' },
        { label: 'Tiers', value: '3-Level Stack' },
        { label: 'View Pitch', value: '-51°' }
      ]
    }
  },
  {
    id: 'sunset-patrol',
    code: '08',
    subtitle: 'GOLDEN HOUR HORIZON PATROL',
    u: 0.955,
    v: 0.430,
    fov: 46,
    zh: {
      title: '落日航道与远航巡检机',
      category: '天际巡航',
      description:
        '沐浴在金橘色落日余晖中的远航巡检飞行器，正朝向太平洋海岸方向巡航。天际线上渐变紫金的晚霞云层为整座未来云港披上温暖光晕。',
      metrics: [
        { label: '日落方位', value: '西偏南 264°' },
        { label: '色温光线', value: '3400 K 黄金时刻' },
        { label: '巡航任务', value: '边界气象监测' },
        { label: '剩余续航', value: '88%' }
      ]
    },
    en: {
      title: 'Golden Hour Horizon Patrol',
      category: 'Perimeter Flight',
      description:
        'A long-range patrol drone silhouetted against amber sunset clouds, cruising westward toward the Pacific coast as golden-violet twilight washes over the skyport.',
      metrics: [
        { label: 'Sunset Bearing', value: 'WSW 264°' },
        { label: 'Color Temp', value: '3400 K Golden Hour' },
        { label: 'Mission', value: 'Weather Telemetry' },
        { label: 'Battery', value: '88%' }
      ]
    }
  }
];
