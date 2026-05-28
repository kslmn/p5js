/**
 * Heavenly Descent (하늘 정원) - An Emotional 2D Vertical Platformer
 * Designed for the p5.js Web Editor.
 * 
 * Game Concept:
 * A dead cat becomes a ghost in heaven and tries to descend back to Earth to reunite with its owner.
 * As she collects memory fragments, she slowly regains her physical cat form (opacity and colors change).
 * 
 * Controls:
 * - Mouse movement: Moves the cat horizontally (smooth physics-based easing).
 * - SPACEBAR: Jump (only after landing on a white cloud).
 * - ENTER: Start game (from start screen).
 * - R: Restart game.
 */

// --- GAME STATE VARIABLES ---
let gameState = 'START'; // 'START', 'PLAYING', 'GAMEOVER', 'ENDING'
let player;
let platforms = [];
let memoryItems = [];
let trashItems = [];
let particles;

// Camera vertical position (only scrolls down, never up)
let cameraY = 0;
let targetCameraY = 0;
const earthY = 7500; // World coordinate for Earth ground (depth = 0m)

// Visual juice
let screenShake = 0;
let flashOverlayAlpha = 0;
let warningTimer = 0; // Timer for going too far upward off-screen

// Background assets generated procedurally
let stars = [];
let cityBuildings = [];
let mountains = [];

// Memory Narrative Text System
let activeMemoryText = "";
let memoryTextTimer = 0;
const memoryTexts = [
  "I remember the warm touch of your hands...",
  "I remember the quiet sound of your breathing at night...",
  "I remember how you called my name: 'Nabi'...",
  "I remember the afternoon sun we used to share by the window...",
  "I remember the taste of the fresh water you gave me...",
  "I remember the soft red collar you bought for me...",
  "I remember how you cried when I had to leave...",
  "I remember your warm tears falling on my fur...",
  "I remember promising you I'd find my way back...",
  "I remember everything now. I am coming home to you..."
];

// Ending Cinematic sequencing
let endingStage = 0; // 0: cat landing/walking, 1: reunion, 2: credits
let endingTimer = 0;
let ownerSilhouetteX = 400; // X position of the owner bench
let ownerHeadAngle = 0;

// ==========================================
// P5.JS STANDARD FUNCTIONS
// ==========================================

function setup() {
  // Create a 600x800 canvas inside the HTML container
  let canvas = createCanvas(600, 800);
  canvas.parent('game-container');
  
  // Set text alignments
  textAlign(CENTER, CENTER);
  
  // Generate background elements once
  generateBackgroundStars();
  generateDistantLandscapes();
  
  // Initialize particles
  particles = new ParticleSystem();
  
  // Initialize the game
  resetGame();
}

function draw() {
  // Apply Screen Shake if active
  push();
  if (screenShake > 0.1) {
    let dx = random(-screenShake, screenShake);
    let dy = random(-screenShake, screenShake);
    translate(dx, dy);
    screenShake *= 0.85; // Easing out
  }
  
  // Draw scene based on state machine
  if (gameState === 'START') {
    drawStartScene();
  } else if (gameState === 'PLAYING') {
    drawPlayingScene();
  } else if (gameState === 'GAMEOVER') {
    drawGameOverScene();
  } else if (gameState === 'ENDING') {
    drawEndingScene();
  }
  
  pop();
  
  // Draw damage screen flash
  if (flashOverlayAlpha > 0) {
    noStroke();
    fill(220, 50, 50, flashOverlayAlpha);
    rect(0, 0, width, height);
    flashOverlayAlpha -= 10; // Fade out rapidly
  }
}

function keyPressed() {
  if (gameState === 'START') {
    if (keyCode === ENTER) {
      gameState = 'PLAYING';
      resetGame();
    }
  } else if (gameState === 'PLAYING') {
    if (key === ' ' || keyCode === 32) {
      player.jump();
    }
  } else if (gameState === 'GAMEOVER') {
    if (key === 'r' || key === 'R') {
      gameState = 'PLAYING';
      resetGame();
    }
  } else if (gameState === 'ENDING') {
    if (key === 'r' || key === 'R') {
      gameState = 'START';
    }
  }
}

// ==========================================
// GAME CORE CONTROLLERS
// ==========================================

function resetGame() {
  player = new Player(width / 2, 100);
  platforms = [];
  memoryItems = [];
  trashItems = [];
  particles.clear();
  
  cameraY = 0;
  targetCameraY = 0;
  warningTimer = 0;
  
  activeMemoryText = "";
  memoryTextTimer = 0;
  
  endingStage = 0;
  endingTimer = 0;
  
  // Add first landing platform under player
  platforms.push(new Platform(width / 2, 200, 130, 24, 'normal'));
  
  // Procedurally generate a few starting platforms below
  lastSpawnY = 200;
  for (let i = 0; i < 5; i++) {
    spawnNextPlatform();
  }
}

let lastSpawnY = 200;

function spawnNextPlatform() {
  // Increase last spawn point
  lastSpawnY += random(120, 160);
  
  // Stop spawning if we are close to the ground
  if (lastSpawnY > earthY - 450) {
    return;
  }
  
  let px = random(80, width - 80);
  let pw = random(85, 120);
  let ph = 20;
  
  // Platform Type: ~80% normal, ~20% hazard
  let type = (random() < 0.2) ? 'hazard' : 'normal';
  
  platforms.push(new Platform(px, lastSpawnY, pw, ph, type));
  
  // Spawn Items on top of Normal Clouds
  if (type === 'normal') {
    let rand = random();
    if (rand < 0.25) {
      // Spawn Memory Fragment
      memoryItems.push(new MemoryItem(px + random(-20, 20), lastSpawnY - 40));
    } else if (rand < 0.40) {
      // Spawn Trash
      trashItems.push(new TrashItem(px + random(-25, 25), lastSpawnY - 35));
    }
  }
}

// Procedurally generate stars for parallax
function generateBackgroundStars() {
  stars = [];
  for (let i = 0; i < 70; i++) {
    stars.push({
      x: random(width),
      y: random(height),
      size: random(1, 3.5),
      twinkleSpeed: random(0.01, 0.04),
      phase: random(TWO_PI)
    });
  }
}

// Generate buildings and mountain silhouettes for Earth
function generateDistantLandscapes() {
  mountains = [];
  for (let i = 0; i < 15; i++) {
    mountains.push({
      x: map(i, 0, 14, -50, width + 50),
      h: random(80, 160),
      w: random(150, 300)
    });
  }
  
  cityBuildings = [];
  for (let i = 0; i < 25; i++) {
    cityBuildings.push({
      x: random(-20, width + 20),
      w: random(40, 90),
      h: random(100, 280),
      hasLights: random() < 0.7
    });
  }
}

// Calculate background gradient colors based on depth
function getBackgroundGradient(depth) {
  let topColor, bottomColor;
  
  if (depth > 700) {
    // 1000m to 700m: Heavenly Deep Purple & Starry Indigo
    let t = map(depth, 1000, 700, 0, 1);
    topColor = lerpColor(color('#080718'), color('#110a26'), t);
    bottomColor = lerpColor(color('#150a24'), color('#28143d'), t);
  } else if (depth > 400) {
    // 700m to 400m: Twilight Deep Pink & Violet
    let t = map(depth, 700, 400, 0, 1);
    topColor = lerpColor(color('#110a26'), color('#241133'), t);
    bottomColor = lerpColor(color('#28143d'), color('#5d2a63'), t);
  } else if (depth > 150) {
    // 400m to 150m: Soft Sunset Orange & Warm Coral
    let t = map(depth, 400, 150, 0, 1);
    topColor = lerpColor(color('#241133'), color('#4f1947'), t);
    bottomColor = lerpColor(color('#5d2a63'), color('#db6767'), t);
  } else {
    // 150m to 0m: Slate Blue Dusk to Evening City Lights glow
    let t = map(depth, 150, 0, 0, 1);
    topColor = lerpColor(color('#4f1947'), color('#121626'), t);
    bottomColor = lerpColor(color('#db6767'), color('#2a3754'), t);
  }
  
  return { top: topColor, bottom: bottomColor };
}

// Helper to draw a full-screen vertical color gradient
function drawGradientBackground(topC, bottomC) {
  noFill();
  for (let y = 0; y < height; y += 4) {
    let inter = map(y, 0, height, 0, 1);
    let c = lerpColor(topC, bottomC, inter);
    stroke(c);
    strokeWeight(4);
    line(0, y, width, y);
  }
}

// ==========================================
// SCENE DRAWERS
// ==========================================

// 1. START SCENE
function drawStartScene() {
  // Sky Gradient (stationary deep space)
  drawGradientBackground(color('#070716'), color('#150b29'));
  
  // Floating stars
  drawAmbientStars();
  
  // Glowing Title
  push();
  drawingContext.shadowBlur = 20;
  drawingContext.shadowColor = color(160, 220, 255, 180);
  fill(255);
  noStroke();
  textSize(42);
  textFont('Outfit');
  text("HEAVENLY DESCENT", width / 2, 160);
  
  drawingContext.shadowBlur = 10;
  drawingContext.shadowColor = color(255, 180, 200, 120);
  fill(255, 220, 230);
  textSize(24);
  textFont('Gamja Flower');
  text("하늘 정원 - Nabi's Journey Home", width / 2, 215);
  pop();
  
  // Floating Ghost Cat Demo in the center
  let demoY = 320 + sin(frameCount * 0.05) * 15;
  drawGhostCatSilhouette(width / 2, demoY);
  
  // Box Container for Narrative & Instructions
  rectMode(CENTER);
  fill(20, 20, 45, 150);
  stroke(255, 255, 255, 30);
  strokeWeight(1);
  drawingContext.shadowBlur = 15;
  drawingContext.shadowColor = color(0, 0, 0, 100);
  rect(width / 2, 530, 480, 260, 12);
  
  // Story Text
  textFont('Outfit');
  fill(225, 230, 250);
  noStroke();
  textSize(14);
  textAlign(LEFT, TOP);
  let story = "Nabi was a beloved cat. One day, her time on Earth ended...\n" +
               "Now a lingering ghost in Heaven, she looks down and sees\n" +
               "her owner crying on a bench. Nabi decides to descend back\n" +
               "to Earth to deliver one last warm goodbye.";
  text(story, width / 2 - 220, 420);
  
  // Divider
  stroke(255, 255, 255, 25);
  line(width / 2 - 220, 495, width / 2 + 220, 495);
  noStroke();
  
  // Instructions
  fill(190, 205, 245);
  textSize(12);
  let insts = "• Move MOUSE left/right to steer Nabi smoothly\n" +
              "• Press SPACEBAR to jump from fluffy white clouds\n" +
              "• AVOID red storm clouds - they launch you back up!\n" +
              "• Collect yellow star fragments to regain your physical form\n" +
              "• Avoid dark trash items that damage Nabi's spirit";
  text(insts, width / 2 - 220, 510);
  
  // Action Prompt (flickering)
  textAlign(CENTER, CENTER);
  textFont('Gamja Flower');
  let alphaPrompt = map(sin(frameCount * 0.1), -1, 1, 100, 255);
  fill(255, 255, 255, alphaPrompt);
  textSize(24);
  text("Press [ ENTER ] to begin your descent...", width / 2, 700);
}

// Helper to draw a glowing ghost silhouette on start menu
function drawGhostCatSilhouette(x, y) {
  push();
  translate(x, y);
  scale(1.2);
  
  let bob = sin(frameCount * 0.05) * 5;
  translate(0, bob);
  
  // Tail wave
  push();
  translate(-14, 2);
  rotate(sin(frameCount * 0.08) * 0.3);
  noFill();
  stroke(180, 245, 255, 120);
  strokeWeight(6);
  bezier(0, 0, -10, -5, -15, 5, -22, -8);
  pop();
  
  // Body
  noStroke();
  fill(180, 245, 255, 80);
  drawingContext.shadowBlur = 20;
  drawingContext.shadowColor = color(100, 220, 255, 180);
  ellipse(0, 0, 32, 22);
  
  // Head
  ellipse(10, -8, 20, 18);
  triangle(2, -14, 4, -24, 9, -16);
  triangle(12, -16, 17, -24, 19, -13);
  
  // Sleeping eyes
  stroke(80, 180, 220, 150);
  strokeWeight(1.5);
  noFill();
  arc(12, -8, 4, 3, PI, 0);
  arc(18, -8, 4, 3, PI, 0);
  
  // Sparkles
  if (frameCount % 12 === 0) {
    particles.add(new Particle(random(-20, 20), random(-15, 15), 'sparkle'));
  }
  particles.update();
  particles.draw();
  
  pop();
}

// 2. MAIN GAMEPLAY SCENE
function drawPlayingScene() {
  // Update Physics
  player.update();
  
  // Smoothly scroll camera down, never up
  let targetCam = player.y - height * 0.35;
  if (targetCam > cameraY) {
    cameraY = lerp(cameraY, targetCam, 0.08);
  }
  
  // Infinite platform generation check
  while (lastSpawnY < cameraY + height + 200 && lastSpawnY < earthY - 450) {
    spawnNextPlatform();
  }
  
  // Check Collisions
  for (let plat of platforms) {
    player.checkPlatformCollision(plat);
  }
  
  for (let item of memoryItems) {
    if (!item.collected && item.checkCollision(player)) {
      player.collectMemory();
    }
  }
  
  for (let trash of trashItems) {
    if (!trash.collected && trash.checkCollision(player)) {
      player.takeDamage();
    }
  }
  
  // Garbage collect offscreen items/platforms to optimize
  platforms = platforms.filter(p => p.y > cameraY - 100);
  memoryItems = memoryItems.filter(m => m.y > cameraY - 100 && !m.collected);
  trashItems = trashItems.filter(t => t.y > cameraY - 100 && !t.collected);
  
  // Calculate depth: maps player Y from starting (100) to ground (earthY) as 1000m down to 0m
  let currentDepth = max(0, floor(map(player.y, 100, earthY, 1000, 0)));
  
  // Transition background color based on depth
  let gradColors = getBackgroundGradient(currentDepth);
  drawGradientBackground(gradColors.top, gradColors.bottom);
  
  // Parallax Stars in screen space
  drawAmbientStars();
  
  // Earth Silhouette Scrolling (appears when close to bottom)
  if (player.y > earthY - height * 1.5) {
    drawEarthSilhouettes();
  }
  
  // Update & Draw Game Entities (translated by Camera Y)
  push();
  translate(0, -cameraY);
  
  // Draw ground if close to bottom
  drawGround();
  
  // Platforms
  for (let plat of platforms) {
    plat.update();
    plat.draw();
  }
  
  // Items
  for (let item of memoryItems) {
    item.update();
    item.draw();
  }
  
  for (let trash of trashItems) {
    trash.update();
    trash.draw();
  }
  
  // Particles
  particles.update();
  particles.draw();
  
  // Player
  player.draw();
  
  pop();
  
  // Draw HUD & Warnings (screen space)
  drawHUD(currentDepth);
  drawOffscreenWarning();
  drawMemorySnippetOverlay();
  
  // Trigger transition to Ending Scene once player lands on Earth
  if (player.y >= earthY - player.radius) {
    player.vy = 0;
    player.vx = 0;
    gameState = 'ENDING';
    endingStage = 0;
    endingTimer = 0;
  }
}

// Draw twinkling stars relative to camera for infinite scroll parallax
function drawAmbientStars() {
  for (let s of stars) {
    let relativeY = (s.y - cameraY * 0.3) % height;
    if (relativeY < 0) relativeY += height;
    
    // Twinkling alpha
    let twinkle = map(sin(frameCount * s.twinkleSpeed + s.phase), -1, 1, 60, 240);
    noStroke();
    fill(255, 255, 240, twinkle);
    ellipse(s.x, relativeY, s.size, s.size);
  }
}

// Silhouettes of distant mountains and city skylines when approaching Earth
function drawEarthSilhouettes() {
  push();
  // Parallax translation: moves up into view as camera Y gets very large
  let relativeLandscapeY = earthY - cameraY;
  
  // 1. Distant Mountains (Dark Indigo Outline)
  fill(25, 22, 54);
  noStroke();
  for (let m of mountains) {
    // Draw mountain as simple triangle
    triangle(m.x - m.w/2, relativeLandscapeY, m.x, relativeLandscapeY - m.h, m.x + m.w/2, relativeLandscapeY);
  }
  
  // 2. City Buildings (Slate Dusk Silhouette)
  fill(36, 42, 74);
  for (let b of cityBuildings) {
    let by = relativeLandscapeY - b.h;
    rect(b.x, by, b.w, b.h + 200);
    
    // Tiny glowing yellow window lights
    if (b.hasLights) {
      fill(255, 235, 140, 180);
      let cols = floor(b.w / 16);
      let rows = floor(b.h / 24);
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          if (sin(c * r + b.x) > -0.2) { // randomized pattern
            rect(b.x + 8 + c * 14, by + 12 + r * 20, 6, 8, 1);
          }
        }
      }
      fill(36, 42, 74); // restore building color
    }
  }
  
  // 3. Silhouette trees closer to ground
  fill(16, 20, 41);
  for (let i = 0; i < 8; i++) {
    let tx = i * 90 + 30;
    let ty = relativeLandscapeY;
    // Trunk
    rect(tx - 3, ty - 30, 6, 30);
    // Leaves
    ellipse(tx, ty - 45, 30, 45);
    ellipse(tx - 10, ty - 38, 25, 35);
    ellipse(tx + 10, ty - 38, 25, 35);
  }
  
  pop();
}

// The green grassy ground at the very bottom
function drawGround() {
  if (player.y > earthY - height) {
    push();
    noStroke();
    
    // Draw deep grassy field
    fill(14, 25, 41); // very dark teal-black ground color
    rect(0, earthY, width, height);
    
    // Top grass layer
    fill(24, 45, 56);
    rect(0, earthY, width, 12);
    
    // Draw stylized grass blades
    stroke(24, 45, 56);
    strokeWeight(2);
    for (let x = 0; x < width; x += 8) {
      let h = sin(x * 0.1) * 4 + 8;
      line(x, earthY, x - 2, earthY - h);
    }
    
    // Bench silhouette on the right side
    noStroke();
    fill(10, 15, 30);
    // Legs
    rect(ownerSilhouetteX - 35, earthY - 14, 4, 14);
    rect(ownerSilhouetteX + 35, earthY - 14, 4, 14);
    // Seat
    rect(ownerSilhouetteX, earthY - 16, 80, 5, 2);
    // Back support
    rect(ownerSilhouetteX - 35, earthY - 28, 4, 14);
    rect(ownerSilhouetteX, earthY - 30, 80, 5, 2);
    
    pop();
  }
}

// Render Hearts, Depth, and Memory Progress Bar
function drawHUD(depth) {
  // 1. Draw Hearts (Health)
  push();
  translate(30, 30);
  for (let i = 0; i < 3; i++) {
    if (i < player.hearts) {
      // Draw Red Heart
      fill(235, 75, 75);
      stroke(255, 255, 255, 80);
      strokeWeight(1);
      drawingContext.shadowBlur = 8;
      drawingContext.shadowColor = color(235, 75, 75, 150);
      drawHeartShape(i * 28, 0, 14);
    } else {
      // Draw Hollow Grey Heart
      fill(50, 50, 60, 150);
      stroke(150, 150, 160, 100);
      strokeWeight(1.5);
      drawingContext.shadowBlur = 0;
      drawHeartShape(i * 28, 0, 14);
    }
  }
  pop();
  
  // 2. Draw Depth Counter
  push();
  fill(255);
  noStroke();
  textFont('Outfit');
  textSize(22);
  text(depth.toLocaleString() + " m", width / 2, 35);
  
  textSize(10);
  fill(200, 210, 240, 150);
  text("ALTITUDE TO OWNER", width / 2, 53);
  pop();
  
  // 3. Draw Memory Progress Bar
  push();
  let barWidth = 140;
  let barHeight = 14;
  let barX = width - 170;
  let barY = 25;
  
  // Text label
  textAlign(RIGHT, CENTER);
  textFont('Outfit');
  textSize(12);
  fill(225, 235, 255, 200);
  text("Memories", barX - 10, barY + barHeight/2);
  
  // Background bar
  rectMode(CORNER);
  fill(20, 20, 40, 150);
  stroke(255, 255, 255, 20);
  rect(barX, barY, barWidth, barHeight, 7);
  
  // Filled bar with glowing gradient colors
  if (player.memory > 0) {
    let fillW = barWidth * player.memory;
    noStroke();
    let colStart = color(100, 220, 255);
    let colEnd = color(255, 215, 0);
    let colActive = lerpColor(colStart, colEnd, player.memory);
    
    fill(colActive);
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = colActive;
    rect(barX, barY, fillW, barHeight, 7);
  }
  
  // Percentage label inside/next to bar
  textAlign(LEFT, CENTER);
  fill(255);
  noStroke();
  textSize(10);
  drawingContext.shadowBlur = 0;
  text(floor(player.memory * 100) + "%", barX + barWidth + 8, barY + barHeight/2);
  
  pop();
}

// Procedurally draws a clean vector heart
function drawHeartShape(x, y, size) {
  beginShape();
  vertex(x, y - size/4);
  bezierVertex(x - size/2, y - size, x - size, y - size/3, x, y + size/2);
  bezierVertex(x + size, y - size/3, x + size/2, y - size, x, y - size/4);
  endShape(CLOSE);
}

// If player gets bounced above the camera view (offscreen top), trigger warning countdown
function drawOffscreenWarning() {
  if (player.y < cameraY) {
    warningTimer++;
    
    // Warning vignette (red glowing borders)
    let maxWarningTime = 75; // 1.25s
    let intensity = map(warningTimer, 0, maxWarningTime, 30, 180);
    noFill();
    stroke(220, 50, 50, intensity);
    strokeWeight(24);
    rect(0, 0, width, height);
    
    // Warning Text
    push();
    textAlign(CENTER, CENTER);
    textFont('Gamja Flower');
    fill(255, 200, 200, 220 + sin(frameCount * 0.15) * 35);
    textSize(24);
    text("Losing connection to Earth... Fall back down!", width / 2, 120);
    
    // Small indicator pointing down where the player is horizontally
    fill(255, 50, 50, 200);
    noStroke();
    triangle(player.x, 150, player.x - 8, 140, player.x + 8, 140);
    pop();
    
    // If timer exceeds limit, trigger game over (cat faded back into heaven)
    if (warningTimer > maxWarningTime) {
      gameState = 'GAMEOVER';
      particles.clear();
    }
  } else {
    // Reset warning timer once player descends back into view
    warningTimer = 0;
  }
}

// Fades memory snippets on screen
function drawMemorySnippetOverlay() {
  if (memoryTextTimer > 0) {
    memoryTextTimer--;
    
    let alphaVal = 255;
    if (memoryTextTimer > 150) {
      alphaVal = map(memoryTextTimer, 180, 150, 0, 255);
    } else if (memoryTextTimer < 35) {
      alphaVal = map(memoryTextTimer, 35, 0, 255, 0);
    }
    
    push();
    rectMode(CENTER);
    fill(10, 10, 25, alphaVal * 0.7);
    stroke(255, 235, 130, alphaVal * 0.3);
    strokeWeight(1);
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = color(0, 0, 0, alphaVal * 0.4);
    rect(width / 2, height - 120, 480, 60, 8);
    
    textFont('Gamja Flower');
    fill(255, 248, 220, alphaVal);
    noStroke();
    textSize(20);
    text(activeMemoryText, width / 2, height - 120);
    pop();
  }
}

// 3. GAME OVER SCENE
function drawGameOverScene() {
  // Starry background
  drawGradientBackground(color('#0a071a'), color('#19122e'));
  drawAmbientStars();
  
  // Curled up sleeping ghost cat in the center (fade back to heaven)
  push();
  translate(width / 2, height / 2 - 80);
  scale(1.3);
  
  // Soft pulse
  let sizePulse = sin(frameCount * 0.04) * 2;
  
  drawingContext.shadowBlur = 25;
  drawingContext.shadowColor = color(100, 220, 255, 150);
  fill(180, 245, 255, 90 + sin(frameCount * 0.04) * 20);
  noStroke();
  
  // Curled body
  ellipse(0, 5, 42 + sizePulse, 32 + sizePulse);
  // Head tucked in
  ellipse(12, 0, 24, 22);
  // Cute ears folded
  triangle(6, -8, 6, -16, 12, -10);
  triangle(14, -9, 17, -17, 19, -9);
  
  // Sparkles drifting up from body
  if (frameCount % 20 === 0) {
    particles.add(new Particle(random(-20, 20), 0, 'sparkle'));
  }
  particles.update();
  particles.draw();
  pop();
  
  // Game Over Typography
  push();
  noStroke();
  fill(255, 210, 215);
  textFont('Outfit');
  textSize(36);
  text("LOST IN THE CLOUDS", width / 2, height / 2 + 50);
  
  textFont('Gamja Flower');
  fill(200, 210, 240);
  textSize(22);
  text("Nabi's spirit faded back into heaven.", width / 2, height / 2 + 95);
  
  // Stats
  let depthRemaining = max(0, floor(map(player.y, 100, earthY, 1000, 0)));
  fill(170, 180, 215);
  textSize(16);
  textFont('Outfit');
  text(`Altitude remaining: ${depthRemaining}m`, width / 2, height / 2 + 145);
  text(`Memories recovered: ${floor(player.memory * 100)}%`, width / 2, height / 2 + 170);
  
  // Reset prompt
  let alphaPrompt = map(sin(frameCount * 0.1), -1, 1, 100, 255);
  fill(255, 255, 255, alphaPrompt);
  textFont('Gamja Flower');
  textSize(24);
  text("Press [ R ] to restart the descent...", width / 2, height - 120);
  pop();
}

// 4. ENDING SCENE (REUNION CINEMATIC)
function drawEndingScene() {
  // Sunset Twilight sky (orange, peach, magenta, soft blue)
  drawGradientBackground(color('#201a3d'), color('#d17156'));
  
  // Draw landscapes fixed on screen
  push();
  noStroke();
  
  // Distant mountains
  fill(45, 25, 51);
  for (let m of mountains) {
    triangle(m.x - m.w/2, height - 120, m.x, height - 120 - m.h * 0.7, m.x + m.w/2, height - 120);
  }
  
  // Grass ground
  fill(24, 18, 38);
  rect(0, height - 120, width, 120);
  
  // Tiny bench silhouette
  fill(10, 8, 20);
  let bx = ownerSilhouetteX;
  let by = height - 120;
  rect(bx - 35, by - 14, 4, 14);
  rect(bx + 35, by - 14, 4, 14);
  rect(bx, by - 16, 80, 5, 2);
  rect(bx - 35, by - 28, 4, 14);
  rect(bx, by - 30, 80, 5, 2);
  
  // Draw Owner Silhouette sitting on the bench
  push();
  translate(bx - 12, by - 16);
  noStroke();
  fill(10, 8, 20);
  
  // Body (sitting, slightly slouched)
  ellipse(-2, -15, 18, 30);
  // Head
  let headY = -34;
  let headBob = sin(frameCount * 0.03) * 0.5;
  ellipse(-2, headY + headBob, 12, 12);
  // Cardigan sleeves/arms (folded)
  ellipse(-6, -18, 10, 16);
  // Legs (dangling or bent)
  rect(-7, -4, 5, 22, 2);
  rect(-2, -4, 5, 22, 2);
  pop();
  
  // Draw Cat
  if (endingStage === 0) {
    // Stage 0: Cat lands on the grass and slowly walks towards the owner
    endingTimer++;
    
    // Smoothly walk cat from left side of screen
    let targetX = bx + 25;
    let walkProgress = min(1.0, endingTimer / 280);
    player.x = lerp(80, targetX, walkProgress);
    player.y = by - player.radius;
    
    // Simulate walking animation legs
    player.vx = 2.0;
    player.walkCycle += 0.2;
    player.facing = 1;
    
    // Spawn faint trail sparkles
    if (frameCount % 6 === 0) {
      particles.add(new Particle(player.x, player.y, 'sparkle'));
    }
    
    player.draw();
    
    if (walkProgress >= 1.0) {
      // Cat reached the bench, transition to Stage 1 (Reunion)
      endingStage = 1;
      endingTimer = 0;
      player.vx = 0;
    }
  } else if (endingStage === 1) {
    // Stage 1: Reunion interaction based on memory
    endingTimer++;
    player.vx = 0;
    player.walkCycle = 0;
    
    if (player.memory >= 0.95) {
      // TRUE ENDING: Cat fully solid, glows, jumps into owner's arms!
      let jumpProgress = min(1.0, endingTimer / 90);
      
      if (jumpProgress < 0.4) {
        // Cat prepares to jump
        player.x = bx + 25;
        player.y = by - player.radius;
        player.draw();
      } else if (jumpProgress < 0.9) {
        // Cat jumps up in a parabolic arc towards the owner's lap
        let t = map(jumpProgress, 0.4, 0.9, 0, 1);
        player.x = lerp(bx + 25, bx - 14, t);
        // Parabole curve: y = peak * t*(1-t)
        player.y = lerp(by - player.radius, by - 36, t) - sin(t * PI) * 22;
        player.draw();
      } else {
        // Cat snuggles in owner's lap!
        player.x = bx - 14;
        player.y = by - 33;
        player.draw();
        
        // Spawn endless hearts and golden star bursts!
        if (frameCount % 10 === 0) {
          for (let i = 0; i < 3; i++) {
            particles.add(new Particle(bx - 12 + random(-10, 10), by - 30 + random(-10, 10), 'burst'));
          }
        }
      }
      
      // Dialog Text Fades In
      if (endingTimer > 90) {
        let textAlpha = min(255, (endingTimer - 90) * 3);
        push();
        textFont('Gamja Flower');
        fill(255, 235, 130, textAlpha);
        textSize(24);
        text("Nabi...? It's really you! You came back...", width / 2, height - 250);
        pop();
      }
    } else {
      // BITTERSWEET ENDING: Cat is a ghost, curls up next to owner's feet
      player.x = bx + 12;
      player.y = by - player.radius;
      
      // Draw cat sleeping/curled up next to bench
      push();
      translate(player.x, player.y + 4);
      scale(player.facing, 1);
      
      let ghostColor = color(180, 245, 255);
      let livingColor = color(245, 140, 60);
      let catColor = lerpColor(ghostColor, livingColor, player.memory);
      let alphaVal = map(player.memory, 0, 1, 60, 255);
      
      fill(red(catColor), green(catColor), blue(catColor), alphaVal);
      noStroke();
      ellipse(0, 0, 26, 16);
      ellipse(8, -5, 14, 13);
      triangle(4, -10, 4, -14, 8, -10);
      triangle(9, -10, 11, -15, 12, -9);
      
      // Floating sparkles
      if (frameCount % 25 === 0) {
        particles.add(new Particle(random(-10, 10), -5, 'sparkle'));
      }
      pop();
      
      // Dialog Text Fades In
      if (endingTimer > 60) {
        let textAlpha = min(255, (endingTimer - 60) * 3);
        push();
        textFont('Gamja Flower');
        fill(210, 225, 255, textAlpha);
        textSize(22);
        text("A gentle, warm breeze brushed my feet...\nI feel like you're still watching over me, Nabi.", width / 2, height - 255);
        pop();
      }
    }
    
    // Transition to epilogue credits after 6 seconds
    if (endingTimer > 360) {
      endingStage = 2;
      endingTimer = 0;
    }
  } else if (endingStage === 2) {
    // Stage 2: Epilogue text and credits
    endingTimer++;
    
    let textAlpha = min(255, endingTimer * 3);
    push();
    textFont('Outfit');
    fill(255, 255, 255, textAlpha);
    textSize(26);
    
    if (player.memory >= 0.95) {
      text("TRUE ENDING: A WARM REUNION", width / 2, height / 2 - 120);
      textFont('Gamja Flower');
      fill(255, 235, 170, textAlpha);
      textSize(18);
      let epilogue = "Nabi successfully retrieved all of her precious memories.\n" +
                     "Her physical spirit was fully restored, allowing her to hold\n" +
                     "her owner one last time before crossing over into peace.\n\n" +
                     "Both of their hearts were filled with a warmth\n" +
                     "that time and space will never wash away.";
      text(epilogue, width / 2, height / 2 - 20);
    } else {
      text("BITTERSWEET ENDING: GUARDIAN SPIRIT", width / 2, height / 2 - 120);
      textFont('Gamja Flower');
      fill(210, 225, 255, textAlpha);
      textSize(18);
      let epilogue = "Nabi returned to Earth, but without all of her memories,\n" +
                     "she could only touch her owner as a silent, invisible draft.\n" +
                     "Yet, the bond between them remains unbroken.\n\n" +
                     "Nabi curls up by her owner's feet,\n" +
                     "promising to be a guardian angel forever.";
      text(epilogue, width / 2, height / 2 - 20);
    }
    
    // Game Credits
    fill(180, 190, 220, min(255, max(0, (endingTimer - 180) * 3)));
    textFont('Outfit');
    textSize(14);
    text("Heavenly Descent (하늘 정원)", width / 2, height / 2 + 140);
    text("Thank you for playing Nabi's journey.", width / 2, height / 2 + 165);
    
    // Press R to restart prompt (flickers)
    let promptAlpha = map(sin(frameCount * 0.08), -1, 1, 50, 255);
    fill(255, 255, 255, min(promptAlpha, max(0, (endingTimer - 240) * 4)));
    textFont('Gamja Flower');
    textSize(22);
    text("Press [ R ] to return to Start Screen", width / 2, height - 100);
    pop();
  }
  
  // Render Ending Particles
  particles.update();
  particles.draw();
  pop();
}

// ==========================================
// GAME ENTITIES CLASSES
// ==========================================

// 1. PLAYER CLASS (CAT)
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 15;
    
    // Physics constants (floaty and responsive)
    this.gravity = 0.22;
    this.maxFallSpeed = 10;
    this.jumpStrength = -8.2;
    
    // States
    this.memory = 0.0; // range [0.0, 1.0]
    this.hearts = 3;
    
    this.isHurt = false;
    this.hurtTimer = 0;
    this.jumpCharge = 1; // 1 = can jump, 0 = used
    
    // Animations
    this.facing = 1; // 1 = right, -1 = left
    this.walkCycle = 0;
  }
  
  update() {
    // Hurt frame count
    if (this.isHurt) {
      this.hurtTimer--;
      if (this.hurtTimer <= 0) {
        this.isHurt = false;
      }
    }
    
    // Apply gravity
    this.vy += this.gravity;
    if (this.vy > this.maxFallSpeed) {
      this.vy = this.maxFallSpeed;
    }
    
    // Smooth horizontal movement using Mouse X position
    // Ease current x towards mouseX using velocity mapping
    let targetX = constrain(mouseX, this.radius, width - this.radius);
    let dx = targetX - this.x;
    
    // Acceleration based on distance (feels physics-based, responsive with weight)
    let targetVx = dx * 0.1;
    let maxHorizontalSpeed = 8;
    targetVx = constrain(targetVx, -maxHorizontalSpeed, maxHorizontalSpeed);
    
    // Interpolate velocity for smooth momentum and weight
    this.vx = lerp(this.vx, targetVx, 0.18);
    this.x += this.vx;
    
    // Update Y position
    this.y += this.vy;
    
    // Cat facing direction
    if (this.vx > 0.15) {
      this.facing = 1;
    } else if (this.vx < -0.15) {
      this.facing = -1;
    }
    
    // Cat walking cycle animation speed based on horizontal speed
    if (abs(this.vx) > 0.3 && abs(this.vy) < 1.0) {
      this.walkCycle += abs(this.vx) * 0.12;
    } else {
      this.walkCycle = 0; // Reset legs to idle state
    }
    
    // Ghost trail particle generator (higher memory = less trails, more solid sparks)
    if (frameCount % 5 === 0) {
      if (this.memory < 0.9) {
        particles.add(new Particle(this.x, this.y, 'trail'));
      } else {
        // Sparkles for a restored cute kitty
        particles.add(new Particle(this.x + random(-8, 8), this.y + random(-8, 8), 'sparkle'));
      }
    }
    
    // Constrain to ground
    if (this.y > earthY - this.radius) {
      this.y = earthY - this.radius;
      this.vy = 0;
    }
  }
  
  jump() {
    if (this.jumpCharge > 0) {
      this.vy = this.jumpStrength;
      this.jumpCharge = 0; // Consume jump
      
      // Spawn puff explosion on jump
      for (let i = 0; i < 6; i++) {
        particles.add(new Particle(this.x + random(-10, 10), this.y + this.radius, 'sparkle'));
      }
    }
  }
  
  // Platform collision resolution (returns true if landing detected)
  checkPlatformCollision(platform) {
    // Only collide if player is falling down
    if (this.vy >= 0) {
      let feetY = this.y + this.radius;
      let prevFeetY = (this.y - this.vy) + this.radius;
      
      let pTop = platform.y;
      let pLeft = platform.x - platform.w / 2;
      let pRight = platform.x + platform.w / 2;
      
      // Check if player feet crossed the platform surface
      if (prevFeetY <= pTop + 2.5 && feetY >= pTop - 2.5) {
        // Check horizontal overlap
        if (this.x + this.radius * 0.5 >= pLeft && this.x - this.radius * 0.5 <= pRight) {
          
          // Resolve vertical position exactly on top
          this.y = pTop - this.radius;
          
          if (platform.type === 'normal') {
            // Cushioned soft bounce
            this.vy = -3.5;
            this.jumpCharge = 1; // Recharge spacebar jump!
            
            // Spawn cloud puffs
            for (let i = 0; i < 5; i++) {
              particles.add(new Particle(this.x + random(-8, 8), pTop, 'sparkle'));
            }
          } else {
            // RED HAZARD STORM CLOUD: Major bounce launch upwards!
            this.vy = -18;
            this.jumpCharge = 0; // Do not recharge jump
            screenShake = 14;
            flashOverlayAlpha = 25; // small warning flash
            
            // Spawn crimson explosion particles
            for (let i = 0; i < 12; i++) {
              particles.add(new Particle(this.x + random(-12, 12), pTop, 'splash'));
            }
          }
          return true;
        }
      }
    }
    return false;
  }
  
  collectMemory() {
    this.memory += 0.1;
    if (this.memory > 1.0) this.memory = 1.0;
    
    // Set active memory popup text
    let textIdx = round(this.memory * 10) - 1;
    textIdx = constrain(textIdx, 0, memoryTexts.length - 1);
    activeMemoryText = memoryTexts[textIdx];
    memoryTextTimer = 180; // display for 3s
    
    // Spawn massive golden burst particles
    for (let i = 0; i < 20; i++) {
      particles.add(new Particle(this.x, this.y, 'burst'));
    }
  }
  
  takeDamage() {
    if (!this.isHurt) {
      this.hearts--;
      this.isHurt = true;
      this.hurtTimer = 65; // ~1.1s invulnerability frames
      screenShake = 16;
      flashOverlayAlpha = 70; // Screen flashes red
      
      // Little vertical bounce on hit
      this.vy = -4.5;
      
      // Spawn trash debris splash
      for (let i = 0; i < 15; i++) {
        particles.add(new Particle(this.x, this.y, 'splash'));
      }
      
      // Game over check
      if (this.hearts <= 0) {
        gameState = 'GAMEOVER';
        particles.clear();
      }
    }
  }
  
  draw() {
    // Translate and draw the cat procedurally
    push();
    translate(this.x, this.y);
    
    // Apply soft float bobbing animation
    let bob = sin(frameCount * 0.08) * 3;
    translate(0, bob);
    
    // Rotate slightly in direction of horizontal motion
    rotate(this.vx * 0.035);
    
    // Face correct direction
    scale(this.facing, 1);
    
    // Colors interpolation: Ghost White/Cyan -> Solid Warm Orange Tabby
    let ghostColor = color(190, 245, 255);
    let livingColor = color(245, 142, 60);
    let stripeColor = color(205, 95, 30);
    
    let catColor = lerpColor(ghostColor, livingColor, this.memory);
    let alphaVal = map(this.memory, 0, 1, 55, 255);
    
    // Blink alpha if hurt (flicker)
    if (this.isHurt && floor(frameCount / 4) % 2 === 0) {
      alphaVal = 30;
    }
    
    // Set color values with current alpha transparency
    let cColor = color(red(catColor), green(catColor), blue(catColor), alphaVal);
    let cWhite = color(255, 255, 255, alphaVal);
    let cStripe = color(red(stripeColor), green(stripeColor), blue(stripeColor), alphaVal * this.memory);
    let cPink = color(255, 175, 185, alphaVal);
    
    // Glow blur effect depending on memory status
    if (this.memory < 1.0) {
      drawingContext.shadowBlur = map(this.memory, 0, 1, 15, 6);
      drawingContext.shadowColor = color(110, 225, 255, alphaVal);
    } else {
      // Golden aura at 100% memory
      drawingContext.shadowBlur = 22;
      drawingContext.shadowColor = color(255, 215, 0, 210);
    }
    
    // 1. Draw Tail
    push();
    translate(-14, 2);
    // Tail waves slowly, and points upwards when moving up
    let tailAngle = sin(frameCount * 0.09) * 0.25 - (this.vy * 0.06);
    rotate(tailAngle);
    noFill();
    stroke(cColor);
    strokeWeight(6);
    strokeCap(ROUND);
    bezier(0, 0, -10, -5, -15, 5, -22, -8);
    pop();
    
    // 2. Draw Body Oval
    noStroke();
    fill(cColor);
    ellipse(0, 0, 32, 22);
    
    // Tabby markings & chest fluff fades in as memory restores
    if (this.memory > 0.3) {
      fill(cWhite);
      ellipse(7, 2, 14, 14); // White chest fluff
      
      stroke(cStripe);
      strokeWeight(2.2);
      // Stripes on back
      line(-8, -9, -6, -2);
      line(-3, -10, -2, -2);
      line(2, -9, 2, -2);
    }
    
    // 3. Draw Legs (moves back/forth based on walk cycle)
    noStroke();
    fill(cColor);
    let fLeg = sin(this.walkCycle) * 6;
    let bLeg = cos(this.walkCycle) * 6;
    
    // Back legs
    ellipse(-8, 9 + bLeg * 0.3, 6, 8);
    ellipse(-4, 9 - bLeg * 0.3, 6, 8);
    // Front legs
    ellipse(6, 9 + fLeg * 0.3, 6, 8);
    ellipse(10, 9 - fLeg * 0.3, 6, 8);
    
    // 4. Draw Head
    noStroke();
    fill(cColor);
    let hx = 10;
    let hy = -8;
    ellipse(hx, hy, 20, 18);
    
    // Ears
    fill(cColor);
    triangle(hx - 8, hy - 5, hx - 6, hy - 16, hx - 1, hy - 8);
    triangle(hx + 2, hy - 8, hx + 7, hy - 16, hx + 9, hy - 4);
    
    // Pink inner ears
    if (this.memory > 0.2) {
      fill(cPink);
      triangle(hx - 7, hy - 6, hx - 6, hy - 13, hx - 2, hy - 8);
      triangle(hx + 3, hy - 7, hx + 6, hy - 13, hx + 8, hy - 4);
    }
    
    // 5. Draw Eyes (slowly open as memory increases)
    strokeCap(ROUND);
    if (this.memory < 0.4) {
      // Closed sleeping eyes
      stroke(90, 185, 220, alphaVal);
      strokeWeight(1.5);
      noFill();
      arc(hx + 2, hy, 4, 3, PI, 0);
      arc(hx + 8, hy, 4, 3, PI, 0);
    } else if (this.memory < 0.75) {
      // Semi-open sleepy eyes
      stroke(50, 40, 30, alphaVal);
      strokeWeight(1.5);
      noFill();
      line(hx, hy, hx + 4, hy);
      line(hx + 6, hy, hx + 10, hy);
      fill(50, 40, 30, alphaVal);
      noStroke();
      ellipse(hx + 2, hy + 1, 3, 2);
      ellipse(hx + 8, hy + 1, 3, 2);
    } else {
      // Bright, wide shiny eyes!
      noStroke();
      fill(40, 30, 25, alphaVal);
      ellipse(hx + 2, hy - 1, 5, 6);
      ellipse(hx + 8, hy - 1, 5, 6);
      // Eye reflection shines
      fill(255, 255, 255, alphaVal);
      ellipse(hx + 1.2, hy - 2.2, 1.8, 1.8);
      ellipse(hx + 7.2, hy - 2.2, 1.8, 1.8);
      ellipse(hx + 2.8, hy, 0.8, 0.8);
      ellipse(hx + 8.8, hy, 0.8, 0.8);
    }
    
    // 6. Cute pink nose & mouth
    if (this.memory > 0.45) {
      noStroke();
      fill(cPink);
      triangle(hx + 4.5, hy + 2, hx + 5.5, hy + 2, hx + 5, hy + 3);
      
      // Whiskers
      if (this.memory > 0.6) {
        stroke(225, 225, 235, alphaVal * 0.6);
        strokeWeight(1);
        line(hx + 8, hy + 3, hx + 15, hy + 2);
        line(hx + 8, hy + 4, hx + 14, hy + 5);
        line(hx + 2, hy + 3, hx - 5, hy + 2);
        line(hx + 2, hy + 4, hx - 4, hy + 5);
      }
    }
    
    // 7. Red Collar & Shiny Bell
    if (this.memory > 0.85) {
      stroke(225, 55, 55, alphaVal);
      strokeWeight(2);
      line(hx - 3, hy + 7, hx + 5, hy + 7);
      
      noStroke();
      fill(255, 215, 0, alphaVal);
      ellipse(hx + 1, hy + 8, 4, 4);
    }
    
    pop();
  }
}

// 2. PLATFORM CLASS (CLOUDS)
class Platform {
  constructor(x, y, w, h, type) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.type = type; // 'normal' or 'hazard'
    this.driftSpeed = (type === 'normal') ? random(-0.35, 0.35) : random(-0.25, 0.25);
    
    // Generate organic, fluffy cloud puff variations
    this.puffs = [];
    let numPuffs = floor(w / 12) + 2;
    for (let i = 0; i < numPuffs; i++) {
      let px = map(i, 0, numPuffs - 1, -w / 2, w / 2);
      let py = random(-5, 5);
      let pr = random(h * 0.9, h * 1.55);
      this.puffs.push({ x: px, y: py, r: pr });
    }
  }
  
  update() {
    // Slow cloud drift horizontally
    this.x += this.driftSpeed;
    
    // Screen bounds bounce
    if (this.x - this.w / 2 < 15) {
      this.x = 15 + this.w / 2;
      this.driftSpeed *= -1;
    } else if (this.x + this.w / 2 > width - 15) {
      this.x = width - 15 - this.w / 2;
      this.driftSpeed *= -1;
    }
  }
  
  draw() {
    push();
    translate(this.x, this.y);
    noStroke();
    
    if (this.type === 'normal') {
      // Soft white cloud aura glow
      drawingContext.shadowBlur = 12;
      drawingContext.shadowColor = color(255, 255, 255, 100);
      
      // Draw fluffy white/blue circle puffs
      fill(255, 255, 255, 235);
      for (let p of this.puffs) {
        ellipse(p.x, p.y, p.r, p.r);
      }
      
      // Bottom shading/highlight
      fill(230, 238, 255, 190);
      for (let p of this.puffs) {
        ellipse(p.x, p.y + 3, p.r * 0.8, p.r * 0.8);
      }
    } else {
      // Crimson warning glow
      drawingContext.shadowBlur = 14;
      drawingContext.shadowColor = color(235, 45, 60, 160);
      
      // Draw stormy dark red/crimson puffs
      fill(65, 25, 40, 240); // Deep dark magenta
      for (let p of this.puffs) {
        ellipse(p.x, p.y, p.r, p.r);
      }
      
      // Crimson highlights
      fill(205, 40, 65, 230);
      for (let p of this.puffs) {
        ellipse(p.x, p.y - 2, p.r * 0.85, p.r * 0.85);
      }
      
      // Crackling spark particles in red clouds
      if (frameCount % 12 === 0 && random() < 0.4) {
        let p = random(this.puffs);
        fill(255, 180, 180, 220);
        ellipse(p.x + random(-5, 5), p.y + random(-5, 5), 3.5, 3.5);
      }
    }
    pop();
  }
}

// 3. MEMORY ITEM CLASS (SPINNING STARS)
class MemoryItem {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = 10;
    this.bobOffset = random(TWO_PI);
    this.angle = random(TWO_PI);
    this.collected = false;
  }
  
  update() {
    this.angle += 0.035;
  }
  
  draw() {
    // Idle bobbing animation
    let bob = sin(frameCount * 0.055 + this.bobOffset) * 6;
    
    push();
    translate(this.x, this.y + bob);
    rotate(this.angle);
    noStroke();
    
    // Glow effect
    drawingContext.shadowBlur = 16;
    drawingContext.shadowColor = color(255, 225, 90, 220);
    
    // Draw 4-point star/diamond
    fill(255, 235, 120);
    beginShape();
    vertex(0, -this.r * 1.3);
    vertex(this.r * 0.45, -this.r * 0.45);
    vertex(this.r * 1.3, 0);
    vertex(this.r * 0.45, this.r * 0.45);
    vertex(0, this.r * 1.3);
    vertex(-this.r * 0.45, this.r * 0.45);
    vertex(-this.r * 1.3, 0);
    vertex(-this.r * 0.45, -this.r * 0.45);
    endShape(CLOSE);
    
    // Core white star centers
    fill(255, 255, 255);
    ellipse(0, 0, this.r * 0.65, this.r * 0.65);
    
    pop();
  }
  
  checkCollision(player) {
    let bob = sin(frameCount * 0.055 + this.bobOffset) * 6;
    let d = dist(player.x, player.y, this.x, this.y + bob);
    if (d < player.radius + this.r + 5) {
      this.collected = true;
      return true;
    }
    return false;
  }
}

// 4. TRASH ITEM CLASS (HAZARDS)
class TrashItem {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = 10;
    this.bobOffset = random(TWO_PI);
    this.type = floor(random(3)); // 0: can, 1: plastic bag, 2: dust ball
    this.collected = false;
  }
  
  update() {
    // Emits smoke particles occasionally to warn player
    if (frameCount % 24 === 0 && random() < 0.4) {
      particles.add(new Particle(this.x, this.y, 'smoke'));
    }
  }
  
  draw() {
    let bob = cos(frameCount * 0.045 + this.bobOffset) * 4.5;
    push();
    translate(this.x, this.y + bob);
    noStroke();
    
    // Dark shadow/blur
    drawingContext.shadowBlur = 8;
    drawingContext.shadowColor = color(50, 50, 60, 100);
    
    if (this.type === 0) {
      // Crumpled Can
      fill(130, 135, 140);
      rectMode(CENTER);
      rect(0, 0, 13, 17, 1.5);
      fill(85, 90, 95);
      ellipse(0, -8.5, 13, 4);
      ellipse(0, 8.5, 13, 4);
      // Dents
      fill(65, 70, 75);
      triangle(-6.5, 2, -2, -2, -6.5, -3);
    } else if (this.type === 1) {
      // Crumpled Plastic Bag
      fill(205, 210, 215, 185);
      ellipse(0, 0, 17, 15);
      // Handles
      stroke(205, 210, 215, 185);
      strokeWeight(2.5);
      noFill();
      arc(-5, -5.5, 7, 9, PI, TWO_PI);
      arc(5, -5.5, 7, 9, PI, TWO_PI);
    } else {
      // Toxic Spiked Ball
      fill(45, 40, 50);
      ellipse(0, 0, 13, 13);
      stroke(45, 40, 50);
      strokeWeight(2);
      for (let i = 0; i < 8; i++) {
        let angle = i * PI / 4;
        let sx = cos(angle) * 6;
        let sy = sin(angle) * 6;
        let ex = cos(angle) * 11;
        let ey = sin(angle) * 11;
        line(sx, sy, ex, ey);
      }
    }
    pop();
  }
  
  checkCollision(player) {
    let bob = cos(frameCount * 0.045 + this.bobOffset) * 4.5;
    let d = dist(player.x, player.y, this.x, this.y + bob);
    if (d < player.radius + this.r) {
      this.collected = true;
      return true;
    }
    return false;
  }
}

// 5. PARTICLE CLASS
class Particle {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // 'sparkle', 'trail', 'burst', 'smoke', 'splash'
    
    this.vx = random(-1, 1);
    this.vy = random(-1, 1);
    this.size = random(4, 8);
    this.alpha = 255;
    this.fadeSpeed = random(2.5, 4.5);
    
    if (type === 'sparkle') {
      this.vx = random(-0.35, 0.35);
      this.vy = random(-0.6, -1.8); // drifts upward
      this.size = random(3, 5.5);
      this.fadeSpeed = random(1.8, 3.2);
      this.color = color(255, 245, 190, 210);
    } else if (type === 'trail') {
      // Echo of ghost cat fading out
      this.vx = 0;
      this.vy = 0;
      this.size = 19;
      this.fadeSpeed = 8.5;
      this.color = color(165, 235, 255, 110);
    } else if (type === 'burst') {
      // Golden memory collection explosion
      let angle = random(TWO_PI);
      let speed = random(2.5, 5.5);
      this.vx = cos(angle) * speed;
      this.vy = sin(angle) * speed;
      this.size = random(4, 9.5);
      this.fadeSpeed = random(4, 6.8);
      this.color = color(255, 215, 50);
    } else if (type === 'smoke') {
      // Toxic grey smoke
      this.vx = random(-0.4, 0.4);
      this.vy = random(-0.25, -0.75);
      this.size = random(4.5, 9);
      this.fadeSpeed = random(2.2, 3.8);
      this.color = color(65, 65, 70, 140);
    } else if (type === 'splash') {
      // Hurt damage particles (red/grey sparks)
      let angle = random(TWO_PI);
      let speed = random(1.5, 4.5);
      this.vx = cos(angle) * speed;
      this.vy = sin(angle) * speed - 1.2;
      this.size = random(3, 7.5);
      this.fadeSpeed = random(6.5, 11);
      this.color = random() < 0.45 ? color(225, 45, 45) : color(100, 100, 105);
    }
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.fadeSpeed;
  }
  
  draw() {
    push();
    noStroke();
    let c = color(red(this.color), green(this.color), blue(this.color), this.alpha);
    fill(c);
    
    if (this.type === 'sparkle' || this.type === 'burst') {
      // Small glowing star shapes
      drawingContext.shadowBlur = 6;
      drawingContext.shadowColor = c;
      rectMode(CENTER);
      translate(this.x, this.y);
      rotate(frameCount * 0.05);
      rect(0, 0, this.size, this.size);
    } else {
      // Soft circles
      ellipse(this.x, this.y, this.size, this.size);
    }
    pop();
  }
  
  isDead() {
    return this.alpha <= 0;
  }
}

// 6. PARTICLE SYSTEM MANAGER
class ParticleSystem {
  constructor() {
    this.particles = [];
  }
  
  add(p) {
    this.particles.push(p);
  }
  
  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let p = this.particles[i];
      p.update();
      if (p.isDead()) {
        this.particles.splice(i, 1);
      }
    }
  }
  
  draw() {
    for (let p of this.particles) {
      p.draw();
    }
  }
  
  clear() {
    this.particles = [];
  }
}
