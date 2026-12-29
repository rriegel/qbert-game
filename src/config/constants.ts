// Game dimensions
export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

// Pyramid configuration
export const PYRAMID_ROWS = 7;
export const CUBE_WIDTH = 64;
export const CUBE_HEIGHT = 32;
export const ORIGIN_X = GAME_WIDTH / 2;
export const ORIGIN_Y = 100;

// Render layering (Phaser depth). Every object class owns a disjoint band so
// two classes can never tie and fall back to display-list creation order.
// Bands are spaced far wider than DEPTH_ROW_STRIDE * PYRAMID_ROWS so even
// off-board rows (hop-off targets, spawns) stay inside their own band.
export const DEPTH = {
  CUBE_BASE: 0,        // pyramid cubes, back (row 0) to front (row 6)
  POWERUP_BASE: 1000,  // powerups — always above the whole pyramid
  ENTITY_BASE: 2000,   // enemies + player — above the board and powerups
  SHIELD_BASE: 3000,   // player shield aura
  RIDE_BASE: 4000,     // player while a disc ride tween owns it
  UI_BASE: 5000        // HUD, floating text, notifications, banners
} as const;

// Row offset inside a band so front rows draw above rows behind them.
export const DEPTH_ROW_STRIDE = 10;

// Tie-breakers for objects of the same band on the same row.
export const DEPTH_SUBLAYER = {
  DISK: 5,   // discs above buff powerups on the same row
  PLAYER: 5  // player above enemies on the same row
} as const;

// Colors
export const COLORS = {
  BACKGROUND_TOP: 0x1a0a2e,
  BACKGROUND_BOTTOM: 0x0d0221,
  CUBE_START: 0x2196F3,      // Blue
  CUBE_MID: 0xFFC107,        // Yellow
  CUBE_TARGET: 0x4CAF50,     // Green
  QBERT: 0xFF6D00,           // Orange
  RED_BALL: 0xF44336,        // Red
  COILY: 0x9C27B0,           // Purple
  SLICK_SAM: 0x8BC34A,       // Light green
  SHIELD: 0x03A9F4,          // Cyan
  SLOW_MO: 0xFFEB3B,         // Yellow
  PAINTBRUSH: 0xE91E63,      // Pink
  UI_TEXT: 0xFFFFFF,         // White
  UI_ACCENT: 0xFF6D00        // Orange
};

// Player
export const PLAYER_HOP_DURATION = 300;
export const PLAYER_START_LIVES = 3;
// Brief grace after the player is placed on a cube without moving there
// himself: respawning after a life loss, or arriving on the top cube via a
// disc ride (a spawning enemy may be sitting on (0, 0) at that moment).
export const INVULNERABILITY_DURATION_MS = 1500;

// Discs (classic floating platforms beside the pyramid)
export const DISC_RIDE_DURATION = 1200; // ms to ride from edge cube to top
export const DISC_STAND_OFFSET = 15;    // px player sits above disc center
export const DISC_SPAWN = {
  leftRow: 3,   // left disc boardable from (3,0) via up-left hop
  rightRow: 4   // right disc boardable from (4,4) via up-right hop
};

// Scoring
export const SCORE_CUBE_COLOR = 25;
export const SCORE_LEVEL_BONUS = 250;
export const SCORE_POWERUP = 100;
export const SCORE_ENEMY_DEFEAT = 500;

// Level configurations - each level has different requirements
export const LEVEL_CONFIGS = [
  { targetColorIndex: 1 },  // Level 1: 1 hop per cube (blue → yellow)
  { targetColorIndex: 2 },  // Level 2: 2 hops per cube (blue → green)
  { targetColorIndex: 3 },  // Level 3: 3 hops per cube (blue → purple)
  { targetColorIndex: 1 },  // Level 4: 1 hop per cube (blue → yellow) - easier after hard level
  { targetColorIndex: 2 },  // Level 5: 2 hops per cube
];

// Cube color palette (in order of progression)
export const CUBE_COLORS = [
  0x2196F3,  // 0: Blue (start)
  0xFFC107,  // 1: Yellow
  0x4CAF50,  // 2: Green
  0x9C27B0,  // 3: Purple
];
