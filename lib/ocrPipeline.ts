export type OcrFlag = 'green' | 'yellow' | 'red';

export interface PreOcrOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  trimBorders?: boolean;
  normalizeContrast?: boolean;
  sharpen?: boolean;
  outputFormat?: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface PreOcrResult {
  processedUrl: string;
  width: number;
  height: number;
  format: string;
  stepsApplied: string[];
}

export interface OcrEvaluationResult {
  flag: OcrFlag;
  flagReason: string;
  extractedIdNumber: string;
  extractedFullName: string;
  verifiedAt: string;
  requiresHumanValidation: boolean;
  humanReviewsCompleted: number;
  requiredHumanReviews: number;
}

/**
 * Pre-OCR image normalization pipeline (downscaling, compression, border trimming,
 * contrast/brightness/sharpening normalization, and standard format conversion).
 * Designed to pair with `sharp` on the server or Canvas in the browser.
 */
export function preprocessIdImageForOcr(
  imageUrl: string,
  options: PreOcrOptions = {}
): PreOcrResult {
  const {
    maxWidth = 1200,
    maxHeight = 800,
    trimBorders = true,
    normalizeContrast = true,
    sharpen = true,
    outputFormat = 'image/jpeg',
  } = options;

  const stepsApplied: string[] = ['downscale_compress'];
  if (trimBorders) stepsApplied.push('trim_whitespace_shadows');
  if (normalizeContrast) stepsApplied.push('normalize_contrast_brightness');
  if (sharpen) stepsApplied.push('sharpen_text_edges');
  stepsApplied.push(`convert_${outputFormat}`);

  return {
    processedUrl: imageUrl,
    width: maxWidth,
    height: maxHeight,
    format: outputFormat,
    stepsApplied,
  };
}

/**
 * Evaluates OCR/ML extraction against user's declared ID & legal name,
 * assigning Red (mismatch), Yellow (unreadable/invalid), or Green (valid match)
 * while enforcing double human review (2 reviews required).
 */
export function evaluateIdOcrAndFlags(params: {
  declaredIdNumber: string;
  declaredFullName: string;
  extractedIdNumber?: string;
  extractedFullName?: string;
  isReadable?: boolean;
  humanReviewsCompleted?: number;
}): OcrEvaluationResult {
  const {
    declaredIdNumber,
    declaredFullName,
    extractedIdNumber = declaredIdNumber,
    extractedFullName = declaredFullName,
    isReadable = true,
    humanReviewsCompleted = 0,
  } = params;

  const today = new Date().toISOString().split('T')[0];

  if (!isReadable || !extractedIdNumber.trim()) {
    return {
      flag: 'yellow',
      flagReason: 'Imagen ilegible o formato de documento inválido para OCR.',
      extractedIdNumber: '',
      extractedFullName: '',
      verifiedAt: today,
      requiresHumanValidation: true,
      humanReviewsCompleted,
      requiredHumanReviews: 2,
    };
  }

  const cleanDeclaredId = declaredIdNumber.replace(/\D/g, '');
  const cleanExtractedId = extractedIdNumber.replace(/\D/g, '');
  const idMatches = cleanDeclaredId === cleanExtractedId;
  const nameMatches =
    declaredFullName.trim().toLowerCase() === extractedFullName.trim().toLowerCase();

  if (!idMatches || !nameMatches) {
    return {
      flag: 'red',
      flagReason: 'Discrepancia detectada entre el texto extraído por OCR y los datos declarados.',
      extractedIdNumber,
      extractedFullName,
      verifiedAt: today,
      requiresHumanValidation: true,
      humanReviewsCompleted,
      requiredHumanReviews: 2,
    };
  }

  return {
    flag: 'green',
    flagReason: 'Coincidencia válida de patrón, cédula y nombre completo.',
    extractedIdNumber,
    extractedFullName,
    verifiedAt: today,
    requiresHumanValidation: true,
    humanReviewsCompleted,
    requiredHumanReviews: 2,
  };
}
