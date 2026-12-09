// Main Interactive Controller for SKYPORT 2049 360° Explorer (Bilingual ZH / EN)
(() => {
  const STORAGE_PINS_KEY = 'skyport2049_custom_pins_v1';
  const STORAGE_FOUND_KEY = 'skyport2049_discovered_v1';
  const STORAGE_LANG_KEY = 'skyport2049_lang_v1';

  const canvas = document.getElementById('pano-canvas');
  const hotspotLayer = document.getElementById('hotspot-layer');
  const compassTrack = document.getElementById('compass-track');
  const headingDegEl = document.getElementById('heading-deg');
  const headingDirEl = document.getElementById('heading-dir');
  const pitchDegEl = document.getElementById('pitch-deg');

  const discoveredCountEl = document.getElementById('discovered-count');
  const totalCountEl = document.getElementById('total-count');
  const progressFillEl = document.getElementById('progress-fill');

  const drawer = document.getElementById('info-drawer');
  const drawerCategory = document.getElementById('drawer-category');
  const drawerTitle = document.getElementById('drawer-title');
  const drawerSubtitle = document.getElementById('drawer-subtitle');
  const drawerDesc = document.getElementById('drawer-desc');
  const drawerMetrics = document.getElementById('drawer-metrics');
  const customPinActions = document.getElementById('custom-pin-actions');

  const directoryPanel = document.getElementById('directory-panel');
  const directoryList = document.getElementById('directory-list');

  const minimapWrap = document.getElementById('minimap-wrap');
  const minimapImg = document.getElementById('minimap-img');
  const minimapCanvas = document.getElementById('minimap-overlay');
  const minimapCtx = minimapCanvas.getContext('2d');
  const texResBadge = document.getElementById('tex-res-badge');
  const hdFileInput = document.getElementById('hd-file-input');
  const dropOverlay = document.getElementById('drop-overlay');

  const pinModeBanner = document.getElementById('pin-mode-banner');
  const pinModal = document.getElementById('pin-modal');
  const pinModalCoords = document.getElementById('pin-modal-coords');
  const pinTitleInput = document.getElementById('pin-title-input');
  const pinDescInput = document.getElementById('pin-desc-input');

  const onboardingHint = document.getElementById('onboarding-hint');
  const toastEl = document.getElementById('toast');

  const audio = new window.SkyportAudio();

  // State
  let lang = loadJson(STORAGE_LANG_KEY, 'zh') === 'en' ? 'en' : 'zh';
  let discovered = new Set(loadJson(STORAGE_FOUND_KEY, []));
  let customPins = loadJson(STORAGE_PINS_KEY, []);
  let activeItemId = null;
  let hotspotsVisible = true;
  let pinMode = false;
  let pendingPinUv = null;
  let tourActive = false;
  let tourTimer = null;
  let tourIndex = 0;
  let hasInteracted = false;
  let toastTimer = null;

  const hotspotElements = new Map();
  const compassTicks = [];

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore storage errors
    }
  }

  function t(key) {
    const dict = window.SKYPORT_I18N[lang] || window.SKYPORT_I18N.zh;
    return dict[key] ?? window.SKYPORT_I18N.zh[key] ?? key;
  }

  function localizeItem(item) {
    if (item.isCustom) {
      return {
        title: item.title,
        category: t('customCategory'),
        subtitle: `U:${(item.u * 100).toFixed(1)}% · V:${(item.v * 100).toFixed(1)}%`,
        description: item.description || t('noDesc'),
        metrics: null
      };
    }
    const loc = item[lang] || item.zh;
    return {
      title: loc.title,
      category: loc.category,
      subtitle: item.subtitle,
      description: loc.description,
      metrics: loc.metrics
    };
  }

  function applyTranslations() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.title = t('pageTitle');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const val = t(el.dataset.i18n);
      if (typeof val === 'string') el.textContent = val;
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const val = t(el.dataset.i18nTitle);
      if (typeof val === 'string') el.title = val;
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const val = t(el.dataset.i18nPlaceholder);
      if (typeof val === 'string') el.placeholder = val;
    });

    document.querySelectorAll('[data-lang-opt]').forEach((el) => {
      el.classList.toggle('active', el.dataset.langOpt === lang);
    });

    rebuildHotspots();

    if (activeItemId) {
      const active = allItems().find((x) => x.id === activeItemId);
      if (active) renderDrawer(active);
    }

    if (pendingPinUv && !pinModal.classList.contains('hidden')) {
      const deg = Math.round(getHeadingDegrees((pendingPinUv.u - 0.5) * Math.PI * 2));
      const pitch = Math.round((0.5 - pendingPinUv.v) * 180);
      pinModalCoords.textContent = t('coordsFmt')(deg, getCardinal(deg), pitch);
    }
  }

  function setLanguage(nextLang, notify = true) {
    lang = nextLang === 'en' ? 'en' : 'zh';
    saveJson(STORAGE_LANG_KEY, lang);
    applyTranslations();
    if (notify) {
      showToast(t('toastLangSwitched'));
      audio.playChime(lang === 'en' ? 680 : 620, 0.1);
    }
  }

  function allItems() {
    return [...window.SKYPORT_LANDMARKS, ...customPins];
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
  }

  function getHeadingDegrees(yawRad) {
    const deg = (((yawRad * 180) / Math.PI) % 360 + 360) % 360;
    return deg;
  }

  function getCardinal(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(deg / 45) % 8];
  }

  // Initialize WebGL Viewer looking toward the hero Sky-Tower & sunset horizon
  const INITIAL_U = 0.67;
  const INITIAL_V = 0.44;
  const initAngles = window.PanoramaViewer.uvToAngles(INITIAL_U, INITIAL_V);

  const viewer = new window.PanoramaViewer(canvas, 'panorama.jpg?v=4k', {
    yaw: initAngles.yaw,
    pitch: initAngles.pitch,
    fov: 84,
    onReady: (size) => {
      if (size && texResBadge) {
        const tag = size.width >= 3840 ? ' 4K+' : size.width >= 2048 ? ' HD' : '';
        texResBadge.textContent = `${size.width}×${size.height}${tag}`;
      }
    },
    onUserInteract: () => {
      if (!hasInteracted) {
        hasInteracted = true;
        onboardingHint.classList.add('fade-out');
      }
      if (tourActive) stopTour(false);
    },
    onCanvasClick: (clientX, clientY) => {
      if (!pinMode) return;
      const uv = viewer.screenToUv(clientX, clientY);
      openPinModal(uv);
    },
    onRender: (cam) => {
      updateHotspotPositions(cam);
      updateCompass(cam);
      updateMinimap(cam);
    }
  });

  // Build Compass static tick pool
  function initCompass() {
    const labels = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    for (let deg = 0; deg < 360; deg += 15) {
      const el = document.createElement('div');
      el.className = 'compass-tick' + (labels[deg] ? ' major' : '');
      el.textContent = labels[deg] || String(deg);
      compassTrack.appendChild(el);
      compassTicks.push({ deg, el });
    }
  }

  function updateCompass(cam) {
    const heading = getHeadingDegrees(cam.yaw);
    const pitchDeg = Math.round((cam.pitch * 180) / Math.PI);
    headingDegEl.textContent = String(Math.round(heading)).padStart(3, '0') + '°';
    headingDirEl.textContent = getCardinal(heading);
    pitchDegEl.textContent = (pitchDeg >= 0 ? '+' : '') + pitchDeg + '°';

    const trackW = compassTrack.clientWidth || 310;
    const pxPerDeg = trackW / 120; // show ~120° arc

    for (const tick of compassTicks) {
      let diff = ((tick.deg - heading + 540) % 360) - 180;
      if (Math.abs(diff) > 72) {
        tick.el.style.display = 'none';
      } else {
        tick.el.style.display = 'flex';
        tick.el.style.left = `${trackW * 0.5 + diff * pxPerDeg}px`;
      }
    }

    // Update blip markers on compass
    let blipEls = compassTrack.querySelectorAll('.compass-blip');
    const items = allItems();
    if (blipEls.length !== items.length) {
      blipEls.forEach((b) => b.remove());
      items.forEach(() => {
        const b = document.createElement('div');
        b.className = 'compass-blip';
        compassTrack.appendChild(b);
      });
      blipEls = compassTrack.querySelectorAll('.compass-blip');
    }

    items.forEach((item, idx) => {
      const blip = blipEls[idx];
      const itemDeg = getHeadingDegrees((item.u - 0.5) * Math.PI * 2);
      const diff = ((itemDeg - heading + 540) % 360) - 180;
      blip.className = 'compass-blip' + (item.isCustom ? ' custom' : discovered.has(item.id) ? ' discovered' : '');
      if (Math.abs(diff) > 62) {
        blip.style.display = 'none';
      } else {
        blip.style.display = 'block';
        blip.style.left = `${trackW * 0.5 + diff * pxPerDeg}px`;
      }
    });
  }

  // Build / Refresh 3D Hotspots & Directory
  function rebuildHotspots() {
    hotspotLayer.innerHTML = '';
    hotspotElements.clear();
    directoryList.innerHTML = '';

    const items = allItems();
    items.forEach((item, i) => {
      const dir = window.PanoramaViewer.uvToDir(item.u, item.v);
      const loc = localizeItem(item);

      // 3D Hotspot element
      const el = document.createElement('div');
      el.className = 'hotspot' + (item.isCustom ? ' custom' : '') + (discovered.has(item.id) ? ' discovered' : '') + (activeItemId === item.id ? ' active' : '');
      el.dataset.id = item.id;
      el.innerHTML = `
        <div class="hotspot-orb"><div class="hotspot-core"></div></div>
        <div class="hotspot-label">
          <span class="hotspot-badge">${item.isCustom ? 'PIN' : item.code || String(i + 1).padStart(2, '0')}</span>
          <span>${escapeHtml(loc.title)}</span>
        </div>
      `;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        selectItem(item, true);
      });
      hotspotLayer.appendChild(el);
      hotspotElements.set(item.id, { el, item, dir });

      // Left directory button
      const dirBtn = document.createElement('button');
      dirBtn.className = 'directory-item' + (item.isCustom ? ' custom' : '') + (discovered.has(item.id) ? ' discovered' : '') + (activeItemId === item.id ? ' active' : '');
      dirBtn.dataset.id = item.id;
      dirBtn.innerHTML = `
        <span class="dir-dot"></span>
        <span class="dir-name">${escapeHtml(loc.title)}</span>
      `;
      dirBtn.addEventListener('click', () => {
        selectItem(item, true);
      });
      directoryList.appendChild(dirBtn);
    });

    updateProgressUI();
  }

  function updateHotspotPositions(cam) {
    if (!hotspotsVisible) return;

    const scanWaveAngle = cam.scanProgress >= 0 ? cam.scanProgress * Math.PI * 1.12 : -1;

    for (const [, entry] of hotspotElements) {
      const proj = viewer.projectDir(entry.dir);
      if (!proj.visible) {
        entry.el.style.display = 'none';
      } else {
        entry.el.style.display = 'flex';
        entry.el.style.transform = `translate3d(${proj.x.toFixed(1)}px, ${proj.y.toFixed(1)}px, 0) translate(-14px, -50%)`;

        // Highlight hotspot as scan wave sweeps over it
        if (scanWaveAngle > 0) {
          const d =
            entry.dir[0] * viewer.scanOrigin[0] +
            entry.dir[1] * viewer.scanOrigin[1] +
            entry.dir[2] * viewer.scanOrigin[2];
          const angle = Math.acos(Math.max(-1, Math.min(1, d)));
          const hit = Math.abs(scanWaveAngle - angle) < 0.22;
          entry.el.classList.toggle('scan-ping', hit);
        } else {
          entry.el.classList.remove('scan-ping');
        }
      }
    }
  }

  function updateProgressUI() {
    const total = window.SKYPORT_LANDMARKS.length;
    const found = window.SKYPORT_LANDMARKS.filter((l) => discovered.has(l.id)).length;
    discoveredCountEl.textContent = String(found);
    totalCountEl.textContent = String(total);
    progressFillEl.style.width = `${(found / total) * 100}%`;
  }

  function renderDrawer(item) {
    const loc = localizeItem(item);
    drawerCategory.textContent = loc.category;
    drawerTitle.textContent = loc.title;
    drawerSubtitle.textContent = loc.subtitle;
    drawerDesc.textContent = loc.description;

    drawerMetrics.innerHTML = '';
    if (loc.metrics && loc.metrics.length) {
      loc.metrics.forEach((m) => {
        const card = document.createElement('div');
        card.className = 'telemetry-card';
        card.innerHTML = `<div class="telemetry-label">${escapeHtml(m.label)}</div><div class="telemetry-value">${escapeHtml(m.value)}</div>`;
        drawerMetrics.appendChild(card);
      });
    } else {
      const deg = Math.round(getHeadingDegrees((item.u - 0.5) * Math.PI * 2));
      const pitch = Math.round((0.5 - item.v) * 180);
      drawerMetrics.innerHTML = `
        <div class="telemetry-card"><div class="telemetry-label">${escapeHtml(t('metricAzimuth'))}</div><div class="telemetry-value">${deg}° ${getCardinal(deg)}</div></div>
        <div class="telemetry-card"><div class="telemetry-label">${escapeHtml(t('metricElevation'))}</div><div class="telemetry-value">${pitch >= 0 ? '+' : ''}${pitch}°</div></div>
      `;
    }

    customPinActions.classList.toggle('hidden', !item.isCustom);
  }

  function selectItem(item, fly = true) {
    activeItemId = item.id;
    const loc = localizeItem(item);

    if (!item.isCustom && !discovered.has(item.id)) {
      discovered.add(item.id);
      saveJson(STORAGE_FOUND_KEY, [...discovered]);
      const foundCount = window.SKYPORT_LANDMARKS.filter((l) => discovered.has(l.id)).length;
      if (foundCount === window.SKYPORT_LANDMARKS.length) {
        showToast(t('toastAllFound')(window.SKYPORT_LANDMARKS.length));
        audio.playChime(880, 0.28);
      } else {
        showToast(t('toastFound')(loc.title, foundCount, window.SKYPORT_LANDMARKS.length));
        audio.playChime(740, 0.16);
      }
    } else {
      audio.playChime(587, 0.12);
    }

    if (fly) {
      if (viewer.planetMode) {
        viewer.setPlanetMode(false);
        syncModeButtons();
      }
      viewer.flyToUv(item.u, item.v, item.fov || 52, 900);
    }

    renderDrawer(item);
    drawer.classList.remove('closed');
    drawer.setAttribute('aria-hidden', 'false');

    // Sync active styles
    for (const [id, entry] of hotspotElements) {
      entry.el.classList.toggle('active', id === item.id);
      if (!entry.item.isCustom && discovered.has(id)) {
        entry.el.classList.add('discovered');
      }
    }
    directoryList.querySelectorAll('.directory-item').forEach((btn) => {
      const id = btn.dataset.id;
      btn.classList.toggle('active', id === item.id);
      if (discovered.has(id)) btn.classList.add('discovered');
    });

    updateProgressUI();
  }

  function closeDrawer() {
    activeItemId = null;
    drawer.classList.add('closed');
    drawer.setAttribute('aria-hidden', 'true');
    for (const [, entry] of hotspotElements) {
      entry.el.classList.remove('active');
    }
    directoryList.querySelectorAll('.directory-item').forEach((btn) => btn.classList.remove('active'));
  }

  function stepLandmark(delta) {
    const items = allItems();
    if (!items.length) return;
    const idx = items.findIndex((x) => x.id === activeItemId);
    const nextIdx = idx === -1 ? 0 : (idx + delta + items.length) % items.length;
    selectItem(items[nextIdx], true);
  }

  // Minimap rendering & click-to-jump
  function updateMinimap(cam) {
    const rect = minimapWrap.getBoundingClientRect();
    if (rect.width === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(rect.width * dpr);
    const h = Math.floor(rect.height * dpr);
    if (minimapCanvas.width !== w || minimapCanvas.height !== h) {
      minimapCanvas.width = w;
      minimapCanvas.height = h;
    }

    const ctx = minimapCtx;
    ctx.clearRect(0, 0, w, h);

    // Draw landmark dots on minimap
    allItems().forEach((item) => {
      const x = item.u * w;
      const y = item.v * h;
      ctx.beginPath();
      ctx.arc(x, y, 3 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = item.isCustom ? '#38bdf8' : discovered.has(item.id) ? '#34d399' : '#f5a65b';
      ctx.fill();
    });

    // Current camera center & FOV box
    let u = 0.5 + cam.yaw / (Math.PI * 2);
    u = ((u % 1) + 1) % 1;
    const v = Math.max(0.02, Math.min(0.98, 0.5 - cam.pitch / Math.PI));

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const vSpan = (cam.fov / 180) * h;
    const hSpan = Math.min(w * 0.85, (cam.fov * aspect / 360) * w);

    const drawBox = (cx) => {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.95)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1.5 * dpr;
      const x0 = cx - hSpan / 2;
      const y0 = Math.max(1, Math.min(h - vSpan - 1, v * h - vSpan / 2));
      ctx.fillRect(x0, y0, hSpan, vSpan);
      ctx.strokeRect(x0, y0, hSpan, vSpan);
    };

    const cx = u * w;
    drawBox(cx);
    if (cx - hSpan / 2 < 0) drawBox(cx + w);
    if (cx + hSpan / 2 > w) drawBox(cx - w);

    // Center crosshair dot
    ctx.beginPath();
    ctx.arc(cx, v * h, 2.5 * dpr, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  minimapWrap.addEventListener('click', (e) => {
    const rect = minimapWrap.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width;
    const v = (e.clientY - rect.top) / rect.height;
    if (viewer.planetMode) {
      viewer.setPlanetMode(false);
      syncModeButtons();
    }
    viewer.flyToUv(u, v, null, 720);
    audio.playChime(520, 0.1);
  });

  // Guided Tour
  function startTour() {
    tourActive = true;
    document.getElementById('btn-tour').classList.add('active');
    viewer.autoRotate = false;
    document.getElementById('btn-autorotate').classList.remove('active');
    showToast(t('toastTourStart'));

    const runStep = () => {
      if (!tourActive) return;
      const list = window.SKYPORT_LANDMARKS;
      selectItem(list[tourIndex % list.length], true);
      tourIndex = (tourIndex + 1) % list.length;
      tourTimer = setTimeout(runStep, 5200);
    };
    runStep();
  }

  function stopTour(notify = true) {
    tourActive = false;
    clearTimeout(tourTimer);
    document.getElementById('btn-tour').classList.remove('active');
    if (notify) showToast(t('toastTourStop'));
  }

  // Custom Pin Mode
  function setPinMode(enabled) {
    pinMode = enabled;
    canvas.classList.toggle('pin-mode', enabled);
    pinModeBanner.classList.toggle('hidden', !enabled);
    document.getElementById('btn-add-pin').classList.toggle('active', enabled);
  }

  function openPinModal(uv) {
    pendingPinUv = uv;
    const deg = Math.round(getHeadingDegrees((uv.u - 0.5) * Math.PI * 2));
    const pitch = Math.round((0.5 - uv.v) * 180);
    pinModalCoords.textContent = t('coordsFmt')(deg, getCardinal(deg), pitch);
    pinTitleInput.value = '';
    pinDescInput.value = '';
    pinModal.classList.remove('hidden');
    setTimeout(() => pinTitleInput.focus(), 50);
  }

  function closePinModal() {
    pinModal.classList.add('hidden');
    pendingPinUv = null;
  }

  document.getElementById('pin-cancel-btn').addEventListener('click', closePinModal);
  document.getElementById('pin-save-btn').addEventListener('click', () => {
    const title = pinTitleInput.value.trim();
    if (!title || !pendingPinUv) {
      pinTitleInput.focus();
      return;
    }
    const newPin = {
      id: 'custom-' + Date.now(),
      isCustom: true,
      title,
      description: pinDescInput.value.trim() || t('customDefaultDesc'),
      u: pendingPinUv.u,
      v: pendingPinUv.v,
      fov: 54
    };
    customPins.push(newPin);
    saveJson(STORAGE_PINS_KEY, customPins);
    closePinModal();
    setPinMode(false);
    rebuildHotspots();
    selectItem(newPin, false);
    showToast(t('toastPinSaved')(title));
  });

  document.getElementById('btn-delete-pin').addEventListener('click', () => {
    if (!activeItemId) return;
    customPins = customPins.filter((p) => p.id !== activeItemId);
    saveJson(STORAGE_PINS_KEY, customPins);
    closeDrawer();
    rebuildHotspots();
    showToast(t('toastPinDeleted'));
  });

  // Language Toggle
  document.getElementById('btn-lang').addEventListener('click', () => {
    setLanguage(lang === 'zh' ? 'en' : 'zh', true);
  });

  // UI Control Bindings
  function syncModeButtons() {
    document.getElementById('btn-mode-normal').classList.toggle('active', !viewer.planetMode);
    document.getElementById('btn-mode-planet').classList.toggle('active', viewer.planetMode);
  }

  document.getElementById('btn-mode-normal').addEventListener('click', () => {
    viewer.setPlanetMode(false);
    syncModeButtons();
    audio.playChime(540, 0.1);
  });

  document.getElementById('btn-mode-planet').addEventListener('click', () => {
    viewer.setPlanetMode(true);
    syncModeButtons();
    showToast(t('toastPlanet'));
    audio.playChime(660, 0.14);
  });

  document.getElementById('btn-autorotate').addEventListener('click', (e) => {
    if (tourActive) stopTour(false);
    viewer.autoRotate = !viewer.autoRotate;
    e.currentTarget.classList.toggle('active', viewer.autoRotate);
    showToast(viewer.autoRotate ? t('toastAutoOn') : t('toastAutoOff'));
  });

  document.getElementById('btn-tour').addEventListener('click', () => {
    if (tourActive) stopTour(true);
    else startTour();
  });

  document.getElementById('btn-hotspots').addEventListener('click', (e) => {
    hotspotsVisible = !hotspotsVisible;
    e.currentTarget.classList.toggle('active', hotspotsVisible);
    hotspotLayer.classList.toggle('hidden-spots', !hotspotsVisible);
  });

  document.getElementById('btn-add-pin').addEventListener('click', () => {
    setPinMode(!pinMode);
  });
  document.getElementById('cancel-pin-mode').addEventListener('click', () => setPinMode(false));

  // Visual Filters
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      viewer.filterMode = Number(btn.dataset.filter);
      audio.playChime(600 + viewer.filterMode * 55, 0.1);
    });
  });

  // Zoom / Reset / Fullscreen
  document.getElementById('btn-zoom-in').addEventListener('click', () => viewer.zoomBy(-14));
  document.getElementById('btn-zoom-out').addEventListener('click', () => viewer.zoomBy(14));
  document.getElementById('btn-reset').addEventListener('click', () => {
    if (tourActive) stopTour(false);
    viewer.planetMode = false;
    syncModeButtons();
    viewer.flyToUv(INITIAL_U, INITIAL_V, 84, 850);
    closeDrawer();
  });

  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  // Radar Scan Wave
  function triggerSpaceScan() {
    viewer.triggerScan();
    audio.playScanPulse();
    showToast(t('toastScan'));
  }
  document.getElementById('btn-scan').addEventListener('click', triggerSpaceScan);

  // Audio Toggle
  document.getElementById('btn-audio').addEventListener('click', (e) => {
    const on = audio.toggle();
    e.currentTarget.classList.toggle('active', on);
    document.getElementById('icon-audio-off').classList.toggle('hidden', on);
    document.getElementById('icon-audio-on').classList.toggle('hidden', !on);
    showToast(on ? t('toastAudioOn') : t('toastAudioOff'));
  });

  // Cinema Mode
  function toggleCinemaMode(force) {
    const active = typeof force === 'boolean' ? force : !document.body.classList.contains('cinema-mode');
    document.body.classList.toggle('cinema-mode', active);
    document.getElementById('exit-cinema-btn').classList.toggle('hidden', !active);
  }
  document.getElementById('btn-cinema').addEventListener('click', () => toggleCinemaMode(true));
  document.getElementById('exit-cinema-btn').addEventListener('click', () => toggleCinemaMode(false));

  // Drawer & Directory
  document.getElementById('close-drawer').addEventListener('click', closeDrawer);
  document.getElementById('btn-prev-landmark').addEventListener('click', () => stepLandmark(-1));
  document.getElementById('btn-next-landmark').addEventListener('click', () => stepLandmark(1));
  document.getElementById('toggle-directory').addEventListener('click', () => {
    directoryPanel.classList.toggle('collapsed');
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      triggerSpaceScan();
    } else if (e.code === 'KeyH') {
      toggleCinemaMode();
    } else if (e.code === 'KeyR') {
      document.getElementById('btn-autorotate').click();
    } else if (e.code === 'Equal' || e.code === 'NumpadAdd') {
      viewer.zoomBy(-12);
    } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
      viewer.zoomBy(12);
    } else if (e.code === 'Escape') {
      if (!pinModal.classList.contains('hidden')) closePinModal();
      else if (pinMode) setPinMode(false);
      else if (document.body.classList.contains('cinema-mode')) toggleCinemaMode(false);
      else closeDrawer();
    }
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Local HD Panorama Loader (Button + Drag & Drop + IndexedDB persistence)
  const IDB_NAME = 'skyport2049_hd_db';
  const IDB_STORE = 'assets';
  let activeObjectUrl = null;

  function openHdDb() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  async function saveHdBlob(blob) {
    const db = await openHdDb();
    if (!db) return;
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, 'custom_panorama');
  }

  async function loadSavedHdBlob() {
    const db = await openHdDb();
    if (!db) return null;
    return new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get('custom_panorama');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  function applyLocalPanoramaBlob(blob, notify = true) {
    if (!blob || !blob.type?.startsWith('image/')) {
      if (notify) showToast(t('toastHdInvalid'));
      return;
    }
    if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = URL.createObjectURL(blob);
    minimapImg.src = activeObjectUrl;
    viewer.loadTexture(activeObjectUrl, (size) => {
      if (notify) {
        showToast(t('toastHdLoaded')(size.width, size.height));
        audio.playChime(780, 0.18);
      }
    });
  }

  document.getElementById('btn-load-hd').addEventListener('click', () => {
    hdFileInput.click();
  });

  hdFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      applyLocalPanoramaBlob(file, true);
      saveHdBlob(file);
    }
    hdFileInput.value = '';
  });

  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      dragDepth++;
      dropOverlay.classList.remove('hidden');
    }
  });
  window.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
  });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.add('hidden');
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      applyLocalPanoramaBlob(file, true);
      saveHdBlob(file);
    }
  });

  // Boot
  initCompass();
  applyTranslations();
  loadSavedHdBlob().then((blob) => {
    if (blob) applyLocalPanoramaBlob(blob, false);
  });
})();
