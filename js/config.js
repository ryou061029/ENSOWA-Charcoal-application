export const DEFAULT_SECONDS = 30 * 60; // 30分
export const WARNING_SECONDS = 10 * 60; // 10分未満（599秒以下）
export const MAX_SETS = 5;
export const MAX_TIMERS = 15;
export const LONG_PRESS_MS = 800;
export const TICK_INTERVAL_MS = 250;
export const STORAGE_KEY = 'ensowa_timer_prod_v1';

// 席のくくりごとの統一カラー定義
export const SEAT_GROUPS = {
  S: { id: 'S', label: 'S席', color: '#38bdf8' },
  KOAGARI: { id: 'KOAGARI', label: '小上がり', color: '#22c55e' },
  L: { id: 'L', label: 'L席', color: '#f59e0b' }
};

export const DEFAULT_SEATS = [
  { id: 'S1', name: 'S1', group: 'S', color: SEAT_GROUPS.S.color },
  { id: 'S2', name: 'S2', group: 'S', color: SEAT_GROUPS.S.color },
  { id: 'S3', name: 'S3', group: 'S', color: SEAT_GROUPS.S.color },
  { id: 'S4', name: 'S4', group: 'S', color: SEAT_GROUPS.S.color },
  { id: 'S5', name: 'S5', group: 'S', color: SEAT_GROUPS.S.color },
  { id: 'S6', name: 'S6', group: 'S', color: SEAT_GROUPS.S.color },
  { id: 'S7', name: 'S7', group: 'S', color: SEAT_GROUPS.S.color },
  { id: 'K1', name: '小上がり手前', group: 'KOAGARI', color: SEAT_GROUPS.KOAGARI.color },
  { id: 'K2', name: '小上がり奥', group: 'KOAGARI', color: SEAT_GROUPS.KOAGARI.color },
  { id: 'L1', name: 'L1', group: 'L', color: SEAT_GROUPS.L.color },
  { id: 'L2', name: 'L2', group: 'L', color: SEAT_GROUPS.L.color },
  { id: 'L1F', name: 'L1手前', group: 'L', color: SEAT_GROUPS.L.color }
];

export const SEAT_MAP = new Map(DEFAULT_SEATS.map(seat => [seat.id, seat]));
