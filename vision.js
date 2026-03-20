import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export class HandTracker {
    constructor() {
        this.handLandmarker = null;
        this.video = document.createElement('video');
        this.video.setAttribute('autoplay', '');
        this.video.setAttribute('playsinline', '');
        this.video.style.display = 'none';
        document.body.appendChild(this.video);
        this.handsDetected = 0;
        this.handsDistance = 1.0;
        this.lastVideoTime = -1;
        this.recentlyClose = false;
        this.lastCloseTime = 0;
    }

    async init() {
        try {
            const vision = await FilesetResolver.forVisionTasks(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
            );
            this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
                },
                runningMode: "VIDEO",
                numHands: 2
            });

            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: "user" } 
            });
            this.video.srcObject = stream;
            
            await new Promise((resolve) => {
                this.video.onloadeddata = () => resolve();
            });
            
            this.update();
        } catch (err) {
            console.warn("Camera access denied or failed. Hand tracking disabled. Fallback to mic only.", err);
        }
    }

    update() {
        requestAnimationFrame(() => this.update());
        
        try {
            if (this.video.currentTime !== this.lastVideoTime && this.handLandmarker) {
                this.lastVideoTime = this.video.currentTime;
                const startTimeMs = performance.now();
                const results = this.handLandmarker.detectForVideo(this.video, startTimeMs);
                
                this.handsDetected = results.landmarks ? results.landmarks.length : 0;
                
                if (this.handsDetected >= 2) {
                    // Approximate distance between wrists (landmark 0)
                    const hand1 = results.landmarks[0][0];
                    const hand2 = results.landmarks[1][0];
                    
                    const dx = hand1.x - hand2.x;
                    const dy = hand1.y - hand2.y;
                    const dz = hand1.z - hand2.z;
                    
                    this.handsDistance = Math.sqrt(dx*dx + dy*dy + dz*dz);
                    
                    // Allow up to 0.5 normalized distance to count as "nearby"
                    if (this.handsDistance < 0.5) {
                        this.recentlyClose = true;
                        this.lastCloseTime = startTimeMs;
                    }
                }
                
                // Keep the "recently close" state valid for 500ms to allow audio sync
                if (performance.now() - this.lastCloseTime > 500) {
                    this.recentlyClose = false;
                }
            }
        } catch (e) {
            console.error("Vision update error:", e);
        }
    }

    areHandsClose() {
        // Fallback to true if hand tracking failed to load, keeping the game playable via mic only
        if (!this.handLandmarker) return true; 
        return this.recentlyClose;
    }
}