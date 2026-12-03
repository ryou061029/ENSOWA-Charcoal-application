let wakeLock = null;

// iPadなどの画面スリープ防止をタイマー稼働状態と同期
export async function syncWakeLock(timers) {
  const anyRunning = timers.some(t => t.running);
  if (anyRunning && 'wakeLock' in navigator && !wakeLock) {
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
      });
    } catch {
      // 未対応またはバックグラウンド時などは無視
    }
  } else if (!anyRunning && wakeLock) {
    try {
      await wakeLock.release();
      wakeLock = null;
    } catch {
      // 解放失敗時は無視
    }
  }
}
