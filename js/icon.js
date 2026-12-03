// 黒背景＋ネオンリング＋ENSOWAロゴのホーム画面アイコンを自動生成
export function generateAppleTouchIcon() {
  const link = document.getElementById('apple-touch-icon');
  if (!link) return;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(60, 60, 452, 452);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.5, '#818cf8');
  grad.addColorStop(1, '#c084fc');

  ctx.strokeStyle = grad;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(256, 256, 185, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 54px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ENSOWA', 256, 246);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('TIMER', 256, 298);

  link.href = canvas.toDataURL('image/png');
}
