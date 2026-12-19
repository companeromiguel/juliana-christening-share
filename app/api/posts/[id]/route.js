import { del } from '@vercel/blob';
import { listAll } from '@/lib/blobs';

export async function DELETE(req, { params }) {
  const { id } = await params;
  if (!/^[\w-]+$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });

  const adminPass = process.env.ADMIN_PASSWORD;
  const auth = req.headers.get('x-admin-password');
  if (!adminPass || auth !== adminPass)
    return Response.json({ error: 'Unauthorized' }, { status: 401 });

  // Find the post blob
  const postBlobs = await listAll('posts/');
  const postBlob = postBlobs.find((b) => b.pathname === `posts/${id}.json`);

  // Read post to get media URLs before deleting
  let mediaUrls = [];
  if (postBlob) {
    try {
      const post = await (await fetch(postBlob.url)).json();
      mediaUrls = (post.items || []).map((i) => i.url);
    } catch {}
    await del(postBlob.url);
  }

  // Delete likes
  const likeBlobs = await listAll(`likes/${id}/`);
  if (likeBlobs.length) await del(likeBlobs.map((b) => b.url));

  // Delete media files
  if (mediaUrls.length) await del(mediaUrls);

  return Response.json({ ok: true });
}
