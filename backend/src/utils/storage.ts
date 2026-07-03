import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

// Configure directories for local file uploads fallback
const PUBLIC_DIR = path.join(__dirname, '../../public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const THUMBS_DIR = path.join(UPLOADS_DIR, 'thumbs');

// Ensure local directories exist
function ensureDirExists() {
  if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(THUMBS_DIR)) fs.mkdirSync(THUMBS_DIR, { recursive: true });
}

// Check if Cloudinary is configured via environment variable
const isCloudinaryConfigured = !!process.env.CLOUDINARY_URL;

if (isCloudinaryConfigured) {
  // Cloudinary automatically parses the CLOUDINARY_URL env variable upon loading
  console.log('Storage: Cloudinary configuration detected. Images will upload to the cloud.');
} else {
  console.warn('Storage: No CLOUDINARY_URL detected. Falling back to local file storage.');
  ensureDirExists();
}

interface UploadedMedia {
  url: string;
  thumbnail: string;
  size: number;
}

/**
 * Upload an image buffer to Cloudinary using upload_stream.
 */
function uploadToCloudinary(buffer: Buffer, publicId: string, folder: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        folder: folder,
        format: 'webp',
        resource_type: 'image'
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else if (result) {
          resolve(result.secure_url);
        } else {
          reject(new Error('Unknown Cloudinary upload result.'));
        }
      }
    );
    uploadStream.end(buffer);
  });
}

/**
 * Process raw image buffer and save or upload it.
 * 1. Sanitizes, validates, and processes image with Sharp (resizing & converting to WebP).
 * 2. Creates a thumbnail.
 * 3. Uploads to Cloudinary (if configured) or writes to backend/public/uploads (fallback).
 */
export async function processAndStoreImage(
  fileBuffer: Buffer,
  originalFilename: string
): Promise<UploadedMedia> {
  // Validate magic bytes/format using Sharp metadata
  const metadata = await sharp(fileBuffer).metadata();
  if (!metadata.format) {
    throw new Error('Unsupported or corrupted image file format.');
  }

  // Generate safe unique filename
  const fileUuid = uuidv4();
  const filename = `${fileUuid}.webp`;
  const thumbFilename = `thumb-${fileUuid}.webp`;

  // 1. Process Main Image: Resize to max 2000px, convert to WebP with 80% quality
  const mainImageBuffer = await sharp(fileBuffer)
    .resize({ width: 2000, height: 2000, fit: sharp.fit.inside, withoutEnlargement: true })
    .toFormat('webp', { quality: 80 })
    .toBuffer();

  // 2. Process Thumbnail: Resize to max 400px, convert to WebP with 70% quality
  const thumbImageBuffer = await sharp(fileBuffer)
    .resize({ width: 400, height: 400, fit: sharp.fit.inside, withoutEnlargement: true })
    .toFormat('webp', { quality: 70 })
    .toBuffer();

  if (isCloudinaryConfigured) {
    // Upload both to Cloudinary
    console.log(`Uploading optimized image ${fileUuid} to Cloudinary...`);
    const mainUrl = await uploadToCloudinary(mainImageBuffer, fileUuid, 'lumora/photos');
    const thumbUrl = await uploadToCloudinary(thumbImageBuffer, `thumb-${fileUuid}`, 'lumora/thumbnails');

    return {
      url: mainUrl,
      thumbnail: thumbUrl,
      size: mainImageBuffer.length
    };
  } else {
    // Fallback: Save files locally on disk
    ensureDirExists();

    const mainPath = path.join(UPLOADS_DIR, filename);
    const thumbPath = path.join(THUMBS_DIR, thumbFilename);

    // Prevent directory traversal: confirm path resolves inside target directory
    const resolvedMainPath = path.resolve(mainPath);
    const resolvedThumbPath = path.resolve(thumbPath);
    if (!resolvedMainPath.startsWith(UPLOADS_DIR + path.sep) || !resolvedThumbPath.startsWith(THUMBS_DIR + path.sep)) {
      throw new Error('Security Error: Path traversal attempt blocked.');
    }

    fs.writeFileSync(mainPath, mainImageBuffer);
    fs.writeFileSync(thumbPath, thumbImageBuffer);

    // Return local URLs relative to the host
    const serverUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    return {
      url: `${serverUrl}/uploads/${filename}`,
      thumbnail: `${serverUrl}/uploads/thumbs/${thumbFilename}`,
      size: mainImageBuffer.length
    };
  }
}

/**
 * Remove local files if stored locally.
 */
export async function deleteStoredImage(url: string, thumbnailUrl: string): Promise<void> {
  if (isCloudinaryConfigured) {
    // In production we would delete via Cloudinary API.
    // For this prototype, we skip cloud deletion to avoid blockages, but log it.
    console.log(`Mock Cloudinary deletion for: ${url}`);
  } else {
    // Extract local file names
    try {
      const getFilename = (fileUrl: string) => {
        const parts = fileUrl.split('/uploads/');
        return parts.length > 1 ? parts[1] : '';
      };

      const filename = getFilename(url);
      const thumbFilename = getFilename(thumbnailUrl);

      if (filename && !filename.includes('..')) {
        const filePath = path.join(UPLOADS_DIR, filename);
        if (fs.existsSync(filePath) && path.resolve(filePath).startsWith(UPLOADS_DIR + path.sep)) {
          fs.unlinkSync(filePath);
        }
      }

      if (thumbFilename && !thumbFilename.includes('..')) {
        const thumbFilePath = path.join(UPLOADS_DIR, thumbFilename); // thumbFilename already includes 'thumbs/' path segment
        if (fs.existsSync(thumbFilePath) && path.resolve(thumbFilePath).startsWith(UPLOADS_DIR + path.sep)) {
          fs.unlinkSync(thumbFilePath);
        }
      }
    } catch (err) {
      console.error('Error deleting local file:', err);
    }
  }
}
