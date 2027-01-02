import type { Pos } from "@kaidan/core";

/**
 * ボス階の登場シーンの流れ（秒）。カメラは低い位置から部屋の奥のボスへ進み（dolly まで）、ボスが吠えて画面が揺れ（roar まで）、
 * 名前を出して待ち（hold まで）、いつもの視点へ戻る（end まで）。名前の窓（dungeon の sub-features/intro）もこの流れに合わせる
 */
const TIMELINE = { dolly: 1.6, roar: 2.5, hold: 3.3, end: 3.9 } as const;
/** 吠えたときの揺れの強さ（マス）。吠え始めから roar の終わりまでに弱まる */
const ROAR_SHAKE = 0.12;

/**
 * カメラの低い視点。dx はボスから横へずらす注視点（マス）、y は注視点の床からの高さ、pitch は見下ろす角度（度）、
 * distance は注視点からの距離（マス）。start はボスの 6 マス手前から、stop はボスの真正面から見る。
 * カメラは部屋の手前の壁（高さ 0.7）の外に出るが、その上から覗き込む高さに置く（ボスが画面の幅に収まる距離にする）
 */
const SHOTS = {
  start: { dx: -6, y: 0.2, pitch: 30, distance: 10 },
  stop: { dx: 0, y: 0.3, pitch: 14, distance: 8 },
} as const;

/**
 * 登場シーンのこの時刻のカメラ。look・pitch（ラジアン）・distance は低い視点で、blend はいつもの視点との混ぜ具合
 * （1 なら低い視点だけ、0 ならいつもの視点）。shake は画面の揺れの強さ（マス）。
 * roar はボスが吠えているか（視差効果を減らす設定なら、ずっと吠えたコマで止める）、done は流し終えたか
 */
export type EntranceShotView = {
  look: { x: number; y: number; z: number };
  pitch: number;
  distance: number;
  blend: number;
  shake: number;
  roar: boolean;
  done: boolean;
};

/**
 * ボス（boss は 2 × 2 の真ん中）の登場シーンの、始まってから t 秒のカメラ。進み具合は始めと終わりをゆっくりにする。
 * 視差効果を減らす設定（still）なら、カメラを動かさずにボスの真正面の視点に切り替えたままにし、揺らさない
 * （いつもの視点に戻すのは、名前の窓を閉じたとき）
 */
export const transformEntranceShot = (
  boss: Pos,
  options: { t: number; still: boolean },
): EntranceShotView => {
  const { t, still } = options;
  const dolly = still ? 1 : Math.min(1, Math.max(0, t / TIMELINE.dolly));
  const back = Math.min(
    1,
    Math.max(0, (t - TIMELINE.hold) / (TIMELINE.end - TIMELINE.hold)),
  );
  const k = (1 - Math.cos(dolly * Math.PI)) / 2;
  const { start: a, stop: b } = SHOTS;
  const roaring = t >= TIMELINE.dolly && t < TIMELINE.roar;
  const fade = (TIMELINE.roar - t) / (TIMELINE.roar - TIMELINE.dolly);
  return {
    look: {
      x: boss.x + a.dx + (b.dx - a.dx) * k,
      y: a.y + (b.y - a.y) * k,
      z: boss.y,
    },
    pitch: ((a.pitch + (b.pitch - a.pitch) * k) * Math.PI) / 180,
    distance: a.distance + (b.distance - a.distance) * k,
    blend: still ? 1 : (1 + Math.cos(back * Math.PI)) / 2,
    shake: !still && roaring ? ROAR_SHAKE * fade : 0,
    roar: still || roaring,
    done: !still && t >= TIMELINE.end,
  };
};
