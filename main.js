import { AudioManager } from './audio.js';
import { GameScene } from './scene.js';
import { HandTracker } from './vision.js';
import * as THREE from 'three';

class Game {
    constructor() {
        this.audio = new AudioManager();
        this.handTracker = new HandTracker();
        
        const container = document.getElementById('game-container');
        this.scene = new GameScene(container);
        
        this.clock = new THREE.Clock();
        this.isRunning = false;
        this.isRotated = false;

        this.setupUI();
        this.handleResize();
        window.addEventListener('resize', this.handleResize.bind(this));
    }

    handleResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const container = document.getElementById('game-container');
        const overlay = document.getElementById('start-overlay');
        
        if (h > w) { // Portrait
            container.style.width = `${h}px`;
            container.style.height = `${w}px`;
            container.classList.add('rotate90');
            
            if (overlay) {
                overlay.style.width = `${h}px`;
                overlay.style.height = `${w}px`;
                overlay.classList.add('rotate90');
            }
            
            this.scene.resize(h, w);
            this.isRotated = true;
        } else { // Landscape
            container.style.width = `${w}px`;
            container.style.height = `${h}px`;
            container.classList.remove('rotate90');
            
            if (overlay) {
                overlay.style.width = `${w}px`;
                overlay.style.height = `${h}px`;
                overlay.classList.remove('rotate90');
            }
            
            this.scene.resize(w, h);
            this.isRotated = false;
        }
    }

    setupUI() {
        const startBtn = document.getElementById('start-btn');
        const overlay = document.getElementById('start-overlay');

        startBtn.addEventListener('click', async () => {
            // Request Fullscreen
            if (document.documentElement.requestFullscreen) {
                try {
                    await document.documentElement.requestFullscreen();
                } catch (e) {
                    console.log("Fullscreen request failed", e);
                }
            }

            // Try to lock orientation to landscape
            if (screen.orientation && screen.orientation.lock) {
                try {
                    await screen.orientation.lock('landscape');
                } catch (e) {
                    console.log("Orientation lock failed (might require fullscreen first)", e);
                }
            }

            // Initialize Audio & Vision (must be done after user gesture)
            startBtn.textContent = "Loading sounds & camera...";
            
            // Setup vision callbacks
            this.handTracker.onHit = (side) => {
                if (this.isRunning) this.hit(side);
            };
            this.handTracker.onClap = () => {
                if (this.isRunning) this.onClapDetected();
            };

            // Fire both init requests concurrently to save time
            await Promise.all([
                this.handTracker.init(),
                this.audio.init()
            ]);

            // Hide overlay and start game
            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.style.display = 'none';
                this.startGame();
            }, 500);
        });
    }

    startGame() {
        this.isRunning = true;
        this.setupInput();
        this.loop();
    }

    setupInput() {
        // Desktop Keyboard
        window.addEventListener('keydown', (e) => {
            if (e.repeat) return;
            if (e.code === 'Space') {
                this.hit('left');
            } else if (e.code === 'Enter') {
                this.hit('right');
            }
        });

        // Desktop Mouse / Mobile Touch
        const handleTap = (clientX, clientY) => {
            if (this.isRotated) {
                // Rotated 90deg clockwise. Top of physical screen is right bongo.
                if (clientY > window.innerHeight / 2) {
                    this.hit('left');
                } else {
                    this.hit('right');
                }
            } else {
                if (clientX < window.innerWidth / 2) {
                    this.hit('left');
                } else {
                    this.hit('right');
                }
            }
        };

        window.addEventListener('mousedown', (e) => {
            // Ignore UI clicks
            if (e.target.closest('#start-overlay')) return;
            handleTap(e.clientX, e.clientY);
        });

        window.addEventListener('touchstart', (e) => {
            if (e.target.closest('#start-overlay')) return;
            // Prevent default to stop duplicate simulated mousedown events from firing
            e.preventDefault();
            // Handle multiple simultaneous touches
            for (let i = 0; i < e.changedTouches.length; i++) {
                handleTap(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
            }
        }, { passive: false });
    }

    hit(side) {
        this.scene.triggerHit(side);
        this.audio.play(side);
    }

    onClapDetected() {
        if (!this.isRunning) return;
        this.scene.triggerClap();
        this.audio.play('clap');
    }

    loop() {
        if (!this.isRunning) return;
        
        requestAnimationFrame(this.loop.bind(this));
        
        const deltaTime = this.clock.getDelta();
        
        // Pass hand tracking state to scene to move paws dynamically
        this.scene.updateHandTracking(this.handTracker.state);
        
        this.scene.update(deltaTime);
    }
}

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    new Game();
});