// node demo.mjs — checks the algorithms on known graphs and lays out the documentation workflow.
// SPDX-License-Identifier: GPL-2.0-or-later
import { writeFileSync } from 'node:fs';
import {
  crossingNumber, layoutGraph, renderSvg, measure, rectsFrom, roundedPath,
} from './untangle.mjs';

// ---- known crossing numbers --------------------------------------------------
const complete = (k) => {
  const nodes = Array.from({ length: k }, (_, i) => ({ id: `v${i}` }));
  const edges = [];
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) edges.push({ source: `v${i}`, target: `v${j}` });
  return { nodes, edges };
};
const bipartite = (a, b) => {
  const nodes = [...Array.from({ length: a }, (_, i) => ({ id: `a${i}` })), ...Array.from({ length: b }, (_, i) => ({ id: `b${i}` }))];
  const edges = [];
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) edges.push({ source: `a${i}`, target: `b${j}` });
  return { nodes, edges };
};
const petersen = (() => {
  const nodes = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}` }));
  const edges = [];
  for (let i = 0; i < 5; i++) {
    edges.push({ source: `p${i}`, target: `p${(i + 1) % 5}` });
    edges.push({ source: `p${i}`, target: `p${i + 5}` });
    edges.push({ source: `p${i + 5}`, target: `p${((i + 2) % 5) + 5}` });
  }
  return { nodes, edges };
})();
const cube = (() => {
  const nodes = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}` }));
  const edges = [];
  for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if ((i ^ bit) > i) edges.push({ source: `c${i}`, target: `c${i ^ bit}` });
  return { nodes, edges };
})();

const known = [
  ['K4', complete(4), 0], ['K5', complete(5), 1], ['K6', complete(6), 3],
  ['K3,3', bipartite(3, 3), 1], ['K3,4', bipartite(3, 4), 2], ['cube Q3', cube, 0], ['Petersen', petersen, 2],
];
console.log('Crossing numbers of known graphs');
for (const [name, g, expected] of known) {
  const t = Date.now();
  const r = crossingNumber(g, { maxCrossings: 3 });
  const ok = r.crossingNumber === expected ? 'ok' : `EXPECTED ${expected}`;
  console.log(`  ${name.padEnd(9)} cr = ${r.crossingNumber} (Euler bound ${r.lowerBound}, ${r.tried ?? 0} planarity tests, ${Date.now() - t} ms) ${ok}`);
}

// ---- the documentation workflow -------------------------------------------------
const stage = (id, label, width, height = 68) => ({ id, label, width, height });
const workflow = {
  nodes: [
    stage('draft', 'Draft', 118),
    stage('review', 'Under Review', 174),
    stage('ready', 'Ready to be Scheduled', 250),
    stage('placed', 'Placed in Documentation', 250, 92),
    stage('revdraft', 'Revision Draft', 250, 92),
    stage('revreview', 'Revision Review', 250, 92),
    stage('rejected', 'Rejected', 130),
  ],
  edges: [
    { id: 8, source: 'draft', target: 'review', title: 'Submit article for review' },
    { id: 9, source: 'review', target: 'draft', title: 'Back to Draft' },
    { id: 10, source: 'review', target: 'ready', title: 'OK, schedule this article in the documentation' },
    { id: 11, source: 'ready', target: 'placed', title: 'Placed in documentation' },
    { id: 12, source: 'review', target: 'rejected', title: 'Reject' },
    { id: 13, source: 'placed', target: 'revdraft', title: 'Revise' },
    { id: 14, source: 'revdraft', target: 'revreview', title: 'Submit the revision for review' },
    { id: 15, source: 'revreview', target: 'rejected', title: 'Reject revision' },
    { id: 16, source: 'revreview', target: 'revdraft', title: 'Revision back to draft' },
    { id: 17, source: 'revreview', target: 'placed', title: 'Approve revision' },
  ],
};
// the same workflow in Arabic, for the right-to-left example
const arabicStages = {
  draft: 'مسودة',
  review: 'قيد المراجعة',
  ready: 'جاهز للجدولة',
  placed: 'منشور في التوثيق',
  revdraft: 'مسودة التنقيح',
  revreview: 'مراجعة التنقيح',
  rejected: 'مرفوض',
};
const arabicTransitions = {
  8: 'إرسال المقال للمراجعة',
  9: 'إعادة إلى المسودة',
  10: 'موافق، جدولة هذا المقال في التوثيق',
  11: 'نُشر في التوثيق',
  12: 'رفض',
  13: 'تنقيح',
  14: 'إرسال التنقيح للمراجعة',
  15: 'رفض التنقيح',
  16: 'إعادة التنقيح إلى المسودة',
  17: 'اعتماد التنقيح',
};
const workflowArabic = {
  nodes: workflow.nodes.map((n) => ({ ...n, label: arabicStages[n.id] })),
  edges: workflow.edges.map((e) => ({ ...e, title: arabicTransitions[e.id] })),
};
const labelSize = (e) => ({ w: Math.min(String(e.title || '').length * 7 + 60, 310), h: 30 });

// the drawing as the editor shows it now (positions read off the screenshot,
// every line from the bottom of a box to the top of the next, as in Vue Flow's smoothstep)
const now = {
  draft: { x: 571, y: 162 }, review: { x: 805, y: 188 }, ready: { x: 1066, y: 292 }, rejected: { x: 258, y: 422 },
  revdraft: { x: 909, y: 422 }, placed: { x: 1301, y: 422 }, revreview: { x: 544, y: 551 },
};
const nowRects = rectsFrom(workflow, now);
const naive = workflow.edges.map((e) => {
  const s = nowRects.get(e.source);
  const t = nowRects.get(e.target);
  const S = [s.x + s.w / 2, s.y + s.h];
  const T = [t.x + t.w / 2, t.y];
  const points = T[1] - S[1] > 20
    ? [S, [S[0], (S[1] + T[1]) / 2], [T[0], (S[1] + T[1]) / 2], T]
    : [S, [S[0], S[1] + 10], [(S[0] + T[0]) / 2, S[1] + 10], [(S[0] + T[0]) / 2, T[1] - 10], [T[0], T[1] - 10], T];
  const mid = points[Math.floor(points.length / 2)];
  const { w, h } = labelSize(e);
  return { id: e.id, source: e.source, target: e.target, title: e.title, points, label: { x: mid[0], y: mid[1], w, h } };
});
const nowMetrics = measure(naive, nowRects);

const variants = [
  ['untangled', 'One column', {}],
  ['rows-2', 'At most 2 stages a row', { maxPerRow: 2 }],
  ['rows-3', 'At most 3 stages a row', { maxPerRow: 3 }],
  ['rows-4', 'At most 4 stages a row', { maxPerRow: 4 }],
  ['rows-3-rtl', 'ثلاث مراحل على الأكثر في كل صف، من اليمين إلى اليسار', { maxPerRow: 3 }, true],
];
console.log('\nDocumentation Contributions Workflow (7 stages, 10 transitions)');
console.log('  editor now      :', JSON.stringify(nowMetrics));
writeFileSync(new URL('./workflow-now.svg', import.meta.url), renderSvg(workflow, now, naive, { title: 'Now: every line leaves at the bottom and arrives at the top' }));
for (const [file, title, extra, rtl] of variants) {
  const t0 = Date.now();
  // the right-to-left example keeps the sizes of the English one, so it shows the
  // mirror image; only the text is Arabic
  const graph = workflow;
  const result = layoutGraph(graph, {
    layered: { roots: ['draft'], rankSep: 160, nodeSep: 100, ...extra },
    route: { labelSize },
    improve: { iterations: 3000, grid: 20 },
    rtl,
  });
  const ms = Date.now() - t0;
  if (file === 'untangled') {
    console.log('  crossing number:', result.crossingNumber.crossingNumber, `(exact: ${result.crossingNumber.exact})`);
    console.log('  layers:', JSON.stringify(result.layered.layers), 'reversed:', result.layered.reversed.join(', '));
    console.log('  layer crossings (exact order):', result.layered.layerCrossings, result.layered.exact ? '(exact DP)' : '(barycenter)');
  }
  const rects = rectsFrom(graph, result.positions);
  const xs = [...rects.values()];
  const w = Math.max(...xs.map((r) => r.x + r.w)) - Math.min(...xs.map((r) => r.x));
  const h = Math.max(...xs.map((r) => r.y + r.h)) - Math.min(...xs.map((r) => r.y));
  console.log(`  ${title.padEnd(23)}: start ${JSON.stringify(result.layered.metrics)}`);
  console.log(`  ${''.padEnd(23)}  final ${JSON.stringify(result.metrics)} ${w}x${h} px, ${ms} ms`);
  writeFileSync(new URL(`./workflow-${file}.svg`, import.meta.url), renderSvg(rtl ? workflowArabic : graph, result.positions, rtl ? result.routes.map((r) => ({ ...r, title: arabicTransitions[r.id] })) : result.routes, { title, rtl }));
}
void roundedPath;
