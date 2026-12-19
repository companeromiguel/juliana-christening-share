import { put } from '@vercel/blob';

export async function POST(_req, { params }) {
  const { id } = await params;
  if (!/^[\w-]+$/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  await put(`likes/${id}/like`, '1', { access: 'public', addRandomSuffix: true });
  return Response.json({ ok: true });
}
