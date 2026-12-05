import multer from 'multer';
import { productConfig } from '../config/product.config.js';
import { HttpError } from '../utils/httpError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: productConfig.maxFileSizeMb * 1024 * 1024,
    files: productConfig.maxImages,
  },
  fileFilter(_request, file, callback) {
    if (!productConfig.allowedMimeTypes.includes(file.mimetype)) {
      callback(
        new HttpError(400, 'INVALID_FILE_TYPE', {
          fieldErrors: { images: 'INVALID_FILE_TYPE' },
        }),
      );
      return;
    }
    callback(null, true);
  },
});

const uploadArray = upload.array('images', productConfig.maxImages);
const uploadSingleAvatar = upload.single('avatar');

function mapUploadError(error) {
  if (error instanceof HttpError) {
    return error;
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      const params = { maxMb: productConfig.maxFileSizeMb };
      return new HttpError(413, 'FILE_TOO_LARGE', {
        params,
        fieldErrors: { images: { code: 'FILE_TOO_LARGE', params } },
      });
    }

    if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
      const params = { max: productConfig.maxImages };
      return new HttpError(400, 'TOO_MANY_IMAGES', {
        params,
        fieldErrors: { images: { code: 'TOO_MANY_IMAGES', params } },
      });
    }

    return new HttpError(400, 'INVALID_UPLOAD', {
      fieldErrors: { images: 'INVALID_UPLOAD' },
    });
  }

  return error;
}

export function uploadProductImages(request, response, next) {
  uploadArray(request, response, (error) => {
    if (!error) {
      next();
      return;
    }
    next(mapUploadError(error));
  });
}

export function uploadAvatar(request, response, next) {
  uploadSingleAvatar(request, response, (error) => {
    if (!error) {
      next();
      return;
    }
    next(mapUploadError(error));
  });
}
