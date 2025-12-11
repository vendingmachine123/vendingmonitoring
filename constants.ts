
import { Product } from './types';

const generateRow = (
  rowLetter: string, 
  productName: string, 
  price: number, 
  category: 'Drink' | 'Snack' | 'Other',
  count: number = 7
): Product[] => {
  return Array.from({ length: count }).map((_, index) => {
    const slotNum = index + 1;
    return {
      id: `p_${rowLetter}${slotNum}`, // e.g., p_A1
      name: productName,
      price: price,
      stock: Math.floor(Math.random() * 5) + 3, // Random stock 3-7
      maxStock: 7,
      category: category,
      slot: `${rowLetter}${slotNum}`,
      sold: 0
    };
  });
};

export const INITIAL_PRODUCTS: Product[] = [
  ...generateRow('A', 'Energy Blast', 2.50, 'Drink'),
  ...generateRow('B', 'Potato Chips', 1.50, 'Snack'),
  ...generateRow('C', 'Water', 1.50, 'Drink'),
  ...generateRow('D', 'Sprite', 1.50, 'Drink'),
];