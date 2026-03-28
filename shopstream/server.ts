import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { createServer as createViteServer } from "vite";
import cors from "cors";

// Import separated concerns
import { broker } from "./src/lib/broker";
import { orderService } from "./src/services/orderService";
import { inventoryService } from "./src/services/inventoryService";
import { notificationService } from "./src/services/notificationService";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  app.use(cors());
  app.use(express.json());

  // Initialize Services (they register their own subscriptions)
  // inventoryService and notificationService are already initialized via their exports
  console.log("[SYSTEM] Services initialized and connected to broker.");

  // Forward broker events to frontend for visualization
  const forwardToFrontend = (event: string, data: any) => {
    io.emit("broker_event", { event, data, timestamp: new Date().toISOString() });
  };

  broker.on("OrderPlaced", (data) => forwardToFrontend("OrderPlaced", data));
  broker.on("InventoryReserved", (data) => forwardToFrontend("InventoryReserved", data));
  broker.on("OutOfStock", (data) => forwardToFrontend("OutOfStock", data));

  // --- API Routes (Order Service Gateway) ---
  app.post("/api/orders", (req, res) => {
    const { userId, itemId, quantity } = req.body;
    
    if (!userId || !itemId || !quantity) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    try {
      const order = orderService.createOrder(userId, itemId, Number(quantity));
      res.status(202).json({ 
        message: "Order received and is being processed.",
        orderId: order.id 
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to create order" });
    }
  });

  app.get("/api/orders", (req, res) => {
    res.json(orderService.getOrders());
  });

  app.get("/api/inventory", (req, res) => {
    res.json(inventoryService.getInventory());
  });

  // --- Vite Integration ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = 3000;
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`ShopStream Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
