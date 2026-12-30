export function createHud({
  root,
  rooms,
  seasons,
  initialQuality = 'high',
  initialInvertLook = false,
  onSelectSeason,
  onChangeHour,
  onChangeOutline,
  onSelectRoom,
  onToggleMode,
  onToggleCutaway,
  onReplayTour,
  onToggleNight,
  onJoystickMove,
  onToggleBgm,
  onStartTourFromWelcome,
  onStartWalkFromWelcome,
  onToggleOrientation,
  onToggleQuality,
  onToggleInvertLook
}) {
  let activeSeasonId = 'spring';
  let activeRoomId = 'gate';
  let activeMode = 'walk';
  let cutawayActive = false;
  let aboutOpen = false;
  let welcomeOpen = true;
  let hudHidden = false;
  let atmosOpen = false;
  let placesOpen = false;
  let minimapOpen = false;
  let currentHourVal = 9.5;
  let qualityMode = initialQuality === 'lite' ? 'lite' : 'high';
  let simulatedLandscape = false;
  let lastInkPercent = 52;
  let toastTimer = null;

  root.classList.add('welcome-active');

  root.innerHTML = `
    <div class="hud-top-actions">
      <button class="wc-card hud-top-pill exit-tour-btn" id="hud-exit-tour-btn" aria-label="退出自動巡禮">⏹ 退出巡禮</button>
      <button class="wc-card hud-top-pill atmos-trigger-btn" id="hud-atmos-trigger" aria-label="開啟四季與光影設定">🌸 春 · 09:30 ▾</button>
      <button class="wc-card hud-top-pill orient-btn" id="hud-orient-btn" aria-label="切換橫向或直向觀看">↻ 橫向</button>
      <button class="wc-card hud-top-pill bgm-btn" id="hud-bgm-btn" aria-label="切換背景音樂">♪ 音樂</button>
      <button class="wc-card hud-top-pill hide-ui-btn" id="hud-toggle-ui-btn" aria-label="切換選單顯示">隱藏</button>
    </div>

    <div class="wc-card hud-brand">
      <span class="brand-title">新竹浸信會</span>
      <span class="brand-sep">·</span>
      <span class="room-dot" id="hud-room-dot"></span>
      <span class="room-name" id="hud-room-name">正門廣場</span>
    </div>

    <div class="wc-card hud-atmosphere" id="hud-atmosphere-panel">
      <div class="section-label">
        <span>臺灣四季氛圍</span>
        <span id="hud-season-title">春櫻盛放</span>
      </div>
      <div class="season-row" id="hud-season-row"></div>
      <button class="night-toggle-btn" id="hud-night-btn">🌙 夜景模式</button>
      <div class="season-caption" id="hud-season-caption">山櫻花開 · 緋紅花瓣飄落</div>

      <div class="slider-group">
        <div class="section-label">
          <span>陽光時辰（新竹方位）</span>
          <span id="hud-hour-label">09:30</span>
        </div>
        <input type="range" class="wc-slider" id="hud-hour-slider" min="6.0" max="22.0" step="0.1" value="9.5" />
      </div>

      <div class="slider-group" id="hud-ink-group">
        <div class="section-label">
          <span>手繪速寫線條</span>
          <span id="hud-ink-label">52%</span>
        </div>
        <input type="range" class="wc-slider ink" id="hud-ink-slider" min="0" max="0.9" step="0.02" value="0.52" />
      </div>

      <div class="slider-group">
        <div class="section-label">
          <span>畫質模式</span>
          <span id="hud-quality-label">${initialQuality === 'lite' ? '老舊手機推薦' : '標準高畫質'}</span>
        </div>
        <button class="quality-toggle-btn" id="hud-quality-btn">${initialQuality === 'lite' ? '⚡ 輕量順暢' : '🎨 細緻水彩'}</button>
      </div>

      <div class="slider-group">
        <div class="section-label">
          <span>左右視角</span>
          <span id="hud-look-label">${initialInvertLook ? '右滑拉畫面' : '右滑轉右'}</span>
        </div>
        <button class="quality-toggle-btn" id="hud-look-btn">${initialInvertLook ? '✋ 拖曳畫面' : '🎮 同向轉視角'}</button>
      </div>
    </div>

    <div class="hud-minimap-wrap">
      <div class="wc-card hud-minimap" id="hud-minimap-panel">
        <div class="minimap-title">平面導覽圖</div>
        <canvas id="minimap-canvas" width="312" height="340"></canvas>
      </div>
      <button class="wc-card hud-minimap-toggle" id="hud-minimap-toggle" aria-label="切換平面導覽圖">🗺 導覽圖</button>
    </div>

    <div class="hud-joystick" id="hud-joystick" aria-label="移動搖桿">
      <div class="joystick-knob" id="hud-joystick-knob"></div>
    </div>

    <div class="hud-bottom">
      <div class="wc-card places-popover" id="hud-places-popover">
        <div class="places-header">
          <span>快速前往空間</span>
          <button class="cutaway-chip" id="hud-cutaway-btn">剖面俯視</button>
        </div>
        <div class="places-grid" id="hud-places-grid"></div>
      </div>
      <div class="wc-card nav-bar" id="hud-nav-bar">
        <button class="pill-btn active" data-mode="walk">散步</button>
        <button class="pill-btn" data-mode="tour">▶ 巡禮</button>
        <button class="pill-btn" data-mode="dollhouse">鳥瞰</button>
        <button class="pill-btn places-trigger-btn" id="hud-places-trigger">📍 景點 ▾</button>
        <button class="pill-btn about-trigger-btn" id="hud-about-btn">關於</button>
      </div>
    </div>

    <div class="about-backdrop" id="about-modal-backdrop" aria-hidden="true">
      <div class="about-card" role="dialog" aria-modal="true" aria-labelledby="about-card-title">
        <button class="about-close-btn" id="about-close-btn" aria-label="關閉">✕</button>

        <div class="about-header">
          <div class="about-menorah" aria-hidden="true">
            <svg width="44" height="36" viewBox="0 0 64 52" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M32 6V45M24 45H40M28 45L32 40L36 45" stroke="#c39a43" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M10 12C10 24 20 31 32 31C44 31 54 24 54 12" stroke="#c39a43" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M17.5 12C17.5 20.5 24 26 32 26C40 26 46.5 20.5 46.5 12" stroke="#c39a43" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M24.8 12C24.8 17 28 21 32 21C36 21 39.2 17 39.2 12" stroke="#c39a43" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="10" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="17.5" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="24.8" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="32" cy="4" r="2.5" fill="#dc9e47"/>
              <circle cx="39.2" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="46.5" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="54" cy="8.5" r="2.2" fill="#dc9e47"/>
            </svg>
          </div>
          <div class="about-eyebrow">HSINCHU BAPTIST CHURCH · EST. 1951</div>
          <h2 class="about-title" id="about-card-title">認識新竹浸信會</h2>
          <div class="about-tagline">作主見證 · 宣揚福音</div>
        </div>

        <div class="about-intro">
          <p>1950 年美南浸信會宣教士來竹撒下福音種子，1951 年正式成立「新竹浸信會」，為新竹最早設立的國語教會、臺灣第 6 間浸信會。1961 年北大路古樸紅磚尖塔禮拜堂獻堂；2008 年增建鑲有琉璃七燈台的「門徒宣教大樓」，象徵教會合一、為主發光照亮世代。</p>
          <p>我們是一間充滿喜樂與宣教使命的屬靈大家庭，以基督為中心，實踐「去，使萬民作門徒」的異象，透過雙翼養育、各齡牧區小組與海內外宣教，陪伴每位朋友尋見生命方向、同享神的愛與祝福。</p>
        </div>

        <div class="about-grid">
          <div class="about-subcard">
            <div class="about-subcard-title">
              <span class="dot"></span>聚會時間
            </div>
            <ul class="about-list">
              <li><span class="k">主日一堂</span><span class="v">週日 09:00 – 10:30</span></li>
              <li><span class="k">主日二堂</span><span class="v">週日 11:00 – 12:30</span></li>
              <li><span class="k">學青崇拜</span><span class="v">週六 16:00 – 19:00</span></li>
              <li><span class="k">週六晚堂</span><span class="v">週六 19:30 – 21:00</span></li>
              <li><span class="k">兒童主日學</span><span class="v">與各堂成人崇拜同步</span></li>
            </ul>
          </div>

          <div class="about-subcard">
            <div class="about-subcard-title">
              <span class="dot gold"></span>聯絡資訊
            </div>
            <ul class="about-list contact">
              <li><span class="k">教會地址</span><span class="v">300 新竹市北區北大路 202 號</span></li>
              <li><span class="k">聯絡電話</span><span class="v"><a href="tel:035236737">03-5236737</a></span></li>
              <li><span class="k">電子信箱</span><span class="v"><a href="mailto:c5236737@gmail.com">c5236737@gmail.com</a></span></li>
              <li><span class="k">辦公時間</span><span class="v">週二至週日 08:30 – 17:30</span></li>
            </ul>
          </div>
        </div>

        <div class="about-social-row">
          <a class="social-pill web" href="http://www.hbc.org.tw/page/about/index.aspx?kind=1" target="_blank" rel="noopener noreferrer">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            教會官網
          </a>
          <a class="social-pill fb" href="https://www.facebook.com/taiwanhbcworship" target="_blank" rel="noopener noreferrer">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V5c-.28-.04-1.24-.12-2.36-.12-2.34 0-3.94 1.43-3.94 4.05V11H7.6v3h2.7v8h3.2z"/></svg>
            Facebook 粉專
          </a>
          <a class="social-pill yt" href="https://www.youtube.com/@HsinchuBaptistChurch" target="_blank" rel="noopener noreferrer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.1V8.9l5.2 3.1L10 15.1z"/></svg>
            YouTube 頻道
          </a>
        </div>

        <div class="about-actions">
          <button class="action-btn secondary" id="about-replay-tour-btn">↻ 重新自動巡禮</button>
          <button class="action-btn primary" id="about-continue-btn">繼續自由漫步</button>
        </div>
      </div>
    </div>

    <div class="welcome-backdrop open" id="welcome-modal-backdrop" aria-hidden="false">
      <div class="welcome-card" role="dialog" aria-modal="true" aria-labelledby="welcome-card-title">
        <div class="about-header welcome-header">
          <div class="about-menorah" aria-hidden="true">
            <svg width="46" height="38" viewBox="0 0 64 52" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M32 6V45M24 45H40M28 45L32 40L36 45" stroke="#c39a43" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M10 12C10 24 20 31 32 31C44 31 54 24 54 12" stroke="#c39a43" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M17.5 12C17.5 20.5 24 26 32 26C40 26 46.5 20.5 46.5 12" stroke="#c39a43" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M24.8 12C24.8 17 28 21 32 21C36 21 39.2 17 39.2 12" stroke="#c39a43" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="10" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="17.5" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="24.8" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="32" cy="4" r="2.5" fill="#dc9e47"/>
              <circle cx="39.2" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="46.5" cy="8.5" r="2.2" fill="#dc9e47"/>
              <circle cx="54" cy="8.5" r="2.2" fill="#dc9e47"/>
            </svg>
          </div>
          <div class="about-eyebrow">HSINCHU BAPTIST CHURCH · 3D GUIDE</div>
          <h2 class="welcome-title" id="welcome-card-title">歡迎來到新竹浸信會</h2>
          <p class="welcome-sub">請選擇您想參觀的方式，隨時皆可切換四季、夜景與各個空間</p>
        </div>

        <div class="welcome-choices">
          <button class="welcome-choice-btn primary" id="welcome-tour-btn">
            <span class="wc-icon">▶</span>
            <span class="wc-copy">
              <strong>自動巡禮導覽</strong>
              <small>跟隨鏡頭完整參觀教會，結束後顯示介紹卡片</small>
            </span>
          </button>
          <button class="welcome-choice-btn secondary" id="welcome-walk-btn">
            <span class="wc-icon">🚶</span>
            <span class="wc-copy">
              <strong>自由散步參觀</strong>
              <small>自由移動、拖曳視角、切換四季與夜景</small>
            </span>
          </button>
        </div>

        <div class="welcome-options">
          <label class="welcome-check">
            <input type="checkbox" id="welcome-bgm-toggle" checked />
            <span>♪ 同時開啟背景音樂</span>
          </label>
          <button class="welcome-quality-pill" id="welcome-quality-btn">${initialQuality === 'lite' ? '畫質：⚡ 輕量順暢' : '畫質：🎨 細緻水彩'}</button>
        </div>
      </div>
    </div>

    <div class="hud-toast" id="hud-toast" role="status" aria-live="polite"></div>
  `;

  const roomNameEl = root.querySelector('#hud-room-name');
  const roomDotEl = root.querySelector('#hud-room-dot');
  const atmosPanel = root.querySelector('#hud-atmosphere-panel');
  const atmosTrigger = root.querySelector('#hud-atmos-trigger');
  const exitTourBtn = root.querySelector('#hud-exit-tour-btn');
  const seasonRowEl = root.querySelector('#hud-season-row');
  const seasonTitleEl = root.querySelector('#hud-season-title');
  const seasonCaptionEl = root.querySelector('#hud-season-caption');
  const hourSlider = root.querySelector('#hud-hour-slider');
  const hourLabel = root.querySelector('#hud-hour-label');
  const inkSlider = root.querySelector('#hud-ink-slider');
  const inkLabel = root.querySelector('#hud-ink-label');
  const inkGroup = root.querySelector('#hud-ink-group');
  const qualityBtn = root.querySelector('#hud-quality-btn');
  const qualityLabel = root.querySelector('#hud-quality-label');
  const lookBtn = root.querySelector('#hud-look-btn');
  const lookLabel = root.querySelector('#hud-look-label');
  const navBar = root.querySelector('#hud-nav-bar');
  const placesPopover = root.querySelector('#hud-places-popover');
  const placesGrid = root.querySelector('#hud-places-grid');
  const placesTrigger = root.querySelector('#hud-places-trigger');
  const minimapPanel = root.querySelector('#hud-minimap-panel');
  const minimapToggle = root.querySelector('#hud-minimap-toggle');
  const cutawayBtn = root.querySelector('#hud-cutaway-btn');
  const toggleUiBtn = root.querySelector('#hud-toggle-ui-btn');
  const orientBtn = root.querySelector('#hud-orient-btn');
  const bgmBtn = root.querySelector('#hud-bgm-btn');
  const nightBtn = root.querySelector('#hud-night-btn');
  const joystickEl = root.querySelector('#hud-joystick');
  const joystickKnob = root.querySelector('#hud-joystick-knob');
  const aboutBtn = root.querySelector('#hud-about-btn');
  const aboutBackdrop = root.querySelector('#about-modal-backdrop');
  const aboutCard = aboutBackdrop.querySelector('.about-card');
  const aboutCloseBtn = root.querySelector('#about-close-btn');
  const aboutContinueBtn = root.querySelector('#about-continue-btn');
  const aboutReplayTourBtn = root.querySelector('#about-replay-tour-btn');
  const welcomeBackdrop = root.querySelector('#welcome-modal-backdrop');
  const welcomeCard = welcomeBackdrop.querySelector('.welcome-card');
  const welcomeTourBtn = root.querySelector('#welcome-tour-btn');
  const welcomeWalkBtn = root.querySelector('#welcome-walk-btn');
  const welcomeBgmToggle = root.querySelector('#welcome-bgm-toggle');
  const welcomeQualityBtn = root.querySelector('#welcome-quality-btn');
  const toastEl = root.querySelector('#hud-toast');
  const minimapCanvas = root.querySelector('#minimap-canvas');
  const mCtx = minimapCanvas.getContext('2d');

  function showToast(message, durationMs = 3800) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastTimer = null;
    }, durationMs);
  }

  const SEASON_EMOJIS = { spring: '🌸', summer: '🌿', autumn: '🍁', winter: '⛅' };

  function updateAtmosTriggerLabel() {
    const s = seasons[activeSeasonId];
    if (!s || !atmosTrigger) return;
    const isNight = currentHourVal >= 18.4 || currentHourVal <= 6.3;
    const icon = isNight ? '🌙' : (SEASON_EMOJIS[s.id] || '🌸');
    const timeText = isNight ? '夜景' : formatHour(currentHourVal);
    atmosTrigger.textContent = `${icon} ${s.label} · ${timeText} ▾`;
  }

  function setAtmosOpen(open) {
    atmosOpen = Boolean(open);
    atmosPanel.classList.toggle('open', atmosOpen);
    atmosTrigger.classList.toggle('active', atmosOpen);
  }

  function setPlacesOpen(open) {
    placesOpen = Boolean(open);
    placesPopover.classList.toggle('open', placesOpen);
    placesTrigger.classList.toggle('active', placesOpen);
  }

  function setMinimapOpen(open) {
    minimapOpen = Boolean(open);
    minimapPanel.classList.toggle('open', minimapOpen);
    minimapToggle.classList.toggle('active', minimapOpen);
  }

  function closePopovers() {
    setAtmosOpen(false);
    setPlacesOpen(false);
  }

  atmosTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !atmosOpen;
    setPlacesOpen(false);
    setAtmosOpen(next);
  });

  placesTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !placesOpen;
    setAtmosOpen(false);
    setPlacesOpen(next);
  });

  minimapToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setMinimapOpen(!minimapOpen);
  });

  exitTourBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setActiveMode('walk');
    onToggleMode('walk');
  });

  atmosPanel.addEventListener('pointerdown', (e) => e.stopPropagation());
  placesPopover.addEventListener('pointerdown', (e) => e.stopPropagation());
  window.addEventListener('pointerdown', (e) => {
    if (atmosOpen && !atmosPanel.contains(e.target) && !atmosTrigger.contains(e.target)) {
      setAtmosOpen(false);
    }
    if (placesOpen && !placesPopover.contains(e.target) && !placesTrigger.contains(e.target)) {
      setPlacesOpen(false);
    }
  });

  function setWelcomeOpen(open) {
    welcomeOpen = Boolean(open);
    welcomeBackdrop.classList.toggle('open', welcomeOpen);
    welcomeBackdrop.setAttribute('aria-hidden', welcomeOpen ? 'false' : 'true');
    root.classList.toggle('welcome-active', welcomeOpen);
    if (welcomeOpen) closePopovers();
  }

  function openWelcomeCard() {
    setWelcomeOpen(true);
  }

  function closeWelcomeCard() {
    setWelcomeOpen(false);
  }

  function setQualityUI(mode) {
    qualityMode = mode === 'lite' ? 'lite' : 'high';
    const isLite = qualityMode === 'lite';
    qualityBtn.textContent = isLite ? '⚡ 輕量順暢' : '🎨 細緻水彩';
    qualityBtn.classList.toggle('lite', isLite);
    qualityLabel.textContent = isLite ? '省電順暢中' : '標準高畫質';
    welcomeQualityBtn.textContent = isLite ? '畫質：⚡ 輕量順暢' : '畫質：🎨 細緻水彩';
    welcomeQualityBtn.classList.toggle('lite', isLite);
    inkGroup.classList.toggle('disabled', isLite);
    inkSlider.disabled = isLite;
    inkLabel.textContent = isLite ? '順暢模式略過' : `${lastInkPercent}%`;
  }

  function setInvertLookUI(inverted) {
    const isInv = Boolean(inverted);
    if (lookBtn) lookBtn.textContent = isInv ? '✋ 拖曳畫面' : '🎮 同向轉視角';
    if (lookLabel) lookLabel.textContent = isInv ? '右滑拉畫面' : '右滑轉右';
  }

  if (lookBtn) {
    lookBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onToggleInvertLook) onToggleInvertLook();
    });
  }

  function setOrientationUI(isLandscape, isSimulated = false) {
    simulatedLandscape = Boolean(isSimulated);
    orientBtn.textContent = isLandscape ? '↻ 直式' : '↻ 橫向';
    orientBtn.classList.toggle('active', Boolean(isLandscape));
  }

  orientBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onToggleOrientation) onToggleOrientation();
  });

  qualityBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onToggleQuality) onToggleQuality();
  });

  welcomeQualityBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onToggleQuality) onToggleQuality();
  });

  welcomeTourBtn.addEventListener('click', () => {
    const playBgm = Boolean(welcomeBgmToggle.checked);
    closeWelcomeCard();
    if (onStartTourFromWelcome) onStartTourFromWelcome(playBgm);
  });

  welcomeWalkBtn.addEventListener('click', () => {
    const playBgm = Boolean(welcomeBgmToggle.checked);
    closeWelcomeCard();
    if (onStartWalkFromWelcome) onStartWalkFromWelcome(playBgm);
  });

  welcomeBackdrop.addEventListener('click', (e) => {
    if (e.target === welcomeBackdrop) {
      const playBgm = Boolean(welcomeBgmToggle.checked);
      closeWelcomeCard();
      if (onStartWalkFromWelcome) onStartWalkFromWelcome(playBgm);
    }
  });
  welcomeCard.addEventListener('pointerdown', (e) => e.stopPropagation());
  welcomeCard.addEventListener('pointerup', (e) => e.stopPropagation());

  function setAboutOpen(open) {
    aboutOpen = Boolean(open);
    aboutBackdrop.classList.toggle('open', aboutOpen);
    aboutBackdrop.setAttribute('aria-hidden', aboutOpen ? 'false' : 'true');
    aboutBtn.classList.toggle('active', aboutOpen);
  }

  function openAboutCard() {
    setAboutOpen(true);
  }

  function closeAboutCard() {
    setAboutOpen(false);
  }

  aboutBtn.addEventListener('click', () => setAboutOpen(!aboutOpen));
  aboutCloseBtn.addEventListener('click', closeAboutCard);
  aboutContinueBtn.addEventListener('click', closeAboutCard);
  aboutReplayTourBtn.addEventListener('click', () => {
    closeAboutCard();
    if (onReplayTour) onReplayTour();
  });
  aboutBackdrop.addEventListener('click', (e) => {
    if (e.target === aboutBackdrop) closeAboutCard();
  });
  aboutCard.addEventListener('pointerdown', (e) => e.stopPropagation());
  aboutCard.addEventListener('pointerup', (e) => e.stopPropagation());
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && welcomeOpen) {
      const playBgm = Boolean(welcomeBgmToggle.checked);
      closeWelcomeCard();
      if (onStartWalkFromWelcome) onStartWalkFromWelcome(playBgm);
    } else if (e.code === 'Escape' && aboutOpen) {
      closeAboutCard();
    } else if (e.code === 'KeyH' && !aboutOpen && !welcomeOpen && e.target.tagName !== 'INPUT') {
      setHudHidden(!hudHidden);
    } else if (e.code === 'KeyM' && e.target.tagName !== 'INPUT') {
      if (onToggleBgm) onToggleBgm();
    }
  });

  function setBgmPlayingUI(playing) {
    bgmBtn.classList.toggle('playing', Boolean(playing));
    bgmBtn.textContent = playing ? '♪ 音樂開' : '🔇 音樂關';
  }
  bgmBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onToggleBgm) {
      const playing = onToggleBgm();
      setBgmPlayingUI(playing);
    }
  });

  function setHudHidden(hidden) {
    hudHidden = Boolean(hidden);
    root.classList.toggle('hud-hidden', hudHidden);
    toggleUiBtn.textContent = hudHidden ? '顯示' : '隱藏';
    if (hudHidden) closePopovers();
  }
  toggleUiBtn.addEventListener('click', () => setHudHidden(!hudHidden));

  // Virtual thumb-joystick for mobile walking
  let joyPointerId = null;
  let joyCenterX = 0;
  let joyCenterY = 0;
  const JOY_RADIUS = 38;
  function updateJoystickFromPointer(clientX, clientY) {
    const pdx = clientX - joyCenterX;
    const pdy = clientY - joyCenterY;
    const dx = simulatedLandscape ? pdy : pdx;
    const dy = simulatedLandscape ? -pdx : pdy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, JOY_RADIUS);
    const ang = Math.atan2(dy, dx);
    const ox = dist > 0.01 ? Math.cos(ang) * clamped : 0;
    const oy = dist > 0.01 ? Math.sin(ang) * clamped : 0;
    joystickKnob.style.transform = `translate(${ox}px, ${oy}px)`;
    if (onJoystickMove) {
      onJoystickMove(ox / JOY_RADIUS, -oy / JOY_RADIUS);
    }
  }
  function resetJoystick() {
    joyPointerId = null;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    if (onJoystickMove) onJoystickMove(0, 0);
  }
  joystickEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    joyPointerId = e.pointerId;
    const rect = joystickEl.getBoundingClientRect();
    joyCenterX = rect.left + rect.width * 0.5;
    joyCenterY = rect.top + rect.height * 0.5;
    try {
      joystickEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on unsupported devices
    }
    updateJoystickFromPointer(e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', (e) => {
    if (joyPointerId === null || joyPointerId !== e.pointerId) return;
    updateJoystickFromPointer(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', (e) => {
    if (joyPointerId === null || joyPointerId !== e.pointerId) return;
    resetJoystick();
  });
  window.addEventListener('pointercancel', (e) => {
    if (joyPointerId === null || joyPointerId !== e.pointerId) return;
    resetJoystick();
  });
  joystickEl.addEventListener('lostpointercapture', () => {
    if (joyPointerId !== null) resetJoystick();
  });
  window.addEventListener('blur', () => {
    if (joyPointerId !== null) resetJoystick();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && joyPointerId !== null) resetJoystick();
  });

  function updateHourAndNightUI(h) {
    currentHourVal = h;
    const isNight = h >= 18.4 || h <= 6.3;
    hourSlider.value = h.toFixed(1);
    hourLabel.textContent = isNight ? `${formatHour(h)} · 夜景` : formatHour(h);
    nightBtn.classList.toggle('active', isNight);
    nightBtn.textContent = isNight ? '☀ 回到日間' : '🌙 夜景模式';
    updateAtmosTriggerLabel();
  }

  nightBtn.addEventListener('click', () => {
    if (onToggleNight) {
      const res = onToggleNight();
      if (res) updateHourAndNightUI(res.hour);
    }
  });

  function formatHour(h) {
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}`;
  }

  Object.values(seasons).forEach((s) => {
    const btn = document.createElement('button');
    btn.className = `season-btn${s.id === activeSeasonId ? ' active' : ''}`;
    btn.dataset.season = s.id;
    btn.innerHTML = `<span>${s.label}</span><span class="swatch" style="background:${s.accent}"></span>`;
    btn.addEventListener('click', () => {
      activeSeasonId = s.id;
      const chosen = onSelectSeason(s.id);
      updateSeasonUI(chosen || s);
    });
    seasonRowEl.appendChild(btn);
  });

  function updateSeasonUI(s, customHour = s.defaultHour) {
    activeSeasonId = s.id;
    seasonRowEl.querySelectorAll('.season-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.season === s.id);
    });
    seasonTitleEl.textContent = s.title;
    seasonCaptionEl.textContent = s.subtitle;
    roomDotEl.style.background = s.accent;
    document.documentElement.style.setProperty('--accent', s.accent);
    updateHourAndNightUI(customHour);
  }

  hourSlider.addEventListener('input', () => {
    const h = parseFloat(hourSlider.value);
    updateHourAndNightUI(h);
    onChangeHour(h);
  });
  inkSlider.addEventListener('input', () => {
    const v = parseFloat(inkSlider.value);
    lastInkPercent = Math.round(v * 100);
    if (qualityMode !== 'lite') {
      inkLabel.textContent = `${lastInkPercent}%`;
    }
    onChangeOutline(v);
  });

  function setActiveMode(nextMode) {
    activeMode = nextMode;
    root.classList.toggle('tour-immersive', nextMode === 'tour');
    if (nextMode === 'tour') closePopovers();
    navBar.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === nextMode);
    });
  }

  navBar.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closePopovers();
      setActiveMode(btn.dataset.mode);
      onToggleMode(btn.dataset.mode);
    });
  });

  cutawayBtn.addEventListener('click', () => {
    cutawayActive = !cutawayActive;
    cutawayBtn.classList.toggle('active', cutawayActive);
    setPlacesOpen(false);
    onToggleCutaway(cutawayActive);
  });

  rooms.forEach((r) => {
    const btn = document.createElement('button');
    btn.className = `place-chip${r.id === activeRoomId ? ' active' : ''}`;
    btn.dataset.room = r.id;
    btn.textContent = r.name;
    btn.addEventListener('click', () => {
      setPlacesOpen(false);
      setActiveMode('walk');
      if (cutawayActive) {
        cutawayActive = false;
        cutawayBtn.classList.remove('active');
        onToggleCutaway(false);
      }
      onSelectRoom(r.id);
    });
    placesGrid.appendChild(btn);
  });

  function setActiveRoom(room) {
    activeRoomId = room.id;
    roomNameEl.textContent = room.name;
    placesGrid.querySelectorAll('[data-room]').forEach((b) => {
      b.classList.toggle('active', b.dataset.room === room.id);
    });
  }

  function setCutawayUI(enabled) {
    cutawayActive = enabled;
    cutawayBtn.classList.toggle('active', enabled);
  }

  // Minimap coordinate mapping for official church.draco.glb (x: -14..+20, z: -34.5..+24)
  const mapX = (wx) => ((wx + 14) / 34) * minimapCanvas.width;
  const mapZ = (wz) => ((wz + 34.5) / 58.5) * minimapCanvas.height;

  function drawMinimap(pose) {
    if (!minimapOpen) return;
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    mCtx.clearRect(0, 0, w, h);

    mCtx.fillStyle = '#f6f0e3';
    mCtx.fillRect(0, 0, w, h);

    // Side lawn wash (x = 8.4..16.9, z = -18.1..-0.3)
    mCtx.fillStyle = 'rgba(130, 174, 102, 0.36)';
    mCtx.fillRect(mapX(8.4), mapZ(-18.1), mapX(16.9) - mapX(8.4), mapZ(-0.3) - mapZ(-18.1));

    // Scooter canopy corridor
    mCtx.fillStyle = 'rgba(176, 198, 210, 0.34)';
    mCtx.fillRect(mapX(-9.2), mapZ(-21.0), mapX(-5.6) - mapX(-9.2), mapZ(-0.8) - mapZ(-21.0));

    // Sanctuary interior (x = -5.6..5.6, z = -16..0)
    mCtx.fillStyle = 'rgba(206, 192, 174, 0.48)';
    mCtx.fillRect(mapX(-5.6), mapZ(-16.0), mapX(5.6) - mapX(-5.6), mapZ(0) - mapZ(-16.0));

    // Expanded Backstage Room (x = 1.35..5.25, z = -20.3..-16.3)
    mCtx.fillStyle = 'rgba(218, 206, 190, 0.50)';
    mCtx.fillRect(mapX(1.35), mapZ(-20.3), mapX(5.25) - mapX(1.35), mapZ(-16.3) - mapZ(-20.3));

    // Widened Staircase Foyer (x = -2.15..5.25, z = -25.3..-20.3)
    mCtx.fillStyle = 'rgba(182, 206, 194, 0.42)';
    mCtx.fillRect(mapX(-2.15), mapZ(-25.3), mapX(5.25) - mapX(-2.15), mapZ(-20.3) - mapZ(-25.3));

    // Menorah Fellowship Lobby (x = 5.7..17.7, z = -32.7..-22.0)
    mCtx.fillStyle = 'rgba(224, 188, 132, 0.42)';
    mCtx.fillRect(mapX(5.7), mapZ(-32.7), mapX(17.7) - mapX(5.7), mapZ(-22.0) - mapZ(-32.7));

    // Crimson dot marking Taiwan Mountain Cherry (山櫻花) on courtyard lawn
    mCtx.fillStyle = 'rgba(220, 69, 116, 0.72)';
    mCtx.beginPath();
    mCtx.arc(mapX(9.8), mapZ(-8.7), 6.5, 0, Math.PI * 2);
    mCtx.fill();

    // Hand-drawn ink outlines
    mCtx.strokeStyle = '#53473d';
    mCtx.lineWidth = 2.6;
    mCtx.strokeRect(mapX(-5.6), mapZ(-16.0), mapX(5.6) - mapX(-5.6), mapZ(0) - mapZ(-16.0));
    mCtx.strokeRect(mapX(5.7), mapZ(-32.7), mapX(17.7) - mapX(5.7), mapZ(-22.0) - mapZ(-32.7));
    mCtx.lineWidth = 1.9;
    mCtx.strokeRect(mapX(-2.15), mapZ(-25.3), mapX(5.25) - mapX(-2.15), mapZ(-20.3) - mapZ(-25.3));

    // Subtle diagonal front gate line
    mCtx.lineWidth = 1.4;
    mCtx.beginPath();
    mCtx.moveTo(mapX(-3.2), mapZ(22.5));
    mCtx.lineTo(mapX(18.0), mapZ(10.5));
    mCtx.stroke();

    // Subtle labels
    mCtx.fillStyle = 'rgba(68, 56, 46, 0.78)';
    mCtx.font = 'bold 20px "Microsoft JhengHei", sans-serif';
    mCtx.textAlign = 'center';
    mCtx.fillText('禮拜堂', mapX(0), mapZ(-7.8));
    mCtx.font = 'bold 18px "Microsoft JhengHei", sans-serif';
    mCtx.fillText('門徒大樓', mapX(11.7), mapZ(-27.2));
    mCtx.font = '15px "Microsoft JhengHei", sans-serif';
    mCtx.fillText('梯間', mapX(1.6), mapZ(-22.5));
    mCtx.fillText('山櫻花', mapX(12.6), mapZ(-12.5));
    mCtx.fillText('前庭廣場', mapX(4.5), mapZ(9.0));

    // Player view cone & dot
    const px = mapX(pose.x);
    const pz = mapZ(pose.z);
    const lookAngle = -pose.yaw - Math.PI * 0.5;
    mCtx.save();
    mCtx.translate(px, pz);
    mCtx.rotate(lookAngle);
    mCtx.fillStyle = 'rgba(220, 69, 116, 0.28)';
    mCtx.beginPath();
    mCtx.moveTo(0, 0);
    mCtx.arc(0, 0, 32, -0.52, 0.52);
    mCtx.closePath();
    mCtx.fill();
    mCtx.restore();

    mCtx.fillStyle = '#c9436c';
    mCtx.strokeStyle = '#fffaf0';
    mCtx.lineWidth = 3;
    mCtx.beginPath();
    mCtx.arc(px, pz, 7.5, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.stroke();
  }

  setActiveRoom(rooms[0]);
  updateSeasonUI(seasons.spring);
  setQualityUI(qualityMode);

  return {
    setActiveRoom,
    setActiveMode,
    setCutawayUI,
    syncAtmosphereUI: updateSeasonUI,
    setHudHidden,
    setBgmPlayingUI,
    setQualityUI,
    setInvertLookUI,
    setOrientationUI,
    closePopovers,
    showToast,
    isHudHidden: () => hudHidden,
    openAboutCard,
    closeAboutCard,
    isAboutOpen: () => aboutOpen,
    openWelcomeCard,
    closeWelcomeCard,
    isWelcomeOpen: () => welcomeOpen,
    drawMinimap
  };
}
