// SCENE
const scene = new THREE.Scene();

// CAMERA
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(5, 5, 7);

// RENDERER
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// CONTROLS
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// LIGHTING
const light = new THREE.PointLight(0xffffff, 2);
light.position.set(5, 5, 5);
scene.add(light);

scene.add(new THREE.AmbientLight(0x808080));

// ROTOR (more visible)
const rotor = new THREE.Mesh(
  new THREE.CylinderGeometry(1, 1, 2, 64),
  new THREE.MeshStandardMaterial({
    color: 0xdddddd,
    metalness: 0.9,
    roughness: 0.2
  })
);
scene.add(rotor);

// COILS
const coils = [];
const labels = ["A", "B", "C", "D"];

for (let i = 0; i < 4; i++) {
  const coil = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 2, 0.6),
    new THREE.MeshStandardMaterial({
      color: 0x000066, // darker for white bg
      emissive: 0x000000
    })
  );

  const angle = i * Math.PI / 2;
  coil.position.set(Math.cos(angle) * 2.5, 0, Math.sin(angle) * 2.5);

  scene.add(coil);
  coils.push(coil);

  // LABEL (black for white bg)
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  canvas.width = 128;
  canvas.height = 128;

  ctx.fillStyle = "black";
  ctx.font = "60px Arial";
  ctx.fillText(labels[i], 40, 80);

  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture })
  );

  sprite.position.set(coil.position.x, 2, coil.position.z);
  sprite.scale.set(1, 1, 1);

  scene.add(sprite);
}

// 🧲 MAGNETIC FIELD (subtle rings)
const fieldLines = [];

for (let i = 0; i < 15; i++) {
  const geometry = new THREE.BufferGeometry();
  const points = [];

  for (let a = 0; a < Math.PI * 2; a += 0.2) {
    points.push(
      new THREE.Vector3(
        Math.cos(a) * (2.5 + i * 0.05),
        0,
        Math.sin(a) * (2.5 + i * 0.05)
      )
    );
  }

  geometry.setFromPoints(points);

  const material = new THREE.LineBasicMaterial({
    color: 0x008888,
    transparent: true,
    opacity: 0.15
  });

  const line = new THREE.Line(geometry, material);
  scene.add(line);
  fieldLines.push(line);
}

// 🧭 DIRECTION ARROW
const arrow = new THREE.ArrowHelper(
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 0, 0),
  3,
  0x008888,
  0.7,
  0.4
);
scene.add(arrow);

// LOGIC
let step = 0;
let auto = false;
let speed = 500;
let mode = "full";

let targetRotation = 0;
let timer = null;

// SEQUENCES
const fullSteps = [0, 1, 2, 3];
const halfSteps = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];

function activateCoils(index) {
  coils.forEach(c => {
    c.material.emissive.set(0x000000);
    c.material.emissiveIntensity = 0;
    c.material.color.set(0x000066);
  });

  let base = Math.floor(index);

  coils[base].material.emissive.set(0xff0000);
  coils[base].material.emissiveIntensity = 2;

  if (index % 1 !== 0) {
    let next = (base + 1) % 4;
    coils[next].material.emissive.set(0xff0000);
    coils[next].material.emissiveIntensity = 2;
  }
}

function nextStep() {
  let sequence = mode === "full" ? fullSteps : halfSteps;
  let val = sequence[step];

  activateCoils(val);

  targetRotation += Math.PI / (mode === "full" ? 4 : 8);

  step = (step + 1) % sequence.length;
}

// FIXED AUTO LOOP (with dynamic speed)
function startAuto() {
  clearInterval(timer);

  let delay = 1100 - speed;

  timer = setInterval(() => {
    if (auto) nextStep();
  }, delay);
}

// UI EVENTS
document.getElementById("stepBtn").onclick = nextStep;

document.getElementById("autoBtn").onclick = () => {
  auto = !auto;
};

document.getElementById("mode").onchange = (e) => {
  mode = e.target.value;
  step = 0;
};

document.getElementById("speed").oninput = (e) => {
  speed = parseInt(e.target.value);
  startAuto();
};

// START
startAuto();

// ANIMATION LOOP
function animate() {
  requestAnimationFrame(animate);

  // smooth rotor
  rotor.rotation.y += (targetRotation - rotor.rotation.y) * 0.1;

  // rotate magnetic field
  fieldLines.forEach(line => {
    line.rotation.y += 0.01;
  });

  // arrow direction
  arrow.setDirection(
    new THREE.Vector3(
      Math.cos(rotor.rotation.y),
      0,
      Math.sin(rotor.rotation.y)
    )
  );

  controls.update();
  renderer.render(scene, camera);
}

animate();

// RESIZE
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});