// Utility functions for wheel operations

// Color palette for wheel segments
export const COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#10b981', '#3b82f6',
  '#f59e0b', '#84cc16', '#06b6d4', '#d946ef'
];

// Easing function for smooth spin animation
export const easeOutCubic = (t) => {
  return 1 - Math.pow(1 - t, 3);
};

// Draw the wheel on canvas
export const drawWheel = (canvas, items, currentRotation, colors = COLORS) => {
  if (!canvas || items.length === 0) return;

  const ctx = canvas.getContext('2d');
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = canvas.width / 2 - 10;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const step = (2 * Math.PI) / items.length;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(currentRotation);

  items.forEach((item, i) => {
    const startAngle = i * step;
    const endAngle = (i + 1) * step;
    const color = colors[i % colors.length];

    // Draw segment
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.fillStyle = color;
    ctx.fill();

    // Draw text with truncation for long items
    ctx.save();
    ctx.rotate(startAngle + step / 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Arial';

    // Calculate maximum text width (90% of radius to prevent overflow)
    const maxWidth = radius * 0.7;
    let displayText = item;

    // Measure and truncate if needed
    let textWidth = ctx.measureText(displayText).width;
    if (textWidth > maxWidth) {
      // Truncate with ellipsis
      while (textWidth > maxWidth && displayText.length > 0) {
        displayText = displayText.slice(0, -1);
        textWidth = ctx.measureText(displayText + '...').width;
      }
      displayText += '...';
    }

    ctx.fillText(displayText, radius - 20, 10);
    ctx.restore();
  });

  // Draw borders between segments after all segments are filled
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  items.forEach((item, i) => {
    const angle = i * step;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(
      Math.cos(angle) * radius,
      Math.sin(angle) * radius
    );
    ctx.stroke();
  });

  ctx.restore();
};

// Determine the winner based on final rotation
export const determineWinner = (items, finalRotation) => {
  const step = (2 * Math.PI) / items.length;
  let angleAtTop = (1.5 * Math.PI - finalRotation) % (2 * Math.PI);
  if (angleAtTop < 0) angleAtTop += 2 * Math.PI;

  const winningIndex = Math.floor(angleAtTop / step);
  return items[winningIndex];
};

// Generate a random room code
export const generateRoomCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};
