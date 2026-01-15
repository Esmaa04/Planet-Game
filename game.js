const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const orbitCanvas = document.getElementById('orbitCanvas');
const octx = orbitCanvas.getContext('2d');

let player = null;
let foods = [];
let score = 0;
let gameInterval = null;
let selectedPlanet = 'mars';

// ==================== RESPONZIVNOST ====================
let screenWidth = window.innerWidth;
let screenHeight = window.innerHeight;
let isMobile = screenWidth < 768;
let isSmallMobile = screenWidth < 480;
let sizeMultiplier = 1;

function updateResponsiveness() {
    screenWidth = window.innerWidth;
    screenHeight = window.innerHeight;
    isMobile = screenWidth < 768;
    isSmallMobile = screenWidth < 480;
    
    // Skaliranje veličina na manjim ekranima
    if (isSmallMobile) {
        sizeMultiplier = 0.5;
    } else if (isMobile) {
        sizeMultiplier = 0.75;
    } else {
        sizeMultiplier = 1;
    }
}

window.addEventListener('resize', () => {
    updateResponsiveness();
    resizeCanvas();
});

updateResponsiveness();

// ------------------ AUDIO ------------------
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playCollisionSound() {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.connect(gain);
    gain.connect(audioContext.destination);
    
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
    
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    
    osc.start(now);
    osc.stop(now + 0.1);
}

function playEatSound() {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.connect(gain);
    gain.connect(audioContext.destination);
    
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.05);
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
    
    osc.start(now);
    osc.stop(now + 0.05);
}

// ------------------ PLANETE ------------------
const planetTypes = ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'];
const planetImages = {};

// Učitaj slike planeta
planetTypes.forEach(type => {
    const img = new Image();
    img.src = `images/${type}.png`;
    planetImages[type] = img;
});

// ------------------ ORBIT SELECTOR ------------------
let index = 0;
let offset = 0;

function drawOrbit() {
    octx.clearRect(0,0,orbitCanvas.width,orbitCanvas.height);

    planetTypes.forEach((p,i)=>{
        const a = (i - index) * 0.9 + offset;
        const x = orbitCanvas.width/2 + Math.sin(a) * 300;
        const y = orbitCanvas.height/2 + Math.cos(a) * 50;
        const scale = Math.max(0.4, 1 - Math.abs(a));
        const size = 250 * scale;

        // Prikazuj samo prednju planetu
        if(scale > 0.95) {
            octx.globalAlpha = 1;
            octx.drawImage(planetImages[p], x-size/2, y-size/2, size, size);
        }
    });

    // Nacrtaj strelice
    octx.globalAlpha = 0.7;
    octx.font = 'bold 60px Arial';
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    
    // Lijeva strelica
    octx.fillText('◀', 80, orbitCanvas.height/2 + 10);
    // Desna strelica
    octx.fillText('▶', orbitCanvas.width - 80, orbitCanvas.height/2 + 10);

    octx.globalAlpha = 1;
    requestAnimationFrame(drawOrbit);
}
drawOrbit();

// Strelice za navigaciju kroz planete
window.addEventListener('keydown', e=>{
    if(e.key === 'ArrowLeft') {
        index = (index - 1 + planetTypes.length) % planetTypes.length;
        selectedPlanet = planetTypes[index];
    } else if(e.key === 'ArrowRight') {
        index = (index + 1) % planetTypes.length;
        selectedPlanet = planetTypes[index];
    }
});

// Click na strelice
orbitCanvas.addEventListener('click', e=>{
    const rect = orbitCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const clickZone = Math.max(60, rect.width * 0.15); // Responzivna klik zona
    
    // Lijeva strelica
    if(x < clickZone) {
        index = (index - 1 + planetTypes.length) % planetTypes.length;
        selectedPlanet = planetTypes[index];
    }
    // Desna strelica
    else if(x > rect.width - clickZone) {
        index = (index + 1) % planetTypes.length;
        selectedPlanet = planetTypes[index];
    }
});

// Touch podrška za navigaciju planeta - Swipe
let touchStartX = 0;
orbitCanvas.addEventListener('touchstart', e=>{
    touchStartX = e.touches[0].clientX;
}, false);

orbitCanvas.addEventListener('touchend', e=>{
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;
    
    if(diff > 50) {
        // Swipe lijevo -> sljedeća planeta
        index = (index + 1) % planetTypes.length;
        selectedPlanet = planetTypes[index];
    } else if(diff < -50) {
        // Swipe desno -> prethodna planeta
        index = (index - 1 + planetTypes.length) % planetTypes.length;
        selectedPlanet = planetTypes[index];
    }
}, false);

// ------------------ CANVAS FULLSCREEN ------------------
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ------------------ HIGHSCORES ------------------
function displayHighScoresStart() {
    const ol = document.getElementById('highScoresStart');
    ol.innerHTML = '';
    const hs = JSON.parse(localStorage.getItem('planetHighScores') || '[]');
    hs.slice(0,3).forEach(h=>{
        const li = document.createElement('li');
        li.textContent = `${h.name}: ${h.score}`;
        ol.appendChild(li);
    });
}
displayHighScoresStart();

// ------------------ START GAME ------------------
document.getElementById('startBtn').addEventListener('click', ()=>{
    startGame(selectedPlanet);
});

function startGame(chosenPlanet){
    const name = document.getElementById('playerName').value.trim();
    if(!name){
        alert("Enter your name");
        return;
    }

    document.getElementById('menu').style.display='none';
    canvas.style.display='block';
    document.getElementById('scoreBoard').style.display='block';
    
    // Resetiraj drag varijable
    dragging = false;
    offset = 0;

    player = {
        x: canvas.width/2,
        y: canvas.height/2,
        size: 20 * sizeMultiplier,
        type: chosenPlanet,
        name: name
    };

    foods = [];
    for(let i=0;i<30;i++) spawnFood();

    score = 0;
    document.getElementById('score').textContent = score;

    gameInterval = setInterval(gameLoop,20);
}

// ------------------ GAME ------------------
canvas.addEventListener('mousemove', e=>{
    const r = canvas.getBoundingClientRect();
    player.x = e.clientX - r.left;
    player.y = e.clientY - r.top;
});

// Touch podrška za mobilne uređaje
canvas.addEventListener('touchmove', e=>{
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    player.x = touch.clientX - r.left;
    player.y = touch.clientY - r.top;
}, {passive: false});

function spawnFood(type=null){
    const t = type || planetTypes[Math.floor(Math.random()*planetTypes.length)];
    foods.push({
        x: Math.random()*canvas.width,
        y: Math.random()*canvas.height,
        size: (Math.random()*15+10) * sizeMultiplier,
        type: t,
        dx: Math.random()*2-1,
        dy: Math.random()*2-1
    });
}

function gameLoop(){
    foods.forEach(f=>{
        f.x+=f.dx; f.y+=f.dy;
        if(f.x<f.size||f.x>canvas.width-f.size) f.dx*=-1;
        if(f.y<f.size||f.y>canvas.height-f.size) f.dy*=-1;
    });

    for(let i=foods.length-1;i>=0;i--){
        const f=foods[i];
        const d=Math.hypot(player.x-f.x,player.y-f.y);
        if(d<player.size+f.size){
            if(f.type===player.type && f.size<player.size){
                playEatSound();
                
                score++;
                player.size+=0.5;
                foods.splice(i,1);
                spawnFood(f.type);
                document.getElementById('score').textContent=score;
            } else endGame();
        }
    }

    ctx.clearRect(0,0,canvas.width,canvas.height);
    foods.forEach(f=>{
        ctx.drawImage(planetImages[f.type],f.x-f.size,f.y-f.size,f.size*2,f.size*2);
    });
    ctx.drawImage(planetImages[player.type],player.x-player.size,player.y-player.size,player.size*2,player.size*2);
}

function endGame(){
    clearInterval(gameInterval);
    
    playCollisionSound();
    
    let hs = JSON.parse(localStorage.getItem('planetHighScores')||'[]');
    const oldTopScore = hs.length > 0 ? hs[0].score : 0;
    
    hs.push({name:player.name,score});
    hs.sort((a,b)=>b.score-a.score);
    
    const isNewRecord = score > oldTopScore;
    
    hs=hs.slice(0,3);
    localStorage.setItem('planetHighScores',JSON.stringify(hs));
    
    // Prikaži Game Over karticu
    document.getElementById('finalScore').textContent = score;
    const recordMsg = document.getElementById('recordMessage');
    recordMsg.textContent = isNewRecord ? 'NEW RECORD!' : '';
    
    const modal = document.getElementById('gameOverModal');
    modal.classList.add('show');
    
    modal.addEventListener('click', ()=>{
        modal.classList.remove('show');
        document.getElementById('menu').style.display='flex';
        canvas.style.display='none';
        document.getElementById('scoreBoard').style.display='none';
        document.getElementById('playerName').value = '';
        displayHighScoresStart();
    }, {once: true});
}



