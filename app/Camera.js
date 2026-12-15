'use client';
import { useRef, useState } from 'react';
import { unlockSound, uiSound } from '../lib/sound';

// Shrinks the photo so uploads stay small and fast.
async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export default function Camera({ label, onPhoto }) {
  const [streaming, setStreaming] = useState(false);
  const [camError, setCamError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStreaming(false);
  };

  const openCamera = async () => {
    unlockSound();
    uiSound();
    setCamError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setStreaming(true);
      requestAnimationFrame(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      });
    } catch {
      setCamError('Could not access camera. Check browser permissions.');
    }
  };

  const snapPhoto = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const w = vid.videoWidth || 640;
    const h = vid.videoHeight || 480;
    const scale = Math.min(1, 1024 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    canvas.getContext('2d').drawImage(vid, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    stopCamera();
    onPhoto(dataUrl);
  };

  return (
    <div style={{ display: 'grid', gap: '8px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="cta-primary" onClick={openCamera}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="13" r="3.6" stroke="currentColor" strokeWidth="2.1" />
          </svg>
          <span>{label}</span>
        </button>

        <label
          style={{
            cursor: 'pointer',
            fontSize: '0.85rem',
            textDecoration: 'underline',
            opacity: 0.85,
          }}
          onClick={() => {
            unlockSound();
            uiSound();
          }}
        >
          <span>Or upload file</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const file = e.target.files[0];
              e.target.value = '';
              if (file) onPhoto(await shrink(file));
            }}
          />
        </label>
      </div>

      {camError && <p style={{ color: '#ff6b6b', fontSize: '0.85rem', margin: 0 }}>{camError}</p>}

      {streaming && (
        <div style={{ display: 'grid', gap: '8px' }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            style={{ width: '100%', maxWidth: '360px', borderRadius: '12px' }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="cta-primary" onClick={snapPhoto}>
              Take photo
            </button>
            <button type="button" onClick={stopCamera}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
