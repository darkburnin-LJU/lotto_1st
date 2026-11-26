// ============================================================
// 쇼핑 계산 (3단계)
//  - 모든 금액은 원 단위 정수.
//  - 남은 돈은 "예산 − Σ(보유 개수 × 가격)"으로 매번 처음부터 다시 계산한다.
//    (더하고 빼기를 반복하며 쌓지 않으므로 오차가 생기지 않는다)
//  - 사기: 남은 돈이 가격 이상일 때만. 팔기: 보유 개수가 1 이상일 때만.
//  - 그래서 남은 돈은 절대 음수가 되지 않는다.
// ============================================================

/**
 * prices.js의 목록을 검사해서 화면에 쓸 물건만 고른다.
 * (2026-11-25 사용자 결정: 출처·기준일 칸은 쓰지 않는다. 가격은 모두 재미용 임의 값으로 본다)
 * @returns {{items: Array, skipped: number}}
 *   items[i] = {category, name, price}
 *   skipped = 이름이 없거나 가격이 잘못돼서 뺀 물건 수
 */
function prepareItems(list) {
  var items = [];
  var skipped = 0;
  (Array.isArray(list) ? list : []).forEach(function (raw) {
    if (!raw) { skipped++; return; }
    var name = typeof raw.name === 'string' ? raw.name.trim() : '';
    var price = raw.price;
    // 가격을 아직 안 넣은 줄(price: null)은 "준비 중"으로 보고 조용히 뺀다 (안내 개수에 안 셈)
    if (price === null || price === undefined) return;
    if (!name || !Number.isSafeInteger(price) || price <= 0) { skipped++; return; }
    items.push({
      category: (typeof raw.category === 'string' && raw.category.trim()) || '기타',
      name: name,
      price: price
    });
  });
  return { items: items, skipped: skipped };
}

/** 장바구니 만들기 */
function createCart(budget, items) {
  if (!Number.isSafeInteger(budget) || budget < 0) throw new Error('예산은 0 이상의 정수여야 합니다.');
  return { budget: budget, items: items, counts: items.map(function () { return 0; }) };
}

/** 쓴 돈 합계 */
function spentOf(cart) {
  var sum = 0;
  for (var i = 0; i < cart.items.length; i++) sum += cart.counts[i] * cart.items[i].price;
  return sum;
}

/** 남은 돈 */
function remainingOf(cart) {
  return cart.budget - spentOf(cart);
}

/** i번째 물건을 지금 몇 개까지 가질 수 있는지 (현재 보유 + 남은 돈으로 더 살 수 있는 개수) */
function maxCountOf(cart, i) {
  return cart.counts[i] + Math.floor(remainingOf(cart) / cart.items[i].price);
}

/**
 * i번째 물건의 보유 개수를 n개로 맞춘다. (사기·팔기·직접 입력 모두 이 함수 하나로 처리)
 * n은 0 ~ maxCountOf 사이로 잘라낸다. 실제로 정해진 개수를 돌려준다.
 */
function setCount(cart, i, n) {
  if (!(i >= 0 && i < cart.items.length)) return 0;
  var max = maxCountOf(cart, i);
  n = Math.floor(Number(n));
  if (n === Infinity) n = max;            // 너무 큰 숫자(309자리 이상)는 최대치로
  if (!Number.isFinite(n) || n < 0) n = 0; // 글자·음수는 0
  if (n > max) n = max;
  cart.counts[i] = n;
  return n;
}

function buy(cart, i) { return setCount(cart, i, cart.counts[i] + 1); }
function sell(cart, i) { return setCount(cart, i, cart.counts[i] - 1); }

// Node.js 테스트용
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    prepareItems: prepareItems, createCart: createCart,
    spentOf: spentOf, remainingOf: remainingOf, maxCountOf: maxCountOf,
    setCount: setCount, buy: buy, sell: sell
  };
}
