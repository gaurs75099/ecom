const num = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);

export const orderConfig = {
  freeDeliveryThreshold: num(process.env.FREE_DELIVERY_THRESHOLD, 499),
  deliveryCharge: num(process.env.DELIVERY_CHARGE, 49),
  taxRatePercent: num(process.env.TAX_RATE_PERCENT, 5),
  maxAddresses: num(process.env.MAX_ADDRESSES, 10),
  maxQtyPerItem: num(process.env.MAX_QTY_PER_ITEM, 20),
};
