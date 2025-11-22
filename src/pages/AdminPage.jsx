import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../hooks/useSocket';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import {
  COLORS,
  easeOutCubic,
  drawWheel as drawWheelUtil,
  determineWinner as determineWinnerUtil,
  generateRoomCode
} from '../utils/wheelUtils';
import '../styles/AdminPage.css';

const AdminPage = () => {
  const { socket, isConnected } = useSocket();
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  const [roomCode, setRoomCode] = useState('');
  const [items, setItems] = useState(['Pizza', 'Burger', 'Sushi', 'Salad', 'Tacos', 'Pasta']);
  const [itemsText, setItemsText] = useState('');
  const [acceptingUsers, setAcceptingUsers] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentRotation, setCurrentRotation] = useState(0);
  const [winner, setWinner] = useState(null);
  const [activeTab, setActiveTab] = useState('manual');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isManualEdit, setIsManualEdit] = useState(false);

  // Generate room code on mount
  useEffect(() => {
    setRoomCode(generateRoomCode());
  }, []);

  // Initialize socket listeners
  useEffect(() => {
    if (!socket || !roomCode) return;

    console.log('[ADMIN] Setting up socket for room:', roomCode);
    socket.emit('host_room', roomCode);

    const handleNewUser = (name) => {
      console.log('[ADMIN] New user joined:', name);
      setItems((prev) => [...prev, name]);
    };

    socket.on('new_user', handleNewUser);

    return () => {
      socket.off('new_user', handleNewUser);
    };
  }, [socket, roomCode]);

  // Generate QR Code
  useEffect(() => {
    if (!roomCode) return;

    const joinUrl = `${window.location.protocol}//${window.location.host}/join?room=${roomCode}`;

    QRCode.toDataURL(joinUrl, {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
      .then(url => setQrCodeUrl(url))
      .catch(err => console.error('[ADMIN] QR Code generation error:', err));
  }, [roomCode]);

  // Update items text when items change (only from external sources like new users joining)
  useEffect(() => {
    if (!isManualEdit) {
      setItemsText(items.join('\n'));
    }
  }, [items, isManualEdit]);

  // Draw wheel whenever items, rotation, or fullscreen changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Adjust canvas size based on fullscreen mode
    const size = isFullscreen ? 900 : 500;
    canvas.width = size;
    canvas.height = size;

    drawWheelUtil(canvas, items, currentRotation, COLORS);
  }, [items, currentRotation, isFullscreen]);

  const handleItemsChange = (e) => {
    setIsManualEdit(true);
    const text = e.target.value;
    setItemsText(text);
    const newItems = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
    setItems(newItems);
  };

  const handleKeyDown = (e) => {
    // Explicitly handle Enter key to insert newline
    if (e.key === 'Enter') {
      e.preventDefault();
      setIsManualEdit(true);
      const textarea = e.target;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const currentValue = textarea.value;

      // Insert newline at cursor position
      const newValue = currentValue.substring(0, start) + '\n' + currentValue.substring(end);

      // Update the text
      setItemsText(newValue);

      // Update items array
      const newItems = newValue
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
      setItems(newItems);

      // Move cursor to after the inserted newline
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 1;
      }, 0);
    }
  };

  const handleToggleAccepting = (e) => {
    const newStatus = e.target.checked;
    console.log('[ADMIN] Toggling accepting users:', newStatus);
    setAcceptingUsers(newStatus);

    if (socket && roomCode) {
      socket.emit('toggle_accepting', { roomCode, status: newStatus });
    }
  };

  const spin = () => {
    if (isSpinning || items.length < 2) {
      if (items.length < 2) {
        alert('Add at least 2 items to spin!');
      }
      return;
    }

    setIsSpinning(true);
    setWinner(null);

    const spinDuration = 4000;
    const fullSpins = 5 + Math.random() * 5;
    const randomOffset = Math.random() * 2 * Math.PI;
    const targetRotation = currentRotation + (fullSpins * 2 * Math.PI) + randomOffset;
    const startRotation = currentRotation;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / spinDuration, 1);
      const easedProgress = easeOutCubic(progress);

      const newRotation = startRotation + (targetRotation - startRotation) * easedProgress;
      setCurrentRotation(newRotation);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        determineWinnerAndShow(newRotation);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  const determineWinnerAndShow = (finalRotation) => {
    const winnerName = determineWinnerUtil(items, finalRotation);
    console.log('[ADMIN] Winner:', winnerName);
    setWinner(winnerName);

    // Trigger confetti above modal and fullscreen (z-index 10000)
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 10000 };

    const randomInRange = (min, max) => Math.random() * (max - min) + min;

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);

      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);
  };

  const removeWinner = () => {
    if (winner) {
      setItems(prev => prev.filter(item => item !== winner));
      setWinner(null);
    }
  };

  const closeModal = () => {
    setWinner(null);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div className={`admin-container ${isFullscreen ? 'fullscreen-mode' : ''}`}>
      {!isFullscreen && (
        <header>
          <h1>Randomizer Wheel</h1>
          <p>Spin to decide your fate</p>
        </header>
      )}

      <main>
        <div className="wheel-section">
          <div className="wheel-container">
            <div className="pointer"></div>
            <canvas
              ref={canvasRef}
              width={500}
              height={500}
              className="wheel-canvas"
            />
          </div>
          <div className="wheel-controls">
            <button
              onClick={spin}
              disabled={isSpinning}
              className="spin-btn"
            >
              SPIN
            </button>
            <button
              onClick={toggleFullscreen}
              className="fullscreen-btn"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {!isFullscreen && (
          <div className="controls-section">
            <div className="tabs">
              <button
                className={`tab-btn ${activeTab === 'manual' ? 'active' : ''}`}
                onClick={() => setActiveTab('manual')}
              >
                Manual
              </button>
              <button
                className={`tab-btn ${activeTab === 'multiuser' ? 'active' : ''}`}
                onClick={() => setActiveTab('multiuser')}
              >
                Multi User
              </button>
            </div>

            {activeTab === 'manual' && (
              <div className="tab-content">
                <p className="instruction">Enter each item on a new line</p>
                <textarea
                  value={itemsText}
                  onChange={handleItemsChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Pizza&#10;Burger&#10;Sushi&#10;Salad&#10;Tacos&#10;Pasta"
                  className="items-textarea"
                />
              </div>
            )}

            {activeTab === 'multiuser' && (
              <div className="tab-content">
                <div className="multi-user-controls">
                  <div className="toggle-container">
                    <span>Accepting Users</span>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={acceptingUsers}
                        onChange={handleToggleAccepting}
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                  <div className="room-info">
                    <p>Room Code:</p>
                    <h2>{roomCode || '----'}</h2>
                  </div>
                  {qrCodeUrl && (
                    <div className="qrcode-container">
                      <img src={qrCodeUrl} alt="QR Code" />
                    </div>
                  )}
                  <p className="instruction">Scan to join!</p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {winner && (
        <div className="modal" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <span className="close-modal" onClick={closeModal}>&times;</span>
            <h2>The Winner Is</h2>
            <div className="winner-text">{winner}</div>
            <div className="modal-buttons">
              <button onClick={closeModal} className="modal-btn">Keep</button>
              <button onClick={removeWinner} className="modal-btn danger-btn">Remove</button>
            </div>
          </div>
        </div>
      )}

      {!isConnected && (
        <div className="connection-status">
          Connecting to server...
        </div>
      )}
    </div>
  );
};

export default AdminPage;
