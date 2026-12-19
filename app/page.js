'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';

const COUPLE = process.env.NEXT_PUBLIC_COUPLE || 'Juliana Masicap';
const DATE   = process.env.NEXT_PUBLIC_DATE   || '';

function ago(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`;
}



function Media({ item, ...p }) {
  return item.type === 'video'
    ? <video src={item.url} muted playsInline {...p} />
    : <img src={item.url} alt="" loading="lazy" {...p} />;
}

export default function Home() {
  const [posts,  setPosts]  = useState([]);
  const [count,  setCount]  = useState(0);
  const [open,   setOpen]   = useState(false);
  const [lb,     setLb]     = useState(null);
  const [toast,  setToast]  = useState('');
  const [liked,  setLiked]  = useState({});
  const [delTarget, setDelTarget] = useState(null); // post id pending deletion

  const load = useCallback(async () => {
    const r = await fetch('/api/posts', { cache: 'no-store' });
    if (r.ok) {
      const d = await r.json();
      setPosts(d.posts);
      setCount(d.photoCount);
    }
  }, []);

  useEffect(() => {
    load();
    try { setLiked(JSON.parse(localStorage.getItem('liked') || '{}')); } catch {}
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  async function like(id) {
    if (liked[id]) return;
    const next = { ...liked, [id]: 1 };
    setLiked(next);
    try { localStorage.setItem('liked', JSON.stringify(next)); } catch {}
    setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p)));
    fetch(`/api/posts/${id}/like`, { method: 'POST' });
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }

  async function downloadAll(post) {
    for (const item of post.items) {
      const res = await fetch(item.url);
      const blob = await res.blob();
      const ext = item.type === 'video' ? 'mp4' : 'jpg';
      const filename = `${post.name}-${Date.now()}.${ext}`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
      // small delay between files so browser doesn't block multiple downloads
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  return (
    <>
      <section className="hero">
        <h1>{COUPLE}</h1>
        <div className="date">CHRISTENING{DATE ? ' · ' + DATE.toUpperCase() : ''}</div>
        <div className="count">{count} photo{count !== 1 ? 's' : ''} shared</div>
        <button className="cta" onClick={() => setOpen(true)}>Share your photos</button>
      </section>

      <main className="wrap">
        {!posts.length && <div className="empty">No photos yet — be the first to share one.</div>}
        {posts.map((p) => (
          <article className="post" key={p.id}>
            <div className="post-h">
              <div className="avatar">{p.name[0].toUpperCase()}</div>
              <div>{p.name}<small>{ago(p.createdAt)}</small></div>
            </div>
            <div className="grid">
              {p.items.slice(0, 4).map((it, i) => (
                <div key={it.url} onClick={() => setLb({ post: p, i })}>
                  <Media item={it} />
                  {i === 3 && p.items.length > 4 && (
                    <div className="more">+{p.items.length - 4}</div>
                  )}
                </div>
              ))}
            </div>
            {p.message && <div className="msg">{p.message}</div>}
            <div className="post-actions">
              <button className={`like ${liked[p.id] ? 'on' : ''}`} onClick={() => like(p.id)}>
                {liked[p.id] ? '♥' : '♡'} {p.likes}
              </button>
              <button className="download-btn" onClick={() => downloadAll(p)}>
                Download
              </button>
              <button className="delete-btn" onClick={() => setDelTarget(p.id)}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </main>

      {open && (
        <UploadSheet
          onClose={() => setOpen(false)}
          onDone={(n) => {
            setOpen(false);
            showToast(`Thank you! Your ${n} photo${n > 1 ? 's are' : ' is'} in the album.`);
            load();
          }}
        />
      )}

      {delTarget && (
        <DeleteModal
          onCancel={() => setDelTarget(null)}
          onDeleted={() => {
            setPosts((ps) => ps.filter((p) => p.id !== delTarget));
            setDelTarget(null);
            showToast('Post deleted.');
          }}
          postId={delTarget}
        />
      )}

      {lb && <Lightbox lb={lb} setLb={setLb} />}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

function DeleteModal({ postId, onCancel, onDeleted }) {
  const [pass, setPass]   = useState('');
  const [busy, setBusy]   = useState(false);
  const [err,  setErr]    = useState('');

  async function confirm() {
    if (!pass) { setErr('Enter the admin password.'); return; }
    setBusy(true); setErr('');
    const r = await fetch(`/api/posts/${postId}`, {
      method: 'DELETE',
      headers: { 'x-admin-password': pass },
    });
    setBusy(false);
    if (r.ok) { onDeleted(); }
    else {
      const d = await r.json();
      setErr(d.error === 'Unauthorized' ? 'Wrong password.' : (d.error || 'Delete failed.'));
    }
  }

  return (
    <div className="modal-bg" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Delete post?</h3>
        <p>Enter the admin password to permanently remove this post and its photos.</p>
        <input
          type="password"
          placeholder="Admin password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && confirm()}
          autoFocus
        />
        {err && <div className="err">{err}</div>}
        <div className="modal-actions">
          <button className="btn-cancel" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="btn-confirm" onClick={confirm} disabled={busy}>
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Lightbox({ lb, setLb }) {
  const { post, i } = lb;
  const n  = post.items.length;
  const go = (d) => setLb({ post, i: (i + d + n) % n });
  return (
    <div className="lb" onClick={() => setLb(null)}>
      <button className="x" onClick={() => setLb(null)}>×</button>
      <div onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
        {post.items[i].type === 'video'
          ? <video src={post.items[i].url} controls autoPlay playsInline />
          : <img src={post.items[i].url} alt="" />}
        <p style={{ fontSize: 13, opacity: .7 }}>
          Shared by {post.name} · {i + 1} of {n}
        </p>
      </div>
      {n > 1 && <>
        <button className="nav" style={{ left: 10 }} onClick={(e) => { e.stopPropagation(); go(-1); }}>‹</button>
        <button className="nav" style={{ right: 10 }} onClick={(e) => { e.stopPropagation(); go(1); }}>›</button>
      </>}
    </div>
  );
}

function UploadSheet({ onClose, onDone }) {
  const [files,   setFiles]   = useState([]);
  const [name,    setName]    = useState('');
  const [message, setMessage] = useState('');
  const [busy,    setBusy]    = useState(false);
  const [done,    setDone]    = useState(0);
  const [err,     setErr]     = useState('');
  const input = useRef();

  const previews = files.map((f) => ({ f, url: URL.createObjectURL(f) }));

  async function submit() {
    setBusy(true); setErr(''); setDone(0);
    try {
      const items = [];
      for (const f of files) {
        const b = await upload(`photos/${f.name}`, f, {
          access: 'public',
          handleUploadUrl: '/api/upload',
        });
        items.push({ url: b.url, type: f.type.startsWith('video') ? 'video' : 'image' });
        setDone(items.length);
      }
      const r = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, message, items }),
      });
      if (!r.ok) throw new Error((await r.json()).error || 'Could not save post');
      onDone(items.length);
    } catch (e) {
      setErr(e.message || 'Upload failed, please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="sheet-bg" onClick={() => !busy && onClose()}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>Share your photos</h2>
        <input ref={input} type="file" accept="image/*,video/*" multiple hidden
          onChange={(e) => setFiles([...files, ...e.target.files].slice(0, 30))} />
        <div className="drop" onClick={() => input.current.click()}>
          Tap to choose photos or videos<br />
          <small>Up to 30 per post</small>
        </div>
        {previews.length > 0 && (
          <div className="thumbs">
            {previews.map((p) => p.f.type.startsWith('video')
              ? <video key={p.url} src={p.url} muted />
              : <img key={p.url} src={p.url} alt="" />)}
          </div>
        )}
        <input type="text" placeholder="Your name (optional)" value={name}
          onChange={(e) => setName(e.target.value)} />
        <textarea rows={2} placeholder="Say something about your photos (optional)"
          value={message} onChange={(e) => setMessage(e.target.value)} />
        {busy && (
          <>
            <div className="bar"><i style={{ width: `${(done / files.length) * 100}%` }} /></div>
            <small style={{ color: 'var(--muted)', display: 'block', marginTop: 6 }}>
              Uploading {done} of {files.length} — please keep this page open
            </small>
          </>
        )}
        {err && <p style={{ color: 'var(--red)', fontSize: '.88rem' }}>{err}</p>}
        <button className="primary" disabled={!files.length || busy} onClick={submit}>
          {busy ? 'Uploading…' : `Share ${files.length || ''} photo${files.length === 1 ? '' : 's'}`}
        </button>
      </div>
    </div>
  );
}
