// 화면 동작
//  1단계: 직접 입력 → 세금 계산 → 실수령액 표시
//  2단계: 실제 당첨금(회차 선택) → 세금 계산 → 실수령액 표시
//  3단계: 실수령액을 예산으로 쇼핑 (사기/팔기, 남은 돈 고정 표시)
//  4단계: 영수증 · 쇼핑 성향 · 이미지 저장
(function () {
  var input = document.getElementById('prize-input');
  var errorEl = document.getElementById('prize-error');
  var koreanEl = document.getElementById('prize-korean');
  var netEl = document.getElementById('net-amount');
  var netKoreanEl = document.getElementById('net-korean');
  var bodyEl = document.getElementById('breakdown-body');

  var tabManual = document.getElementById('tab-manual');
  var tabReal = document.getElementById('tab-real');
  var panelManual = document.getElementById('panel-manual');
  var panelReal = document.getElementById('panel-real');

  var realStatus = document.getElementById('real-status');
  var realFallback = document.getElementById('real-fallback');
  var drawSelect = document.getElementById('draw-select');
  var drawInfo = document.getElementById('draw-info');
  var drawDate = document.getElementById('draw-date');
  var drawWinners = document.getElementById('draw-winners');
  var drawPrize = document.getElementById('draw-prize');
  var drawError = document.getElementById('draw-error');

  var mode = 'manual';     // 'manual' | 'real'
  var currentNet = null;   // 지금 화면에 계산된 실수령액 (없으면 null)
  var currentPrize = null; // 그때의 당첨금
  var currentPrizeLabel = '';
  var startShopBtn = document.getElementById('start-shop');
  var drawsByNo = {};      // 회차 번호 → {no, date, prize, winners}
  var drawsLoaded = false;
  var drawsLoading = false;

  // 1234567 → "1,234,567"
  function won(n) {
    return n.toLocaleString('ko-KR');
  }

  // 1314988353 → "13억 1,498만 8,353원"
  function koreanUnit(n) {
    if (n === 0) return '0원';
    var units = [
      { v: 1000000000000, s: '조' },
      { v: 100000000, s: '억' },
      { v: 10000, s: '만' }
    ];
    var parts = [];
    var rest = n;
    units.forEach(function (u) {
      var q = Math.floor(rest / u.v);
      if (q > 0) { parts.push(won(q) + u.s); rest -= q * u.v; }
    });
    if (rest > 0) parts.push(won(rest));
    return parts.join(' ') + '원';
  }

  // "2026-11-21" → "2026년 11월 21일"
  function koreanDate(s) {
    var p = s.split('-');
    return Number(p[0]) + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일';
  }

  function row(label, value, cls) {
    return '<tr class="' + (cls || '') + '"><th scope="row">' + label + '</th><td>' + value + '</td></tr>';
  }

  // ---------- 세금 결과 표시 (두 방식 공통) ----------
  function clearResult() {
    currentNet = null;
    startShopBtn.disabled = true;
    netEl.textContent = '-';
    netKoreanEl.textContent = '';
    bodyEl.innerHTML = '';
  }

  function showResult(prize) {
    var r = calculateLottoTax(prize);
    currentNet = r.net;
    currentPrize = r.prize;
    startShopBtn.disabled = false;
    netEl.textContent = won(r.net) + '원';
    netKoreanEl.textContent = koreanUnit(r.net);

    var html = row('당첨금', won(r.prize) + '원');
    if (!r.taxable) {
      html += row('세금', '0원 (' + won(TAX_FREE_LIMIT) + '원 이하 비과세)');
    } else {
      html += row('과세표준', won(r.taxBase) + '원<small>당첨금 − 1,000원(1게임 구입금액)</small>');
      html += row('└ 3억까지 20%', won(r.lowTax) + '원<small>' + won(r.lowPart) + '원 × 20%, 10원 미만 버림</small>', 'sub');
      html += row('└ 3억 초과 30%', won(r.highTax) + '원<small>' + won(r.highPart) + '원 × 30%, 10원 미만 버림</small>', 'sub');
      html += row('소득세', won(r.incomeTax) + '원<small>두 구간 합계</small>');
      html += row('지방소득세', won(r.localTax) + '원<small>소득세의 10%, 10원 미만 버림</small>');
      html += row('세금 합계', '− ' + won(r.totalTax) + '원', 'total');
    }
    html += row('실수령액', won(r.net) + '원', 'net');
    bodyEl.innerHTML = html;
  }

  // ---------- ① 직접 입력 ----------
  function renderManual() {
    var parsed = parsePrizeInput(input.value);
    if (!parsed.ok) {
      errorEl.textContent = parsed.message;
      errorEl.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      koreanEl.textContent = '';
      clearResult();
      return;
    }
    errorEl.hidden = true;
    input.removeAttribute('aria-invalid');
    koreanEl.textContent = '= ' + koreanUnit(parsed.value);
    currentPrizeLabel = '당첨금 (직접 입력)';
    showResult(parsed.value);
  }

  // 입력하면서 쉼표 자동 넣기 (숫자만 있을 때)
  input.addEventListener('input', function () {
    var digits = input.value.replace(/[,\s]/g, '');
    if (/^\d+$/.test(digits) && digits.length <= 13) {
      var formatted = Number(digits).toLocaleString('ko-KR');
      if (formatted !== input.value) {
        input.value = formatted;
      }
    }
    renderManual();
  });

  // ---------- ② 실제 당첨금 ----------
  function renderReal() {
    drawError.hidden = true;
    var d = drawsByNo[drawSelect.value];
    if (!d) {
      drawInfo.hidden = true;
      clearResult();
      return;
    }
    drawInfo.hidden = false;
    drawDate.textContent = koreanDate(d.date);
    if (d.winners === 0 || d.prize === 0) {
      drawWinners.textContent = '0명';
      drawPrize.textContent = '-';
      drawError.textContent = d.no + '회는 1등 당첨자가 없던 회차입니다. 다른 회차를 골라 주세요.';
      drawError.hidden = false;
      clearResult();
      return;
    }
    drawWinners.textContent = won(d.winners) + '명';
    drawPrize.textContent = won(d.prize) + '원 (' + koreanUnit(d.prize) + ')';
    currentPrizeLabel = d.no + '회 1등 1인당 당첨금';
    showResult(d.prize);
  }

  function fillDrawSelect(draws) {
    drawsByNo = {};
    drawSelect.textContent = '';
    // 최신 회차가 맨 위
    for (var i = draws.length - 1; i >= 0; i--) {
      var d = draws[i];
      drawsByNo[d.no] = d;
      var label = d.no + '회 (' + d.date + ')' + (d.winners === 0 ? ' · 1등 없음' : '');
      drawSelect.appendChild(new Option(label, String(d.no)));
    }
    drawSelect.disabled = draws.length === 0;
  }

  function startLoadingDraws() {
    if (drawsLoaded || drawsLoading) return;
    drawsLoading = true;
    realStatus.textContent = '자료를 불러오는 중…';
    loadDraws(function (result) {
      drawsLoading = false;
      drawsLoaded = true;
      var draws = result.draws;
      if (draws.length === 0) {
        realStatus.textContent = '회차 자료를 불러오지 못했습니다. 직접 입력을 이용해 주세요.';
        return;
      }
      var first = draws[0].no;
      var last = draws[draws.length - 1].no;
      if (result.source === 'online') {
        realStatus.textContent = first + '회 ~ ' + last + '회 자료를 불러왔습니다.';
        realFallback.hidden = true;
      } else {
        realStatus.textContent = first + '회 ~ ' + last + '회 자료(저장된 복사본)';
        realFallback.textContent = '온라인 자료를 불러오지 못해, 이 게임에 저장된 복사본(' +
          (result.copiedAt ? result.copiedAt + '에 복사, ' : '') + last +
          '회까지)을 사용합니다. 최신 회차가 빠져 있을 수 있습니다.';
        realFallback.hidden = false;
      }
      fillDrawSelect(draws);
      if (mode === 'real') renderReal();
    });
  }

  drawSelect.addEventListener('change', renderReal);

  // ---------- 탭 전환 ----------
  function setMode(next) {
    mode = next;
    var isReal = next === 'real';
    tabManual.classList.toggle('is-active', !isReal);
    tabReal.classList.toggle('is-active', isReal);
    tabManual.setAttribute('aria-selected', String(!isReal));
    tabReal.setAttribute('aria-selected', String(isReal));
    panelManual.hidden = isReal;
    panelReal.hidden = !isReal;
    if (isReal) {
      startLoadingDraws(); // 처음 누를 때만 불러옴
      renderReal();
    } else {
      renderManual();
    }
  }

  tabManual.addEventListener('click', function () { setMode('manual'); });
  tabReal.addEventListener('click', function () { setMode('real'); });

  // ============================================================
  // 3단계: 쇼핑
  // ============================================================
  var setupView = document.getElementById('setup-view');
  var shopView = document.getElementById('shop-view');
  var remainingEl = document.getElementById('remaining');
  var remainingSub = document.getElementById('remaining-sub');
  var spentFill = document.getElementById('spent-fill');
  var shopList = document.getElementById('shop-list');
  var shopEmpty = document.getElementById('shop-empty');
  var shopSkipped = document.getElementById('shop-skipped');
  var arbitraryNotice = document.getElementById('arbitrary-notice');

  var prepared = prepareItems(typeof PRICE_ITEMS !== 'undefined' ? PRICE_ITEMS : []);
  var shopItems = prepared.items;
  var cart = null;
  var rowEls = [];  // 물건별 화면 요소 {count, buyBtn, sellBtn, row}

  // 가격은 모두 재미용 임의 값이므로, 물건이 하나라도 있으면 하단 안내 문구 표시
  arbitraryNotice.hidden = shopItems.length === 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // 물건 목록 그리기 (가격 파일의 글자는 모두 textContent로 넣음)
  function buildShopList() {
    shopList.textContent = '';
    rowEls = [];
    groupEls = [];
    shopEmpty.hidden = shopItems.length > 0;
    shopEmpty.textContent = (typeof PRICE_ITEMS === 'undefined')
      ? 'prices.js 파일을 읽지 못했습니다. 쉼표(,)나 따옴표("), 괄호가 빠지지 않았는지 확인해 주세요.'
      : '아직 가격이 입력된 물건이 없습니다. prices.js 파일을 채워 주세요.';
    shopSkipped.hidden = prepared.skipped === 0;
    shopSkipped.textContent = '이름이 없거나 가격이 잘못된(빈칸·0 이하·소수·글자) ' + prepared.skipped + '개 항목은 목록에서 뺐습니다.';

    var groups = Object.create(null);
    var order = [];
    shopItems.forEach(function (it, i) {
      if (!groups[it.category]) { groups[it.category] = []; order.push(it.category); }
      groups[it.category].push(i);
    });

    order.forEach(function (cat) {
      var group = el('section', 'shop-group');
      group.appendChild(el('h3', 'shop-cat', cat));
      groups[cat].forEach(function (i) {
        var it = shopItems[i];
        var row = el('article', 'item');

        var info = el('div', 'item-info');
        info.appendChild(el('p', 'item-name', it.name));
        info.appendChild(el('p', 'item-price', won(it.price) + '원'));
        info.appendChild(el('p', 'item-meta', koreanUnit(it.price)));
        row.appendChild(info);

        var ctrl = el('div', 'item-ctrl');
        var sellBtn = el('button', 'btn-sell', '팔기');
        sellBtn.type = 'button';
        sellBtn.setAttribute('aria-label', it.name + ' 팔기');
        var count = el('input', 'item-count');
        count.type = 'text';
        count.inputMode = 'numeric';
        count.setAttribute('aria-label', it.name + ' 보유 개수');
        var buyBtn = el('button', 'btn-buy', '사기');
        buyBtn.type = 'button';
        buyBtn.setAttribute('aria-label', it.name + ' 사기');
        ctrl.appendChild(sellBtn);
        ctrl.appendChild(count);
        ctrl.appendChild(buyBtn);
        row.appendChild(ctrl);

        sellBtn.addEventListener('click', function () { sell(cart, i); updateShop(); });
        buyBtn.addEventListener('click', function () { buy(cart, i); updateShop(); });
        // 개수 직접 입력: 칸에서 벗어나거나 엔터를 누르면 적용 (살 수 있는 만큼으로 자동 조정)
        count.addEventListener('change', function () {
          var digits = count.value.replace(/[,\s]/g, '');
          setCount(cart, i, /^\d+$/.test(digits) ? Number(digits) : cart.counts[i]);
          updateShop();
        });
        count.addEventListener('focus', function () { count.select(); });

        rowEls[i] = { row: row, count: count, buyBtn: buyBtn, sellBtn: sellBtn };
        group.appendChild(row);
      });
      groupEls.push({ cat: cat, el: group });
      shopList.appendChild(group);
    });

    buildCategoryTabs(order);
  }

  // ---------- 카테고리 탭 ----------
  var catTabs = document.getElementById('cat-tabs');
  var groupEls = [];          // [{cat, el}]
  // 쇼핑을 시작하면 처음 열리는 탭. prices.js에 이 카테고리가 없으면 맨 앞 카테고리.
  var DEFAULT_CATEGORY = '탈것';

  function buildCategoryTabs(order) {
    catTabs.textContent = '';
    catTabs.hidden = order.length === 0;
    order.forEach(function (cat) {
      var b = el('button', 'cat-tab', cat);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { selectCategory(cat); });
      catTabs.appendChild(b);
    });
    if (order.length > 0) {
      selectCategory(order.indexOf(DEFAULT_CATEGORY) >= 0 ? DEFAULT_CATEGORY : order[0]);
    }
  }

  function selectCategory(cat) {
    Array.prototype.forEach.call(catTabs.children, function (b) {
      var on = b.textContent === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    groupEls.forEach(function (g) {
      g.el.hidden = g.cat !== cat;
    });
  }

  // 남은 돈·버튼 상태 갱신 (매번 처음부터 다시 계산)
  function updateShop() {
    var remaining = remainingOf(cart);
    var spent = cart.budget - remaining;
    remainingEl.textContent = won(remaining) + '원';
    var pct = cart.budget > 0 ? spent / cart.budget * 100 : 0;
    remainingSub.textContent = '쓴 돈 ' + won(spent) + '원 (' + (Math.floor(pct * 10) / 10) + '%) · ' + koreanUnit(remaining) + ' 남음';
    spentFill.style.width = Math.min(100, pct) + '%';
    shopItems.forEach(function (it, i) {
      var r = rowEls[i];
      r.count.value = won(cart.counts[i]);
      r.sellBtn.disabled = cart.counts[i] === 0;
      r.buyBtn.disabled = remaining < it.price;
      r.row.classList.toggle('is-owned', cart.counts[i] > 0);
    });
  }

  function startShop() {
    if (currentNet == null) return;
    cart = createCart(currentNet, shopItems);
    cartPrize = currentPrize;
    cartPrizeLabel = currentPrizeLabel;
    cartFromRealDraw = (mode === 'real');
    buildShopList();
    updateShop();
    setupView.hidden = true;
    shopView.hidden = false;
    window.scrollTo(0, 0);
  }

  function backToSetup() {
    if (cart && spentOf(cart) > 0 &&
        !window.confirm('금액을 다시 정하면 산 물건이 모두 사라집니다. 계속할까요?')) return;
    cart = null;
    shopView.hidden = true;
    setupView.hidden = false;
    window.scrollTo(0, 0);
  }

  startShopBtn.addEventListener('click', startShop);
  document.getElementById('back-to-setup').addEventListener('click', backToSetup);

  // ============================================================
  // 4단계: 영수증
  // ============================================================
  var receiptView = document.getElementById('receipt-view');
  var saveBtn = document.getElementById('save-image');
  var shareBtn = document.getElementById('share-image');
  var saveStatus = document.getElementById('save-status');
  var cartPrize = null;        // 쇼핑을 시작할 때의 당첨금 (영수증 표시용)
  var cartPrizeLabel = '';
  var cartFromRealDraw = false; // 실제 회차 당첨금으로 쇼핑했는지 (영수증에 출처 표시)
  var SOURCE_TEXT = '데이터 출처: smok95/lotto(비공식), 정확한 값은 동행복권에서 확인';
  var lastReceipt = null;
  var lastDateText = '';
  var readyBlob = null;        // 영수증을 열 때 미리 만들어 둔 이미지 (아이폰 공유는 클릭 직후 바로 불러야 해서)

  function setText(id, s) { document.getElementById(id).textContent = s; }

  function todayText() {
    var d = new Date();
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }

  function showReceipt() {
    if (!cart) return;
    var r = buildReceipt(cart);
    lastReceipt = r;
    lastDateText = todayText();

    setText('receipt-date', lastDateText);
    setText('receipt-prize-label', cartPrizeLabel);
    setText('receipt-prize', won(cartPrize) + '원');
    setText('receipt-budget', won(r.budget) + '원');
    var srcEl = document.getElementById('receipt-source');
    srcEl.textContent = SOURCE_TEXT;
    srcEl.hidden = !cartFromRealDraw;
    setText('receipt-spent', won(r.spent) + '원');
    setText('receipt-remaining', won(r.remaining) + '원');

    var list = document.getElementById('receipt-lines');
    list.textContent = '';
    if (r.lines.length === 0) {
      list.appendChild(el('li', 'receipt-empty', '산 물건이 없어요.'));
    }
    r.lines.forEach(function (l) {
      var li = el('li', 'receipt-line');
      var top = el('div', 'receipt-line-top');
      top.appendChild(el('span', 'receipt-name', l.name));
      top.appendChild(el('span', 'receipt-subtotal', won(l.subtotal) + '원'));
      li.appendChild(top);
      li.appendChild(el('p', 'receipt-qty', won(l.price) + '원 × ' + won(l.count) + '개'));
      list.appendChild(li);
    });

    setText('shopper-name', r.type.name);
    setText('shopper-desc', r.type.desc);
    setText('shopper-reason', r.type.reason);

    saveStatus.textContent = '';
    shareBtn.hidden = !canShareFiles();
    // 이미지를 미리 만들어 둔다
    readyBlob = null;
    saveBtn.disabled = true;
    shareBtn.disabled = true;
    makeImageBlob(function (blob) {
      readyBlob = blob;
      saveBtn.disabled = false;
      shareBtn.disabled = false;
      if (!blob) saveStatus.textContent = '이미지를 만들지 못했습니다. 화면을 캡처해 주세요.';
    });
    shopView.hidden = true;
    receiptView.hidden = false;
    window.scrollTo(0, 0);
  }

  function makeImageBlob(done) {
    var canvas = drawReceiptImage(lastReceipt, {
      prizeLabel: cartPrizeLabel, prize: cartPrize, dateText: lastDateText,
      sourceText: cartFromRealDraw ? SOURCE_TEXT : ''
    });
    canvas.toBlob(function (blob) { done(blob); }, 'image/png');
  }

  function fileName() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return '1등당첨금_영수증_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.png';
  }

  // 파일로 내려받기 (PC·안드로이드: 다운로드 폴더 / 아이폰: "파일" 앱의 다운로드 폴더)
  saveBtn.addEventListener('click', function () {
    if (!readyBlob) { saveStatus.textContent = '이미지를 만들지 못했습니다. 화면을 캡처해 주세요.'; return; }
    var url = URL.createObjectURL(readyBlob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    saveStatus.textContent = '이미지 저장을 요청했어요. 사진첩에 넣으려면 [공유하기] → "이미지 저장"을, 안 되면 화면 캡처를 이용해 주세요.';
  });

  // 휴대폰 공유 창으로 보내기 (지원하는 브라우저에서만 버튼이 보임)
  function canShareFiles() {
    try {
      return !!(navigator.canShare && window.File &&
        navigator.canShare({ files: [new File([''], 'test.png', { type: 'image/png' })] }));
    } catch (e) { return false; }
  }
  // 클릭하자마자 바로 공유 창을 연다 (미리 만든 이미지 사용)
  shareBtn.addEventListener('click', function () {
    if (!readyBlob) { saveStatus.textContent = '이미지를 만들지 못했습니다. 화면을 캡처해 주세요.'; return; }
    var file = new File([readyBlob], fileName(), { type: 'image/png' });
    navigator.share({ files: [file], title: '상상 쇼핑 영수증' }).catch(function (err) {
      if (err && err.name === 'AbortError') return; // 사용자가 취소
      saveStatus.textContent = '공유 창을 열지 못했습니다. [이미지로 저장]이나 화면 캡처를 이용해 주세요.';
    });
  });

  document.getElementById('show-receipt').addEventListener('click', showReceipt);
  document.getElementById('back-to-shop').addEventListener('click', function () {
    receiptView.hidden = true;
    shopView.hidden = false;
    window.scrollTo(0, 0);
  });
  document.getElementById('restart').addEventListener('click', function () {
    if (cart && spentOf(cart) > 0 &&
        !window.confirm('처음 화면으로 돌아가면 산 물건이 모두 사라집니다. 계속할까요?')) return;
    cart = null;
    receiptView.hidden = true;
    setupView.hidden = false;
    window.scrollTo(0, 0);
  });

  // ============================================================
  // 5단계: 다른 게임 링크 (links.js에 주소가 있을 때만 보임)
  // ============================================================
  (function () {
    var url = (typeof SITE_LINKS !== 'undefined' && SITE_LINKS && typeof SITE_LINKS.lottoSim === 'string')
      ? SITE_LINKS.lottoSim.trim() : '';
    // http(s) 주소나 같은 사이트 안의 상대 주소만 허용
    if (!url || !/^(https?:\/\/|\.{0,2}\/)/i.test(url)) return;
    document.getElementById('link-lotto-sim').href = url;
    document.getElementById('other-games').hidden = false;
  })();

  renderManual();
})();
