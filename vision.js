import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export class HandTracker {
    constructor() {
        this.handLandmarker = null;
        this.video = document.createElement('video');
        this.video.setAttribute('autoplay', '');
        this.video.setAttribute('playsinline', '');
        this.video.style.display = 'none';
        document.body.appendChild(this.video);
        
        this.lastVideoTime = -1;
        
        this.state = {
            left: { x: 0, y: 0, size: 0, present: false },
            right: { x: 0, y: 0, size: 0, present: false },
            distance: 1.0
        };
        
        this.onHit = null;
        this.onClap = null;
        
        this.hitThreshold = 0.22; 
        this.hitRelease = 0.18;   
        
        this.leftHitting = false;
        this.rightHitting = false;
        
        this.clapThreshold = 0.15; 
        this.clapRelease = 0.3;    
        this.canClap = true;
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
            console.warn("Camera access denied or failed.", err);
        }
    }

    update() {
        requestAnimationFrame(() => this.update());
        
        try {
            if (this.video.currentTime !== this.lastVideoTime && this.handLandmarker) {
                this.lastVideoTime = this.video.currentTime;
                const startTimeMs = performance.now();
                const results = this.handLandmarker.detectForVideo(this.video, startTimeMs);
                
                this.processResults(results);
            }
        } catch (e) {
            console.error("Vision update error:", e);
        }
    }

    processResults(results) {
        this.state.left.present = false;
        this.state.right.present = false;

        if (!results.landmarks || results.landmarks.length === 0) return;

        const hands = results.landmarks.map(landmarks => {
            const wrist = landmarks[0];
            const middle = landmarks[9];
            const size = Math.hypot(wrist.x - middle.x, wrist.y - middle.y);
            return { x: wrist.x, y: wrist.y, size };
        });

        // Sort hands by X to determine left/right
        // Face-up phone: user left hand is on the right side of unmirrored feed (x ~ 1.0)
        hands.sort((a, b) => b.x - a.x);

        if (hands.length === 1) {
            if (hands[0].x > 0.5) {
                this.updateHand('left', hands[0]);
            } else {
                this.updateHand('right', hands[0]);
            }
        } else if (hands.length >= 2) {
            this.updateHand('left', hands[0]);
            this.updateHand('right', hands[1]);
            
            // Check for clap
            const dist = Math.hypot(hands[0].x - hands[1].x, hands[0].y - hands[1].y);
            this.state.distance = dist;
            
            if (dist < this.clapThreshold && this.canClap) {
                this.canClap = false;
                if (this.onClap) this.onClap();
            } else if (dist > this.clapRelease) {
                this.canClap = true;
            }
        }
    }

    updateHand(side, data) {
        this.state[side] = { ...data, present: true };
        
        const isHitting = side === 'left' ? this.leftHitting : this.rightHitting;
        
        if (!isHitting && data.size > this.hitThreshold) {
            if (side === 'left') this.leftHitting = true;
            else this.rightHitting = true;
            
            if (this.onHit) this.onHit(side);
        } else if (isHitting && data.size < this.hitRelease) {
            if (side === 'left') this.leftHitting = false;
            else this.rightHitting = false;
        }
    }
}