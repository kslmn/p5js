/*********************************************
  1. mouse:
    - 눈동자가 마우스 방향을 따라옴.
    - 얼굴을 클릭하면 배경이 연한 노란색으로 변하고 신나는 표정의 캐릭터와 후광이 나타남.
  2. keyboard:
    - 키보드의 각각 왼쪽/오른쪽 방향키를 누르면 바람 방향에 맞춰 하늘색 바람 표현과 벚꽃잎이 캐릭터 위로 빠르게 날림.
    - 키보드의 각각 왼쪽/오른쪽 방향키를 누르면 바람 방향 대로 뒷머리가 휘날리며, 짜증난 표정이 됨.
  3. animation:
    - 정수리는 고정되고 머리카락 끝부분만 반복적으로 약하게 흔들림.
***********************************************/

let windOffset = 0; 

function setup() {
  createCanvas(400, 600);
  saveGif('my_artwork', 10, { delay: 0, units: 'seconds', silent: false, colors: 256 });
}

function draw() {
  let isWindy = false;
  let flowSpeed = 0;
  
  if (keyIsPressed) {
    if (keyCode === LEFT_ARROW) {
      windOffset = lerp(windOffset, -80, 0.1); 
      isWindy = true;
      flowSpeed = -8;
    } else if (keyCode === RIGHT_ARROW) {
      windOffset = lerp(windOffset, 80, 0.1);
      isWindy = true;
      flowSpeed = 8;
    }
  } else {
    windOffset = lerp(windOffset, 0, 0.1);
  }

  let idleMove = sin(frameCount * 0.05) * 3;
  let isFacePressed = mouseIsPressed && dist(mouseX, mouseY, 200, 240) < 90;

  if (isFacePressed) {
    background("#FFF9C4");
    noStroke();
    fill(255, 193, 7, 150);
    let haloSize = 350 + sin(frameCount * 0.2) * 15;
    ellipse(200, 240, haloSize, haloSize);
  } else {
    background("#FFDEE5");
  }

  noStroke();
  fill(70, 45, 35);
  ellipse(200 + idleMove * 0.5, 210, 240, 300); 
  ellipse(170 + (idleMove + windOffset * 0.5), 300, 210, 250);
  ellipse(230 + (idleMove + windOffset * 0.5), 300, 210, 250);
  ellipse(170 + (idleMove + windOffset), 390, 180, 200);
  ellipse(230 + (idleMove + windOffset), 390, 180, 200);

  fill(255); 
  rect(80, 380, 240, 240, 50);
  fill(255, 225, 205);
  rect(175, 320, 50, 80); 
  ellipse(200, 385, 80, 50); 
  
  ellipse(200, 240, 180, 210);
  ellipse(115, 240, 40, 55);
  ellipse(285, 240, 40, 55);
  fill(70, 45, 35);
  ellipse(150, 160, 90, 110);
  ellipse(250, 160, 90, 110);
  fill(255, 225, 205);
  triangle(185, 130, 215, 130, 200, 200);

  if (isFacePressed || isWindy) {
    stroke(80, 50, 40);
    strokeWeight(5);
    noFill();
    line(135, 255, 150, 265); line(150, 265, 135, 275); 
    line(265, 255, 250, 265); line(250, 265, 265, 275); 
    noStroke();
    if (isWindy && !isFacePressed) {
      fill(240, 150, 150);
      arc(200, 325, 25, 15, PI, TWO_PI); 
    } else {
      fill(255, 120, 120);
      ellipse(200, 315, 15, 20); 
    }
    fill(255, 130, 130, 180);
    ellipse(140, 290, 40, 25);
    ellipse(260, 290, 40, 25);
  } else {
    noStroke();
    fill(80, 50, 40);
    ellipse(150, 260, 30, 34);
    ellipse(250, 260, 30, 34);
    let eyeX = map(mouseX, 0, width, -5, 5);
    let eyeY = map(mouseY, 0, height, -5, 5);
    fill(255);
    ellipse(145 + eyeX, 255 + eyeY, 9, 9);
    ellipse(245 + eyeX, 255 + eyeY, 9, 9);
    fill(255, 170, 170);
    arc(200, 310, 30, 14, 0, PI);
    fill(255, 170, 170, 120);
    ellipse(140, 290, 35, 22);
    ellipse(260, 290, 35, 22);
  }

  stroke(90, 60, 40);
  strokeWeight(3);
  line(130, 225, 170, 222);
  line(230, 222, 270, 225);
  noStroke();
  fill(230, 180, 160);
  ellipse(200, 285, 6, 6);
  fill(255);
  ellipse(260, 180, 18, 22);
  ellipse(275, 185, 14, 18);
  fill(240);
  ellipse(258, 175, 5, 5);
  ellipse(270, 180, 4, 4);

  noFill();
  stroke(180);
  strokeWeight(2);
  arc(200, 385, 90, 50, 0, PI);
  stroke(1);
  strokeWeight(1);
  fill(230);
  ellipse(200, 410, 8, 8);

  if (isWindy) {
    stroke("#E0F7FA64"); 
    strokeWeight(3);
    let windLineSpeed = flowSpeed * 1.5;
    for(let i=0; i<15; i++) {
        let y = (i * 45) + (frameCount % 60); 
        let x = (frameCount * windLineSpeed + i * 70);
        x = (x % width + width) % width;
        line(x, y, x + 80, y);
    }
    noStroke();
    fill(255, 182, 193, 200); 
    let fallSpeed = 7;
    let x1 = (50 + frameCount * flowSpeed) % 400; if(x1 < 0) x1 += 400;
    let x2 = (150 + frameCount * flowSpeed) % 400; if(x2 < 0) x2 += 400;
    let x3 = (250 + frameCount * flowSpeed) % 400; if(x3 < 0) x3 += 400;
    let x4 = (350 + frameCount * flowSpeed) % 400; if(x4 < 0) x4 += 400;
    let x5 = (100 + frameCount * flowSpeed) % 400; if(x5 < 0) x5 += 400;
    ellipse(x1, (frameCount * fallSpeed) % 600, 10, 15);
    ellipse(x2, ((frameCount + 100) * fallSpeed) % 600, 12, 12);
    ellipse(x3, ((frameCount + 200) * fallSpeed) % 600, 15, 10);
    ellipse(x4, ((frameCount + 300) * fallSpeed) % 600, 10, 10);
    ellipse(x5, ((frameCount + 400) * fallSpeed) % 600, 13, 11);
  }
}