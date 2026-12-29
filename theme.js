/* ═══════════════════════════════════════════════════════════
   공통 테마 (v11) — 어두운 쪽 Revolut 풍, 밝은 쪽 Wise 풍
   - 모드: 'auto'(폰 설정 따라감) · 'dark' · 'light' → localStorage 'bb-theme'
   - 같은 주소라 9개 앱이 같은 값을 씀. 한 곳에서 바꾸면 전부 바뀜
   - 각 앱은 <head>에서 이 파일을 먼저 불러야 화면 깜빡임이 없음
   - 그림(SVG)을 그리는 앱은 window.BBT 색을 쓰고, 테마가 바뀌면 다시 그림
   ═══════════════════════════════════════════════════════════ */
(function () {
  var FONT = "'Pretendard Variable','Pretendard','Inter',-apple-system,'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',sans-serif";
  var THEMES = {
    dark: { // Revolut 풍: 완전 검정 · 코발트 보라 · 둥근 20px
      name: 'Revolut', dark: 1,
      bg: '#000000', s: '#16181a', s2: '#1f2226', b: '#26292d',
      fg: '#ffffff', fg2: '#c9c9cd', fg3: '#8d969e',
      acc: '#494fdf', accText: '#7b80ff', onAcc: '#ffffff', viz: '#7b80ff',
      g: '#5cbf2a', r: '#e23b4a', radius: 20,
      cat: { invest: '#00d4a0', lock: '#f5c451', house: '#7aa7ff', debt: '#ff5c70' }
    },
    light: { // Wise 풍: 세이지 바탕 · 연두 · 둥근 20px
      name: 'Wise', dark: 0,
      bg: '#e8ebe6', s: '#ffffff', s2: '#f0f2ee', b: '#d6dad3',
      fg: '#0e0f0c', fg2: '#454745', fg3: '#868685',
      acc: '#9fe870', accText: '#163300', onAcc: '#163300', viz: '#3c9a1f',
      g: '#2ead4b', r: '#d03238', radius: 20,
      cat: { invest: '#0e9f6e', lock: '#c27c0e', house: '#2563eb', debt: '#e11d48' }
    }
  };
  var KEY = 'bb-theme';
  function mode() { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } }
  function sysDark() { return !window.matchMedia || window.matchMedia('(prefers-color-scheme: dark)').matches; }
  function resolved() { var m = mode(); return m === 'auto' ? (sysDark() ? 'dark' : 'light') : m; }

  function css(t) {
    var L = !t.dark, c = t.cat, R = t.radius;
    var shadow = L ? 'box-shadow:0 1px 2px rgba(14,15,12,.05),0 2px 8px rgba(14,15,12,.04);' : '';
    return ':root{' +
      // 공통 이름 (메인 · 부부 자금 · 대부분 앱)
      '--bg:' + t.bg + ';--bg2:' + t.s + ';--bg3:' + t.s2 + ';--border:' + t.b + ';--border2:' + t.b + ';--accent2:' + t.accText + ';--viz:' + t.viz + ';--on-accent:' + t.onAcc + ';--acc-fill:' + t.acc + ';--mint:' + t.g + ';--pink:' + (L ? '#d6407f' : '#ff80ab') + ';--up:' + (L ? '#e0312f' : '#ff4d4f') + ';--down:' + (L ? '#2563eb' : '#4d8dff') + ';--fg:' + t.fg + ';--fg2:' + t.fg2 + ';--fg3:' + t.fg3 + ';' +
      '--accent:' + t.accText + ';--green:' + t.g + ';--red:' + t.r + ';--blue:' + c.house + ';--amber:' + c.lock + ';' +
      // 자산관리 이름
      '--surface:' + t.s + ';--surface2:' + t.s2 + ';--text:' + t.fg + ';--muted:' + t.fg3 + ';--total:' + t.accText + ';' +
      '--invest:' + c.invest + ';--lock:' + c.lock + ';--house:' + c.house + ';--debt:' + c.debt + ';' +
      '--invest-bg:' + c.invest + '14;--lock-bg:' + c.lock + '14;--house-bg:' + c.house + '14;--debt-bg:' + c.debt + '14;' +
      '--sans:' + FONT + ';--mono:' + FONT + ';color-scheme:' + (t.dark ? 'dark' : 'light') + '}' +
      'html,body{background:' + t.bg + '!important;color:' + t.fg + '}' +
      'body,body *{font-family:' + FONT + '!important;letter-spacing:-.01em}' +
      'body *{font-variant-numeric:tabular-nums}' +
      // 카드
      '.app-card,.backup-hub,.ov,.card,.bb-card,.sheet,[class*="-card"]{border-radius:' + R + 'px!important}' +
      '.app-card,.card,.ov,.bb-card,.backup-hub{border:1px solid ' + t.b + '!important;background:' + t.s + '!important;' + shadow + '}' +
      '.card-debt,.card-invest,.card-lock,.card-house{border-left-width:1px!important}' +
      '.ov{border-top:1px solid ' + t.b + '!important}' +
      '.grp .app-card{border-left:1px solid ' + t.b + '!important}.grp-k{color:' + t.fg + '!important}' +
      '.app-card-name{font-weight:600!important;letter-spacing:-.02em}' +
      '.card-total,.ov-cv{font-weight:700!important}' +
      // 상단바 · 버튼
      '.bb-topbar,.topbar,.ad-header,.bb-header{background:' + t.bg + '!important;border-bottom:1px solid ' + t.b + '!important;box-shadow:none!important}' +
      '.bb-home-btn,.topbar-back,.bb-ver-btn,.topbar-ver-btn,.bb-topbar-right>div>button,.th-btn{background:' + t.s2 + '!important;border:1px solid ' + t.b + '!important;color:' + t.fg2 + '!important;border-radius:999px!important}' +
      '.topbar-title,.bb-logo{color:' + t.fg + '!important;font-weight:700!important;letter-spacing:-.02em!important}.bb-logo span{color:' + t.fg3 + '!important}' +
      '#verPopup,.bb-ver-popup{background:' + t.s + '!important;border-color:' + t.b + '!important;box-shadow:0 8px 24px rgba(0,0,0,' + (L ? '.12' : '.6') + ')!important}' +
      '.tag,.bb-card-tag,.auto-badge{color:' + t.accText + '!important;border:0!important;background:' + t.viz + '1f!important;border-radius:6px!important}' +
      '.net-toggle-wrap{border-radius:999px!important;overflow:hidden}' +
      '.net-toggle-opt.active{background:' + t.acc + '!important;color:' + t.onAcc + '!important;border-radius:999px!important}' +
      '.add-btn,.bb-btn{border-radius:999px!important}' +
      '.bdg{background:' + t.r + '!important;box-shadow:0 0 0 2px ' + t.bg + '!important}' +
      // 부부 자금
      '.tabs{border-radius:' + R + 'px!important;overflow:hidden;background:' + t.s2 + '!important;border:0!important;padding:3px}' +
      '.tabs button{border:0!important;border-radius:' + (R - 3) + 'px!important;background:transparent!important;color:' + t.fg3 + '!important}' +
      '.tabs button.on{background:' + t.s + '!important;color:' + t.fg + '!important;box-shadow:0 1px 3px rgba(0,0,0,.15)}' +
      '.per button{border-radius:999px!important;border-color:' + t.b + '!important}' +
      '.per button.on,.opts button.on{border-color:' + t.accText + '!important;color:' + t.accText + '!important;background:' + t.viz + '1a!important}' +
      '.balbox,.grp.hl{background:' + t.s2 + '!important}' +
      '.fab,.btn.pri{background:' + t.acc + '!important;border-color:' + t.acc + '!important;color:' + t.onAcc + '!important;border-radius:999px!important}' +
      '.qamt button,.mini{border-color:' + t.b + '!important;color:' + t.fg + '!important;border-radius:999px!important;background:' + t.s + '!important}' +
      '.net-total::before{display:none}' +
      // 테마 버튼
      '.th-btn{font-size:13px;line-height:1;padding:5px 9px;cursor:pointer;margin-right:6px}';
  }

  var styleEl = null;
  function apply() {
    var k = resolved(), t = THEMES[k];
    window.BBT = t;
    document.documentElement.setAttribute('data-theme', k);
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'bb-theme-css'; }
    styleEl.textContent = css(t);
    // <style>들보다 뒤에 와야 덮어씀 → head 끝, body가 생기면 body 끝으로
    (document.body || document.head).appendChild(styleEl);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', t.bg);
  }
  // 폰트 (Pretendard, 한글 포함)
  if (!document.getElementById('bb-font')) {
    var l = document.createElement('link'); l.id = 'bb-font'; l.rel = 'stylesheet';
    l.href = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
    document.head.appendChild(l);
  }
  apply();
  document.addEventListener('DOMContentLoaded', function () { apply(); if (window.bbThemeRedraw) window.bbThemeRedraw(); addBtn(); });

  // 모드 바꾸기: 자동 → 다크 → 라이트 → 자동
  var NEXT = { auto: 'dark', dark: 'light', light: 'auto' }, ICON = { auto: '◐', dark: '🌙', light: '☀️' }, LBL = { auto: '폰 설정 따라감', dark: '어두운 테마', light: '밝은 테마' };
  function setMode(m) {
    try { localStorage.setItem(KEY, m); } catch (e) {}
    apply(); if (window.bbThemeRedraw) window.bbThemeRedraw(); updBtn();
    toast(LBL[m]);
  }
  function updBtn() { var b = document.getElementById('thBtn'); if (b) { b.textContent = ICON[mode()]; b.title = LBL[mode()]; } }
  function addBtn() { // 메인 화면 상단바에만 버튼
    var host = document.querySelector('.bb-topbar-right'); if (!host || document.getElementById('thBtn')) return;
    var b = document.createElement('button'); b.id = 'thBtn'; b.className = 'th-btn';
    b.onclick = function () { setMode(NEXT[mode()]); };
    host.insertBefore(b, host.firstChild); updBtn();
  }
  function toast(s) {
    var d = document.createElement('div'); d.textContent = s;
    d.style.cssText = 'position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:' + BBT.fg + ';color:' + BBT.bg + ';padding:9px 16px;border-radius:999px;font-size:13px;font-weight:600;z-index:99999;opacity:.95';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1300);
  }
  // 폰 설정이 바뀌면 (자동일 때) 따라감
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var on = function () { if (mode() === 'auto') { apply(); if (window.bbThemeRedraw) window.bbThemeRedraw(); } };
    if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on);
  }
  // 다른 앱에서 바꾸고 돌아왔을 때
  window.addEventListener('storage', function (e) { if (e.key === KEY) { apply(); if (window.bbThemeRedraw) window.bbThemeRedraw(); updBtn(); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { apply(); if (window.bbThemeRedraw) window.bbThemeRedraw(); updBtn(); } });
  window.bbTheme = { mode: mode, set: setMode, themes: THEMES };
  // 캔버스처럼 CSS 변수를 못 쓰는 곳에서 쓰는 실제 색값
  window.TC = function (k) { return (window.BBT || THEMES.dark)[k]; };
})();
