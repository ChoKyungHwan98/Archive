#!/usr/bin/env node
// 보관함에서 자료를 찾아요. 새 자료를 넣기 전에 이미 있는지 확인할 때도 써요.
// 윈도우, 맥, 리눅스 어디서나 똑같이 돌아요.
//   npm run find -- excalidraw
//   npm run find -- https://github.com/excalidraw/excalidraw?utm_source=x   (주소를 넣으면 같은 주소가 있는지 정확히 봐요)
import { loadAll } from './lib/entries.mjs';
import { urlKey } from './lib/schema.mjs';

const query = process.argv.slice(2).join(' ').trim();
if (!query) {
  console.error('찾을 말을 같이 적어 주세요. 예) npm run find -- 애니메이션');
  process.exit(1);
}

const { entries, categories } = await loadAll();
const catName = new Map(categories.map((c) => [c.id, c.name]));

if (/^https?:\/\//i.test(query)) {
  const hit = entries.find((e) => urlKey(e.url) === urlKey(query));
  if (hit) {
    console.log(`이미 있어요: entries/${hit.id}.md (${hit.title})`);
    process.exit(0);
  }
  console.log('같은 주소의 자료는 없어요.');
  process.exit(2);
}

const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
const scored = entries
  .map((e) => {
    const fields = [
      [e.title, 5], [e.tags.join(' '), 4], [e.summary, 3], [e.difference, 2], [e.url, 2], [e.detail, 1], [e.why, 1], [catName.get(e.category), 1],
    ];
    let score = 0;
    for (const t of terms) for (const [text, w] of fields) if (String(text).toLowerCase().includes(t)) score += w;
    return { e, score };
  })
  .filter((x) => x.score > 0)
  .sort((a, b) => b.score - a.score)
  .slice(0, 10);

if (!scored.length) {
  console.log('맞는 자료가 없어요.');
  process.exit(2);
}
for (const { e } of scored) {
  console.log(`- entries/${e.id}.md  [${catName.get(e.category)}]  ${e.title}: ${e.summary}`);
}
