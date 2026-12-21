import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

type Args = { action: string; helperDir: string; query?: string; postId?: string; limit?: number };
const a: Args = JSON.parse(process.argv[2] || '{}');
const hd = a.helperDir;
const mod = await import(pathToFileURL(join(hd, 'src/client/factory.ts')).href);
const ctxMod = await import(pathToFileURL(join(hd, 'src/services/context.ts')).href);
const client = mod.makeClient() as any;
const limit = Math.max(1, Math.min(20, Number(a.limit || 10)));
const url = (id: any) => `https://www.xiaoheihe.cn/app/bbs/link/${id}`;
const clean = (s: any, n: number) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const pick = (l: any) => ({
  post_id: String(l.linkid ?? l.link_id ?? ''),
  title: clean(l.title, 200),
  author: l.user?.username ?? l.user?.username ?? '',
  description: clean(l.description ?? l.text ?? '', 260),
  comments: l.comment_num ?? null,
  up: l.up ?? null,
  tags: l.hashtags ?? [],
  url: url(l.linkid ?? l.link_id ?? ''),
});

if (a.action === 'feed') {
  const r = await client.listFeeds({ limit });
  console.log(JSON.stringify({ action: 'feed', status: r.status, count: r.result?.links?.length ?? 0, items: (r.result?.links ?? []).map(pick) }));
} else if (a.action === 'search') {
  const q = String(a.query || '').trim();
  if (!q) { console.log(JSON.stringify({ action: 'search', error: 'query required' })); process.exit(0); }
  let r = await client.searchGeneral({ keyword: q, limit });
  let all = (r.result?.items ?? []);
  let links = all.filter((it: any) => it.type === 'link').map((it: any) => pick(it.info ?? {}));
  let usedLimit = limit;
  // Xiaoheihe sometimes returns only a spacer for a small limit; retry once with a wider page.
  if (links.length === 0 && all.length > 0 && limit < 20) {
    usedLimit = 20;
    r = await client.searchGeneral({ keyword: q, limit: 20 });
    all = (r.result?.items ?? []);
    links = all.filter((it: any) => it.type === 'link').map((it: any) => pick(it.info ?? {}));
  }
  console.log(JSON.stringify({ action: 'search', query: q, status: r.status, limit_used: usedLimit, raw_items: all.length, links }));
} else if (a.action === 'post') {
  const id = String(a.postId || '').trim();
  if (!id) { console.log(JSON.stringify({ action: 'post', error: 'post_id required' })); process.exit(0); }
  const c = await ctxMod.buildPostContext(client, { postId: id, pages: 1, limit: 6 });
  if (!c) { console.log(JSON.stringify({ action: 'post', post_id: id, error: 'post not found' })); process.exit(0); }
  console.log(JSON.stringify({
    action: 'post', post_id: id, title: c.post.title, author: c.post.author, url: c.post.url,
    text_length: c.post.text.length, text: c.post.text.slice(0, 9000),
    comments: c.comments.slice(0, 6).map((cm: any) => ({ author: cm.author?.name ?? '', likes: cm.likes ?? cm.up ?? 0, text: String(cm.text ?? '').replace(/\s+/g, ' ').slice(0, 300) })),
    comments_considered: c.meta.considered, comments_selected: c.meta.selected,
  }));
} else {
  console.log(JSON.stringify({ error: 'action must be feed|search|post' }));
}
