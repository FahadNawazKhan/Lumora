"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processAndStoreImage = processAndStoreImage;
exports.deleteStoredImage = deleteStoredImage;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const cloudinary_1 = require("cloudinary");
const sharp_1 = __importDefault(require("sharp"));
const uuid_1 = require("uuid");
// Configure directories for local file uploads fallback
const PUBLIC_DIR = path_1.default.join(__dirname, '../../public');
const UPLOADS_DIR = path_1.default.join(PUBLIC_DIR, 'uploads');
const THUMBS_DIR = path_1.default.join(UPLOADS_DIR, 'thumbs');
// Ensure local directories exist
function ensureDirExists() {
    if (!fs_1.default.existsSync(PUBLIC_DIR))
        fs_1.default.mkdirSync(PUBLIC_DIR, { recursive: true });
    if (!fs_1.default.existsSync(UPLOADS_DIR))
        fs_1.default.mkdirSync(UPLOADS_DIR, { recursive: true });
    if (!fs_1.default.existsSync(THUMBS_DIR))
        fs_1.default.mkdirSync(THUMBS_DIR, { recursive: true });
}
// Check if Cloudinary is configured via environment variable
const isCloudinaryConfigured = !!process.env.CLOUDINARY_URL;
if (isCloudinaryConfigured) {
    // Cloudinary automatically parses the CLOUDINARY_URL env variable upon loading
    console.log('Storage: Cloudinary configuration detected. Images will upload to the cloud.');
}
else {
    console.warn('Storage: No CLOUDINARY_URL detected. Falling back to local file storage.');
    ensureDirExists();
}
/**
 * Upload an image buffer to Cloudinary using upload_stream.
 */
function uploadToCloudinary(buffer, publicId, folder) {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary_1.v2.uploader.upload_stream({
            public_id: publicId,
            folder: folder,
            format: 'webp',
            resource_type: 'image'
        }, (error, result) => {
            if (error) {
                reject(error);
            }
            else if (result) {
                resolve(result.secure_url);
            }
            else {
                reject(new Error('Unknown Cloudinary upload result.'));
            }
        });
        uploadStream.end(buffer);
    });
}
/**
 * Process raw image buffer and save or upload it.
 * 1. Sanitizes, validates, and processes image with Sharp (resizing & converting to WebP).
 * 2. Creates a thumbnail.
 * 3. Uploads to Cloudinary (if configured) or writes to backend/public/uploads (fallback).
 */
async function processAndStoreImage(fileBuffer, originalFilename) {
    // Validate magic bytes/format using Sharp metadata
    const metadata = await (0, sharp_1.default)(fileBuffer).metadata();
    if (!metadata.format) {
        throw new Error('Unsupported or corrupted image file format.');
    }
    // Generate safe unique filename
    const fileUuid = (0, uuid_1.v4)();
    const filename = `${fileUuid}.webp`;
    const thumbFilename = `thumb-${fileUuid}.webp`;
    // 1. Process Main Image: Resize to max 2000px, convert to WebP with 80% quality
    const mainImageBuffer = await (0, sharp_1.default)(fileBuffer)
        .resize({ width: 2000, height: 2000, fit: sharp_1.default.fit.inside, withoutEnlargement: true })
        .toFormat('webp', { quality: 80 })
        .toBuffer();
    // 2. Process Thumbnail: Resize to max 400px, convert to WebP with 70% quality
    const thumbImageBuffer = await (0, sharp_1.default)(fileBuffer)
        .resize({ width: 400, height: 400, fit: sharp_1.default.fit.inside, withoutEnlargement: true })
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
    }
    else {
        // Fallback: Save files locally on disk
        ensureDirExists();
        const mainPath = path_1.default.join(UPLOADS_DIR, filename);
        const thumbPath = path_1.default.join(THUMBS_DIR, thumbFilename);
        // Prevent directory traversal: confirm path resolves inside target directory
        const resolvedMainPath = path_1.default.resolve(mainPath);
        const resolvedThumbPath = path_1.default.resolve(thumbPath);
        if (!resolvedMainPath.startsWith(UPLOADS_DIR + path_1.default.sep) || !resolvedThumbPath.startsWith(THUMBS_DIR + path_1.default.sep)) {
            throw new Error('Security Error: Path traversal attempt blocked.');
        }
        fs_1.default.writeFileSync(mainPath, mainImageBuffer);
        fs_1.default.writeFileSync(thumbPath, thumbImageBuffer);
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
async function deleteStoredImage(url, thumbnailUrl) {
    if (isCloudinaryConfigured) {
        // In production we would delete via Cloudinary API.
        // For this prototype, we skip cloud deletion to avoid blockages, but log it.
        console.log(`Mock Cloudinary deletion for: ${url}`);
    }
    else {
        // Extract local file names
        try {
            const getFilename = (fileUrl) => {
                const parts = fileUrl.split('/uploads/');
                return parts.length > 1 ? parts[1] : '';
            };
            const filename = getFilename(url);
            const thumbFilename = getFilename(thumbnailUrl);
            if (filename && !filename.includes('..')) {
                const filePath = path_1.default.join(UPLOADS_DIR, filename);
                if (fs_1.default.existsSync(filePath) && path_1.default.resolve(filePath).startsWith(UPLOADS_DIR + path_1.default.sep)) {
                    fs_1.default.unlinkSync(filePath);
                }
            }
            if (thumbFilename && !thumbFilename.includes('..')) {
                const thumbFilePath = path_1.default.join(UPLOADS_DIR, thumbFilename); // thumbFilename already includes 'thumbs/' path segment
                if (fs_1.default.existsSync(thumbFilePath) && path_1.default.resolve(thumbFilePath).startsWith(UPLOADS_DIR + path_1.default.sep)) {
                    fs_1.default.unlinkSync(thumbFilePath);
                }
            }
        }
        catch (err) {
            console.error('Error deleting local file:', err);
        }
    }
}
