import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:3000";

function App() {
  const [game, setGame] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [foundCharacters, setFoundCharacters] = useState([]);
  const [pendingClick, setPendingClick] = useState(null);
  const [message, setMessage] = useState("Loading game...");
  const [playerName, setPlayerName] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [started, setStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(false);

  // Load the game from the backend
  useEffect(() => {
    async function loadGame() {
      try {
        const response = await fetch(`${API}/api/games`);

        if (!response.ok) {
          throw new Error("Could not load games");
        }

        const games = await response.json();

        if (games.length === 0) {
          throw new Error("No games available");
        }

        const gameResponse = await fetch(
          `${API}/api/games/${games[0].id}`
        );

        if (!gameResponse.ok) {
          throw new Error("Could not load game details");
        }

        const gameData = await gameResponse.json();

        setGame(gameData);
        setCharacters(gameData.characters);
        setMessage("Ready to play? Find all the characters!");
      } catch (error) {
        console.error(error);
        setMessage("Unable to load game. Check that your backend is running.");
      }
    }

    loadGame();
  }, []);

  // Update the timer while the game is active
  useEffect(() => {
    if (!started || gameCompleted) return;

    const timer = setInterval(() => {
      setElapsed((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [started, gameCompleted]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // Start a new game session
  async function startGame() {
    try {
      setLoading(true);

      const response = await fetch(`${API}/api/sessions/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          gameId: game.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not start game");
      }

      setSessionId(data.sessionId);
      setCharacters(data.characters);
      setFoundCharacters([]);
      setElapsed(0);
      setGameCompleted(false);
      setStarted(true);
      setPendingClick(null);
      setMessage("Find all the characters!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Handle a click on the image
  function handleImageClick(event) {
    if (!started || gameCompleted || !sessionId) return;

    const bounds = event.currentTarget.getBoundingClientRect();

    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;

    setPendingClick({
      x,
      y,
      left: `${x * 100}%`,
      top: `${y * 100}%`,
    });

    setMessage("Choose the character you think you found.");
  }

  // Check the selected character with the backend
  async function selectCharacter(characterId) {
    if (!pendingClick) return;

    try {
      setLoading(true);

      const response = await fetch(`${API}/api/sessions/check`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          characterId: Number(characterId),
          x: pendingClick.x,
          y: pendingClick.y,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Selection failed");
      }

      if (data.correct) {
        setFoundCharacters((previous) => [
          ...previous,
          {
            id: Number(characterId),
            x: pendingClick.x,
            y: pendingClick.y,
          },
        ]);

        setMessage(data.message);

        if (data.gameCompleted) {
          setGameCompleted(true);
          setMessage("Congratulations! You found everyone!");
        }
      } else {
        setMessage(data.message);
      }

      setPendingClick(null);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Submit the player's score
  async function submitScore(event) {
    event.preventDefault();

    if (!playerName.trim()) return;

    try {
      setLoading(true);

      const response = await fetch(`${API}/api/sessions/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          playerName,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save score");
      }

      setMessage("Your score has been saved!");

      const leaderboardResponse = await fetch(
        `${API}/api/leaderboard/${game.id}`
      );

      if (leaderboardResponse.ok) {
        const scores = await leaderboardResponse.json();
        setLeaderboard(scores);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  if (!game) {
    return <main className="app"><p>{message}</p></main>;
  }

  const remainingCharacters = characters.filter(
    (character) =>
      !foundCharacters.some((found) => found.id === character.id)
  );

  return (
    <main className="app">
      <header className="header">
        <h1>Find the Characters!</h1>
        <p>Look carefully. Can you find everyone?</p>
      </header>

      <section className="game-info">
        <div>
          <strong>Time</strong>
          <span>{formatTime(elapsed)}</span>
        </div>

        <div>
          <strong>Found</strong>
          <span>
            {foundCharacters.length} / {characters.length}
          </span>
        </div>

        <button
          onClick={startGame}
          disabled={loading || started}
        >
          {started ? "Game Started" : "Start Game"}
        </button>
      </section>

      <p className="message">{message}</p>

      <section className="character-list">
        {characters.map((character) => {
          const found = foundCharacters.some(
            (item) => item.id === character.id
          );

          return (
            <div
              key={character.id}
              className={found ? "character found" : "character"}
            >
              {character.name}
              {found && <span> ✓</span>}
            </div>
          );
        })}
      </section>

      <div className="image-container">
        <img
          src={game.imageUrl}
          alt="Find the hidden characters"
          className="game-image"
          onClick={handleImageClick}
          draggable="false"
        />

        {foundCharacters.map((found) => (
          <div
            key={found.id}
            className="found-marker"
            style={{
              left: `${found.x * 100}%`,
              top: `${found.y * 100}%`,
            }}
          >
            ✓
          </div>
        ))}

        {pendingClick && (
          <div
            className="selection-marker"
            style={{
              left: pendingClick.left,
              top: pendingClick.top,
            }}
          />
        )}

        {pendingClick && (
          <div
            className="character-menu"
            style={{
              left: pendingClick.left,
              top: pendingClick.top,
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <p>Who did you find?</p>

            {remainingCharacters.map((character) => (
              <button
                key={character.id}
                onClick={() => selectCharacter(character.id)}
                disabled={loading}
              >
                {character.name}
              </button>
            ))}

            <button
              className="cancel-button"
              onClick={() => setPendingClick(null)}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {gameCompleted && (
        <section className="completion">
          <h2>You found everyone! 🎉</h2>
          <p>Your time: {formatTime(elapsed)}</p>

          <form onSubmit={submitScore}>
            <input
              type="text"
              placeholder="Enter your name"
              value={playerName}
              onChange={(event) => setPlayerName(event.target.value)}
              maxLength={30}
              required
            />

            <button type="submit" disabled={loading}>
              Save Score
            </button>
          </form>
        </section>
      )}

      {leaderboard.length > 0 && (
        <section className="leaderboard">
          <h2>Leaderboard</h2>

          {leaderboard.map((score, index) => (
            <div className="leaderboard-row" key={`${score.playerName}-${index}`}>
              <span>{index + 1}. {score.playerName}</span>
              <span>
                {formatTime(Math.floor(score.completionTimeMs / 1000))}
              </span>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

export default App;