
import { useEffect, useState } from 'react';
import calculateLiveScore from './utils/scoreCalculator';
import useLiveMatch from './hooks/useLiveMatch';
import Auth from './Auth';
import { logout } from './utils/auth';
import './App.css';

const MATCH_ID = '6b2b756b093520c06cb2049e';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = sessionStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const {
    balls,
    chatMessages: liveChatMessages,
    connected,
    loading,
    error
  } = useLiveMatch(MATCH_ID);

  const score = calculateLiveScore(balls);

  // ============================================
  // DYNAMIC PREDICTION OVER CALCULATION
  // ============================================

  const currentInningsBalls = balls.filter(
    (ball) => ball.innings === 1
  );

  const legalBallCount = currentInningsBalls.filter(
    (ball) => ball.isLegal
  ).length;

  const latestDelivery = [...currentInningsBalls].sort(
    (a, b) => b.seq - a.seq
  )[0];

  const currentOverStarted =
    legalBallCount % 6 !== 0 ||
    (latestDelivery && !latestDelivery.isLegal);

  const nextPredictionOver =
    Math.floor(legalBallCount / 6) +
    (currentOverStarted ? 1 : 0);

  // ============================================
  // CHAT
  // ============================================

  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  // ============================================
  // ASK MATCH AI
  // ============================================

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');

  // ============================================
  // PREDICTIONS
  // ============================================

  const [predictionBucket, setPredictionBucket] = useState('6-10');
  const [predictionMessage, setPredictionMessage] = useState('');
  const [predictionError, setPredictionError] = useState('');
  const [submittingPrediction, setSubmittingPrediction] = useState(false);

  // ============================================
  // LEADERBOARD
  // ============================================

  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');

  // ============================================
  // ADMIN SIMULATION
  // ============================================

  const [simulation, setSimulation] = useState({
    innings: 1,
    batter: '',
    bowler: '',
    runs: 0,
    extras: 0,
    wickets: 0,
    isLegal: true,
    commentary: ''
  });

  const [simulationLoading, setSimulationLoading] = useState(false);
  const [simulationMessage, setSimulationMessage] = useState('');
  const [simulationError, setSimulationError] = useState('');

  // ============================================
  // MERGE CHAT HISTORY AND LIVE MESSAGES
  // ============================================

  useEffect(() => {
    setChatMessages((previousMessages) => {
      const messageMap = new Map();

      previousMessages.forEach((message) => {
        messageMap.set(message._id, message);
      });

      liveChatMessages.forEach((message) => {
        messageMap.set(message._id, message);
      });

      return Array.from(messageMap.values());
    });
  }, [liveChatMessages]);

  // ============================================
  // LOAD PREVIOUS CHAT MESSAGES
  // ============================================

  useEffect(() => {
    if (!user) return;

    async function loadChatHistory() {
      try {
        setChatLoading(true);

        const token = sessionStorage.getItem('token');

        const response = await fetch(
          `${API_URL}/matches/${MATCH_ID}/chat`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load chat');
        }

        setChatMessages(data.messages || []);
      } catch (err) {
        console.error('Chat history error:', err.message);
      } finally {
        setChatLoading(false);
      }
    }

    loadChatHistory();
  }, [user]);

  // ============================================
  // SEND CHAT MESSAGE
  // ============================================

  async function handleSendMessage(e) {
    e.preventDefault();

    const text = chatText.trim();

    if (!text || sendingChat) return;

    try {
      setSendingChat(true);
      setChatError('');

      const token = sessionStorage.getItem('token');

      const response = await fetch(
        `${API_URL}/matches/${MATCH_ID}/chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ text })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to send message');
      }

      setChatText('');

      setChatMessages((previousMessages) => {
        const exists = previousMessages.some(
          (message) => message._id === data.chat._id
        );

        return exists
          ? previousMessages
          : [...previousMessages, data.chat];
      });
    } catch (err) {
      setChatError(err.message);
    } finally {
      setSendingChat(false);
    }
  }

  // ============================================
  // ASK MATCH AI
  // ============================================

  async function handleAskMatch(e) {
    e.preventDefault();

    const text = question.trim();

    if (!text || asking) return;

    try {
      setAsking(true);
      setAskError('');
      setAnswer('');

      const token = sessionStorage.getItem('token');

      const response = await fetch(
        `${API_URL}/matches/${MATCH_ID}/ask`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ question: text })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to get an AI answer');
      }

      setAnswer(data.answer);
      setQuestion('');
    } catch (err) {
      setAskError(err.message);
    } finally {
      setAsking(false);
    }
  }

  // ============================================
  // SUBMIT PREDICTION
  // ============================================

  async function handleSubmitPrediction(e) {
    e.preventDefault();

    if (submittingPrediction) return;

    try {
      setSubmittingPrediction(true);
      setPredictionMessage('');
      setPredictionError('');

      const token = sessionStorage.getItem('token');

      const response = await fetch(
        `${API_URL}/matches/${MATCH_ID}/predictions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            innings: 1,
            over: nextPredictionOver,
            bucket: predictionBucket
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to submit prediction');
      }

      setPredictionMessage(
        `Prediction submitted successfully for over ${nextPredictionOver + 1}!`
      );
    } catch (err) {
      setPredictionError(err.message);
    } finally {
      setSubmittingPrediction(false);
    }
  }

  // ============================================
  // LOAD LEADERBOARD
  // ============================================

  async function loadLeaderboard() {
    try {
      setLeaderboardLoading(true);
      setLeaderboardError('');

      const response = await fetch(
        `${API_URL}/matches/${MATCH_ID}/leaderboard`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load leaderboard');
      }

      setLeaderboard(data.leaderboard || []);
    } catch (err) {
      setLeaderboardError(err.message);
    } finally {
      setLeaderboardLoading(false);
    }
  }

  // ============================================
  // ADMIN: SIMULATE DELIVERY
  // ============================================

  async function handleSimulateBall(e) {
    e.preventDefault();

    try {
      setSimulationLoading(true);
      setSimulationMessage('');
      setSimulationError('');

      const token = sessionStorage.getItem('token');

      const response = await fetch(
        `${API_URL}/matches/${MATCH_ID}/simulate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            innings: simulation.innings,
            batter: simulation.batter,
            bowler: simulation.bowler,
            runs: simulation.runs,
            extras: simulation.extras,
            wickets: simulation.wickets,
            isLegal: simulation.isLegal,
            commentary: simulation.commentary
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to simulate delivery');
      }

      setSimulationMessage('Delivery simulated successfully!');

      setSimulation((previous) => ({
        ...previous,
        runs: 0,
        extras: 0,
        wickets: 0,
        commentary: ''
      }));
    } catch (err) {
      setSimulationError(err.message);
    } finally {
      setSimulationLoading(false);
    }
  }

  // ============================================
  // LOGOUT
  // ============================================

  function handleLogout() {
    logout();
    setUser(null);
  }

  // ============================================
  // UPDATE SIMULATION
  // ============================================

  function updateSimulation(field, value) {
    setSimulation((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  // ============================================
  // AUTHENTICATION
  // ============================================

  if (!user) {
    return <Auth onLoginSuccess={setUser} />;
  }

  // ============================================
  // MAIN APPLICATION
  // ============================================

  return (
    <div className="app">

      {/* Navigation */}
      <header className="navbar">
        <div className="brand">
          <span className="brand-icon">🏏</span>
          Krik<b>buzz</b> Live
        </div>

        <div className="navbar-user">
          <span>Welcome, {user.name}</span>

          <button className="login-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="container">

        {/* Welcome Section */}
        <section className="welcome">
          <div>
            <p className="eyebrow">LIVE CRICKET EXPERIENCE</p>
            <h1>Welcome to Krikbuzz Live</h1>
            <p className="subtitle">
              Follow every delivery. Predict every over.
            </p>
          </div>

          <div className="live-indicator">
            <span className={connected ? 'connected-dot' : 'disconnected-dot'} />
            {connected ? 'CONNECTED' : 'DISCONNECTED'}
          </div>
        </section>

        {/* Loading and Error Messages */}
        {loading && (
          <p className="info-message">Loading match information...</p>
        )}

        {error && <p className="error-message">{error}</p>}

        {/* Live Match Score Card */}
        <section className="match-card">

          <div className="match-header">
            <div>
              <span className="live-label">● LIVE MATCH</span>
              <p>International Cricket</p>
            </div>

            <span className="match-id">MATCH CENTER</span>
          </div>

          <div className="teams">

            <div className="team">
              <div className="flag">🇮🇳</div>
              <h2>India</h2>
            </div>

            <div className="score">
              <h1>{score.runs}/{score.wickets}</h1>
              <p>{score.overs} Overs</p>
              <span>Run Rate: {score.runRate}</span>
            </div>

            <div className="team">
              <div className="flag">🇦🇺</div>
              <h2>Australia</h2>
            </div>

          </div>

          <div className="match-footer">
            <span>Innings 1</span>
            <span>Legal Balls: {score.legalBalls}</span>
            <span>Venue: Melbourne Cricket Ground</span>
          </div>

        </section>

        {/* Commentary and Statistics */}
        <div className="content-grid">

          <section className="panel commentary-panel">

            <div className="panel-heading">
              <div>
                <p className="eyebrow">MATCH UPDATES</p>
                <h2>Ball-by-Ball Commentary</h2>
              </div>

              <span className="live-label">LIVE</span>
            </div>

            {balls.length === 0 && !loading && (
              <p className="empty-message">
                No deliveries available yet.
              </p>
            )}

            <div className="commentary-list">
              {[...balls].reverse().map((item) => (
                <div className="delivery" key={item.seq}>

                  <div className="over-number">
                    {item.over}.{item.ball}
                  </div>

                  <div className="delivery-detail">
                    <strong>
                      {item.batter || 'Batter'} vs {item.bowler || 'Bowler'}
                    </strong>

                    <p>
                      {item.commentary || 'No commentary available'}
                    </p>

                    <small>
                      Runs: {item.runs} | Extras: {item.extras} | Wickets: {item.wickets}
                    </small>
                  </div>

                  <div className="delivery-result">
                    {item.wickets > 0 ? (
                      <span className="wicket">W</span>
                    ) : item.runs === 4 ? (
                      <span className="four">4</span>
                    ) : item.runs === 6 ? (
                      <span className="four">6</span>
                    ) : (
                      <span className="stat">
                        {item.runs + item.extras}
                      </span>
                    )}
                  </div>

                </div>
              ))}
            </div>

          </section>

          {/* Match Statistics */}
          <section className="panel stats-panel">

            <div className="panel-heading">
              <div>
                <p className="eyebrow">CURRENT INNINGS</p>
                <h2>Match Statistics</h2>
              </div>
            </div>

            <div className="stats-grid">

              <div className="stat-card">
                <span>Total Runs</span>
                <h2>{score.runs}</h2>
              </div>

              <div className="stat-card">
                <span>Wickets</span>
                <h2>{score.wickets}</h2>
              </div>

              <div className="stat-card">
                <span>Overs</span>
                <h2>{score.overs}</h2>
              </div>

              <div className="stat-card">
                <span>Run Rate</span>
                <h2>{score.runRate}</h2>
              </div>

            </div>

            <div className="match-status">
              <span>Connection Status</span>
              <strong className={connected ? 'status-online' : 'status-offline'}>
                {connected ? 'Connected' : 'Disconnected'}
              </strong>
            </div>

            <div className="match-status">
              <span>Total Deliveries</span>
              <strong>{balls.length}</strong>
            </div>

          </section>

        </div>

        {/* Admin Dashboard */}
        {user.role === 'admin' && (
          <section className="panel admin-panel">

            <div className="panel-heading">
              <div>
                <p className="eyebrow">ADMINISTRATION</p>
                <h2>🛠️ Admin Dashboard</h2>
              </div>

              <span className="admin-label">ADMIN</span>
            </div>

            <h3>Simulate Live Delivery</h3>

            <form className="admin-form" onSubmit={handleSimulateBall}>

              <div className="form-group">
                <label htmlFor="sim-innings">Innings</label>
                <input
                  id="sim-innings"
                  type="number"
                  min="1"
                  value={simulation.innings}
                  onChange={(e) =>
                    updateSimulation('innings', Number(e.target.value))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="sim-batter">Batter</label>
                <input
                  id="sim-batter"
                  type="text"
                  value={simulation.batter}
                  onChange={(e) =>
                    updateSimulation('batter', e.target.value)
                  }
                  placeholder="Enter batter name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="sim-bowler">Bowler</label>
                <input
                  id="sim-bowler"
                  type="text"
                  value={simulation.bowler}
                  onChange={(e) =>
                    updateSimulation('bowler', e.target.value)
                  }
                  placeholder="Enter bowler name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="sim-runs">Runs</label>
                <select
                  id="sim-runs"
                  value={simulation.runs}
                  onChange={(e) =>
                    updateSimulation('runs', Number(e.target.value))
                  }
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((run) => (
                    <option key={run} value={run}>
                      {run}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sim-extras">Extras</label>
                <input
                  id="sim-extras"
                  type="number"
                  min="0"
                  value={simulation.extras}
                  onChange={(e) =>
                    updateSimulation('extras', Number(e.target.value))
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="sim-wickets">Wickets</label>
                <input
                  id="sim-wickets"
                  type="number"
                  min="0"
                  value={simulation.wickets}
                  onChange={(e) =>
                    updateSimulation('wickets', Number(e.target.value))
                  }
                />
              </div>

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={simulation.isLegal}
                    onChange={(e) =>
                      updateSimulation('isLegal', e.target.checked)
                    }
                  />
                  Legal delivery
                </label>
              </div>

              <div className="form-group full-width">
                <label htmlFor="sim-commentary">
                  Commentary (optional)
                </label>
                <input
                  id="sim-commentary"
                  type="text"
                  value={simulation.commentary}
                  onChange={(e) =>
                    updateSimulation('commentary', e.target.value)
                  }
                  placeholder="Enter commentary"
                />
              </div>

              <div className="full-width">
                <button
                  className="primary-btn"
                  type="submit"
                  disabled={simulationLoading}
                >
                  {simulationLoading ? 'Simulating...' : 'Simulate Delivery'}
                </button>
              </div>

            </form>

            {simulationMessage && (
              <p className="success-message">{simulationMessage}</p>
            )}

            {simulationError && (
              <p className="error-message">{simulationError}</p>
            )}

          </section>
        )}

        {/* Prediction and Leaderboard */}
        <div className="content-grid">

          {/* Prediction */}
          <section className="panel">

            <div className="panel-heading">
              <div>
                <p className="eyebrow">MAKE YOUR CALL</p>
                <h2>🎯 Predict the Next Over</h2>
              </div>
            </div>

            <p className="section-description">
              Predict how many runs will be scored in over {nextPredictionOver + 1}.
            </p>

            <form
              className="feature-form"
              onSubmit={handleSubmitPrediction}
            >

              <label htmlFor="predictionBucket">
                Select your prediction
              </label>

              <select
                id="predictionBucket"
                value={predictionBucket}
                onChange={(e) => setPredictionBucket(e.target.value)}
              >
                <option value="0-5">0–5 runs</option>
                <option value="6-10">6–10 runs</option>
                <option value="11+">11+ runs</option>
              </select>

              <button
                className="primary-btn"
                type="submit"
                disabled={submittingPrediction}
              >
                {submittingPrediction ? 'Submitting...' : 'Submit Prediction'}
              </button>

            </form>

            {predictionMessage && (
              <p className="success-message">{predictionMessage}</p>
            )}

            {predictionError && (
              <p className="error-message">{predictionError}</p>
            )}

          </section>

          {/* Leaderboard */}
          <section className="panel">

            <div className="panel-heading">
              <div>
                <p className="eyebrow">TOP PLAYERS</p>
                <h2>🏆 Prediction Leaderboard</h2>
              </div>
            </div>

            <button
              className="secondary-btn"
              onClick={loadLeaderboard}
              disabled={leaderboardLoading}
            >
              {leaderboardLoading ? 'Loading...' : 'Load Leaderboard'}
            </button>

            {leaderboardError && (
              <p className="error-message">{leaderboardError}</p>
            )}

            {leaderboard.length > 0 && (
              <div className="table-wrapper">
                <table className="leaderboard-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Player</th>
                      <th>Points</th>
                    </tr>
                  </thead>

                  <tbody>
                    {leaderboard.map((player) => (
                      <tr key={player.userId}>
                        <td>#{player.rank}</td>
                        <td>{player.name}</td>
                        <td>{player.totalPoints}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!leaderboardLoading &&
              leaderboard.length === 0 &&
              !leaderboardError && (
                <p className="empty-message">
                  Click "Load Leaderboard" to see player rankings.
                </p>
              )}

          </section>

        </div>

        {/* Ask Match AI */}
        <section className="panel ai-panel">

          <div className="panel-heading">
            <div>
              <p className="eyebrow">AI MATCH ASSISTANT</p>
              <h2>🤖 Ask Match AI</h2>
            </div>
          </div>

          <p className="section-description">
            Ask questions about the current match and get answers based on match data.
          </p>

          <form
            className="feature-form horizontal-form"
            onSubmit={handleAskMatch}
          >

            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Example: What is the current score?"
              maxLength={500}
            />

            <button
              className="primary-btn"
              type="submit"
              disabled={asking || !question.trim()}
            >
              {asking ? 'Thinking...' : 'Ask AI'}
            </button>

          </form>

          {askError && (
            <p className="error-message">{askError}</p>
          )}

          {answer && (
            <div className="ai-answer">
              <strong>AI Answer</strong>
              <p>{answer}</p>
            </div>
          )}

        </section>

        {/* Live Chat */}
        <section className="panel chat-panel">

          <div className="panel-heading">
            <div>
              <p className="eyebrow">FAN COMMUNITY</p>
              <h2>💬 Live Match Chat</h2>
            </div>

            <span className="live-label">LIVE CHAT</span>
          </div>

          {chatLoading && (
            <p className="info-message">
              Loading chat messages...
            </p>
          )}

          <div className="chat-messages">

            {chatMessages.length === 0 && !chatLoading && (
              <p className="empty-message">
                No messages yet. Start the conversation!
              </p>
            )}

            {chatMessages.map((message) => (
              <div className="chat-message" key={message._id}>

                <div className="chat-message-header">
                  <strong>{message.userId?.name || 'Fan'}</strong>

                  <small>
                    {new Date(message.createdAt).toLocaleTimeString()}
                  </small>
                </div>

                <p>{message.text}</p>

              </div>
            ))}

          </div>

          {chatError && (
            <p className="error-message">{chatError}</p>
          )}

          <form
            className="feature-form horizontal-form"
            onSubmit={handleSendMessage}
          >

            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Type your message..."
              maxLength={500}
            />

            <button
              className="primary-btn"
              type="submit"
              disabled={sendingChat || !chatText.trim()}
            >
              {sendingChat ? 'Sending...' : 'Send'}
            </button>

          </form>

          <p className="small">
            Please keep the conversation respectful.
          </p>

        </section>

        {/* Footer */}
        <footer className="footer">
          <p>© 2026 Krikbuzz Live. Built for cricket fans.</p>
          <p>Live Scores • Predictions • AI Commentary • Fan Chat</p>
        </footer>

      </main>
    </div>
  );
}

export default App;
