import { useState, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useSearchParams } from 'react-router-dom';
import '../styles/JoinPage.css';

const JoinPage = () => {
  const { socket, isConnected } = useSocket();
  const [searchParams] = useSearchParams();
  const [roomCode, setRoomCode] = useState(searchParams.get('room') || '');
  const [name, setName] = useState('');
  const [status, setStatus] = useState({ message: '', type: '' });
  const [isJoining, setIsJoining] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  useEffect(() => {
    if (!socket) return;

    console.log('[JOIN PAGE] Setting up socket listeners');

    // Handle room join response
    const handleJoinedRoom = (acceptingUsers) => {
      console.log('[JOIN PAGE] Received joined_room:', acceptingUsers);

      if (!acceptingUsers) {
        setStatus({
          message: 'Registration is closed for this room.',
          type: 'error'
        });
        setIsJoining(false);
      } else {
        console.log('[JOIN PAGE] Room is accepting users, will submit name');
        // Room accepts users, name will be submitted in the join handler
      }
    };

    // Handle registration status changes
    const handleStatusChanged = (acceptingUsers) => {
      console.log('[JOIN PAGE] Registration status changed:', acceptingUsers);

      if (!acceptingUsers && !isRegistered) {
        setStatus({
          message: 'Registration is now closed for this room.',
          type: 'error'
        });
        setIsJoining(false);
      } else if (acceptingUsers && !isRegistered) {
        setStatus({
          message: 'Registration is now open!',
          type: 'success'
        });
      }
    };

    // Handle successful registration
    const handleRegistrationSuccess = (registeredName) => {
      console.log('[JOIN PAGE] Registration successful:', registeredName);
      setIsRegistered(true);
      setIsJoining(false);
      setStatus({
        message: `Welcome, ${registeredName}!`,
        type: 'success'
      });
    };

    // Handle error messages
    const handleError = (msg) => {
      console.log('[JOIN PAGE] Error:', msg);
      setStatus({ message: msg, type: 'error' });
      setIsJoining(false);
    };

    socket.on('joined_room', handleJoinedRoom);
    socket.on('registration_status_changed', handleStatusChanged);
    socket.on('registration_success', handleRegistrationSuccess);
    socket.on('error_message', handleError);

    return () => {
      socket.off('joined_room', handleJoinedRoom);
      socket.off('registration_status_changed', handleStatusChanged);
      socket.off('registration_success', handleRegistrationSuccess);
      socket.off('error_message', handleError);
    };
  }, [socket, isRegistered]);

  const handleJoin = async () => {
    const trimmedRoom = roomCode.trim().toUpperCase();
    const trimmedName = name.trim();

    console.log('[JOIN PAGE] Join button clicked:', { trimmedRoom, trimmedName });

    if (!trimmedRoom) {
      setStatus({ message: 'Please enter a Room Code', type: 'error' });
      return;
    }

    if (!trimmedName) {
      setStatus({ message: 'Please enter your name', type: 'error' });
      return;
    }

    if (!isConnected) {
      setStatus({ message: 'Connecting to server...', type: 'error' });
      return;
    }

    setIsJoining(true);
    setStatus({ message: '', type: '' });

    console.log('[JOIN PAGE] Emitting join_room:', trimmedRoom);

    // Join the room first
    socket.emit('join_room', trimmedRoom);

    // Wait a bit for the joined_room response, then submit name
    setTimeout(() => {
      console.log('[JOIN PAGE] Emitting submit_name:', { name: trimmedName, roomCode: trimmedRoom });
      socket.emit('submit_name', { name: trimmedName, roomCode: trimmedRoom });
    }, 200);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleJoin();
    }
  };

  if (isRegistered) {
    return (
      <div className="join-container">
        <div className="success-view">
          <h1>You're In! 🎉</h1>
          <p>Watch the big screen to see if you win.</p>
          <div className="success-emoji">🎊</div>
        </div>
      </div>
    );
  }

  return (
    <div className="join-container">
      <div className="join-form">
        <h1>Join the Game</h1>
        <p>Enter your name to participate</p>

        <input
          type="text"
          placeholder="Room Code"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          onKeyPress={handleKeyPress}
          maxLength={6}
          disabled={isJoining}
          className="room-input"
        />

        <input
          type="text"
          placeholder="Your Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyPress={handleKeyPress}
          maxLength={15}
          disabled={isJoining}
          className="name-input"
        />

        <button
          onClick={handleJoin}
          disabled={isJoining || !isConnected}
          className="join-button"
        >
          {isJoining ? 'Joining...' : 'Join Now'}
        </button>

        {!isConnected && (
          <div className="status-message error">
            Connecting to server...
          </div>
        )}

        {status.message && (
          <div className={`status-message ${status.type}`}>
            {status.message}
          </div>
        )}
      </div>
    </div>
  );
};

export default JoinPage;
