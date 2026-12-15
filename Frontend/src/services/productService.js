export const REELS_KEY = 'tlc-reels';

export function totalStock(product) {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}

export function productColors(product) {
  const colors = [];
  product.variants.forEach((v) => {
    if (!colors.includes(v.color)) colors.push(v.color);
  });

  return colors.length ? colors : ['Blush'];
}
