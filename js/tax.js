// ============================================================
// 설정값 (필요하면 이 줄들만 바꾸면 됩니다)
// ============================================================
var TAX_FREE_LIMIT = 2000000;      // 이 금액 "이하"는 세금 0원 (200만 원)
var TICKET_PRICE = 1000;           // 1게임 구입금액 (과세표준에서 뺌)
var HIGH_RATE_THRESHOLD = 300000000; // 3억 원: 이 금액까지 20%, 초과분 30%
var MAX_PRIZE = 1000000000000;     // 입력 상한 1조 원 (계산 정확도를 지키기 위한 안전장치)

/**
 * 로또 당첨금 세금 계산 (1게임 당첨 기준)
 *
 * 규칙 (실제 영수증 2장으로 검증된 규칙):
 *  1. 금액은 모두 원 단위 정수로 계산한다.
 *  2. 당첨금이 200만 원 이하이면 세금 0원. 200만 원 초과이면 과세.
 *  3. 과세표준 = 당첨금 − 1,000원 (1게임 구입금액)
 *     ※ 200만 원을 빼지 않는다.
 *  4. 소득세 = 과세표준 중 3억 원까지는 20% + 3억 원 초과분은 30%
 *     ※ 전체 금액에 33%를 곱하는 방식이 아니다.
 *  5. 지방소득세 = 소득세의 10%
 *  6. 소득세와 지방소득세는 각각 10원 미만 버림
 *  7. 세금합계 = 소득세 + 지방소득세
 *     실수령액 = 당첨금 − 세금합계
 *
 * 소수점 오차를 막기 위해 퍼센트 곱셈을 하지 않고
 * "정수 × 20 (또는 30)" 후 나눗셈 한 번으로 버림 처리한다.
 *
 * @param {number} prize 당첨금 (원, 0 이상의 정수)
 * @returns {object} 계산 결과 (구간 내역 포함)
 */
function calculateLottoTax(prize) {
  if (!Number.isSafeInteger(prize) || prize < 0 || prize > MAX_PRIZE) {
    throw new Error('당첨금은 0 이상 1조 이하의 정수(원)여야 합니다.');
  }

  // 2. 200만 원 이하: 비과세
  if (prize <= TAX_FREE_LIMIT) {
    return {
      prize: prize,
      taxable: false,
      taxBase: 0,
      lowPart: 0,
      highPart: 0,
      lowTax: 0,         // 20% 구간 세액 (10원 미만 버림)
      highTax: 0,        // 30% 구간 세액 (10원 미만 버림)
      incomeTax: 0,
      localTax: 0,
      totalTax: 0,
      net: prize
    };
  }

  // 3. 과세표준
  var taxBase = prize - TICKET_PRICE;

  // 4. 구간 나누기
  var lowPart = Math.min(taxBase, HIGH_RATE_THRESHOLD);          // 20% 구간
  var highPart = Math.max(taxBase - HIGH_RATE_THRESHOLD, 0);     // 30% 구간

  // "1/100원" 단위의 정수로 계산 (예: 20% → ×20)
  var incomeTaxCenti = lowPart * 20 + highPart * 30;

  // 6. 소득세: 10원 미만 버림  (1/100원 단위 ÷ 1000 → 10원 단위)
  var incomeTax = Math.floor(incomeTaxCenti / 1000) * 10;

  // 5·6. 지방소득세 = 소득세의 10%, 10원 미만 버림
  //      (소득세 × 10% ÷ 10원 = 소득세 ÷ 100)
  var localTax = Math.floor(incomeTax / 100) * 10;

  // 7. 합계와 실수령액
  var totalTax = incomeTax + localTax;
  var net = prize - totalTax;

  return {
    prize: prize,
    taxable: true,
    taxBase: taxBase,
    lowPart: lowPart,
    highPart: highPart,
    // 화면 표시용 구간별 세액 (각각 10원 미만 버림).
    // 20% 구간은 3억 원 미만이면 30% 구간이 0이고, 30% 구간이 있으면 20% 구간이 정확히 3억(세액 6,000만 원)이므로
    // 두 값을 더하면 언제나 위의 소득세와 같다. (tests/tax_test.js에서 확인)
    lowTax: Math.floor((lowPart * 20) / 1000) * 10,
    highTax: Math.floor((highPart * 30) / 1000) * 10,
    incomeTax: incomeTax,
    localTax: localTax,
    totalTax: totalTax,
    net: net
  };
}

// ============================================================
// 직접 입력칸 설정값 (세금 계산 함수가 아니라 "직접 입력"에만 적용)
// ============================================================
var INPUT_MIN = 200000000;     // 직접 입력 최소 2억 원
var INPUT_MAX = 25000000000;   // 직접 입력 최대 250억 원

/**
 * 직접 입력칸의 글자를 당첨금(정수)으로 바꾼다.
 *  - 쉼표(,)와 공백, 끝의 "원"은 허용. 그 외 글자·소수점·음수는 오류.
 *  - 입력한 금액은 원 단위 그대로 사용한다.
 *  - 2억 원 이상 250억 원 이하여야 한다.
 * @returns {{ok: true, value: number} | {ok: false, message: string}}
 */
function parsePrizeInput(text) {
  var s = String(text == null ? '' : text).replace(/[,\s]/g, '').replace(/원$/, '');
  if (s === '') return { ok: false, message: '금액을 입력해 주세요.' };
  if (/^-/.test(s)) return { ok: false, message: '음수는 입력할 수 없습니다.' };
  if (!/^\d+$/.test(s)) return { ok: false, message: '숫자만 입력해 주세요. (소수점·글자 불가)' };
  var n = Number(s);
  if (n < INPUT_MIN || n > INPUT_MAX) {
    return { ok: false, message: '2억 원 이상 250억 원 이하로 입력해 주세요.' };
  }
  return { ok: true, value: n };
}

// Node.js에서 테스트할 때만 사용 (브라우저에서는 무시됨)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calculateLottoTax: calculateLottoTax,
    parsePrizeInput: parsePrizeInput,
    TAX_FREE_LIMIT: TAX_FREE_LIMIT,
    INPUT_MIN: INPUT_MIN,
    INPUT_MAX: INPUT_MAX
  };
}
