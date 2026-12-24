
const WebSocket = require('ws');
const Match = require('./models/Match');
const Ball = require('./models/Ball');

const webSocketServer = new WebSocket.Server({
    noServer: true
});

const clients = new Map();

const initializeWebSocket = (httpServer) => {

    httpServer.on('upgrade', async (request, socket, head) => {

        try {
            const url = new URL(request.url, 'http://localhost');

            if (url.pathname !== '/ws') {
                socket.destroy();
                return;
            }

            const matchId = url.searchParams.get('matchId');
            const sinceValue = url.searchParams.get('since') || '0';
            const since = Number(sinceValue);

            if (
                !matchId ||
                !Number.isSafeInteger(since) ||
                since < 0
            ) {
                socket.destroy();
                return;
            }

            const match = await Match.findById(matchId);

            if (!match) {
                socket.destroy();
                return;
            }

            webSocketServer.handleUpgrade(
                request,
                socket,
                head,
                (ws) => {

                    const clientInfo = {
                        matchId: String(matchId),
                        replaying: true,
                        pending: []
                    };

                    clients.set(ws, clientInfo);

                    ws.on('close', () => {
                        clients.delete(ws);
                    });

                    ws.on('error', (error) => {
                        console.error('WebSocket error:', error.message);
                    });

                    const sendBall = (ball) => {
                        if (ws.readyState === WebSocket.OPEN) {
                            ws.send(JSON.stringify({
                                type: 'ball',
                                seq: ball.seq,
                                ball
                            }));
                        }
                    };

                    const replayMissedBalls = async () => {

                        const missedBalls = await Ball.find({
                            matchId,
                            seq: { $gt: since }
                        })
                            .sort({ seq: 1 })
                            .lean();

                        let lastSentSeq = since;

                        for (const ball of missedBalls) {
                            if (ws.readyState !== WebSocket.OPEN) {
                                return;
                            }

                            sendBall(ball);
                            lastSentSeq = ball.seq;
                        }

                        clientInfo.pending.sort(
                            (a, b) => a.seq - b.seq
                        );

                        for (const ball of clientInfo.pending) {
                            if (
                                ball.seq > lastSentSeq &&
                                ws.readyState === WebSocket.OPEN
                            ) {
                                sendBall(ball);
                                lastSentSeq = ball.seq;
                            }
                        }

                        clientInfo.pending = [];
                        clientInfo.replaying = false;
                    };

                    replayMissedBalls().catch((error) => {
                        console.error(
                            'Ball replay failed:',
                            error.message
                        );
                        ws.close();
                    });
                }
            );

        } catch (error) {
            console.error('WebSocket connection failed:', error.message);
            socket.destroy();
        }
    });

    console.log('WebSocket server initialized at /ws');
};

// Broadcast cricket balls
const broadcastBall = (ball) => {

    const message = {
        type: 'ball',
        seq: ball.seq,
        ball
    };

    for (const [client, info] of clients.entries()) {

        if (info.matchId !== String(ball.matchId)) {
            continue;
        }

        if (client.readyState !== WebSocket.OPEN) {
            continue;
        }

        if (info.replaying) {
            info.pending.push(ball);
        } else {
            client.send(JSON.stringify(message));
        }
    }
};

// Broadcast chat messages
const broadcastChatMessage = (chat) => {
    const message = {
        type: 'chat',
        chat
    };

    for (const [client, info] of clients.entries()) {
        if (info.matchId !== String(chat.matchId)) {
            continue;
        }

        if (client.readyState !== WebSocket.OPEN) {
            continue;
        }

        client.send(JSON.stringify(message));
    }
};

// Broadcast AI commentary
const broadcastCommentary = (ball) => {
    const message = {
        type: 'commentary',
        seq: ball.seq,
        ball
    };

    for (const [client, info] of clients.entries()) {
        if (info.matchId !== String(ball.matchId)) {
            continue;
        }

        if (client.readyState !== WebSocket.OPEN) {
            continue;
        }

        client.send(JSON.stringify(message));
    }
};

module.exports = {
    initializeWebSocket,
    broadcastBall,
    broadcastChatMessage,
    broadcastCommentary
};