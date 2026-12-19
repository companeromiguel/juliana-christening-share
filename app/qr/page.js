'use client';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const COUPLE = process.env.NEXT_PUBLIC_COUPLE || 'Juliana Masicap';

export default function QR() {
  const [url, setUrl] = useState('');
  useEffect(() => setUrl(window.location.origin), []);
  return (
    <div style={{ textAlign: 'center', padding: 20 }}>
      <div className="card">
        <small style={{ letterSpacing: '.3em' }}>SHARE</small>
        <div className="t">The joy</div>
        {url && <QRCodeSVG value={url} size={190} />}
        <p style={{ fontSize: 11, letterSpacing: '.1em', marginTop: 14 }}>
          SCAN TO SHARE YOUR PHOTOS WITH US!
        </p>
        <p style={{ fontFamily: 'serif', fontStyle: 'italic' }}>{COUPLE}</p>
      </div>
      <button className="primary noprint" style={{ maxWidth: 320 }} onClick={() => window.print()}>
        Print card
      </button>
    </div>
  );
}
