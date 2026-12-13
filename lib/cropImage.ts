export const getCroppedImg = async (imageSrc: string, pixelCrop: any): Promise<string | null> => {
    const image = new Image();
    image.src = imageSrc;

    // Wait for image to load
    await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        // Handle cross-origin images (like Supabase Storage / Google Drive)
        image.crossOrigin = 'anonymous';
    });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        pixelCrop.width,
        pixelCrop.height
    );

    // Return as base64 JPEG
    return canvas.toDataURL('image/jpeg', 0.9);
};