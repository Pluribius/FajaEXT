const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB

export interface ValidatedImageResult {
  valid: boolean;
  dataUrl?: string;
  extension?: string;
  sizeBytes?: number;
  error?: string;
}

/**
 * Validates that a File is a genuine, decodable image (MIME + browser Image decode)
 * and compresses/downscales it so the resulting payload is strictly under 20 MB.
 */
export async function validateAndCompressIdImage(
  file: File
): Promise<ValidatedImageResult> {
  if (!file.type || !file.type.startsWith('image/')) {
    return {
      valid: false,
      error: 'El archivo seleccionado no es una imagen válida (PNG, JPG, JPEG, WEBP).',
    };
  }

  const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const extension = rawExt === 'png' || rawExt === 'webp' ? rawExt : 'jpg';

  return new Promise<ValidatedImageResult>((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => {
      resolve({ valid: false, error: 'No se pudo leer el archivo seleccionado.' });
    };
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onerror = () => {
        resolve({
          valid: false,
          error: 'El archivo está corrupto o no es una imagen decodificable.',
        });
      };
      img.onload = () => {
        const maxDim = 1800;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ valid: true, dataUrl: src, extension, sizeBytes: file.size });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.85;
        let outUrl = canvas.toDataURL('image/jpeg', quality);
        let approxBytes = Math.round((outUrl.length * 3) / 4);

        while (approxBytes >= MAX_IMAGE_BYTES && quality > 0.3) {
          quality -= 0.15;
          outUrl = canvas.toDataURL('image/jpeg', quality);
          approxBytes = Math.round((outUrl.length * 3) / 4);
        }

        if (approxBytes >= MAX_IMAGE_BYTES) {
          resolve({
            valid: false,
            error: 'La imagen excede el límite máximo de 20 MB incluso tras compresión.',
          });
          return;
        }

        resolve({
          valid: true,
          dataUrl: outUrl,
          extension: 'jpg',
          sizeBytes: approxBytes,
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
