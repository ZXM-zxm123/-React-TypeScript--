package com.smarthome.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarthome.model.MQMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.util.function.Consumer;

@Service
public class MessageQueueService {
    private static final Logger logger = LoggerFactory.getLogger(MessageQueueService.class);
    private static final String NODE_TO_JAVA_CHANNEL = "smarthome:node2java";
    private static final String JAVA_TO_NODE_CHANNEL = "smarthome:java2node";

    private final RedisTemplate<String, Object> redisTemplate;
    private final RedisMessageListenerContainer listenerContainer;
    private final ObjectMapper objectMapper;
    private Consumer<MQMessage> messageHandler;

    public MessageQueueService(RedisTemplate<String, Object> redisTemplate,
                              RedisMessageListenerContainer listenerContainer) {
        this.redisTemplate = redisTemplate;
        this.listenerContainer = listenerContainer;
        this.objectMapper = new ObjectMapper();
    }

    @PostConstruct
    public void init() {
        try {
            listenerContainer.addMessageListener(
                (message, pattern) -> {
                    try {
                        String body = new String(message.getBody());
                        MQMessage mqMessage = objectMapper.readValue(body, MQMessage.class);
                        logger.debug("Received message from Node.js: type={}", mqMessage.getType());
                        if (messageHandler != null) {
                            messageHandler.accept(mqMessage);
                        }
                    } catch (Exception e) {
                        logger.error("Failed to process Redis message", e);
                    }
                },
                new ChannelTopic(NODE_TO_JAVA_CHANNEL)
            );
            logger.info("Subscribed to Redis channel: {}", NODE_TO_JAVA_CHANNEL);
        } catch (Exception e) {
            logger.error("Failed to subscribe to Redis channel", e);
        }
    }

    public void publishToNode(MQMessage message) {
        try {
            String json = objectMapper.writeValueAsString(message);
            redisTemplate.convertAndSend(JAVA_TO_NODE_CHANNEL, json);
            logger.debug("Published message to Node.js: type={}", message.getType());
        } catch (Exception e) {
            logger.error("Failed to publish message to Node.js", e);
        }
    }

    public void onMessage(Consumer<MQMessage> handler) {
        this.messageHandler = handler;
    }
}
