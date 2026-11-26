// ============================================================
// 실제 당첨금 불러오기 (2단계)
//  1) 온라인 자료(smok95/lotto, 비공식)를 먼저 불러온다.
//  2) 실패하면(인터넷 끊김, 시간 초과, 형식 이상 등) 프로젝트에 저장된 전체 회차 복사본(data/draws.js)을 쓴다.
// ============================================================
var DRAWS_URL = 'https://raw.githubusercontent.com/smok95/lotto/main/results/all.json';
var DRAWS_TIMEOUT_MS = 8000; // 8초 안에 못 받으면 복사본 사용

/**
 * 원본 all.json 배열 → [{no, date, prize, winners}] (회차 오름차순)
 * 필요한 칸만 남기고, 값이 이상한 회차는 버린다.
 * 1등 당첨자가 없던 회차(divisions[0]이 비어 있음)는 prize 0, winners 0.
 */
function normalizeOnlineDraws(all) {
  if (!Array.isArray(all)) return [];
  var out = [];
  var seen = {};
  all.forEach(function (d) {
    if (!d || !Number.isSafeInteger(d.draw_no) || d.draw_no < 1) return;
    if (seen[d.draw_no]) return; // 같은 회차가 두 번 있으면 처음 것만
    seen[d.draw_no] = true;
    var date = String(d.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    var first = (d.divisions && d.divisions[0]) || {};
    var prize = Number.isSafeInteger(first.prize) && first.prize > 0 ? first.prize : 0;
    var winners = Number.isSafeInteger(first.winners) && first.winners > 0 ? first.winners : 0;
    if (prize === 0 || winners === 0) { prize = 0; winners = 0; }
    out.push({ no: d.draw_no, date: date, prize: prize, winners: winners });
  });
  out.sort(function (a, b) { return a.no - b.no; });
  return out;
}

/** 복사본(data/draws.js의 rows) → 같은 형태 */
function normalizeCopyDraws(copy) {
  if (!copy || !Array.isArray(copy.rows)) return [];
  return copy.rows.map(function (r) {
    return { no: r[0], date: r[1], prize: r[2], winners: r[3] };
  });
}

/**
 * 온라인 자료가 믿을 만한지 간단히 검사한다. 아니면 복사본을 쓴다.
 *  - 회차 수가 복사본보다 적으면 안 됨 (일부만 받아졌을 수 있음)
 *  - 1등 당첨금이 있는 회차가 90% 이상이어야 함 (칸 이름이 바뀌면 전부 0이 되므로)
 */
function looksValid(draws, copy) {
  if (draws.length === 0) return false;
  var copyCount = (copy && Array.isArray(copy.rows)) ? copy.rows.length : 0;
  if (draws.length < copyCount) return false;
  var withPrize = draws.filter(function (d) { return d.prize > 0; }).length;
  return withPrize >= draws.length * 0.9;
}

/**
 * 회차 자료 불러오기.
 * @param {function} done  done({ draws, source: 'online'|'copy', copiedAt })
 */
function loadDraws(done) {
  var copy = (typeof LOTTO_DRAWS_COPY !== 'undefined') ? LOTTO_DRAWS_COPY : null;
  var finished = false;

  function useCopy() {
    if (finished) return;
    finished = true;
    done({ draws: normalizeCopyDraws(copy), source: 'copy', copiedAt: copy ? copy.copiedAt : '' });
  }

  if (typeof fetch !== 'function') { useCopy(); return; }

  var timer = setTimeout(useCopy, DRAWS_TIMEOUT_MS);
  fetch(DRAWS_URL, { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (json) {
      var draws = normalizeOnlineDraws(json);
      if (!looksValid(draws, copy)) throw new Error('자료 형식 이상');
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      done({ draws: draws, source: 'online', copiedAt: '' });
    })
    .catch(function () {
      clearTimeout(timer);
      useCopy();
    });
}

// Node.js 테스트용
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { normalizeOnlineDraws: normalizeOnlineDraws, normalizeCopyDraws: normalizeCopyDraws, looksValid: looksValid };
}
