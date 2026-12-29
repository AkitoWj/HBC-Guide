export function createHud({
  root,
  rooms,
  seasons,
  onSelectSeason,
  onChangeHour,
  onChangeOutline,
  onSelectRoom,
  onToggleMode,
  onToggleCutaway,
  onReplayTour,
  onToggleNight,
  onJoystickMove,
  onToggleBgm
}) {
  let activeSeasonId = 'spring';
  let activeRoomId = 'gate';
  let activeMode = 'walk';
  let cutawayActive = false;
  let aboutOpen = false;
  let hudHidden = false;

  root.innerHTML = `
    <div class="hud-top-actions">
      <button class="wc-card hud-top-pill bgm-btn" id="hud-bgm-btn" aria-label="切換背景音樂">♪ 音樂</button>
      <button class="wc-card hud-top-pill" id="hud-toggle-ui-btn" aria-label="切換選單顯示">隱藏選單</button>
    </div>

    <div class="wc-card hud-brand">
      <div class="brand-title">新竹浸信會 <span class="en">HBC</span></div>
      <div class="room-badge">
        <span class="room-dot" id="hud-room-dot"></span>
        <span id="hud-room-name">正門廣場</span>
      </div>
      <div class="room-desc" id="hud-room-desc"></div>
    </div>

    <div class="wc-card hud-atmosphere">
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

      <div class="slider-group">
        <div class="section-label">
          <span>手繪速寫線條</span>
          <span id="hud-ink-label">52%</span>
        </div>
        <input type="range" class="wc-slider ink" id="hud-ink-slider" min="0" max="0.9" step="0.02" value="0.52" />
      </div>
    </div>

    <div class="wc-card hud-minimap">
      <div class="minimap-title">平面導覽圖</div>
      <canvas id="minimap-canvas" width="312" height="340"></canvas>
    </div>

    <div class="hud-joystick" id="hud-joystick" aria-label="移動搖桿">
      <div class="joystick-knob" id="hud-joystick-knob"></div>
    </div>

    <div class="hud-bottom">
      <div class="wc-card nav-bar" id="hud-nav-bar">
        <button class="pill-btn active" data-mode="walk">散步觀看</button>
        <button class="pill-btn" data-mode="tour">▶ 自動巡禮</button>
        <button class="pill-btn" data-mode="dollhouse">空中鳥瞰</button>
        <button class="pill-btn" id="hud-cutaway-btn">剖面俯視</button>
        <button class="pill-btn about-trigger-btn" id="hud-about-btn">關於</button>
        <span class="pill-sep"></span>
      </div>
      <div class="hint-bar">WASD / 方向鍵移動 · 拖曳旋轉視角 · 點擊地面自動前往 · 巡禮中按方向鍵可自由漫步</div>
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
  `;

  const roomNameEl = root.querySelector('#hud-room-name');
  const roomDescEl = root.querySelector('#hud-room-desc');
  const roomDotEl = root.querySelector('#hud-room-dot');
  const seasonRowEl = root.querySelector('#hud-season-row');
  const seasonTitleEl = root.querySelector('#hud-season-title');
  const seasonCaptionEl = root.querySelector('#hud-season-caption');
  const hourSlider = root.querySelector('#hud-hour-slider');
  const hourLabel = root.querySelector('#hud-hour-label');
  const inkSlider = root.querySelector('#hud-ink-slider');
  const inkLabel = root.querySelector('#hud-ink-label');
  const navBar = root.querySelector('#hud-nav-bar');
  const cutawayBtn = root.querySelector('#hud-cutaway-btn');
  const toggleUiBtn = root.querySelector('#hud-toggle-ui-btn');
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
  const minimapCanvas = root.querySelector('#minimap-canvas');
  const mCtx = minimapCanvas.getContext('2d');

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
    if (e.code === 'Escape' && aboutOpen) {
      closeAboutCard();
    } else if (e.code === 'KeyH' && !aboutOpen && e.target.tagName !== 'INPUT') {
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
    toggleUiBtn.textContent = hudHidden ? '☰ 顯示選單' : '隱藏選單';
  }
  toggleUiBtn.addEventListener('click', () => setHudHidden(!hudHidden));

  // Virtual thumb-joystick for mobile walking
  let joyPointerId = null;
  let joyCenterX = 0;
  let joyCenterY = 0;
  const JOY_RADIUS = 38;
  function updateJoystickFromPointer(clientX, clientY) {
    const dx = clientX - joyCenterX;
    const dy = clientY - joyCenterY;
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
    joystickEl.setPointerCapture(e.pointerId);
    updateJoystickFromPointer(e.clientX, e.clientY);
  });
  joystickEl.addEventListener('pointermove', (e) => {
    if (joyPointerId !== e.pointerId) return;
    e.stopPropagation();
    updateJoystickFromPointer(e.clientX, e.clientY);
  });
  joystickEl.addEventListener('pointerup', (e) => {
    if (joyPointerId !== e.pointerId) return;
    e.stopPropagation();
    resetJoystick();
  });
  joystickEl.addEventListener('pointercancel', resetJoystick);

  function updateHourAndNightUI(h) {
    const isNight = h >= 18.4 || h <= 6.3;
    hourSlider.value = h.toFixed(1);
    hourLabel.textContent = isNight ? `${formatHour(h)} · 夜景` : formatHour(h);
    nightBtn.classList.toggle('active', isNight);
    nightBtn.textContent = isNight ? '☀ 回到日間' : '🌙 夜景模式';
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
    inkLabel.textContent = `${Math.round(v * 100)}%`;
    onChangeOutline(v);
  });

  function setActiveMode(nextMode) {
    activeMode = nextMode;
    navBar.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === nextMode);
    });
  }

  navBar.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveMode(btn.dataset.mode);
      onToggleMode(btn.dataset.mode);
    });
  });

  cutawayBtn.addEventListener('click', () => {
    cutawayActive = !cutawayActive;
    cutawayBtn.classList.toggle('active', cutawayActive);
    onToggleCutaway(cutawayActive);
  });

  rooms.forEach((r) => {
    const btn = document.createElement('button');
    btn.className = `pill-btn${r.id === activeRoomId ? ' active' : ''}`;
    btn.dataset.room = r.id;
    btn.textContent = r.name;
    btn.addEventListener('click', () => {
      setActiveMode('walk');
      if (cutawayActive) {
        cutawayActive = false;
        cutawayBtn.classList.remove('active');
        onToggleCutaway(false);
      }
      onSelectRoom(r.id);
    });
    navBar.appendChild(btn);
  });

  function setActiveRoom(room) {
    activeRoomId = room.id;
    roomNameEl.textContent = room.name;
    roomDescEl.textContent = room.desc;
    navBar.querySelectorAll('[data-room]').forEach((b) => {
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

  return {
    setActiveRoom,
    setActiveMode,
    setCutawayUI,
    syncAtmosphereUI: updateSeasonUI,
    setHudHidden,
    setBgmPlayingUI,
    isHudHidden: () => hudHidden,
    openAboutCard,
    closeAboutCard,
    isAboutOpen: () => aboutOpen,
    drawMinimap
  };
}
