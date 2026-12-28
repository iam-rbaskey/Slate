const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 0.8;

/**
 * Resizes large raster images and compresses them to WebP in the browser
 * before uploading to Supabase Storage (keeps animated GIFs intact).
 */
export async function compressImageForUpload(file: File): Promise<File> {
  if (typeof window === 'undefined') return file;
  if (file.type === 'image/gif' || !file.type.startsWith('image/')) return file;

  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { naturalWidth: width, naturalHeight: height } = img;
      if (width <= 0 || height <= 0) {
        resolve(file);
        return;
      }

      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const scale = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        WEBP_QUALITY,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadImageToStorage(file: File): Promise<string> {
  const optimized = await compressImageForUpload(file);

  const formData = new FormData();
  formData.append('file', optimized);

  const response = await fetch('/api/uploads', {
    method: 'POST',
    body: formData,
  });

  const data = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !data.url) {
    throw new Error(data.error || 'Failed to upload image.');
  }

  return data.url;
}
