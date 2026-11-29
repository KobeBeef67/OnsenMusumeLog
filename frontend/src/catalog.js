import characters from "virtual:characters";
import japan from "@svg-maps/japan";

// Japanese names follow the alphabetical prefecture IDs in the map package.
const names =
  "愛知県 秋田県 青森県 千葉県 愛媛県 福井県 福岡県 福島県 岐阜県 群馬県 広島県 北海道 兵庫県 茨城県 石川県 岩手県 香川県 鹿児島県 神奈川県 高知県 熊本県 京都府 三重県 宮城県 宮崎県 長野県 長崎県 奈良県 新潟県 大分県 岡山県 沖縄県 大阪府 佐賀県 埼玉県 滋賀県 島根県 静岡県 栃木県 徳島県 東京都 鳥取県 富山県 和歌山県 山形県 山口県 山梨県".split(
    " ",
  );
export const regions = japan.locations.map((location, i) => ({
  ...location,
  ja: names[i],
}));
regions.push({ id: "taiwan", name: "Taiwan", ja: "台湾" });
export const heavenlyRealm = { id: "heavenly-realm", name: "Heavenly Realm", ja: "温泉天界" };
regions.push(heavenlyRealm);
export { characters };

// Follow the catalog's geographic order and put non-geographic characters last.
const prefectureOrder = new Map(
  [...new Set(characters.map(character => character.prefecture).filter(Boolean))]
    .map((name, index) => [name, index]),
);

export function groupByPrefecture(members) {
  const groups = new Map();
  for (const character of members) {
    const name = character.prefecture ?? heavenlyRealm.ja;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(character);
  }
  const rank = name => prefectureOrder.get(name) ?? prefectureOrder.size;
  return [...groups].sort(([a], [b]) => rank(a) - rank(b));
}

export function surnameFirst(character) {
  const name = character.name_en?.trim().replace(/\s+/g, " ");
  if (!name) return character.name_ja;
  if (name === "SOUNKYO CANYON YUKI" || name === "YUFUIN BADEN KANADE") return name;
  const [given, family] = name.split(/\s+/);
  return family ? `${family} ${given}` : given;
}

export function normalizeSearchText(value) {
  return value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ")
    // Fold katakana to hiragana so either script matches the same reading.
    .replace(/[\u30a1-\u30f6\u30fd-\u30fe]/g, kana =>
      String.fromCharCode(kana.charCodeAt(0) - 0x60),
    );
}

// Match kana readings without the spaces sometimes used between names.
export function characterMatchesSearch(character, term) {
  if (!term) return true;
  const readingTerm = term.replace(/\s+/g, "");
  const prefecture = character.prefecture ?? heavenlyRealm.ja;
  return [
    character.name_ja,
    character.name_en,
    surnameFirst(character),
    prefecture,
    regions.find(region => region.ja === prefecture)?.name,
    ...character.onsen_names,
  ].some(value => value && normalizeSearchText(value).includes(term)) ||
    Boolean(character.name_reading &&
      normalizeSearchText(character.name_reading).replace(/\s+/g, "").includes(readingTerm));
}

export function findCharacters(query) {
  const term = normalizeSearchText(query);
  return characters.filter(character => characterMatchesSearch(character, term));
}
