import { AudioManager } from './audio.js';
import { GameScene } from './scene.js';
import * as THREE from 'three';

class Game {
    constructor() {
        this.audio = new AudioManager();
        
        const container = document.getElementById('game-container');
        this.scene = new GameScene(container);
        
        this.clock = new THREE.Clock();
        this.isRunning = false;

        this.setupUI();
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

            // Initialize Audio (must be done after user gesture)
            startBtn.textContent = "Loading sounds...";
            await this.audio.init();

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
        const handleTap = (clientX) => {
            const halfWidth = window.innerWidth / 2;
            if (clientX < halfWidth) {
                this.hit('left');
            } else {
                this.hit('right');
            }
        };

        window.addEventListener('mousedown', (e) => {
            // Ignore UI clicks
            if (e.target.closest('#start-overlay')) return;
            handleTap(e.clientX);
        });

        window.addEventListener('touchstart', (e) => {
            if (e.target.closest('#start-overlay')) return;
            // Handle multiple simultaneous touches
            for (let i = 0; i < e.changedTouches.length; i++) {
                handleTap(e.changedTouches[i].clientX);
            }
        }, { passive: false }); // passive: false allows preventDefault if we add it later
    }

    hit(side) {
        this.scene.triggerHit(side);
        this.audio.play(side);
    }

    loop() {
        if (!this.isRunning) return;
        
        requestAnimationFrame(this.loop.bind(this));
        
        const deltaTime = this.clock.getDelta();
        this.scene.update(deltaTime);
    }
}

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    new Game();
});