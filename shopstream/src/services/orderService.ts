import { broker } from "../lib/broker";

export interface Order {
  id: string;
  userId: string;
  itemId: string;
  quantity: number;
  status: 'PENDING' | 'CONFIRMED' | 'OUT_OF_STOCK';
  createdAt: string;
}

/**
 * Order Service (Producer)
 * Responsibility: Handle order creation and publish OrderPlaced events.
 */
export class OrderService {
  private orders: Order[] = [];

  public createOrder(userId: string, itemId: string, quantity: number): Order {
    const newOrder: Order = {
      id: `ord-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      itemId,
      quantity,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };

    this.orders.push(newOrder);
    
    // Publish OrderPlaced event to the broker
    broker.publish("OrderPlaced", newOrder);

    return newOrder;
  }

  public getOrders(): Order[] {
    return this.orders;
  }

  public updateOrderStatus(orderId: string, status: Order['status']) {
    const order = this.orders.find(o => o.id === orderId);
    if (order) {
      order.status = status;
    }
  }
}

export const orderService = new OrderService();
