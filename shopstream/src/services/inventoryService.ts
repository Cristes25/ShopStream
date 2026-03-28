import { broker } from "../lib/broker";
import { orderService, Order } from "./orderService";

export interface InventoryItem {
  id: string;
  name: string;
  stock: number;
}

/**
 * Inventory Service (Consumer)
 * Responsibility: Listen for OrderPlaced events and manage stock levels.
 */
export class InventoryService {
  private inventory: Record<string, InventoryItem> = {
    "item-1": { id: "item-1", name: "MacBook Pro", stock: 5 },
    "item-2": { id: "item-2", name: "iPhone 15", stock: 10 },
    "item-3": { id: "item-3", name: "AirPods Max", stock: 2 },
  };

  constructor() {
    this.init();
  }

  private init() {
    // Subscribe to OrderPlaced events
    broker.subscribe("OrderPlaced", (order: Order) => {
      this.processOrder(order);
    });
  }

  private processOrder(order: Order) {
    console.log(`[INVENTORY SERVICE] Processing OrderPlaced for ${order.id}`);
    
    // Simulate processing delay
    setTimeout(() => {
      const item = this.inventory[order.itemId];
      
      if (item && item.stock >= order.quantity) {
        // Success: Deduct stock
        item.stock -= order.quantity;
        
        // Update order status in Order Service
        orderService.updateOrderStatus(order.id, 'CONFIRMED');

        // Publish InventoryReserved event
        broker.publish("InventoryReserved", { 
          orderId: order.id, 
          itemId: order.itemId,
          itemName: item.name,
          quantity: order.quantity
        });
      } else {
        // Failure: Out of stock
        orderService.updateOrderStatus(order.id, 'OUT_OF_STOCK');

        // Publish OutOfStock event
        broker.publish("OutOfStock", { 
          orderId: order.id, 
          itemId: order.itemId,
          itemName: item?.name || "Unknown Item"
        });
      }
    }, 1500);
  }

  public getInventory(): InventoryItem[] {
    return Object.values(this.inventory);
  }
}

export const inventoryService = new InventoryService();
