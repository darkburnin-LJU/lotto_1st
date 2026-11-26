// ============================================================
// 영수증 · 쇼핑 성향 (4단계)
// ============================================================

// ---- 쇼핑 성향 분류 설정값 (재미용 결과) ----
// 1) 남은 돈이 예산의 SAVER_RATIO 이상이면 "저축형"
var SAVER_RATIO = 0.5;   // 50%

// 2) 아니면, 쓴 돈이 가장 큰 카테고리로 정한다.
//    (같은 금액이면 prices.js에 먼저 나온 카테고리)
//    아래 표에 없는 카테고리는 "카테고리 이름 + 형" (예: "취미형")
var SHOPPER_TYPES = {
  '부동산': { name: '부동산형', desc: '역시 남는 건 땅과 집!' },
  '탈것':   { name: '드라이브형', desc: '차고가 모자랄지도 몰라요.' },
  '생활':   { name: '플렉스형', desc: '사고 싶은 건 다 사는 스타일.' },
  '음식':   { name: '미식가형', desc: '맛있는 게 최고의 행복.' },
  '경험':   { name: '경험 수집형', desc: '물건보다 추억을 사는 사람.' },
  '비교용': { name: '현실 감각형', desc: '큰돈도 현실 기준으로 재 보는 타입.' }
};
var SAVER_TYPE = { name: '저축형', desc: '쓰는 것보다 남기는 게 좋아요.' };

/**
 * 장바구니(cart)로 영수증 내용을 만든다.
 * @returns {{budget, spent, remaining, lines:[{category,name,price,count,subtotal}],
 *            categoryTotals:[{category,total}], type:{name,desc,reason}}}
 */
function buildReceipt(cart) {
  var lines = [];
  var totals = [];        // 카테고리 순서 유지
  var totalByCat = Object.create(null);
  cart.items.forEach(function (it, i) {
    if (!(it.category in totalByCat)) {
      totalByCat[it.category] = 0;
      totals.push(it.category);
    }
    var n = cart.counts[i];
    if (n > 0) {
      var subtotal = n * it.price;
      lines.push({ category: it.category, name: it.name, price: it.price, count: n, subtotal: subtotal });
      totalByCat[it.category] += subtotal;
    }
  });
  var spent = lines.reduce(function (s, l) { return s + l.subtotal; }, 0);
  var remaining = cart.budget - spent;
  var categoryTotals = totals.map(function (c) { return { category: c, total: totalByCat[c] }; });
  return {
    budget: cart.budget,
    spent: spent,
    remaining: remaining,
    lines: lines,
    categoryTotals: categoryTotals,
    type: classifyShopper(cart.budget, remaining, categoryTotals)
  };
}

/** 쇼핑 성향 분류 (규칙은 파일 맨 위 설명 참고) */
function classifyShopper(budget, remaining, categoryTotals) {
  if (budget <= 0 || remaining >= budget * SAVER_RATIO) {
    return {
      name: SAVER_TYPE.name, desc: SAVER_TYPE.desc,
      reason: '남은 돈이 ' + Math.round(SAVER_RATIO * 100) + '% 이상'
    };
  }
  var top = null;
  categoryTotals.forEach(function (c) {
    if (c.total > 0 && (top === null || c.total > top.total)) top = c;
  });
  var t = Object.prototype.hasOwnProperty.call(SHOPPER_TYPES, top.category)
    ? SHOPPER_TYPES[top.category]
    : { name: top.category + '형', desc: top.category + '에 가장 많이 썼어요.' };
  return { name: t.name, desc: t.desc, reason: '가장 많이 쓴 카테고리: ' + top.category };
}

// Node.js 테스트용
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildReceipt: buildReceipt, classifyShopper: classifyShopper, SAVER_RATIO: SAVER_RATIO };
}
