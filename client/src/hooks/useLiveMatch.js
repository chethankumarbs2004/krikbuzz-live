
import { useEffect, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const WS_URL =
  import.meta.env.VITE_WS_URL || "ws://localhost:5000";

function useLiveMatch(matchId) {
  const [balls, setBalls] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!matchId) return;

    let ws;
    let cancelled = false;

    const connectToMatch = async () => {
      try {
        setLoading(true);
        setError("");

        // 1. Fetch previously saved deliveries
        const response = await fetch(
          `${API_URL}/matches/${matchId}/balls?since=0`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch match deliveries");
        }

        const data = await response.json();

        if (cancelled) return;

        const previousBalls = data.balls || [];
        setBalls(previousBalls);

        // 2. Find the latest sequence number
        const lastSeq = previousBalls.reduce(
          (latest, ball) => Math.max(latest, ball.seq),
          0
        );

        // 3. Connect to WebSocket
        ws = new WebSocket(
          `${WS_URL}/ws?matchId=${matchId}&since=${lastSeq}`
        );

        ws.onopen = () => {
          if (!cancelled) {
            setConnected(true);
            setLoading(false);
          }
        };

        // 4. Receive live messages
        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            if (message.type === "ball") {
              setBalls((previous) => {
                const alreadyExists = previous.some(
                  (ball) => ball.seq === message.seq
                );

                if (alreadyExists) return previous;

                return [...previous, message.ball].sort(
                  (a, b) => a.seq - b.seq
                );
              });
            }

            if (message.type === "chat") {
              setChatMessages((previous) => {
                const alreadyExists = previous.some(
                  (chat) => chat._id === message.chat._id
                );

                if (alreadyExists) return previous;

                return [...previous, message.chat];
              });
            }

            if (message.type === "commentary") {
              setBalls((previous) =>
                previous.map((ball) =>
                  ball.seq === message.seq
                    ? {
                        ...ball,
                        commentary: message.ball.commentary,
                      }
                    : ball
                )
              );
            }
          } catch (err) {
            console.error("WebSocket message error:", err.message);
          }
        };

        ws.onerror = () => {
          if (!cancelled) {
            setError("WebSocket connection failed");
          }
        };

        ws.onclose = () => {
          if (!cancelled) {
            setConnected(false);
          }
        };
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      }
    };

    connectToMatch();

    return () => {
      cancelled = true;

      if (ws) {
        ws.close();
      }
    };
  }, [matchId]);

  return {
    balls,
    chatMessages,
    setChatMessages,
    connected,
    loading,
    error,
  };
}

export default useLiveMatch;
