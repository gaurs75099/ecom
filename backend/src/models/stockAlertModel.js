import mongoose from 'mongoose';

const stockAlertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    notified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

stockAlertSchema.index({ userId: 1, productId: 1 }, { unique: true });
stockAlertSchema.index({ productId: 1, notified: 1 });

export const StockAlert =
  mongoose.models.StockAlert ?? mongoose.model('StockAlert', stockAlertSchema);
