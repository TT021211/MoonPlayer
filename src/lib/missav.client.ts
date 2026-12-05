/* MissAV 频道：分类与网关 src/sites/missav.js CATS 保持一致。
   客户端组件也能 import，不能引 @/lib/db。 */

export interface MissavCategory {
  type_id: number;
  type_name: string;
}

export const MISSAV_CATS: MissavCategory[] = [
  { type_id: 1, type_name: '最新更新' },
  { type_id: 2, type_name: '新作上市' },
  { type_id: 3, type_name: '無碼流出' },
  { type_id: 4, type_name: '中文字幕' },
  { type_id: 5, type_name: '今日熱門' },
  { type_id: 6, type_name: '本週熱門' },
  { type_id: 7, type_name: '本月熱門' },
  { type_id: 8, type_name: 'VR' },
  { type_id: 9, type_name: 'FC2' },
  { type_id: 10, type_name: '東京熱' },
  { type_id: 11, type_name: '一本道' },
  { type_id: 12, type_name: '加勒比海' },
  { type_id: 13, type_name: '麻豆傳媒' },
];
