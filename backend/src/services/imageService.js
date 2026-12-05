import { getCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

function uploadSingleBuffer(buffer) {
  const cloudinary = getCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: env.cloudinary.folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Upload returned empty result'));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width ?? 0,
          height: result.height ?? 0,
        });
      },
    );

    stream.end(buffer);
  });
}

export async function deleteImages(publicIds = []) {
  const ids = publicIds.filter(Boolean);
  if (ids.length === 0 || !isCloudinaryConfigured()) {
    return;
  }

  const cloudinary = getCloudinary();
  const results = await Promise.allSettled(
    ids.map((id) => cloudinary.uploader.destroy(id, { resource_type: 'image' })),
  );

  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('Failed to delete Cloudinary image:', result.reason);
    }
  }
}

export async function uploadImages(files = []) {
  if (!isCloudinaryConfigured()) {
    throw new HttpError(503, 'IMAGE_STORAGE_NOT_CONFIGURED');
  }

  const settled = await Promise.allSettled(files.map((file) => uploadSingleBuffer(file.buffer)));

  const uploaded = [];
  let hasFailure = false;

  for (const item of settled) {
    if (item.status === 'fulfilled') {
      uploaded.push(item.value);
    } else {
      hasFailure = true;
      console.error('Cloudinary upload error:', item.reason);
    }
  }

  if (hasFailure) {
    await deleteImages(uploaded.map((img) => img.publicId));
    throw new HttpError(502, 'IMAGE_UPLOAD_FAILED');
  }

  return uploaded;
}

export function thumbUrl(publicId, fallbackUrl = '') {
  if (!publicId || !isCloudinaryConfigured()) {
    return fallbackUrl;
  }

  return getCloudinary().url(publicId, {
    width: 400,
    height: 400,
    crop: 'fill',
    fetch_format: 'auto',
    quality: 'auto',
    secure: true,
  });
}
