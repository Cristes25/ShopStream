# ShopStream: Event-Driven E-Commerce System

ShopStream is a refactored backend architecture demonstrating the power of **Event-Driven Architecture (EDA)**. By decoupling core business processes, the system remains highly responsive even under heavy load.

## How to Run
### Standard Setup
1. Ensure all dependencies are installed: `npm install`
2. Start the integrated server and frontend: `npm run dev`
3. Open the application in your browser (default port 3000).

### Docker Setup (Recommended)
You can spin up the entire system, including **Apache Kafka** and **Zookeeper**, using Docker:
```bash
docker-compose up --build
```
This will build the image and start the ShopStream service on `http://localhost:3000`, connected to a real Kafka broker.

## Architecture Overview
The system is divided into three decoupled microservices connected via a central **Message Broker** (Apache Kafka):

1.  **Order Service (Producer):** Exposes a REST API (`POST /api/orders`). When an order is received, it saves the order with a `PENDING` status and immediately publishes an `OrderPlaced` event. It returns an HTTP 202 Accepted response without waiting for downstream processing.
2.  **Inventory Service (Consumer):** Listens for `OrderPlaced` events. It checks stock levels, deducts inventory if available, and publishes either an `InventoryReserved` or `OutOfStock` event.
3.  **Notification Service (Consumer):** Listens for all events (`OrderPlaced`, `InventoryReserved`, `OutOfStock`) and simulates sending real-time notifications (SMS/Email) to the user.

## Decoupling vs. Monolith
In a traditional **monolithic approach**, the "Buy" button triggers a synchronous chain of events: database write -> inventory check -> payment processing -> email sending. If any of these steps are slow (e.g., a slow email API), the user's browser freezes.

In this **Event-Driven approach**, the Order Service only does the bare minimum (saving the intent) and delegates the rest to the broker. This "fire and forget" pattern allows the UI to remain interactive. Downstream services (Inventory, Notifications) process the events asynchronously at their own pace, making the system more resilient and scalable.

## Technologies Used
- **Runtime:** Node.js with TypeScript
- **Backend:** Express (API), EventEmitter (Internal Broker)
- **Real-time:** Socket.io (Event Visualization)
- **Frontend:** React, Tailwind CSS, Framer Motion (Animations)
- **Icons:** Lucide React
