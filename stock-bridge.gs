/**
 * 주식 모니터링 ↔ 나무증권 PLUG 중간 다리 (Google Apps Script)
 * 이 파일이 바뀌면 깃허브가 자동으로 새 버전 배포 (.github/workflows/deploy-bridge.yml)
 *
 * 설정 방법
 *  1) script.google.com → 새 프로젝트 → 이 코드를 통째로 붙여넣기
 *  2) 왼쪽 톱니바퀴(프로젝트 설정) → 맨 아래 "스크립트 속성"에 3개 추가
 *       NH_APP_KEY     : 나무 PLUG 앱키
 *       NH_APP_SECRET  : 나무 PLUG 앱시크릿
 *       BRIDGE_PASS    : 앱과 맞출 비밀코드 (아무 문자열, 예: 영문+숫자 12자리)
 *       EXTRA_ACCTS    : (선택) 계좌 목록에 안 나오는 계좌번호를 쉼표로 (예: 연금저축·ISA 전체 번호)
 *  3) 오른쪽 위 "배포" → "새 배포" → 유형 "웹 앱"
 *       실행 사용자: 나 / 액세스 권한: 모든 사용자 → 배포 → 권한 허용
 *  4) 나온 웹 앱 URL(…/exec)을 앱 설정에 붙여넣기
 *
 * 키는 이 스크립트 속성에만 저장됩니다. 앱 코드나 GitHub에는 들어가지 않아요.
 * 조회 전용입니다. 주문 기능은 없습니다.
 */

var BASE = 'https://api.nhplug.com:8443';

function doGet(e) {
  var p = (e && e.parameter) || {};
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('BRIDGE_PASS') || p.pass !== props.getProperty('BRIDGE_PASS')) {
    return out({ ok: false, error: 'pass' });
  }
  try {
    if (p.action === 'ping') return out({ ok: true, ts: new Date().toISOString(), v: 6 });
    if (p.action === 'hist') return out({ ok: true, raw: rawHist(String(p.code || '').toUpperCase()) }); // 진단용
    if (p.action === 'raw') return out(rawCall(p.path, p['in'])); // 진단용: 조회 API만
    // 부부 자금 흐름: 토스 모임통장 알림 받기(MacroDroid) · 대기 목록 · 확인 처리
    // 팔로우 트래커: 계좌 하나(앞 5자리, 예 202-01)의 보유 수량만 빠르게 (시세 없이)
    if (p.action === 'holdings') return out(holdingsOf(String(p.acct || '')));
    // 속슬 트래커: 한 종목의 지난 일별 종가 (하루 한 번 받아 둔 것 재사용)
    if (p.action === 'closes') { var ce = [], cc = String(p.code || 'SOXL').toUpperCase(), ch = histAll([cc], ce)[cc] || { d: [], c: [] }, cn = Math.min(Math.max(+p.n || 40, 1), HIST_N); return out({ ok: true, code: cc, d: ch.d.slice(-cn), c: ch.c.slice(-cn), errors: ce }); }
    // 메인 화면 배지용: 토스 대기 건수 + SOXL 최근 거래일 (시세 조회 없이 가볍게)
    if (p.action === 'badges') { var be = [], bh = histAll(['SOXL'], be).SOXL || { d: [] }; return out({ ok: true, cq: cashList().items.length, soxl: bh.d.slice(-40), errors: be }); }
    if (p.action === 'cashpush') return out(cashPush(p.t, p.b));
    if (p.action === 'cashq') return out(cashList());
    if (p.action === 'cashack') return out(cashAck(String(p.ids || '').split(',')));
    var watch = (p.w || '').split(',').map(function (s) { return s.trim(); }).filter(String);
    return out(portfolio(watch));
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ── 토큰: 24시간 유효 → 23시간 동안 재사용, 401일 때만 재발급 ── */
function token(force) {
  var props = PropertiesService.getScriptProperties();
  var t = props.getProperty('NH_TOKEN'), exp = Number(props.getProperty('NH_TOKEN_EXP') || 0);
  if (!force && t && Date.now() < exp) return t;
  var form = { grant_type: 'client_credentials', scope: 'oob', appkey: props.getProperty('NH_APP_KEY'), appsecretkey: props.getProperty('NH_APP_SECRET') };
  // 키를 주소가 아닌 본문에 실어 보냄 (오류 메시지·로그에 키가 찍히지 않게). 안 되면 예전 방식으로 한 번 더
  var res = UrlFetchApp.fetch(BASE + '/oauth2/token', { method: 'post', payload: form, muteHttpExceptions: true }), j = {};
  try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (!j.access_token) {
    var q = Object.keys(form).map(function (k) { return k + '=' + encodeURIComponent(form[k]); }).join('&');
    res = UrlFetchApp.fetch(BASE + '/oauth2/token?' + q, { method: 'post', contentType: 'application/x-www-form-urlencoded', muteHttpExceptions: true });
    try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) { j = {}; }
  }
  if (!j.access_token) throw new Error('토큰 발급 실패 (' + res.getResponseCode() + ') ' + (j.rsp_msg || j.error_description || ''));
  props.setProperty('NH_TOKEN', j.access_token);
  props.setProperty('NH_TOKEN_EXP', String(Date.now() + 23 * 3600 * 1000));
  return j.access_token;
}

/* ── 초당 5건 한도: 최근 1초 안에 보낸 건수를 세서 넘지 않게 ── */
var stamps = [];
function slot(n) {
  for (;;) {
    var now = Date.now();
    stamps = stamps.filter(function (t) { return now - t < 1050; });
    if (stamps.length + n <= 5) { for (var i = 0; i < n; i++) stamps.push(now); return; }
    Utilities.sleep(1060 - (now - stamps[0]));
  }
}
function req(path, input, extraHeaders, tk) {
  return { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: Object.assign({ Authorization: 'Bearer ' + tk }, extraHeaders || {}), payload: JSON.stringify({ Input_0: input || {} }) };
}
// 응답 해석. 토큰 문제(401·토큰 오류 메시지)면 'token', 한도 초과면 'busy'
function parse(res) {
  var code = res.getResponseCode();
  if (code === 401) return 'token';
  if (code === 429) return 'busy';
  var j = {}; try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) { j = { rsp_msg: '응답 해석 실패 (' + code + ')' }; }
  // 진짜 토큰 오류일 때만 (예: "유효하지 않은 token", "토큰이 만료"). "토큰정보에 발급된 계좌정보…" 같은 계좌 오류는 제외
  var m = String(j.rsp_msg || j.error_description || '');
  if (/유효하지\s*않은\s*(token|토큰)|(token|토큰).{0,6}(만료|expired)|invalid.?token/i.test(m)) return 'token';
  var hd = res.getHeaders ? res.getHeaders() || {} : {};
  Object.keys(hd).forEach(function (k) { var l = k.toLowerCase(); if (l === 'cts' || l === 'cts_flag') j['_' + l] = hd[k]; });
  return j;
}
function call(path, input, extraHeaders) {
  var forceNew = false;
  for (var attempt = 0; attempt < 3; attempt++) {
    slot(1);
    var j = parse(UrlFetchApp.fetch(BASE + path, req(path, input, extraHeaders, token(forceNew))));
    if (j === 'token') { if (forceNew) break; forceNew = true; continue; } // 토큰 만료 → 재발급 후 한 번만 재시도
    if (j === 'busy') { Utilities.sleep(600); continue; } // 한도 초과 → 쉬었다가
    return j;
  }
  return { rsp_msg: '호출 실패: ' + path };
}
/* 여러 건을 5건씩 동시에 (각 묶음 사이 1초). 실패한 건만 하나씩 다시 */
function callMany(list) {
  var outs = [];
  for (var i = 0; i < list.length; i += 5) {
    var chunk = list.slice(i, i + 5), tk = token(false);
    slot(chunk.length);
    var rs = UrlFetchApp.fetchAll(chunk.map(function (q) { var r = req(q[0], q[1], q[2], tk); r.url = BASE + q[0]; return r; }));
    rs.forEach(function (r, k) { var j = parse(r); outs.push(typeof j === 'object' ? j : call(chunk[k][0], chunk[k][1], chunk[k][2])); });
  }
  return outs;
}
/* 연속조회: 응답 헤더 cts_flag=Y 이면 cts·cts_flag 를 다음 요청 헤더에 실어 다음 페이지 (최대 10쪽) */
function callAll(path, input, first) {
  first = first || call(path, input);
  var list = arr(first.Output_1), r = first, prev = null;
  for (var page = 1; page < 10 && r._cts_flag === 'Y' && r._cts && r._cts !== prev; page++) {
    prev = r._cts;
    r = call(path, input, { cts: r._cts, cts_flag: 'Y' });
    list = list.concat(arr(r.Output_1));
  }
  first.Output_1 = list;
  first._pages = page;
  return first;
}

function ok(r) { return arr(r.Output_1).length > 0 || String(r.rsp_cd || '') === '00000' || /완료/.test(r.rsp_msg || ''); }
/* 진단용: 조회(inquiry·quote) API와 계좌 목록만 호출 가능. 주문 API는 막아 둠 */
function rawCall(path, input) {
  path = String(path || '');
  if (!(path === '/n2/acctinfo' || /^\/[a-z0-9]+\/(inquiry|quote)\/[A-Za-z0-9\/]+$/.test(path)) || /order/i.test(path)) return { ok: false, error: '허용되지 않은 경로' };
  var inp = {}; try { inp = JSON.parse(input || '{}'); } catch (e) { return { ok: false, error: 'in 은 JSON 이어야 해요' }; }
  return { ok: true, path: path, res: call(path, inp) };
}
function num(v) { var n = Number(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
function arr(v) { return v == null ? [] : (Array.isArray(v) ? v : [v]); }
function isKr(code) { return /^[0-9][0-9A-Z]{5}$/.test(code); }

function portfolio(watch) {
  var T0 = Date.now(), t = {}, errors = [], holdings = [];
  var acc = call('/n2/acctinfo', {});
  // 01=일반 · 02=주문대리인 (03=모의투자는 제외). 연금저축·ISA는 나무 PLUG 계좌 목록에 나오지 않음
  var accts = arr(acc.Output_0).filter(function (a) { return a.acct_type === '01' || a.acct_type === '02'; });
  var acctInfo = [], have = {};
  if (!accts.length) errors.push('계좌 목록 없음: ' + (acc.rsp_msg || ''));
  accts.forEach(function (a) { have[String(a.acct_no).replace(/[^0-9]/g, '')] = 1; });
  // 목록에 없는 계좌(연금저축·ISA 등)도 직접 시도
  String(PropertiesService.getScriptProperties().getProperty('EXTRA_ACCTS') || '').split(',').forEach(function (x) {
    x = x.replace(/[^0-9]/g, '');
    if (x && !have[x]) { accts.push({ acct_no: x, acct_type: 'extra' }); have[x] = 1; }
  });

  // 잔고: 모든 계좌의 국내·해외 첫 페이지를 한꺼번에 → 다음 페이지가 있는 것만 이어서
  var KR_BAL = '/krstock/inquiry/v1/balance', US_BAL = '/gbstock/inquiry/v1/balance';
  function krIn(a, mk) { return { act_no: a.acct_no, bnc_bse_cd: '5', ltg_aot_dit_cd: '1', aet_bse: '2', qut_dit_cd: mk, aly_qut_cd: '2' }; }
  function usIn(a) { return { act_no: a.acct_no, qut_iqr_dit_cd: '9', fc_sec_trd_nat_cd: '200', cur_cd: 'USD', xns_dit_cd: '0' }; }
  var firsts = callMany([].concat.apply([], accts.map(function (a) { return [[KR_BAL, krIn(a, 'UNT')], [US_BAL, usIn(a)]]; })));
  accts.forEach(function (a, i) {
    var no = String(a.acct_no).replace(/[^0-9]/g, ''), tail = no.slice(0, 3) + '-' + no.slice(3, 5); // 앞 5자리 (예: 202-01)
    var nKr = 0, nUs = 0;
    var kr = callAll(KR_BAL, krIn(a, 'UNT'), firsts[i * 2]);
    if (!ok(kr)) { // 통합 조회가 안 되면 KRX 기준으로 한 번 더
      var kr2 = callAll(KR_BAL, krIn(a, 'KRX'));
      if (ok(kr2)) kr = kr2;
    }
    arr(kr.Output_1).forEach(function (h) {
      var q = num(h.itg_bnc_qty); if (!q) return;
      nKr++; holdings.push({ mkt: 'KR', code: String(h.iem_cd).replace(/^A/, ''), name: h.iem_nm, qty: q, avg: num(h.phs_pr), acct: tail });
    });
    var gb = callAll(US_BAL, usIn(a), firsts[i * 2 + 1]);
    arr(gb.Output_1).forEach(function (h) {
      var q = num(h.cns_bse_bnc_qty); if (!q) return;
      nUs++; holdings.push({ mkt: 'US', code: String(h.iem_cd).trim(), name: h.iem_nm, qty: q, avg: num(h.fc_avg_phs_pr || h.fc_phs_uit_pr), acct: tail });
    });
    var ks = kr.Output_0 || {}, us = gb.Output_0 || {};
    acctInfo.push({ acct: tail, type: a.acct_type, kr: nKr, us: nUs, pages: [kr._pages, gb._pages], krMsg: kr.rsp_msg, usMsg: gb.rsp_msg,
      krCd: kr.rsp_cd, usCd: gb.rsp_cd, cashKr: num(ks.dca), cashUs: num(us.fc_dca), totKr: num(ks.tot_aet_amt), totUs: num(us.tot_aet_amt), evalKr: num(ks.tot_eal_amt), evalUsKrw: num(us.eal_amt_sum) });
  });
  t.acct = Date.now() - T0;

  // 시세: 보유 + 관심 종목 (중복 제거). 장이 닫혀 있으면 값이 안 바뀌니 저장해 둔 값 사용 (최대 6시간)
  var codes = {};
  holdings.forEach(function (h) { codes[h.code] = 1; });
  watch.forEach(function (c) { codes[c.toUpperCase()] = 1; });
  var all = Object.keys(codes), quotes = {}, fx = 0, cache = CacheService.getScriptCache();
  var closedKr = !openKr(), closedUs = !openUs(), keep = {};
  var saved = cache.getAll(all.map(function (c) { return 'Q_' + c; })) || {};
  var need = all.filter(function (c) {
    var v = saved['Q_' + c];
    if (v && (isKr(c) ? closedKr : closedUs)) { try { quotes[c] = JSON.parse(v); return false; } catch (e) {} }
    return true;
  });
  t.cached = all.length - need.length;
  var qs = callMany(need.map(function (c) {
    return isKr(c) ? ['/krstock/quote/v1/currentPrice', { market_cd: 'UNT', iem_cd: c }] : ['/gbstock/quote/v1/current', { iem_cd: c }];
  }));
  need.forEach(function (c, i) {
    var r = qs[i], o = r.Output_0 || {};
    if (isKr(c)) {
      if (o.stck_prpr) quotes[c] = { mkt: 'KR', name: o.iem_nm, price: num(o.stck_prpr), prev: num(o.stck_prdy_clpr) };
      else errors.push(c + ': ' + (r.rsp_msg || '시세 없음'));
    } else {
      if (o.trdprc) quotes[c] = { mkt: 'US', name: o.iem_nm, price: num(o.trdprc), prev: num(o.hst_trdprc),
          base: num(o.base_prc), rclose: num(o.r_base_prc), sess: o.marketperiod_cls || '', qt: String(o.date || '') + ' ' + String(o.time || ''), fx: num(o.currency_prc) }; // 정규장 종가·장 구분 (프리·애프터 구분용)
      else errors.push(c + ': ' + (r.rsp_msg || '시세 없음'));
    }
    if (quotes[c] && (isKr(c) ? closedKr : closedUs)) keep['Q_' + c] = JSON.stringify(quotes[c]);
  });
  if (Object.keys(keep).length) try { cache.putAll(keep, 21600); } catch (e) {}
  all.forEach(function (c) { if (!fx && quotes[c] && quotes[c].fx) fx = quotes[c].fx; });
  if (!fx) { // 미국 종목이 하나도 없을 때 환율만 따로
    var r3 = call('/gbstock/quote/v1/current', { iem_cd: 'SPY' });
    fx = num((r3.Output_0 || {}).currency_prc);
  }
  t.quote = Date.now() - T0 - t.acct;
  var hist = histAll(Object.keys(quotes), errors);
  t.hist = Date.now() - T0 - t.acct - t.quote;
  t.total = Date.now() - T0;
  return { ok: true, v: 6, accts: acctInfo, ts: new Date().toISOString(), fx: fx, holdings: holdings, quotes: quotes, hist: hist, errors: errors, t: t };
}

/* 장 열림 판단 (휴일은 모름 → 휴일엔 그냥 새로 받음) */
function hm(tz) { var d = new Date(); return { w: Number(Utilities.formatDate(d, tz, 'u')), t: Number(Utilities.formatDate(d, tz, 'HHmm')) }; }
function openKr() { var x = hm('Asia/Seoul'); return x.w <= 5 && x.t >= 750 && x.t < 2010; } // 넥스트레이드 08:00~20:00 포함
function openUs() { // 미국 주간거래(한국 낮)까지 있어서 사실상 평일 내내 → 미국 시간 기준 금 20시 ~ 일 19시만 닫힘
  var x = hm('America/New_York');
  return !(x.w === 6 || (x.w === 5 && x.t >= 2000) || (x.w === 7 && x.t < 1900));
}

/* ── 일별 종가 (이평선 계산용) ──
 * 오늘 이전 종가만 최대 260개, 오래된 순서. 하루 한 번만 받고 스크립트 속성에 보관 */
var HIST_N = 260; // 약 1년 (거래일)
function todayOf(code) {
  if (isKr(code)) return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
  // 미국: 장 마감(16시 ET) 이후는 다음 거래일 기준 → 그날 종가까지 지난 종가로 포함
  return Utilities.formatDate(new Date(Date.now() + 8 * 3600 * 1000), 'America/New_York', 'yyyyMMdd');
}
function normDate(d) { // '26/11/30' · '20261130' · '2026-11-30' → 20261130
  d = String(d || '').replace(/[^0-9]/g, '');
  return d.length === 6 ? '20' + d : d;
}
function krPeriod(code, mk) { return ['/krstock/quote/v1/period', { market_cd: mk, iem_cd: code, edate: todayOf(code), array_cnt: String(HIST_N + 5), gubun: '1', today_cls_code: '0', fake_tick: '1', view_main_yn: 'Y' }]; }
function usPeriod(code) { return ['/gbstock/quote/v1/period', { iem_cd: code, end_dt: todayOf(code), count: String(HIST_N + 5), maxavg: '0', gubun: '3', xtick: '0001', today_cls: '0', market_cls: '1' }]; }
function krRows(r) { return arr(r.Output_1).map(function (o) { return [normDate(o.bsop_date), num(o.stck_clpr || o.stck_prpr)]; }); }
// Output_0 = 요약 1건, Output_1 = 일봉 목록 (trade_date, close_prc)
function usRows(r) { return arr(r.Output_1).map(function (o) { return [normDate(o.trade_date || o.bsop_date), num(o.close_prc)]; }); }
function tidy(code, rows) {
  var seen = {}, today = todayOf(code);
  rows = rows.filter(function (x) { if (!x[0] || !x[1] || x[0] >= today || seen[x[0]]) return false; seen[x[0]] = 1; return true; })
    .sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).slice(-HIST_N);
  return { d: rows.map(function (x) { return x[0]; }), c: rows.map(function (x) { return x[1]; }) };
}
// 오늘 아직 안 받은 종목만 한꺼번에. KR은 KRX 기준 (통합 UNT는 일부 종목이 최근 몇 달만 나옴) → 부족하면 UNT → 그래도 없으면 일자별 시세
function histAll(codes, errors) {
  var props = PropertiesService.getScriptProperties(), all = props.getProperties(), out = {}, rows = {}, put = {};
  var need = codes.filter(function (c) {
    if (all['H_' + c]) props.deleteProperty('H_' + c); // 옛 저장본 정리
    try { var s = JSON.parse(all['H2_' + c] || 'null'); if (s && s.day === todayOf(c)) { out[c] = s.h; return false; } } catch (e) {}
    return true;
  });
  var kr = need.filter(isKr), us = need.filter(function (c) { return !isKr(c); });
  var rs = callMany(kr.map(function (c) { return krPeriod(c, 'KRX'); }).concat(us.map(usPeriod)));
  kr.forEach(function (c, i) { rows[c] = krRows(rs[i]); });
  us.forEach(function (c, i) { rows[c] = usRows(rs[kr.length + i]); });
  var short = kr.filter(function (c) { return rows[c].length < HIST_N; });
  callMany(short.map(function (c) { return krPeriod(c, 'UNT'); })).forEach(function (r, i) { var g = krRows(r); if (g.length > rows[short[i]].length) rows[short[i]] = g; });
  kr.forEach(function (c) {
    if (rows[c].length) return;
    var r2 = call('/krstock/quote/v1/currentDaily', { market_cd: 'UNT', iem_cd: c, array_cnt: '100', view_main_yn: 'Y' });
    arr(r2.Output_0).forEach(function (o) { rows[c].push([normDate(o.bsop_date), num(o.stck_clpr)]); });
  });
  need.forEach(function (c) { out[c] = tidy(c, rows[c]); if (out[c].c.length) put['H2_' + c] = JSON.stringify({ day: todayOf(c), h: out[c] }); });
  if (Object.keys(put).length) try { props.setProperties(put); } catch (e) { Object.keys(put).forEach(function (k) { try { props.setProperty(k, put[k]); } catch (e2) {} }); }
  var hist = {};
  codes.forEach(function (c) { if (out[c] && out[c].c.length) hist[c] = out[c]; else errors.push(c + ': 일별 시세 없음'); });
  return hist;
}
function rawHist(code) { // 응답 모양 확인용
  var q = isKr(code) ? krPeriod(code, 'UNT') : usPeriod(code);
  q[1][isKr(code) ? 'array_cnt' : 'count'] = '5';
  return call(q[0], q[1]);
}

/* 편집기에서 ▶ 실행해서 연결을 먼저 확인할 때 쓰는 함수 */
function test() {
  var r = portfolio(['005930', 'AAPL']);
  delete r.quotes; r.holdings = r.holdings.length + '건';
  Object.keys(r.hist).forEach(function (c) { var h = r.hist[c]; r.hist[c] = h.c.length + '일 (' + h.d[0] + '~' + h.d[h.d.length - 1] + ') 마지막 종가 ' + h.c[h.c.length - 1]; });
  Logger.log(JSON.stringify(r, null, 2));
}
/* 일별 시세 응답 원본 확인용: 실행하면 삼성전자·AAPL 원본이 로그에 나와요 */
function testHist() {
  Logger.log(JSON.stringify(rawHist('005930'), null, 1));
  Logger.log(JSON.stringify(rawHist('AAPL'), null, 1));
}

/* ── 부부 자금 흐름: 토스 모임통장 알림 ──
 * MacroDroid가 토스 알림 제목(t)과 내용(b)을 보내면 금액·입출금·상대를 뽑아 대기 목록(CQ_…)에 저장.
 * 예) t="1원 입금", b="**** → 내 모임통장 (1525)" / t="50,000원 출금", b="내 모임통장 (1525) → 홍길동"
 * 앱이 cashq로 가져가서 확인하면 cashack로 지움 */
function cashParse(t, b) {
  t = String(t || ''); b = String(b || '');
  var all = t + ' ' + b;
  if (!/모임통장/.test(all)) return null; // 모임통장 알림만
  var m = /([\d,]+)\s*원/.exec(t) || /([\d,]+)\s*원/.exec(b);
  if (!m) return null;
  var amt = Number(m[1].replace(/,/g, '')); if (!amt) return null;
  var kind = /입금|받|들어/.test(t) ? 'in' : /출금|결제|이체|보냄|송금|빠져/.test(t) ? 'out' : '';
  var who = '', parts = b.split(/\s*(?:→|->|➡)\s*/);
  if (parts.length >= 2) {
    var from = parts[0].trim(), to = parts.slice(1).join(' ').trim();
    if (/모임통장/.test(to)) { kind = kind || 'in'; who = from; }
    else if (/모임통장/.test(from)) { kind = kind || 'out'; who = to; }
  }
  if (!kind) kind = 'out';
  if (!who) who = b.replace(/내\s*모임통장\s*\(\d+\)/g, '').replace(/[→➡·|]|->/g, ' ').trim();
  who = who.replace(/\(\d+\)/g, '').trim();
  if (/^\*+$/.test(who)) who = '';
  return { kind: kind, amt: amt, who: who, t: t, b: b };
}
function cashPush(t, b) {
  var x = cashParse(t, b);
  if (!x) return { ok: true, skip: 1 };
  var props = PropertiesService.getScriptProperties(), all = props.getProperties(), now = Date.now();
  // 같은 알림이 두 번 오면 무시 (2분 안, 같은 제목·내용)
  var sig = x.t + '|' + x.b;
  var dup = Object.keys(all).some(function (k) { if (k.indexOf('CQ_') !== 0) return false; try { var o = JSON.parse(all[k]); return o.sig === sig && now - o.at < 120000; } catch (e) { return false; } });
  if (dup) return { ok: true, dup: 1 };
  x.sig = sig; x.at = now; x.date = Utilities.formatDate(new Date(now), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  var id = 'CQ_' + now.toString(36) + Math.floor(Math.random() * 1296).toString(36);
  props.setProperty(id, JSON.stringify(x));
  return { ok: true, id: id };
}
function cashList() {
  var all = PropertiesService.getScriptProperties().getProperties(), list = [];
  Object.keys(all).forEach(function (k) { if (k.indexOf('CQ_') === 0) try { var o = JSON.parse(all[k]); o.id = k; delete o.sig; list.push(o); } catch (e) {} });
  list.sort(function (a, b) { return a.at - b.at; });
  return { ok: true, items: list };
}
function cashAck(ids) {
  var props = PropertiesService.getScriptProperties(), n = 0;
  ids.forEach(function (k) { if (/^CQ_/.test(k)) { props.deleteProperty(k); n++; } });
  return { ok: true, removed: n };
}

/* 계좌 하나의 보유 종목·수량만 (팔로우 트래커 자동 맞춤용) */
function holdingsOf(prefix) {
  var want = prefix.replace(/[^0-9]/g, '');
  var acc = call('/n2/acctinfo', {}), a = arr(acc.Output_0).filter(function (x) { return String(x.acct_no).replace(/[^0-9]/g, '').indexOf(want) === 0 && (x.acct_type === '01' || x.acct_type === '02'); })[0];
  if (!a) return { ok: false, error: '계좌 ' + prefix + '를 찾지 못했어요' };
  var KR_BAL = '/krstock/inquiry/v1/balance', US_BAL = '/gbstock/inquiry/v1/balance', list = [];
  var kr = callAll(KR_BAL, { act_no: a.acct_no, bnc_bse_cd: '5', ltg_aot_dit_cd: '1', aet_bse: '2', qut_dit_cd: 'UNT', aly_qut_cd: '2' });
  if (!ok(kr)) kr = callAll(KR_BAL, { act_no: a.acct_no, bnc_bse_cd: '5', ltg_aot_dit_cd: '1', aet_bse: '2', qut_dit_cd: 'KRX', aly_qut_cd: '2' });
  arr(kr.Output_1).forEach(function (h) { var q = num(h.itg_bnc_qty); if (q) list.push({ mkt: 'KR', code: String(h.iem_cd).replace(/^A/, ''), name: h.iem_nm, qty: q }); });
  var gb = callAll(US_BAL, { act_no: a.acct_no, qut_iqr_dit_cd: '9', fc_sec_trd_nat_cd: '200', cur_cd: 'USD', xns_dit_cd: '0' });
  arr(gb.Output_1).forEach(function (h) { var q = num(h.cns_bse_bnc_qty); if (q) list.push({ mkt: 'US', code: String(h.iem_cd).trim(), name: h.iem_nm, qty: q }); });
  // 보유 종목만 현재가도 같이 (평가금액 계산용). 장이 닫힌 시장은 저장해 둔 시세 사용
  var cache = CacheService.getScriptCache(), saved = cache.getAll(list.map(function (h) { return 'Q_' + h.code; })) || {}, fx = 0;
  var need = list.filter(function (h) { var v = saved['Q_' + h.code]; if (v && (isKr(h.code) ? !openKr() : !openUs())) { try { var q = JSON.parse(v); h.price = q.price; h.prev = q.prev; if (q.fx) fx = q.fx; return false; } catch (e) {} } return true; });
  var qs = callMany(need.map(function (h) { return isKr(h.code) ? ['/krstock/quote/v1/currentPrice', { market_cd: 'UNT', iem_cd: h.code }] : ['/gbstock/quote/v1/current', { iem_cd: h.code }]; }));
  need.forEach(function (h, i) {
    var o = (qs[i] || {}).Output_0 || {};
    if (isKr(h.code)) { h.price = num(o.stck_prpr); h.prev = num(o.stck_prdy_clpr); }
    else { h.price = num(o.trdprc); h.prev = num(o.hst_trdprc); if (!fx) fx = num(o.currency_prc); }
  });
  if (!fx && list.some(function (h) { return h.mkt === 'US'; })) { var r3 = call('/gbstock/quote/v1/current', { iem_cd: 'SPY' }); fx = num((r3.Output_0 || {}).currency_prc); }
  var ks = kr.Output_0 || {}, us = gb.Output_0 || {}; // 예수금: 원화 dca, 달러 fc_dca
  return { ok: true, acct: prefix, ts: new Date().toISOString(), fx: fx, cashKr: num(ks.dca), cashUs: num(us.fc_dca), holdings: list };
}

