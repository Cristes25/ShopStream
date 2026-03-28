import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { 
  ShoppingBag, 
  Package, 
  Bell, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Activity,
  ArrowRight,
  User,
  History
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Order {
  id: string;
  userId: string;
  itemId: string;
  quantity: number;
  status: 'PENDING' | 'CONFIRMED' | 'OUT_OF_STOCK';
  createdAt: string;
}

interface InventoryItem {
  id: string;
  name: string;
  stock: number;
}

interface BrokerEvent {
  event: string;
  data: any;
  timestamp: string;
}

export default function App() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [events, setEvents] = useState<BrokerEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [placingOrderId, setPlacingOrderId] = useState<string | null>(null);
  const eventLogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInventory();
    fetchOrders();

    const socket: Socket = io();

    socket.on("broker_event", (event: BrokerEvent) => {
      setEvents(prev => [event, ...prev].slice(0, 50));
      // Refresh data when events happen
      fetchInventory();
      fetchOrders();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (eventLogRef.current) {
      eventLogRef.current.scrollTop = 0;
    }
  }, [events]);

  const fetchInventory = async () => {
    try {
      const res = await fetch("/api/inventory");
      const data = await res.json();
      setInventory(data);
    } catch (err) {
      console.error("Failed to fetch inventory", err);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error("Failed to fetch orders", err);
    }
  };

  const placeOrder = async (itemId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "user_123",
          itemId,
          quantity: 1
        })
      });
      const data = await res.json();
      setPlacingOrderId(data.orderId);
      setTimeout(() => setPlacingOrderId(null), 3000);
    } catch (err) {
      console.error("Failed to place order", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-orange-500/30">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">ShopStream</h1>
            <span className="text-[10px] uppercase tracking-widest bg-orange-600/20 text-orange-500 px-2 py-0.5 rounded border border-orange-500/30 ml-2">
              Event-Driven
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm text-zinc-400">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              Broker Online
            </div>
            <div className="w-px h-4 bg-zinc-800" />
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" />
              cristianaespinoza256
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Inventory & Orders */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Inventory Section */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Package className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-semibold">Available Inventory</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {inventory.map((item) => (
                <motion.div 
                  key={item.id}
                  whileHover={{ y: -4 }}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between hover:border-orange-500/50 transition-colors group"
                >
                  <div>
                    <h3 className="font-medium text-zinc-200 group-hover:text-orange-400 transition-colors">{item.name}</h3>
                    <p className="text-sm text-zinc-500 mt-1">ID: {item.id}</p>
                  </div>
                  <div className="mt-6 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-xs uppercase tracking-wider text-zinc-600 font-bold">Stock</span>
                      <span className={`text-xl font-mono ${item.stock > 0 ? 'text-zinc-100' : 'text-red-500'}`}>
                        {item.stock}
                      </span>
                    </div>
                    <button
                      onClick={() => placeOrder(item.id)}
                      disabled={loading || item.stock <= 0}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
                        item.stock > 0 
                        ? 'bg-orange-600 hover:bg-orange-500 text-white shadow-lg shadow-orange-900/20' 
                        : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                      }`}
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Buy Now"}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Recent Orders Section */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-semibold">Order History</h2>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950/50">
                    <th className="px-6 py-4 font-medium text-zinc-400">Order ID</th>
                    <th className="px-6 py-4 font-medium text-zinc-400">Item</th>
                    <th className="px-6 py-4 font-medium text-zinc-400">Status</th>
                    <th className="px-6 py-4 font-medium text-zinc-400">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  <AnimatePresence mode="popLayout">
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-zinc-600 italic">
                          No orders placed yet.
                        </td>
                      </tr>
                    ) : (
                      orders.slice().reverse().map((order) => (
                        <motion.tr 
                          layout
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          key={order.id} 
                          className="hover:bg-zinc-800/30 transition-colors"
                        >
                          <td className="px-6 py-4 font-mono text-zinc-300">{order.id}</td>
                          <td className="px-6 py-4">{inventory.find(i => i.id === order.itemId)?.name || order.itemId}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              order.status === 'CONFIRMED' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                              order.status === 'OUT_OF_STOCK' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                              'bg-orange-500/10 text-orange-500 border border-orange-500/20 animate-pulse'
                            }`}>
                              {order.status === 'PENDING' && <Loader2 className="w-3 h-3 animate-spin" />}
                              {order.status === 'CONFIRMED' && <CheckCircle2 className="w-3 h-3" />}
                              {order.status === 'OUT_OF_STOCK' && <XCircle className="w-3 h-3" />}
                              {order.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-zinc-500">
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Column: Event Broker Visualization */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col h-[calc(100vh-12rem)] sticky top-24">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/30 rounded-t-xl">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-bold uppercase tracking-widest">Message Broker</h2>
              </div>
              <div className="text-[10px] text-zinc-500 font-mono">
                LIVE STREAM
              </div>
            </div>
            
            <div 
              ref={eventLogRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-zinc-800"
            >
              <AnimatePresence initial={false}>
                {events.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-600 text-center px-8">
                    <Activity className="w-8 h-8 mb-2 opacity-20" />
                    <p className="text-xs italic">Waiting for events to be published to the broker...</p>
                  </div>
                ) : (
                  events.map((ev, idx) => (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      key={`${ev.timestamp}-${idx}`}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 relative overflow-hidden group"
                    >
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                        ev.event === 'OrderPlaced' ? 'bg-orange-500' :
                        ev.event === 'InventoryReserved' ? 'bg-green-500' :
                        'bg-red-500'
                      }`} />
                      
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-[10px] font-bold uppercase tracking-tighter px-1.5 py-0.5 rounded ${
                          ev.event === 'OrderPlaced' ? 'bg-orange-500/10 text-orange-500' :
                          ev.event === 'InventoryReserved' ? 'bg-green-500/10 text-green-500' :
                          'bg-red-500/10 text-red-500'
                        }`}>
                          {ev.event}
                        </span>
                        <span className="text-[9px] font-mono text-zinc-600">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {ev.event === 'OrderPlaced' && (
                          <div className="text-xs text-zinc-400 flex items-center gap-2">
                            <ArrowRight className="w-3 h-3 text-zinc-600" />
                            <span>New order <span className="text-zinc-200 font-mono">{ev.data.id}</span> received.</span>
                          </div>
                        )}
                        {ev.event === 'InventoryReserved' && (
                          <div className="text-xs text-zinc-400 flex items-center gap-2">
                            <ArrowRight className="w-3 h-3 text-zinc-600" />
                            <span>Stock deducted for <span className="text-zinc-200">{ev.data.itemName}</span>.</span>
                          </div>
                        )}
                        {ev.event === 'OutOfStock' && (
                          <div className="text-xs text-zinc-400 flex items-center gap-2">
                            <ArrowRight className="w-3 h-3 text-zinc-600" />
                            <span>Item <span className="text-zinc-200">{ev.data.itemName}</span> unavailable.</span>
                          </div>
                        )}
                      </div>

                      {/* Notification Service Simulation */}
                      <div className="mt-3 pt-2 border-t border-zinc-800/50 flex items-center gap-2">
                        <Bell className="w-3 h-3 text-zinc-600" />
                        <span className="text-[10px] text-zinc-500 italic">
                          Notification Service: SMS sent to user
                        </span>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="max-w-7xl mx-auto px-4 py-12 border-t border-zinc-800 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm text-zinc-500">
          <div>
            <h4 className="text-zinc-300 font-semibold mb-3">Architecture</h4>
            <p className="leading-relaxed">
              This system uses an <strong>Event-Driven Architecture (EDA)</strong>. 
              The Order Service acts as a Producer, while Inventory and Notification 
              services act as Consumers, decoupled via a central Message Broker.
            </p>
          </div>
          <div>
            <h4 className="text-zinc-300 font-semibold mb-3">Decoupling</h4>
            <p className="leading-relaxed">
              Unlike a monolith, the Order Service doesn't wait for inventory 
              checks or emails. It simply emits an event and returns 
              immediately (HTTP 202), ensuring high responsiveness.
            </p>
          </div>
          <div>
            <h4 className="text-zinc-300 font-semibold mb-3">Tech Stack</h4>
            <ul className="space-y-1 list-disc list-inside">
              <li>Node.js / Express</li>
              <li>Socket.io (Broker Simulation)</li>
              <li>React / Tailwind CSS</li>
              <li>Framer Motion</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
