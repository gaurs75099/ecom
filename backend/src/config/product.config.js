export const productConfig = {
  maxImages: 5,
  maxFileSizeMb: 5,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  name: { min: 2, max: 120 },
  description: { max: 2000 },
  category: { min: 2, max: 50 },
  newBadgeDays: 7,
  pagination: { defaultLimit: 10, maxLimit: 50 },
};
