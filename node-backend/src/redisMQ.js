import Redis from 'ioredis';

const NODE_TO_JAVA_CHANNEL = 'smarthome:node2java';
const JAVA_TO_NODE_CHANNEL = 'smarthome:java2node';

class RedisMQ {
  constructor(host = 'localhost', port = 6379) {
    this.host = host;
    this.port = port;
    this.publisher = null;
    this.subscriber = null;
    this.messageHandlers = [];
    this.connect();
  }

  connect() {
    try {
      this.publisher = new Redis({
        host: this.host,
        port: this.port,
        retryStrategy: (times) => {
          if (times > 3) {
            console.error('Redis connection failed after 3 attempts');
            return null;
          }
          return Math.min(times * 100, 3000);
        },
      });

      this.subscriber = new Redis({
        host: this.host,
        port: this.port,
        retryStrategy: (times) => {
          if (times > 3) {
            return null;
          }
          return Math.min(times * 100, 3000);
        },
      });

      this.publisher.on('connect', () => {
        console.log('Redis publisher connected');
      });

      this.publisher.on('error', (error) => {
        console.error('Redis publisher error:', error.message);
      });

      this.subscriber.on('connect', () => {
        console.log('Redis subscriber connected');
      });

      this.subscriber.on('error', (error) => {
        console.error('Redis subscriber error:', error.message);
      });

      this.subscriber.subscribe(JAVA_TO_NODE_CHANNEL, (err) => {
        if (err) {
          console.error('Failed to subscribe to channel:', err);
        } else {
          console.log(`Subscribed to ${JAVA_TO_NODE_CHANNEL}`);
        }
      });

      this.subscriber.on('message', (channel, message) => {
        if (channel === JAVA_TO_NODE_CHANNEL) {
          try {
            const parsed = JSON.parse(message);
            this.messageHandlers.forEach((handler) => handler(parsed));
          } catch (error) {
            console.error('Failed to parse Redis message:', error);
          }
        }
      });
    } catch (error) {
      console.error('Redis connection error:', error);
    }
  }

  publishToJava(message) {
    if (this.publisher) {
      this.publisher.publish(NODE_TO_JAVA_CHANNEL, JSON.stringify(message));
    }
  }

  onMessage(handler) {
    this.messageHandlers.push(handler);
  }

  close() {
    if (this.publisher) {
      this.publisher.disconnect();
    }
    if (this.subscriber) {
      this.subscriber.disconnect();
    }
  }
}

export { RedisMQ };
