// ============================================================
// 영수증 이미지 만들기 (공유용 PNG)
//  - 외부 라이브러리 없이 브라우저의 <canvas>에 직접 그린다.
//  - 외부 이미지·글꼴을 쓰지 않으므로 파일을 더블클릭해서 열어도 저장된다.
// ============================================================

/**
 * @param {object} r    buildReceipt() 결과
 * @param {object} meta {prizeLabel, prize, dateText, sourceText(실제 회차일 때만)}
 * @returns {HTMLCanvasElement}
 */
function drawReceiptImage(r, meta) {
  var W = 720;            // 이미지 폭 (실제 픽셀은 SCALE배)
  var SCALE = 2;
  var PAD = 48;
  var FONT = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
  var INK = '#1f2a24', MUTED = '#6b7570', ACCENT = '#1f6f4a', LINE = '#d9d3c4', PAPER = '#fffdf7';

  function won(n) { return n.toLocaleString('ko-KR') + '원'; }

  // 1) 먼저 높이를 재기 위해 같은 순서로 "그리기 계획"을 만든다
  var measure = document.createElement('canvas').getContext('2d');
  var ops = [];
  var y = PAD;

  function text(str, opt) {
    opt = opt || {};
    var size = opt.size || 22;
    var font = (opt.bold ? '700 ' : '400 ') + size + 'px ' + FONT;
    measure.font = font;
    var maxW = opt.maxW || (W - PAD * 2);
    // 너무 길면 여러 줄로 나눔 (글자 단위)
    var lines = [];
    var cur = '';
    Array.from(str).forEach(function (ch) {
      if (measure.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
      else cur += ch;
    });
    lines.push(cur);
    var lh = Math.round(size * 1.45);
    lines.forEach(function (ln) {
      ops.push({ t: 'text', str: ln, x: opt.x != null ? opt.x : PAD, y: y + size, font: font,
                 color: opt.color || INK, align: opt.align || 'left' });
      if (opt.noAdvance) return;
      y += lh;
    });
    return lines.length * lh;
  }
  // 왼쪽 글자 + 오른쪽 금액 한 줄
  function pair(left, right, opt) {
    opt = opt || {};
    var size = opt.size || 22;
    var startY = y;
    var rightFont = (opt.bold ? '700 ' : '400 ') + size + 'px ' + FONT;
    measure.font = rightFont;
    var rw = measure.measureText(right).width;
    text(left, { size: size, bold: opt.bold, color: opt.color, maxW: W - PAD * 2 - rw - 24 });
    ops.push({ t: 'text', str: right, x: W - PAD, y: startY + size, font: rightFont,
               color: opt.rightColor || opt.color || INK, align: 'right' });
  }
  function gap(h) { y += h; }
  function rule(dashed) { ops.push({ t: 'rule', y: y, dashed: dashed }); y += 1; }

  text('1등 당첨금 써보기', { size: 20, bold: true, color: ACCENT, align: 'center', x: W / 2 });
  text('상상 쇼핑 영수증', { size: 34, bold: true, align: 'center', x: W / 2 });
  text(meta.dateText, { size: 18, color: MUTED, align: 'center', x: W / 2 });
  gap(14); rule(true); gap(18);

  pair(meta.prizeLabel, won(meta.prize), { size: 20, color: MUTED });
  pair('실수령액 (예산)', won(r.budget), { size: 22, bold: true });
  text('1게임 당첨 기준 계산이며, 실제 수령액은 지급처·세무 전문가 확인이 필요합니다', { size: 15, color: MUTED });
  if (meta.sourceText) text(meta.sourceText, { size: 15, color: MUTED });
  gap(10); rule(true); gap(18);

  if (r.lines.length === 0) {
    text('산 물건이 없어요.', { size: 22, color: MUTED });
  } else {
    r.lines.forEach(function (l) {
      pair(l.name, won(l.subtotal), { size: 22 });
      text(won(l.price) + ' × ' + l.count.toLocaleString('ko-KR') + '개', { size: 17, color: MUTED });
      gap(6);
    });
  }
  gap(6); rule(true); gap(18);

  pair('총 쓴 돈', won(r.spent), { size: 24, bold: true });
  pair('남은 돈', won(r.remaining), { size: 24, bold: true, rightColor: ACCENT });
  gap(10); rule(false); gap(22);

  text('당신의 쇼핑 성향', { size: 18, color: MUTED, align: 'center', x: W / 2 });
  text(r.type.name, { size: 40, bold: true, color: ACCENT, align: 'center', x: W / 2 });
  text(r.type.desc, { size: 20, align: 'center', x: W / 2 });
  text('(재미용 결과 · ' + r.type.reason + ')', { size: 16, color: MUTED, align: 'center', x: W / 2 });
  gap(16); rule(true); gap(16);

  text('로또 1등 확률: 8,145,060분의 1', { size: 16, color: MUTED, align: 'center', x: W / 2 });
  text('재미용 게임이며 공식 서비스와 무관합니다', { size: 16, color: MUTED, align: 'center', x: W / 2 });
  text('일부 가격은 재미를 위한 임의 값이며 실제 시세와 다를 수 있습니다', { size: 16, color: MUTED, align: 'center', x: W / 2 });
  text('만든 사람: 엘제유', { size: 16, color: MUTED, align: 'center', x: W / 2 });
  gap(PAD - 16);

  // 2) 실제로 그리기
  var H = Math.ceil(y);
  var canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  var ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, W, 8);

  ops.forEach(function (op) {
    if (op.t === 'text') {
      ctx.font = op.font;
      ctx.fillStyle = op.color;
      ctx.textAlign = op.align;
      ctx.fillText(op.str, op.x, op.y);
    } else {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 2;
      ctx.setLineDash(op.dashed ? [8, 6] : []);
      ctx.beginPath();
      ctx.moveTo(PAD, op.y);
      ctx.lineTo(W - PAD, op.y);
      ctx.stroke();
    }
  });
  return canvas;
}
