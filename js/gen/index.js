// 分野の一覧（出題順・グループ）
import { inferenceOrder, inferenceCount, inferenceTruth } from './inference.js?v=202612061306';
import { combinatorics, probability, sets, profit, discount, settle, installment, work, speed, ratio, table } from './calc.js?v=202612061306';

export const CATEGORIES = [
  { ...inferenceOrder, group: '推論' },
  { ...inferenceCount, group: '推論' },
  { ...inferenceTruth, group: '推論' },
  { ...combinatorics, group: '場合の数・確率' },
  { ...probability, group: '場合の数・確率' },
  { ...sets, group: '場合の数・確率' },
  { ...profit, group: 'お金の計算' },
  { ...discount, group: 'お金の計算' },
  { ...settle, group: 'お金の計算' },
  { ...installment, group: 'お金の計算' },
  { ...work, group: '速さ・仕事・割合' },
  { ...speed, group: '速さ・仕事・割合' },
  { ...ratio, group: '速さ・仕事・割合' },
  { ...table, group: '速さ・仕事・割合' },
];

export const byId = (id) => CATEGORIES.find((c) => c.id === id);

/** 1問つくる。生成関数の this が分野オブジェクトになるように呼ぶ */
export function makeQuestion(cat, r) {
  const q = cat.generate.call(cat, r);
  return { ...q, cat: cat.id, catName: cat.name, time: cat.time };
}
