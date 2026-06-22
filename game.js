const holes = document.querySelectorAll('.hole');
const scoreDisplay = document.getElementById('score-display');
const timeDisplay = document.getElementById('time-display');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreDisplay = document.getElementById('final-score');
const startHighScoreDisplay = document.getElementById('start-high-score');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const leaderboardList = document.getElementById('leaderboard-list');
const newHighScoreSection = document.getElementById('new-high-score-section');
const initialsInput = document.getElementById('initials-input');
const submitScoreBtn = document.getElementById('submit-score-btn');
const uploadStatus = document.getElementById('upload-status');
const gameWrapper = document.getElementById('game-wrapper');

const API_URL = "https://script.google.com/macros/s/AKfycbxEcmKfj9-Tg5K9QlM1-LXAwycNaplQNBtrELz_qQt5LDkL27BmfntC-RnmNatfJPKs/exec";
const GAME_NAME = "Whack-A-Mole"; // Kept to match scoreboard config
let globalLeaderboard = [];

let lastHole;
let timeUp = false;
let score = 0;
let gameTimer;
let countdown;
let gameDuration = 30; // 30 seconds

// Load local high score
let highScore = localStorage.getItem('whackAVirusHighScore') || 0;
startHighScoreDisplay.textContent = highScore;

// Fetch Global Leaderboard
async function fetchLeaderboard() {
    try {
        const response = await fetch(API_URL + "?game=" + encodeURIComponent(GAME_NAME));
        const data = await response.json();
        globalLeaderboard = data;
        
        leaderboardList.innerHTML = '';
        if (data.length === 0) {
            leaderboardList.innerHTML = '<li>NO SCORES YET</li>';
        } else {
            data.forEach(entry => {
                const li = document.createElement('li');
                li.innerHTML = `<span>${entry.initials}</span> <span>${entry.score}</span>`;
                leaderboardList.appendChild(li);
            });
        }
    } catch (e) {
        leaderboardList.innerHTML = '<li>ERROR LOADING DATA</li>';
    }
}
fetchLeaderboard();

function randomTime(min, max) {
    return Math.round(Math.random() * (max - min) + min);
}

function randomHole(holes) {
    const idx = Math.floor(Math.random() * holes.length);
    const hole = holes[idx];
    if (hole === lastHole) {
        return randomHole(holes);
    }
    lastHole = hole;
    return hole;
}

function peep() {
    const time = randomTime(400, 1000); // How long virus stays up
    const hole = randomHole(holes);
    const virus = hole.querySelector('.virus');
    
    virus.classList.add('active');
    virus.classList.remove('whacked');
    
    setTimeout(() => {
        virus.classList.remove('active');
        if (!timeUp) peep();
    }, time);
}

function startGame() {
    scoreDisplay.textContent = 0;
    timeDisplay.textContent = gameDuration;
    timeUp = false;
    score = 0;
    
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    newHighScoreSection.classList.add('hidden');
    document.body.classList.add('playing');
    
    peep();
    
    let timeLeft = gameDuration;
    countdown = setInterval(() => {
        timeLeft--;
        timeDisplay.textContent = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(countdown);
            endGame();
        }
    }, 1000);
}

function endGame() {
    timeUp = true;
    document.body.classList.remove('playing');
    finalScoreDisplay.textContent = score;
    
    // Local High Score
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('whackAVirusHighScore', highScore);
        startHighScoreDisplay.textContent = highScore;
    }
    
    // Global High Score Check
    let isGlobalHighScore = false;
    if (score > 0) {
        if (globalLeaderboard.length < 3) {
            isGlobalHighScore = true;
        } else {
            const lowestTopScore = globalLeaderboard[globalLeaderboard.length - 1].score;
            if (score > lowestTopScore) {
                isGlobalHighScore = true;
            }
        }
    }
    
    gameOverScreen.classList.remove('hidden');
    
    if (isGlobalHighScore) {
        newHighScoreSection.classList.remove('hidden');
        restartBtn.classList.add('hidden');
        initialsInput.value = '';
        uploadStatus.textContent = '';
        initialsInput.disabled = false;
        setTimeout(() => initialsInput.focus(), 100);
    } else {
        newHighScoreSection.classList.add('hidden');
        restartBtn.classList.remove('hidden');
    }
}

function whack(e) {
    if (!e.isTrusted) return; // Prevent fake clicks
    
    if (this.classList.contains('active') && !this.classList.contains('whacked')) {
        score++;
        this.classList.remove('active');
        this.classList.add('whacked');
        scoreDisplay.textContent = score;
        
        // Show hit particle
        showHitParticle(e.clientX, e.clientY);
        
        // Vibrate on mobile
        if (navigator.vibrate) {
            navigator.vibrate(50);
        }
    }
}

function showHitParticle(x, y) {
    const particle = document.createElement('div');
    particle.textContent = 'BAM!';
    particle.className = 'hit-particle';
    // Get wrapper relative coordinates
    const rect = gameWrapper.getBoundingClientRect();
    const px = x - rect.left - 20;
    const py = y - rect.top - 20;
    
    particle.style.left = `${px}px`;
    particle.style.top = `${py}px`;
    gameWrapper.appendChild(particle);
    
    setTimeout(() => {
        particle.remove();
    }, 500);
}

const viruses = document.querySelectorAll('.virus');
viruses.forEach(virus => virus.addEventListener('mousedown', whack));
viruses.forEach(virus => virus.addEventListener('touchstart', function(e) {
    e.preventDefault();
    whack.call(this, e.touches[0]);
}, {passive: false}));

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

function submitScore() {
    const initials = initialsInput.value.trim().toUpperCase();
    if (initials.length === 0) return;
    
    uploadStatus.textContent = 'UPLOADING...';
    initialsInput.disabled = true;
    submitScoreBtn.disabled = true;
    
    let payload = {
        game: GAME_NAME,
        initials: initials.substring(0, 15),
        score: score
    };

    fetch(API_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload)
    }).then(() => {
        fetchLeaderboard().then(() => {
            newHighScoreSection.classList.add('hidden');
            restartBtn.classList.remove('hidden');
        });
    }).catch(err => {
        uploadStatus.textContent = 'ERROR UPLOADING';
        initialsInput.disabled = false;
        submitScoreBtn.disabled = false;
    });
}

submitScoreBtn.addEventListener('click', submitScore);
initialsInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitScore();
});
