import { put } from '@vercel/blob';
import { listAll } from '@/lib/blobs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [postBlobs, likeBlobs] = await Promise.all([listAll('posts/'), listAll('likes/')]);
  const likes = {};
  for (const b of likeBlobs) {
    const id = b.pathname.split('/')[1];
    likes[id] = (likes[id] || 0) + 1;
  }
  const latest = postBlobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1)).slice(0, 100);
  const posts = await Promise.all(
    latest.map(async (b) => {
      const p = await (await fetch(b.url)).json();
      return { ...p, likes: likes[p.id] || 0 };
    })
  );
  const photoCount = postBlobs.length ? posts.reduce((n, p) => n + p.items.length, 0) : 0;
  return Response.json({ posts, photoCount });
}

export async function POST(request) {
  const { name, message, items } = await request.json();
  if (!Array.isArray(items) || !items.length || items.length > 30)
    return Response.json({ error: 'Add 1–30 photos' }, { status: 400 });
  const clean = items
    .filter((i) => typeof i.url === 'string' && i.url.startsWith('https://'))
    .map((i) => ({ url: i.url, type: i.type === 'video' ? 'video' : 'image' }));
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const post = {
    id,
    name: String(name || '').slice(0, 60) || 'A guest',
    message: String(message || '').slice(0, 500),
    items: clean,
    createdAt: Date.now(),
  };
  await put(`posts/${id}.json`, JSON.stringify(post), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
  });
  return Response.json({ ...post, likes: 0 });
}
