import { Client } from "@stomp/stompjs";

let stompClient = null;

// Get WebSocket URL from frontend environment variable
const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws");

// Connect to NovaAI WebSocket
export const connectWebSocket = ({
    onTyping,
    onConnected,
    onError
} = {}) => {

    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error("JWT token not found. Please login first.");
    }

    // Reuse an existing active connection
    if (stompClient?.active) {
        return stompClient;
    }

    // Create a local client reference
    const client = new Client({

        brokerURL: `${WS_BASE_URL}/ws`,

        connectHeaders: {
            Authorization: `Bearer ${token}`
        },

        reconnectDelay: 5000,

        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        onConnect: () => {

            // Ignore stale connections
            if (stompClient !== client || !client.connected) {
                return;
            }

            console.log("NovaAI WebSocket connected!");

            // Subscribe to private typing events
            client.subscribe(
                "/user/queue/typing",
                (message) => {

                    try {
                        const event = JSON.parse(message.body);

                        console.log("Typing event received:", event);

                        onTyping?.(event);

                    } catch (error) {
                        console.error(
                            "Failed to process typing event:",
                            error
                        );
                    }
                }
            );

            onConnected?.();
        },

        onStompError: (frame) => {

            console.error(
                "WebSocket STOMP error:",
                frame.headers["message"],
                frame.body
            );

            onError?.(frame);
        },

        onWebSocketError: (error) => {

            console.error("WebSocket connection error:", error);

            onError?.(error);
        },

        onDisconnect: () => {
            console.log("NovaAI WebSocket disconnected.");
        }
    });

    stompClient = client;

    client.activate();

    return client;
};

// Send typing event
export const sendTypingEvent = (conversationId, typing) => {

    const client = stompClient;

    if (!client?.connected) {
        console.warn("WebSocket is not connected.");
        return;
    }

    client.publish({

        destination: "/app/typing",

        body: JSON.stringify({
            conversationId,
            typing
        })
    });
};

// Disconnect WebSocket
export const disconnectWebSocket = async () => {

    const client = stompClient;

    // Clear reference immediately
    stompClient = null;

    if (client) {
        await client.deactivate();
    }
};
