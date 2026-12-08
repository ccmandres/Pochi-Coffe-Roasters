'use client';

import { useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const inputClass =
  'mt-1 block w-full rounded-xl border border-pochi-border bg-white px-3 py-2 text-sm text-pochi-dark focus:outline-none focus:ring-2 focus:ring-pochi-orange';

// Sube la imagen al bucket público de Storage y deja la URL en el input `name`.
export default function ImageField({ name = 'image_url', defaultValue = '', onUploadingChange }) {
  const [imageUrl, setImageUrl] = useState(defaultValue ?? '');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  function setBusy(value) {
    setUploading(value);
    onUploadingChange?.(value);
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setBusy(true);
    const supabase = createClient();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('product-images').upload(path, file, {
      cacheControl: '31536000',
      contentType: file.type,
    });
    if (error) {
      setUploadError(`No se pudo subir la imagen: ${error.message}`);
    } else {
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setImageUrl(data.publicUrl);
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col sm:flex-row gap-4 items-start">
      <div className="w-32 h-32 rounded-xl bg-pochi-cream border border-pochi-border overflow-hidden shrink-0">
        {imageUrl && <img src={imageUrl} alt="" className="w-full h-full object-cover" />}
      </div>
      <div className="flex-1 w-full space-y-2">
        <label className="inline-flex items-center gap-2 cursor-pointer bg-pochi-blue hover:bg-pochi-dark text-white font-semibold px-4 py-2 rounded-xl text-sm">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          Subir imagen
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleUpload} className="sr-only" />
        </label>
        <input
          name={name}
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="o pega una URL de imagen"
          className={inputClass}
        />
        {uploadError && <p className="text-sm text-red-700">{uploadError}</p>}
      </div>
    </div>
  );
}
