"use client";

// Drag & Drop şəkil yükləmə — Min 1, Maks 6 şəkil • JPG/PNG/WEBP • Maks 5MB/şəkil (Bölmə 5.1)
// Önizləmə və silmə düyməsi. Ölçü optimallaşdırma: maks 1280px JPEG.
import { useRef, useState, type DragEvent } from "react";

const MAX_COUNT = 6;
const MAX_RAW_MB = 5;

async function fileToOptimizedDataUrl(file: File): Promise<string> {
  const raw = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
  // Yalnız böyük şəkilləri endir — 1280px həddinə
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      if (scale >= 1) return resolve(raw);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

export function PhotoUploader({
  photos, setPhotos, min = 0,
}: {
  photos: string[];
  setPhotos: (p: string[]) => void;
  min?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  async function addFiles(files: FileList | File[]) {
    setError("");
    const list = Array.from(files);
    const room = MAX_COUNT - photos.length;
    if (room <= 0) {
      setError(`Maksimum ${MAX_COUNT} şəkil yükləyə bilərsiniz.`);
      return;
    }
    const next: string[] = [];
    for (const f of list.slice(0, room)) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
        setError("Yalnız JPG, PNG və ya WEBP formatı qəbul edilir.");
        continue;
      }
      if (f.size > MAX_RAW_MB * 1024 * 1024) {
        setError(`«${f.name}» 5MB həddini aşır (${(f.size / 1048576).toFixed(1)}MB).`);
        continue;
      }
      next.push(await fileToOptimizedDataUrl(f));
    }
    setPhotos([...photos, ...next].slice(0, MAX_COUNT));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter") inputRef.current?.click(); }}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
          dragOver ? "border-green-600 bg-green-50" : "border-slate-300 bg-slate-50 hover:border-slate-400"
        }`}
      >
        <p className="text-sm font-semibold text-slate-700">Şəkilləri bura daşı və ya kliklə seç</p>
        <p className="mt-1 text-xs text-slate-400">JPG / PNG / WEBP • hər şəkil maksimum 5MB • cəmi maksimum 6</p>
        <p className="mt-2 text-xs font-bold text-green-700">{photos.length}/{MAX_COUNT} şəkil</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
      </div>

      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
      {min > 0 && photos.length === 0 && (
        <p className="mt-2 text-xs text-slate-400">Ən azı 1 şəkil yükləmək tövsiyə olunur (vitrin kartı üçün).</p>
      )}

      {photos.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {photos.map((p, i) => (
            <div key={i} className="group relative overflow-hidden rounded-xl border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt={`Şəkil ${i + 1}`} className="h-20 w-full object-cover" />
              <button
                type="button"
                onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                className="absolute right-1 top-1 rounded-lg bg-red-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100"
                aria-label={`Şəkil ${i + 1} sil`}
              >
                Sil
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
