
export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  maxStock: number;
  category: 'Snack' | 'Drink' | 'Other';
  slot: string; // e.g., A1, B2
  sold: number;
}

export interface SalesLog {
  id: string;
  productId: string;
  productName: string;
  timestamp: number;
  price: number;
}

export interface AdminLog {
  id: string;
  type: 'REFILL' | 'EDIT' | 'DELETE';
  productName: string;
  details: string;
  timestamp: number;
}

export interface DashboardStats {
  totalRevenue: number;
  totalItemsSold: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export enum SimulationEventType {
  DISPENSE = 'DISPENSE',
  RESTOCK = 'RESTOCK'
}
