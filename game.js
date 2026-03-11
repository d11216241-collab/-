/**
 * Gomoku (五子棋) — Free rules
 *
 * Rules:
 *  - 15×15 board, pieces placed on intersections
 *  - Black moves first, players alternate
 *  - First to form an unbroken line of 5 or more wins
 *    (horizontal, vertical, or either diagonal)
 *  - No forbidden moves (free rules)
 *  - Full board with no winner → draw
 */

const BOARD_SIZE = 15;   // 15×15 intersections
const WIN_LEN   = 5;     // pieces in a row needed to win
const CELL_SIZE = 40;    // pixels between adjacent intersections

// Direction vectors for win-checking: right, down, down-right, down-left
const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

// ── State ────────────────────────────────────────────────────────────────────

let board       = [];   // 2-D array: null | 'black' | 'white'
let currentPlayer = 'black';
let gameOver    = false;
let moveCount   = 0;

// ── DOM refs ─────────────────────────────────────────────────────────────────

const boardEl        = document.getElementById('board');
const statusEl       = document.getElementById('status-bar');
const btnRestart     = document.getElementById('btn-restart');
const piecePreviewEl = document.getElementById('current-piece-preview');

// ── Initialisation ───────────────────────────────────────────────────────────

function initBoard() {
  board         = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  currentPlayer = 'black';
  gameOver      = false;
  moveCount     = 0;

  renderBoard();
  updateStatus();
  updatePiecePreview();
}

function renderBoard() {
  boardEl.innerHTML = '';

  const totalPx = (BOARD_SIZE - 1) * CELL_SIZE;
  boardEl.style.width  = `${totalPx}px`;
  boardEl.style.height = `${totalPx}px`;
  boardEl.style.setProperty('--cell-size', `${CELL_SIZE}px`);

  // SVG grid lines
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('grid-lines');
  svg.setAttribute('width',  totalPx);
  svg.setAttribute('height', totalPx);

  for (let i = 0; i < BOARD_SIZE; i++) {
    const x = i * CELL_SIZE;
    // vertical line
    const vLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    vLine.setAttribute('x1', x); vLine.setAttribute('y1', 0);
    vLine.setAttribute('x2', x); vLine.setAttribute('y2', totalPx);
    vLine.setAttribute('stroke', '#8b5e1a');
    vLine.setAttribute('stroke-width', '1');
    svg.appendChild(vLine);

    // horizontal line
    const hLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    hLine.setAttribute('x1', 0);      hLine.setAttribute('y1', x);
    hLine.setAttribute('x2', totalPx); hLine.setAttribute('y2', x);
    hLine.setAttribute('stroke', '#8b5e1a');
    hLine.setAttribute('stroke-width', '1');
    svg.appendChild(hLine);
  }
  boardEl.appendChild(svg);

  // Star points (天元 + 4 星) for a 15×15 board
  const starPoints = [
    [3, 3], [3, 11], [11, 3], [11, 11], [7, 7],
  ];
  for (const [r, c] of starPoints) {
    const dot = document.createElement('div');
    dot.classList.add('star-point');
    dot.style.left = `${c * CELL_SIZE}px`;
    dot.style.top  = `${r * CELL_SIZE}px`;
    boardEl.appendChild(dot);
  }

  // Intersection click targets
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.style.left = `${c * CELL_SIZE}px`;
      cell.style.top  = `${r * CELL_SIZE}px`;
      cell.dataset.row = r;
      cell.dataset.col = c;

      // Hover ghost piece
      const ghost = document.createElement('div');
      ghost.classList.add('piece-hover', currentPlayer);
      cell.appendChild(ghost);

      cell.addEventListener('click', onCellClick);
      boardEl.appendChild(cell);
    }
  }
}

// ── Game logic ───────────────────────────────────────────────────────────────

function onCellClick(e) {
  if (gameOver) return;

  const r = parseInt(e.currentTarget.dataset.row, 10);
  const c = parseInt(e.currentTarget.dataset.col, 10);

  if (board[r][c] !== null) return;   // occupied

  // Place piece
  board[r][c] = currentPlayer;
  moveCount++;
  placePieceDOM(r, c, currentPlayer);

  // Check win
  const winLine = getWinLine(r, c, currentPlayer);
  if (winLine) {
    gameOver = true;
    highlightWin(winLine);
    statusEl.textContent =
      currentPlayer === 'black' ? '⚫ 黑棋獲勝！' : '⚪ 白棋獲勝！';
    updatePiecePreview();
    return;
  }

  // Check draw
  if (moveCount === BOARD_SIZE * BOARD_SIZE) {
    gameOver = true;
    statusEl.textContent = '平局！棋盤已下滿。';
    updatePiecePreview();
    return;
  }

  // Switch player
  currentPlayer = currentPlayer === 'black' ? 'white' : 'black';
  updateStatus();
  updatePiecePreview();
  updateGhostColors();
}

/**
 * Returns an array of [row, col] pairs for the winning line,
 * or null if the last move didn't create a win.
 */
function getWinLine(row, col, player) {
  for (const [dr, dc] of DIRECTIONS) {
    const line = collectLine(row, col, dr, dc, player);
    if (line.length >= WIN_LEN) return line;
  }
  return null;
}

/**
 * Collects all consecutive cells of the same player along a direction
 * (both ways from the placed stone).
 */
function collectLine(row, col, dr, dc, player) {
  const line = [[row, col]];

  // Positive direction
  for (let step = 1; step < BOARD_SIZE; step++) {
    const r = row + dr * step;
    const c = col + dc * step;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break;
    if (board[r][c] !== player) break;
    line.push([r, c]);
  }

  // Negative direction
  for (let step = 1; step < BOARD_SIZE; step++) {
    const r = row - dr * step;
    const c = col - dc * step;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break;
    if (board[r][c] !== player) break;
    line.push([r, c]);
  }

  return line;
}

// ── DOM updates ───────────────────────────────────────────────────────────────

function placePieceDOM(r, c, color) {
  const cell = getCellEl(r, c);
  // Remove ghost
  const ghost = cell.querySelector('.piece-hover');
  if (ghost) ghost.remove();

  const piece = document.createElement('div');
  piece.classList.add('piece', color);
  cell.appendChild(piece);

  // Disable pointer events on occupied cell
  cell.style.cursor = 'default';
  cell.removeEventListener('click', onCellClick);
}

function highlightWin(line) {
  for (const [r, c] of line) {
    const piece = getCellEl(r, c).querySelector('.piece');
    if (piece) piece.classList.add('winning');
  }
}

function getCellEl(r, c) {
  return boardEl.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
}

function updateStatus() {
  statusEl.textContent =
    currentPlayer === 'black' ? '⚫ 黑棋回合' : '⚪ 白棋回合';
}

function updatePiecePreview() {
  if (gameOver) {
    piecePreviewEl.className = 'piece';  // hide
    return;
  }
  piecePreviewEl.className = `piece ${currentPlayer}`;
}

function updateGhostColors() {
  const ghosts = boardEl.querySelectorAll('.piece-hover');
  ghosts.forEach((g) => {
    g.classList.remove('black', 'white');
    g.classList.add(currentPlayer);
  });
}

// ── Restart ───────────────────────────────────────────────────────────────────

btnRestart.addEventListener('click', initBoard);

// ── Start ─────────────────────────────────────────────────────────────────────

initBoard();
