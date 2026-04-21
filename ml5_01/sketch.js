let video;
let poseNet;
let poses = [];
let catImage;

function preload() {
  // [중요] 본인의 이미지 파일명으로 정확히 수정하세요!
  catImage = loadImage('cat_face.png'); 
}

function setup() {
  createCanvas(640, 480);
  
  // 웹캠 설정
  video = createCapture(VIDEO);
  video.size(width, height);
  video.hide(); // 원본 비디오는 숨기고 캔버스에 출력

  // PoseNet 로드 및 실행
  poseNet = ml5.poseNet(video, modelReady);
  poseNet.on('pose', function(results) {
    poses = results;
  });

  imageMode(CENTER); // 이미지 배치를 편하게 하기 위해 중심 모드 설정
}

function modelReady() {
  console.log('모델 준비 완료!');
}

function draw() {
  // 1. 배경에 웹캠 화면 그리기
  push();
  imageMode(CORNER);
  image(video, 0, 0, width, height);
  pop();

  // 2. 얼굴 감지 시 이미지 합성
  if (poses.length > 0) {
    let pose = poses.pose;
    
    // 코(0번 인덱스) 위치 데이터 추출
    let nose = pose.keypoints.position;

    // [조정] 이미지 크기 (가로 300px, 세로는 비율에 맞춰 자동)
    let imgW = 300;
    let imgH = imgW * (catImage.height / catImage.width);

    // [조정] y축 위치 (코보다 약간 위로 올리려면 - 값을 조정하세요)
    let offsetY = -30;

    // 코 위치에 고양이 이미지 그리기
    image(catImage, nose.x, nose.y + offsetY, imgW, imgH);
  }
}