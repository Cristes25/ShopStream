import { broker } from "../lib/broker";
import { Order } from "./orderService";

/**
 * Notification Service (Consumer)
 * Responsibility: Listen for all order-related events and notify the user.
 */
export class NotificationService {
  constructor() {
    this.init();
  }

  private init() {
    broker.subscribe("OrderPlaced", (order: Order) => {
      this.sendNotification(`Order ${order.id} received. We are processing it.`);
    });

    broker.subscribe("InventoryReserved", (data: any) => {
      this.sendNotification(`Your order for ${data.itemName} (Order: ${data.orderId}) has been confirmed!`);
    });

    broker.subscribe("OutOfStock", (data: any) => {
      this.sendNotification(`Sorry, ${data.itemName} is out of stock. Order ${data.orderId} cancelled.`);
    });
  }

  private sendNotification(message: string) {
    // In a real system, this would call an Email/SMS API (e.g., Twilio, SendGrid)
    console.log(`[NOTIFICATION SERVICE] Notification sent: ${message}`);
  }
}

export const notificationService = new NotificationService();
