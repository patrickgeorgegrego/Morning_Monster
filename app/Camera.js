'use client';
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
  return (
    <label
      className="cta-primary"
      onClick={() => {
        unlockSound();
        uiSound();
      }}
    >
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
      <input
        type="file"
        accept="image/*"
        capture="environment"
        onChange={async (e) => {
          const file = e.target.files[0];
          e.target.value = '';
          if (file) onPhoto(await shrink(file));
        }}
      />
    </label>
  );
}
