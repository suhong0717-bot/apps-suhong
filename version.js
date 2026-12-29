/* 버전 정보는 이 파일 하나에서 관리합니다.
   - VERSION: 모든 페이지 우상단 버튼에 표시되는 숫자 (변경이 생길 때마다 올림)
   - LOG: 페이지별 업데이트 내역 (실제로 바뀐 페이지에만 줄 추가, 최신이 맨 위) */
(function () {
  var VERSION = 'v11.08';

  var LOG = {
    index: [
      ['v11.06', '팔로우 배지에 예수금 부족도 1건으로 셈'],
      ['v11.02', '버전 팝업이 화면 밖으로 넘치던 것 수정'],
      ['v11.01', '밝은 테마 보조 바탕을 무채색으로 (표 줄무늬가 덜 초록)'],
      ['v11.00', 'v11 테마: 어두운(Revolut 풍) · 밝은(Wise 풍) · 폰 설정 따라감, 상단 버튼으로 전환'],
      ['v10.97', '앱 카드 빨간 숫자 배지 (속슬 입력 대기 · 토스 대기 · 월간 체크 · 팔로우 차이 · 손절/목표가) + 홈 아이콘 숫자 + 백업 7일 경고'],
      ['v10.93', '앱을 주식 · 자산 · 기타 대분류로 묶음'],
      ['v10.82', '월간 체크 앱 추가'],
      ['v10.79', '휴대폰 뒤로 가기 시 팝업만 닫힘'],
      ['v10.60', '자금 흐름 잔고 백업 추가'],
      ['v10.58', '부부 자금 흐름 앱 추가'],
      ['v10.34', '백업에 보유 종목 알림 추가'],
      ['v10.32', '주식 모니터링 앱 추가'],
      ['v10.30', '유찬이 증여 플랜 앱 추가'],
      ['v10.28', '모든 페이지 확대 막기'],
      ['v10.20', '의료비 정산 앱 추가'],
      ['v10.19', '화면 확대 고정'],
      ['v10.18', '새 앱 자리(입주예정) 추가'],
      ['v10.11', '뒤로 버튼으로 앱 종료, 백업 상태 위치 이동'],
      ['v10.09', '맨 아래 개발 정보 추가'],
      ['v10.08', '모바일 화면 최적화, 웹 앱 설치 지원'],
      ['v10.07', '블룸버그 테마, Drive 자동 백업'],
      ['v08.07', '초기 출시']
    ],
    follow: [
      ['v11.07', '잔고 받는 동안 지난번 값(계좌 잔고 · 예수금 · 현재가)을 흐리게 먼저 표시'],
      ['v11.06', '미주은 · 내 잔고 가운데 정렬, 예수금이 비율 반영 현금보다 적으면 빨강'],
      ['v11.05', '포트폴리오 요약 다시 열린 채로 시작, 표의 미주은 수량은 보기 전용 (거래 입력에서만 변경)'],
      ['v11.04', '거래 입력 카드 접힌 상태로 시작'],
      ['v11.03', '포트폴리오 요약: 시드머니 칸 삭제, 내 팔로우 → 비율 반영, 현금 · 예수금 하늘색 굵게'],
      ['v11.02', '포트폴리오 요약 오른쪽 칸이 화면 밖으로 넘치던 것 수정'],
      ['v11.01', 'v11 테마 적용 (어두운 · 밝은 · 폰 설정 따라감)'],
      ['v10.96', '포트폴리오 요약에 계좌 잔고(평가금액+예수금) · 예수금(원화+달러) 줄 추가'],
      ['v10.92', '현재가를 잔고와 같이 받아 평가금액 계산 (주식 모니터링 시세에 의존 안 함)'],
      ['v10.91', '종목 표 열 폭 고정 (30·25·25·20%)'],
      ['v10.90', '평가금액(현재가×내 잔고) 순 자동 정렬, 순서 드래그 삭제'],
      ['v10.89', '내 잔고 ＋·− 버튼 삭제 (연동 종목은 계좌 수량 표시만)'],
      ['v10.88', '종목 추가를 티커로 (이름은 나무 종목명 자동), 짝 맞추기 삭제'],
      ['v10.87', '짝 맞추기: 짝 맞음 · 장부에만 · 계좌에만 목록에서 눌러서 연결'],
      ['v10.86', '내 잔고를 나무 202-01 계좌 수량으로 자동 맞춤 (종목별 티커)'],
      ['v10.79', '휴대폰 뒤로 가기 시 팝업만 닫힘'],
      ['v10.78', '포트폴리오 요약에서 자유종목 행 삭제'],
      ['v10.28', '페이지 확대 막기'],
      ['v10.19', '화면 확대 고정'],
      ['v10.17', '포트폴리오 요약 입력칸 숫자 키패드'],
      ['v10.12', '거래 입력 배치 정리, 화면 폭 대응'],
      ['v10.11', '메모·상단 종목 수 제거'],
      ['v10.09', '상단바 포맷 통일'],
      ['v10.07', 'apps-suhong 런처 분리'],
      ['v08.07q', '뒤로가기 팝업']
    ],
    asset: [
      ['v11.00', 'v11 테마 적용'],
      ['v10.93', '자산 구조 원형 그래프 + 카드 디자인 정리'],
      ['v10.79', '휴대폰 뒤로 가기 시 팝업만 닫힘'],
      ['v10.28', '페이지 확대 막기'],
      ['v10.19', '화면 확대 고정'],
      ['v10.13', '상단 중복 제목·날짜 제거'],
      ['v10.10', '상단바 가운데 제목 추가'],
      ['v10.07', '기본값 평가 모드, 런처 분리'],
      ['v08.07', '초기 출시']
    ],
    soxl: [
      ['v11.07', '차트 점 조금 작게 (3 → 2.4)'],
      ['v11.01', 'v11 테마 적용 (어두운 · 밝은 · 폰 설정 따라감)'],
      ['v10.95', '12.17로 두 번 들어간 기록 중 첫 줄을 12.16으로 바로잡음'],
      ['v10.81', '새 거래 추가 후 그래프 전체 보기로'],
      ['v10.80', '입력 대기: 기록 안 한 날의 종가를 위에 띄움 (매매 입력 · 매매 없음)'],
      ['v10.29', '그래프 전체/30일/10일 버튼, 표 기본 접힘'],
      ['v10.28', '페이지 확대 막기 (그래프 핀치는 유지)'],
      ['v10.19', '그래프 확대 시 화면 확대 막음, 삭제 시 입력칸 자동 채움'],
      ['v10.16', '그래프 종가 선을 밝은 노란색으로 변경'],
      ['v10.15', 'A계좌 7/23~10/6 실제 매매 42건 반영'],
      ['v10.14', '7/23~10/6 기록 일괄 복구 (B계좌 매매 포함)'],
      ['v10.09', '상단바 포맷 통일'],
      ['v10.07', '그래프 nice 단위, 표 접기, 런처 분리'],
      ['v08.07', '초기 출시']
    ],
    stock: [
      ['v11.07', '이평선 신호: 누르면 이평선 팝업, 모서리 · 태그 정리, 근접은 황토색'],
      ['v11.01', 'v11 테마 적용 (어두운 · 밝은 · 폰 설정 따라감)'],
      ['v10.79', '휴대폰 뒤로 가기 시 팝업만 닫힘'],
      ['v10.65', '갱신 정보 두 줄로 (환율 굵게), 정규장·시간외 버튼 줄넘김 수정'],
      ['v10.57', '불러오기 속도 개선 (다리 v6: 5건씩 동시 조회·장 마감 후 시세 저장), 걸린 시간 표시, 미관심 종목 일괄 추가'],
      ['v10.56', '보유 목록을 볼 땐 이평선·신호에 관심 종목을 빼고 보여줌'],
      ['v10.55', '이평선 점수 열 (이평선별 상위 5종목에 5~1점, 최대 25)'],
      ['v10.54', '아래 관심 종목 카드 삭제 (추가는 관심 목록 ＋, 수정은 이평선 팝업)'],
      ['v10.53', '★관심 버튼을 미관심·국관심으로 나눔'],
      ['v10.52', '나무 관심그룹 종목 20개 관심에 일괄 추가'],
      ['v10.51', '정규장 모드 가격·등락이 0으로 나오던 문제 수정'],
      ['v10.50', '미국 주식 정규장/시간외 모드 (다리 재배포 필요)'],
      ['v10.49', '계좌 버튼 끝에 ★관심 (관심 종목만 지도·목록·이평선)'],
      ['v10.48', '이평선 신호 긍정·중립·부정 색 구분'],
      ['v10.47', '이격도 % 를 나무 기준(현재가가 몇 % 움직여야 닿나)으로'],
      ['v10.46', '이평선 색을 나무 차트와 같게'],
      ['v10.45', '이평선 상세 팝업 (3개월/6개월/1년) · 다리: 일봉 260일'],
      ['v10.44', '다리: 토큰 재발급 조건 좁힘 (알림 과다 수정)'],
      ['v10.43', '다리: 토큰이 무효일 때 자동 재발급'],
      ['v10.42', '총 평가에 예수금 포함 · 다리: 연금·ISA 시도(EXTRA_ACCTS), 진단 조회'],
      ['v10.41', '다리: 잔고 연속조회(종목 많은 계좌), 모의투자 계좌 제외'],
      ['v10.40', '계좌별 필터 (비중 지도 · 목록 · 이평선)'],
      ['v10.39', '모든 계좌 잔고 포함, 계좌는 앞 5자리로 표시 (다리 재배포 필요)'],
      ['v10.38', '연결 설정 입력 시 화면 튕김 수정'],
      ['v10.37', '다리: 국내 일봉 KRX 기준, 미국 장마감 후 당일 종가 포함'],
      ['v10.36', '다리: 미국 일봉 읽는 위치 수정'],
      ['v10.35', '이평선 이격도 표 · 막대 · 신호 (다리 재배포 필요)'],
      ['v10.34', '종목 누르면 상세 · 보유 종목 손절가/목표가 알림'],
      ['v10.33', '히트맵 색 변경(상승 연두·하락 빨강), 종목명 기호 제거'],
      ['v10.32', '초기 출시 (나무증권 PLUG 연결)']
    ],
    monthly: [
      ['v11.01', 'v11 테마 적용 (어두운 · 밝은 · 폰 설정 따라감)'],
      ['v10.85', '처음 열면 오늘 줄이 화면 가운데'],
      ['v10.84', '체크박스 작게 · 줄 높이 줄임'],
      ['v10.83', '2026년 12월부터만 · 아래로는 다다음 달까지'],
      ['v10.82', '초기 출시 (달이 아래로 이어지는 목록 · 오늘 줄 · 달마다 체크)']
    ],
    cash: [
      ['v11.08', '세금 탭 (연간 납부 일정 · 매달 모아둘 돈 · 낸 기록), 지출 유형에 세금 추가'],
      ['v11.00', 'v11 테마 적용 (흐름도 색도 테마 따라감)'],
      ['v10.77', '누구 입력·사람별 보기 삭제'],
      ['v10.76', '탭: 월별 · 연간 (한 달 탭 삭제, 연간 막대그래프 부활 · 수입은 범주별)'],
      ['v10.75', '자금 흐름도 높이 450px'],
      ['v10.74', '자금 흐름도 높이 고정, 항목이 많으면 간격·글자를 줄여 맞춤'],
      ['v10.73', '자금 흐름도 합치기 제한 해제 (항상 항목별)'],
      ['v10.72', '색을 v10.70으로 되돌림 (남편 파랑 · 아내 핑크 · 육아 연초록)'],
      ['v10.71', '색 조정 (남편 쪽 초록 · 아내 쪽 핑크 · 육아 연파랑)'],
      ['v10.70', '색 전체 변경, 나간 돈 유형에 수홍·경희 용돈, 홍·희 카드 추가'],
      ['v10.69', '들어온 돈 범주 (남편 급여 · 아내 급여 · 육아 수당 · 기타), 범주별 색 (아내 연핑크 · 육아 연파랑)'],
      ['v10.68', '다음 주기(예상) 기간 버튼 추가, 처음엔 항상 이번 주기'],
      ['v10.67', '나간 돈 유형에 용돈 추가, 금액 빠른 입력 버튼, 뒤로 가기 시 입력창만 닫힘'],
      ['v10.66', '토스 모임통장 알림 → 확인 대기 (기록 · 무시)'],
      ['v10.64', '탭 정리 (월별 · 한 달), 자금 흐름도 이름, 기간 띠 삭제, 기간 버튼을 21일~20일 주기로'],
      ['v10.63', '흐름 배치: 왼쪽 시작 잔고 맨 위 · 오른쪽 지출 날짜순, 남은 잔고 맨 아래'],
      ['v10.62', '기간 버튼: 전전달 · 전달 · 이번 달 · 지난달 21일~오늘'],
      ['v10.61', '흐름 탭을 처음 흐름도 모양으로 (시작 잔고 + 수입 → 통장 → 지출 + 마지막 잔고)'],
      ['v10.60', '흐름 탭 추가 (기간별 잔고 강 · 양쪽 벽 잔고 · 기간 선택)'],
      ['v10.59', '날짜 입력, 흐름도 아래 날짜 줄 (그날까지의 흐름)'],
      ['v10.58', '초기 출시 (흐름도 · 월별)']
    ],
    gift: [
      ['v11.01', 'v11 테마 적용 (어두운 · 밝은 · 폰 설정 따라감)'],
      ['v10.79', '휴대폰 뒤로 가기 시 팝업만 닫힘'],
      ['v10.31', '한도 계산을 증여일 기준 10년 합산 방식으로 변경'],
      ['v10.30', '초기 출시']
    ],
    medical: [
      ['v11.01', 'v11 테마 적용 (어두운 · 밝은 · 폰 설정 따라감)'],
      ['v10.79', '휴대폰 뒤로 가기 시 팝업만 닫힘'],
      ['v10.28', '페이지 확대 막기'],
      ['v10.27', '상태에 무시 추가, 보험·회사 미청구 필터'],
      ['v10.26', '카드내역 매칭 신규 5건'],
      ['v10.25', '영수증 검토 반영 (신규 4건, 금액·이름 정정)'],
      ['v10.24', '회사 청구이력 반영 (9건 완료, 신규 12건)'],
      ['v10.23', '버팀병원 8건 회사 지급완료, 1차 입원 금액 정정'],
      ['v10.22', '상해수술비 추가, 버팀병원 5/15 회사 청구 반영'],
      ['v10.21', '2025 메리츠 보험 지급분 31건 반영'],
      ['v10.20', '초기 출시']
    ],
    wedding: [
      ['v11.01', 'v11 테마 적용 (어두운 · 밝은 · 폰 설정 따라감)'],
      ['v10.79', '휴대폰 뒤로 가기 시 팝업만 닫힘'],
      ['v10.28', '페이지 확대 막기'],
      ['v10.19', '화면 확대 고정'],
      ['v10.11', '검은 바탕으로 통일'],
      ['v10.10', '상단바 가운데 제목 추가'],
      ['v10.09', '상단바 포맷 통일'],
      ['v10.08', '모바일 화면 최적화, 제목 가림 수정'],
      ['v10.07', '런처 분리'],
      ['v08.07', '초기 출시']
    ]
  };

  var page = (document.currentScript && document.currentScript.getAttribute('data-page')) || 'index';

  function apply() {
    var popup = document.getElementById('versionPopup') || document.getElementById('verPopup');
    if (!popup) return;
    if (!popup.style.display) popup.style.display = 'none'; // 첫 탭에 바로 열리도록
    var btn = popup.parentNode.querySelector('button');
    if (btn) btn.textContent = VERSION;

    var rows = (LOG[page] || []).slice(0, 3); // 최근 3개까지만 표시
    while (popup.children.length > 1) popup.removeChild(popup.lastElementChild); // 제목만 남김
    // 화면 밖으로 넘치지 않게: 폭은 화면 안쪽까지만, 긴 줄은 줄바꿈
    popup.style.maxWidth = 'min(320px, calc(100vw - 24px))';
    popup.style.boxSizing = 'border-box';
    var bare = parseFloat(getComputedStyle(popup).paddingLeft) === 0; // 안쪽 여백 없는 팝업 보정
    if (bare) popup.style.paddingBottom = '8px';
    rows.forEach(function (r, i) {
      var d = document.createElement('div');
      d.style.cssText = "font:11px/1.6 'IBM Plex Mono',monospace;white-space:normal;word-break:keep-all;padding:2px 0;" + (i ? 'opacity:.55;' : '');
      var b = document.createElement('b');
      b.textContent = r[0];
      if (!i) b.style.color = (window.BBT ? BBT.accText : '#ff6b00');
      d.appendChild(b);
      d.appendChild(document.createTextNode(' · ' + r[1]));
      if (bare) d.style.padding = '0 12px';
      popup.appendChild(d);
    });
  }

  /* '← AI Tool 모음' 버튼: 첫 페이지에서 들어온 경우 새로 이동하지 않고 '되돌아가기'로 처리.
     → 첫 페이지에서 휴대폰 '뒤로'를 누르면 방금 본 앱으로 가지 않고 바로 종료됨. */
  function fixBack() {
    var links = document.querySelectorAll('a[href="index.html"]');
    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var ref = '';
        try { ref = new URL(document.referrer).pathname; } catch (err) {}
        var fromLauncher = /\/apps-suhong\/(index\.html)?$/.test(ref);
        if (fromLauncher && window.history.length > 1) window.history.back();
        else window.location.replace('index.html');
      });
    });
  }

  /* 페이지 확대 막기 (모든 페이지 공통). 속슬 그래프 핀치는 그래프 자체 코드가 처리하므로 그대로 동작 */
  function blockZoom() {
    var st = document.createElement('style');
    st.textContent = 'html,body{touch-action:pan-x pan-y;-webkit-text-size-adjust:100%;text-size-adjust:100%}';
    document.head.appendChild(st);
    // 두 손가락 이상 움직임: 브라우저 기본 확대만 막고, 페이지 안의 터치 처리는 그대로 전달됨
    document.addEventListener('touchmove', function (e) {
      if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault();
    }, { passive: false });
    // iOS 사파리 제스처 확대
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
      document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
    });
    // 두 번 탭 확대는 위 touch-action 설정으로 막힘 (버튼 연속 탭은 그대로 동작)
  }

  /* 휴대폰 '뒤로' = 열려 있는 팝업(입력창·상세창)만 닫기. 앱이 꺼지지 않게.
     팝업이 열리면 기록을 한 칸 쌓고, 뒤로를 누르면 그 팝업의 닫기 함수를 부름.
     ×·취소·저장으로 닫으면 쌓았던 칸을 되돌림. 팝업 → 다른 팝업으로 바로 넘어가도 순서가 꼬이지 않게 처리 */
  var POPUPS = {
    asset:   [['ad-modal-overlay', 'open', 'closeAdModal']],
    follow:  [['stModalOverlay', '!hidden', 'closeAddModal']],
    gift:    [['sheet', 'attr', 'closeSheet']],
    medical: [['sheet', 'attr', 'closeSheet']],
    stock:   [['maSheet', 'attr', 'closeMA'], ['dSheet', 'attr', 'closeDetail'], ['sheet', 'attr', 'closeWatch']],
    wedding: [['addFormOverlay', 'open', 'closeAddForm']],
    index:   [['restoreModal', 'open', 'closeRestoreModal']],
    monthly: [
      ['v10.85', '처음 열면 오늘 줄이 화면 가운데'],
      ['v10.84', '체크박스 작게 · 줄 높이 줄임'],
      ['v10.83', '2026년 12월부터만 · 아래로는 다다음 달까지'],['sheet', 'attr', 'closeSheet']]
    // cash(부부 자금 흐름)는 앱 안에서 따로 처리
  };
  function backGuard() {
    var list = POPUPS[page]; if (!list) return;
    var H = window.history; // 앱에 'history'라는 변수가 따로 있어도 브라우저 기록을 쓰도록
    var stack = [], pending = 0, queued = 0;
    function push() { if (pending) queued++; else H.pushState({ bbPopup: 1 }, ''); }
    window.addEventListener('popstate', function () {
      if (pending) { pending--; if (!pending) while (queued) { queued--; H.pushState({ bbPopup: 1 }, ''); } return; }
      var top = stack[stack.length - 1];
      if (top && top.isOpen()) { top.fromBack = true; try { window[top.close](); } catch (e) { top.fromBack = false; } }
    });
    list.forEach(function (d) {
      var el = document.getElementById(d[0]); if (!el) return;
      var e = { close: d[2], fromBack: false };
      e.isOpen = d[1] === 'attr' ? function () { return !el.hidden; } : d[1] === 'open' ? function () { return el.classList.contains('open'); } : function () { return !el.classList.contains('hidden'); };
      e.was = e.isOpen();
      new MutationObserver(function () {
        var now = e.isOpen(); if (now === e.was) return; e.was = now;
        if (now) { stack.push(e); push(); return; }
        var i = stack.indexOf(e); if (i >= 0) stack.splice(i, 1);
        if (e.fromBack) { e.fromBack = false; return; }
        if (queued) queued--; else { pending++; H.back(); }
      }).observe(el, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    });
  }

  function init() { apply(); fixBack(); backGuard(); }
  blockZoom();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
