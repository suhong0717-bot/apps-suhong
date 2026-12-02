/**
 * 주식 모니터링 ↔ 나무증권 PLUG 중간 다리 (Google Apps Script)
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
    if (p.action === 'ping') return out({ ok: true, ts: new Date().toISOString(), v: 5 });
    if (p.action === 'hist') return out({ ok: true, raw: rawHist(String(p.code || '').toUpperCase()) }); // 진단용
    if (p.action === 'raw') return out(rawCall(p.path, p['in'])); // 진단용: 조회 API만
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
  var url = BASE + '/oauth2/token?grant_type=client_credentials&scope=oob' +
    '&appkey=' + encodeURIComponent(props.getProperty('NH_APP_KEY')) +
    '&appsecretkey=' + encodeURIComponent(props.getProperty('NH_APP_SECRET'));
  var res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/x-www-form-urlencoded', muteHttpExceptions: true });
  var j = JSON.parse(res.getContentText() || '{}');
  if (!j.access_token) throw new Error('토큰 발급 실패 (' + res.getResponseCode() + ') ' + (j.rsp_msg || j.error_description || ''));
  props.setProperty('NH_TOKEN', j.access_token);
  props.setProperty('NH_TOKEN_EXP', String(Date.now() + 23 * 3600 * 1000));
  return j.access_token;
}

var lastCall = 0;
function call(path, input, extraHeaders) {
  var forceNew = false;
  for (var attempt = 0; attempt < 3; attempt++) {
    var wait = 230 - (Date.now() - lastCall); // 초당 5회 한도
    if (wait > 0) Utilities.sleep(wait);
    lastCall = Date.now();
    var res = UrlFetchApp.fetch(BASE + path, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: Object.assign({ Authorization: 'Bearer ' + token(forceNew) }, extraHeaders || {}),
      payload: JSON.stringify({ Input_0: input || {} })
    });
    var code = res.getResponseCode();
    if (code === 401) { forceNew = true; continue; } // 토큰 만료 → 재발급 후 재시도
    if (code === 429) { Utilities.sleep(600); continue; } // 한도 초과 → 쉬었다가
    var j = JSON.parse(res.getContentText() || '{}'), hd = res.getHeaders() || {};
    // 진짜 토큰 오류일 때만 새로 발급 (예: "유효하지 않은 token", "토큰이 만료"). "토큰정보에 발급된 계좌정보…" 같은 계좌 오류는 제외
    var m = String(j.rsp_msg || j.error_description || '');
    if (!forceNew && /유효하지\s*않은\s*(token|토큰)|(token|토큰).{0,6}(만료|expired)|invalid.?token/i.test(m)) { forceNew = true; continue; }
    Object.keys(hd).forEach(function (k) { var l = k.toLowerCase(); if (l === 'cts' || l === 'cts_flag') j['_' + l] = hd[k]; });
    return j;
  }
  return { rsp_msg: '호출 실패: ' + path };
}
/* 연속조회: 응답 헤더 cts_flag=Y 이면 cts·cts_flag 를 다음 요청 헤더에 실어 다음 페이지 (최대 10쪽) */
function callAll(path, input) {
  var first = call(path, input), list = arr(first.Output_1), r = first, prev = null;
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
  var errors = [], holdings = [];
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

  accts.forEach(function (a) {
    var no = String(a.acct_no).replace(/[^0-9]/g, ''), tail = no.slice(0, 3) + '-' + no.slice(3, 5); // 앞 5자리 (예: 202-01)
    var nKr = 0, nUs = 0;
    var kr = callAll('/krstock/inquiry/v1/balance', { act_no: a.acct_no, bnc_bse_cd: '5', ltg_aot_dit_cd: '1', aet_bse: '2', qut_dit_cd: 'UNT', aly_qut_cd: '2' });
    if (!ok(kr)) { // 통합 조회가 안 되면 KRX 기준으로 한 번 더
      var kr2 = callAll('/krstock/inquiry/v1/balance', { act_no: a.acct_no, bnc_bse_cd: '5', ltg_aot_dit_cd: '1', aet_bse: '2', qut_dit_cd: 'KRX', aly_qut_cd: '2' });
      if (ok(kr2)) kr = kr2;
    }
    arr(kr.Output_1).forEach(function (h) {
      var q = num(h.itg_bnc_qty); if (!q) return;
      nKr++; holdings.push({ mkt: 'KR', code: String(h.iem_cd).replace(/^A/, ''), name: h.iem_nm, qty: q, avg: num(h.phs_pr), acct: tail });
    });
    var gb = callAll('/gbstock/inquiry/v1/balance', { act_no: a.acct_no, qut_iqr_dit_cd: '9', fc_sec_trd_nat_cd: '200', cur_cd: 'USD', xns_dit_cd: '0' });
    arr(gb.Output_1).forEach(function (h) {
      var q = num(h.cns_bse_bnc_qty); if (!q) return;
      nUs++; holdings.push({ mkt: 'US', code: String(h.iem_cd).trim(), name: h.iem_nm, qty: q, avg: num(h.fc_avg_phs_pr || h.fc_phs_uit_pr), acct: tail });
    });
    var ks = kr.Output_0 || {}, us = gb.Output_0 || {};
    acctInfo.push({ acct: tail, type: a.acct_type, kr: nKr, us: nUs, pages: [kr._pages, gb._pages], krMsg: kr.rsp_msg, usMsg: gb.rsp_msg,
      krCd: kr.rsp_cd, usCd: gb.rsp_cd, cashKr: num(ks.dca), cashUs: num(us.fc_dca), totKr: num(ks.tot_aet_amt), totUs: num(us.tot_aet_amt), evalKr: num(ks.tot_eal_amt), evalUsKrw: num(us.eal_amt_sum) });
  });

  // 시세: 보유 + 관심 종목 (중복 제거)
  var codes = {};
  holdings.forEach(function (h) { codes[h.code] = 1; });
  watch.forEach(function (c) { codes[c.toUpperCase()] = 1; });
  var quotes = {}, fx = 0;
  Object.keys(codes).forEach(function (c) {
    if (isKr(c)) {
      var r = call('/krstock/quote/v1/currentPrice', { market_cd: 'UNT', iem_cd: c });
      var o = r.Output_0 || {};
      if (o.stck_prpr) quotes[c] = { mkt: 'KR', name: o.iem_nm, price: num(o.stck_prpr), prev: num(o.stck_prdy_clpr) };
      else errors.push(c + ': ' + (r.rsp_msg || '시세 없음'));
    } else {
      var r2 = call('/gbstock/quote/v1/current', { iem_cd: c });
      var o2 = r2.Output_0 || {};
      if (o2.trdprc) {
        quotes[c] = { mkt: 'US', name: o2.iem_nm, price: num(o2.trdprc), prev: num(o2.hst_trdprc),
          base: num(o2.base_prc), rclose: num(o2.r_base_prc), sess: o2.marketperiod_cls || '', qt: String(o2.date || '') + ' ' + String(o2.time || '') }; // 정규장 종가·장 구분 (프리·애프터 구분용)
        if (!fx && num(o2.currency_prc)) fx = num(o2.currency_prc);
      } else errors.push(c + ': ' + (r2.rsp_msg || '시세 없음'));
    }
  });
  if (!fx) { // 미국 종목이 하나도 없을 때 환율만 따로
    var r3 = call('/gbstock/quote/v1/current', { iem_cd: 'SPY' });
    fx = num((r3.Output_0 || {}).currency_prc);
  }
  var hist = {};
  Object.keys(quotes).forEach(function (c) {
    try { var h = history(c); if (h.c.length) hist[c] = h; else errors.push(c + ': 일별 시세 없음'); }
    catch (e) { errors.push(c + ' 일별: ' + e.message); }
  });
  return { ok: true, v: 5, accts: acctInfo, ts: new Date().toISOString(), fx: fx, holdings: holdings, quotes: quotes, hist: hist, errors: errors };
}

/* ── 일별 종가 (이평선 계산용) ──
 * 오늘 이전 종가만 최대 220개, 오래된 순서. 하루 한 번만 받고 스크립트 속성에 보관 */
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
function fetchHist(code) {
  var rows = [], today = todayOf(code);
  if (isKr(code)) {
    // KRX 기준 일봉 (통합 UNT는 일부 종목이 최근 몇 달만 나옴) → 부족하면 UNT로 한 번 더
    ['KRX', 'UNT'].some(function (mk) {
      var r = call('/krstock/quote/v1/period', { market_cd: mk, iem_cd: code, edate: today, array_cnt: String(HIST_N + 5), gubun: '1', today_cls_code: '0', fake_tick: '1', view_main_yn: 'Y' });
      var got = arr(r.Output_1).map(function (o) { return [normDate(o.bsop_date), num(o.stck_clpr || o.stck_prpr)]; });
      if (got.length > rows.length) rows = got;
      return rows.length >= HIST_N;
    });
    if (!rows.length) { // 예비: 일자별 시세
      var r2 = call('/krstock/quote/v1/currentDaily', { market_cd: 'UNT', iem_cd: code, array_cnt: '100', view_main_yn: 'Y' });
      arr(r2.Output_0).forEach(function (o) { rows.push([normDate(o.bsop_date), num(o.stck_clpr)]); });
    }
  } else {
    var g = call('/gbstock/quote/v1/period', { iem_cd: code, end_dt: today, count: String(HIST_N + 5), maxavg: '0', gubun: '3', xtick: '0001', today_cls: '0', market_cls: '1' });
    // Output_0 = 요약 1건, Output_1 = 일봉 목록 (trade_date, close_prc)
    arr(g.Output_1).forEach(function (o) { rows.push([normDate(o.trade_date || o.bsop_date), num(o.close_prc)]); });
  }
  var seen = {};
  rows = rows.filter(function (x) { if (!x[0] || !x[1] || x[0] >= today || seen[x[0]]) return false; seen[x[0]] = 1; return true; })
    .sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).slice(-HIST_N);
  return { d: rows.map(function (x) { return x[0]; }), c: rows.map(function (x) { return x[1]; }) };
}
function history(code) {
  var props = PropertiesService.getScriptProperties(), key = 'H2_' + code, today = todayOf(code);
  if (props.getProperty('H_' + code)) props.deleteProperty('H_' + code); // 옛 저장본 정리
  try { var saved = JSON.parse(props.getProperty(key) || 'null'); if (saved && saved.day === today) return saved.h; } catch (e) {}
  var h = fetchHist(code);
  try { props.setProperty(key, JSON.stringify({ day: today, h: h })); } catch (e) {}
  return h;
}
function rawHist(code) { // 응답 모양 확인용
  var today = todayOf(code);
  if (isKr(code)) return call('/krstock/quote/v1/period', { market_cd: 'UNT', iem_cd: code, edate: today, array_cnt: '5', gubun: '1', today_cls_code: '0', fake_tick: '1', view_main_yn: 'Y' });
  return call('/gbstock/quote/v1/period', { iem_cd: code, end_dt: today, count: '5', maxavg: '0', gubun: '3', xtick: '0001', today_cls: '0', market_cls: '1' });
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
