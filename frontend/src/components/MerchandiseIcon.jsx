import React from "react";

// Match product families before generic packaging terms so size, color, and
// edition suffixes can share the same illustration.
const families = [
  ["keychain", /キーホルダー|キーリング|ストラップ|key\s?(?:chain|ring)|strap/i],
  ["stand", /アク(?:リル)?スタンド|アクスタ|パネル|acrylic stand|cutout/i],
  ["badge", /バッジ|バッチ|badge|button pin|pin badge/i],
  ["sticker", /ステッカー|シール|sticker/i],
  ["postcard", /ポストカード|ブロマイド|カード|postcard|photo card/i],
  ["stamp", /御.{1,2}印|スタンプ|stamp/i],
  ["book", /冊子|パスポート|ノート|ブック|passport|book/i],
  ["folder", /クリアファイル|マスクケース|folder|clear file/i],
  ["shirt", /シャツ|法被|パーカー|shirt|happi|hoodie/i],
  ["towel", /タオル|手ぬぐい|ハンカチ|towel|tenugui/i],
  ["banner", /タペストリー|のぼり|旗|tapestry|banner/i],
  ["bag", /バッグ|バック|巾着|ポーチ|pouch|tote/i],
  ["plush", /ぬいぐるみ|ぬい|人形|plush|doll/i],
  ["bottle", /日本酒|サイダー|ワイン|ビール|焼酎|飲料|sake|soda|bottle/i],
  ["cup", /カップ|グラス|マグ|枡|cup|glass|mug/i],
  ["coaster", /コースター|coaster/i],
  ["fan", /うちわ|扇子|folding fan/i],
  ["charm", /お守り|絵馬|omamori|charm/i],
];

const drawings = {
  keychain: "M18 11a7 7 0 1 1 14 0 7 7 0 0 1-14 0Zm7 7v6m-10 8 10-8 10 8-10 11-10-11Zm10 1v3",
  stand: "M19 35v-8l-4-3 3-7 5-2-2-4 4-5 4 5-2 4 5 2 3 7-4 3v8m-7-6h2m-15 6h28l4 6H7l4-6Z",
  badge: "M7 24a17 17 0 1 1 34 0 17 17 0 0 1-34 0Zm5 0a12 12 0 1 1 24 0 12 12 0 0 1-24 0Zm12-7 2.1 4.4 4.9.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.9-.7L24 17Z",
  sticker: "M30 40H12a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v18L30 40Zm0 0v-7a3 3 0 0 1 3-3h7M17 23l4 4 9-10",
  postcard: "M6 11h36v26H6zM25 15v18m9-17h4v5h-4zM29 27h9m-9 5h9M10 31l4-6 3 3 4-7 1 10H10Zm2-11h.1",
  stamp: "M15 27h18l3 4v4H12v-4l3-4Zm4 0c2-4 2-6 0-10a6 6 0 1 1 10 0c-2 4-2 6 0 10M10 39h28",
  book: "M11 9h26v30H11a3 3 0 0 1 0-6h26M11 9a3 3 0 0 0-3 3v24m9-19h14m-14 5h10",
  folder: "M6 13h15l4 4h17v21H6zM6 17v-4m0 10h36",
  shirt: "m17 8 7 4 7-4 11 7-5 10-6-3v18H17V22l-6 3-5-10 11-7Zm2 2c1 5 9 5 10 0",
  towel: "M10 8h24a4 4 0 0 1 4 4v24H14a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4m0 0v24m4-17h14m-14 15h14m-18 6v4m6-4v4m6-4v4m6-4v4m6-4v4",
  banner: "M8 10h32m-27 0v26l11-5 11 5V10m-17 7h12m-9 6h6",
  bag: "M9 17h30l-2 23H11zM17 18v-5a7 7 0 0 1 14 0v5m-12 7h10v8H19z",
  plush: "M13 16a5 5 0 1 1 5-7 16 16 0 0 1 12 0 5 5 0 1 1 5 7 13 13 0 1 1-22 0Zm6 13c0-5 10-5 10 0s-10 5-10 0Zm0-8h.1m9.8 0h.1m-12 14-3 5m18-5 3 5",
  bottle: "M19 5h10v5H19zM21 10v6l-6 8v15a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V24l-6-8v-6m-12 18h18m-18 8h18",
  cup: "M9 15h25v15a7 7 0 0 1-7 7H16a7 7 0 0 1-7-7V15Zm25 3h3a5 5 0 0 1 0 10h-3M8 41h29",
  coaster: "M7 18c0-5 8-8 17-8s17 3 17 8-8 8-17 8-17-3-17-8Zm0 0v10c0 5 8 8 17 8s17-3 17-8V18m-27 0c2-2 6-3 10-3s8 1 10 3",
  fan: "M24 32 7 14a24 24 0 0 1 34 0L24 32Zm0 0v9m0-9V8m0 24L15 10m9 22 9-22",
  charm: "M17 13l7-5 7 5 4 5v20H13V18l4-5Zm7-5V5m0 11h.1M18 25h12m-10 6h8",
  parcel: "m7 15 17-8 17 8v18l-17 8-17-8V15Zm0 0 17 8 17-8m-17 8v18M15 11l17 8v7",
};

export default function MerchandiseIcon({ type }) {
  const normalized = type.normalize("NFKC");
  const family = families.find(([, pattern]) => pattern.test(normalized))?.[0] ?? "parcel";
  return (
    <svg className="merchandise-icon" data-family={family} aria-hidden="true" focusable="false"
      viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round">
      <path d={drawings[family]} />
    </svg>
  );
}
