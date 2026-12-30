// 敵の 8 コマの動き。横に 待機 2・歩き 4・攻撃 2 の順に並べる（アプリの scene/transform.ts と同じ並び）。
//   b     体の上下（-1 縮む・1 沈む）
//   step  足の運び。手前の足が前なら 1、奥の足が前なら -1
//   lift  足の上がり。手前の足が上がっていれば 1、奥の足なら -1
//   atk   0 なし・1 振りかぶり・2 振り下ろし
//   i     コマの番号（羽ばたき・ゆらぎなど、コマごとに決めたい動きに使う）

export const POSES = [
  { b: 0, step: 0, lift: 0, atk: 0, i: 0 },
  { b: 1, step: 0, lift: 0, atk: 0, i: 1 },
  { b: 0, step: 1, lift: 0, atk: 0, i: 2 },
  { b: -1, step: 0, lift: 1, atk: 0, i: 3 },
  { b: 0, step: -1, lift: 0, atk: 0, i: 4 },
  { b: -1, step: 0, lift: -1, atk: 0, i: 5 },
  { b: 0, step: 0, lift: 0, atk: 1, i: 6 },
  { b: 1, step: 0, lift: 0, atk: 2, i: 7 },
];

/** コマごとの値を 8 つの並びから選ぶ（羽の角度・ゆらぎなど） */
export const byFrame = (pose, values) => values[pose.i] ?? 0;

/** 攻撃のコマで、振りかぶりは back、振り下ろしは strike、ほかは rest を返す */
export const byAttack = (pose, rest, back, strike) =>
  [rest, back, strike][pose.atk];
