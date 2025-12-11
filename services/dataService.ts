import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, remove, update, push } from 'firebase/database';
import { Product, SalesLog, AdminLog } from '../types';
import { INITIAL_PRODUCTS } from '../constants';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBo41yfxA-XuM4nF4ISYW2_B5qTSW45AtY",
  authDomain: "vending-31018.firebaseapp.com",
  databaseURL: "https://vending-31018-default-rtdb.firebaseio.com",
  projectId: "vending-31018",
  storageBucket: "vending-31018.firebasestorage.app",
  messagingSenderId: "538188463039",
  appId: "1:538188463039:web:d6936de3ef361a3f1f3f0a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

class DataService {
  private products: Product[] = [];
  private logs: SalesLog[] = [];
  private adminLogs: AdminLog[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.initRealtimeListeners();
  }

  private initRealtimeListeners() {
    const productsRef = ref(db, 'products');
    const logsRef = ref(db, 'logs');
    const adminLogsRef = ref(db, 'admin_logs');

    onValue(productsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Map object to array, ensuring ID matches key
        this.products = Object.entries(data).map(([key, value]) => ({
          ...(value as Product),
          id: key
        }));
        
        // Check for specific data fixes requested
        this.checkAndMigrateData(this.products);
      } else {
        this.seedInitialData();
      }
      this.notifyListeners();
    });

    onValue(logsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        this.logs = Object.values(data);
      } else {
        this.logs = [];
      }
      this.notifyListeners();
    });

    onValue(adminLogsRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            // Sort logs by timestamp desc
            this.adminLogs = (Object.values(data) as AdminLog[]).sort((a, b) => b.timestamp - a.timestamp);
        } else {
            this.adminLogs = [];
        }
        this.notifyListeners();
    });
  }

  // Check if data needs migration
  private async checkAndMigrateData(currentProducts: Product[]) {
     const updates: Promise<void>[] = [];
     
     currentProducts.forEach(p => {
         // Fix: Ensure Row C is Water and Row D is Sprite, but DO NOT reset sold count automatically.
         // This allows admin edits to persist correctly.
         
         const isRowC = p.slot.startsWith('C');
         const isRowD = p.slot.startsWith('D');

         if (isRowC) {
             if (p.name !== 'Water') {
                 const productRef = ref(db, `products/${p.id}`);
                 updates.push(update(productRef, { name: 'Water' }));
             }
         } else if (isRowD) {
             if (p.name !== 'Sprite') {
                 const productRef = ref(db, `products/${p.id}`);
                 updates.push(update(productRef, { name: 'Sprite' }));
             }
         }

         // Fix: Enforce Max Stock 7
         if (p.maxStock !== 7) {
             const productRef = ref(db, `products/${p.id}`);
             // If current stock is greater than 7, cap it at 7. Otherwise, keep current stock.
             const newStock = p.stock > 7 ? 7 : p.stock;
             updates.push(update(productRef, { maxStock: 7, stock: newStock }));
         }
     });

     if (updates.length > 0) {
         try {
            await Promise.all(updates);
            console.log('Fixed product names and enforced maxStock of 7');
         } catch (e) {
             console.error("Migration failed", e);
         }
     }
  }

  private async seedInitialData() {
    const updates: Record<string, Product> = {};
    INITIAL_PRODUCTS.forEach(p => {
      updates[p.id] = p;
    });
    
    // We use set to overwrite existing structure to ensure cleanliness
    await set(ref(db, 'products'), updates);
  }

  getProducts(): Product[] {
    return this.products;
  }

  getLogs(): SalesLog[] {
    return this.logs;
  }

  getAdminLogs(): AdminLog[] {
    return this.adminLogs;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(l => l());
  }

  // --- Persistence Actions ---

  async updateProduct(product: Product): Promise<void> {
    // 1. Update Product
    const productRef = ref(db, `products/${product.id}`);
    await update(productRef, product);

    // 2. Log Activity
    const logRef = ref(db, 'admin_logs');
    await push(logRef, {
        id: `log_${Date.now()}`,
        type: 'EDIT',
        productName: product.name,
        details: `Updated details for Slot ${product.slot}`,
        timestamp: Date.now()
    } as AdminLog);
  }

  async deleteProduct(id: string): Promise<void> {
    const product = this.products.find(p => p.id === id);
    const productName = product ? product.name : 'Unknown Product';
    
    // 1. Remove Product
    const productRef = ref(db, `products/${id}`);
    await remove(productRef);

    // 2. Log Activity
    const logRef = ref(db, 'admin_logs');
    await push(logRef, {
        id: `log_${Date.now()}`,
        type: 'DELETE',
        productName: productName,
        details: `Deleted product ID ${id}`,
        timestamp: Date.now()
    } as AdminLog);
  }

  async restockProduct(id: string): Promise<void> {
    const product = this.products.find(p => p.id === id);
    if (product) {
      const amountAdded = product.maxStock - product.stock;
      if (amountAdded > 0) {
          // 1. Update Stock
          const productRef = ref(db, `products/${id}`);
          await update(productRef, { stock: product.maxStock });

          // 2. Log Activity
          const logRef = ref(db, 'admin_logs');
          await push(logRef, {
              id: `log_${Date.now()}`,
              type: 'REFILL',
              productName: product.name,
              details: `Restocked ${amountAdded} units to Slot ${product.slot}`,
              timestamp: Date.now()
          } as AdminLog);
      }
    }
  }

  async dispenseProduct(id: string): Promise<void> {
    const product = this.products.find(p => p.id === id);
    if (product && product.stock > 0) {
        // 1. Update Stock & Sold
        const productRef = ref(db, `products/${id}`);
        await update(productRef, { 
            stock: product.stock - 1,
            sold: product.sold + 1
        });

        // 2. Log Sale
        const logsRef = ref(db, 'logs');
        await push(logsRef, {
            id: `sale_${Date.now()}`,
            productId: product.id,
            productName: product.name,
            timestamp: Date.now(),
            price: product.price
        } as SalesLog);
    }
  }
}

export const dataService = new DataService();