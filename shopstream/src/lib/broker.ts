import { EventEmitter } from "events";
import { Kafka, Producer, Consumer, EachMessagePayload } from "kafkajs";

/**
 * A Message Broker that uses Apache Kafka with a fallback to EventEmitter.
 * This ensures the app works in the AI Studio preview while being 
 * ready for a real Kafka deployment via Docker.
 */
class MessageBroker extends EventEmitter {
  private static instance: MessageBroker;
  private kafka: Kafka | null = null;
  private producer: Producer | null = null;
  private consumer: Consumer | null = null;
  private isKafkaReady: boolean = false;

  private constructor() {
    super();
    this.initKafka();
  }

  private async initKafka() {
    const brokers = process.env.KAFKA_BROKERS ? process.env.KAFKA_BROKERS.split(",") : null;
    
    if (!brokers) {
      console.log("[BROKER] KAFKA_BROKERS not set. Using EventEmitter fallback.");
      return;
    }

    try {
      this.kafka = new Kafka({
        clientId: "shopstream-app",
        brokers: brokers,
        retry: {
          initialRetryTime: 100,
          retries: 3
        }
      });

      this.producer = this.kafka.producer();
      this.consumer = this.kafka.consumer({ groupId: "shopstream-group" });

      await this.producer.connect();
      await this.consumer.connect();
      
      // Subscribe to all relevant topics
      await this.consumer.subscribe({ topics: ["OrderPlaced", "InventoryReserved", "OutOfStock"], fromBeginning: false });

      await this.consumer.run({
        eachMessage: async ({ topic, message }: EachMessagePayload) => {
          if (message.value) {
            const data = JSON.parse(message.value.toString());
            console.log(`[KAFKA] Received from ${topic}:`, data);
            // Emit locally so services can still use .on() or .subscribe()
            this.emit(topic, data);
          }
        },
      });

      this.isKafkaReady = true;
      console.log("[BROKER] Kafka connected and listening.");
    } catch (err) {
      console.error("[BROKER] Kafka connection failed. Falling back to EventEmitter.", err);
      this.isKafkaReady = false;
    }
  }

  public static getInstance(): MessageBroker {
    if (!MessageBroker.instance) {
      MessageBroker.instance = new MessageBroker();
    }
    return MessageBroker.instance;
  }

  public async publish(event: string, data: any) {
    console.log(`[BROKER] Publishing event: ${event}`, data);
    
    // Always emit locally for immediate feedback/visualization
    this.emit(event, data);

    if (this.isKafkaReady && this.producer) {
      try {
        await this.producer.send({
          topic: event,
          messages: [{ value: JSON.stringify(data) }],
        });
      } catch (err) {
        console.error(`[KAFKA] Failed to publish to ${event}`, err);
      }
    }
  }

  public subscribe(event: string, callback: (data: any) => void) {
    console.log(`[BROKER] New subscription for event: ${event}`);
    this.on(event, callback);
  }
}

export const broker = MessageBroker.getInstance();
