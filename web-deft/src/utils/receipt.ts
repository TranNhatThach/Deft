import { MAX_RECEIPT_DATA_URL_LENGTH } from '@shared/types';

/**
 * Compresses an uploaded receipt image on the client via Canvas so the resulting
 * base64 data URL stays safely under MAX_RECEIPT_DATA_URL_LENGTH (350,000 chars)
 * without requiring external S3/R2 storage keys.
 */
export async function compressReceiptImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Kích thước ảnh gốc tối đa 10 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
    el.src = dataUrl;
  });

  const maxSides = [960, 720, 560];
  const qualities = [0.76, 0.62, 0.48];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ nén ảnh Canvas.');

  for (const maxSide of maxSides) {
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of qualities) {
      const compressed = canvas.toDataURL('image/jpeg', quality);
      if (compressed.length <= MAX_RECEIPT_DATA_URL_LENGTH) {
        return compressed;
      }
    }
  }

  throw new Error('Ảnh quá chi tiết để nén dưới giới hạn 350 KB. Vui lòng chọn ảnh nhỏ hơn.');
}
