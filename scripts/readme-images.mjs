// README の画像の例（原則 IX：手で作った画像を置かず、パッケージで作り直せるようにする）。
// readmeImages(lib) は { ファイル名: SVG の文字列 } を返す。lib はビルドした dist と megaminx-image
// （scripts/build-readme-images.mjs）か、テストでは src（test/readme-images.test.ts）。
// readmeScrambles(lib) は、画像のもとにしたスクランブル（README にもそのまま載せる）。

// 決まった種の擬似乱数（mulberry32）。README の例をいつも同じにするため
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {{ scramble: Function }} lib
 * @returns {{ wca: string, roudai: string }}
 */
export function readmeScrambles(lib) {
  return {
    wca: lib.scramble({ style: 'wca', random: seeded(2026) }),
    roudai: lib.scramble({ style: 'roudai', random: seeded(2026) }),
  };
}

/**
 * @param {{ scramble: Function, topState: Function, svg: Function }} lib
 * @returns {Record<string, string>}
 */
export function readmeImages(lib) {
  const s = readmeScrambles(lib);
  return {
    'wca.svg': lib.svg({ state: lib.topState(s.wca) }),
    'roudai.svg': lib.svg({ state: lib.topState(s.roudai) }),
  };
}
