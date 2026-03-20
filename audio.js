export class AudioManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.buffers = {};
        this.isLoaded = false;
    }

    async init(onClapCallback, checkHandsCallback) {
        if (this.ctx.state === 'suspended') {
            await this.ctx.resume();
        }
        await Promise.all([
            this.load('left', 'bongo_left.mp3'),
            this.load('right', 'bongo_right.mp3'),
            this.load('clap', 'clap.mp3')
        ]);
        this.isLoaded = true;
        
        if (onClapCallback) {
            this.startMic(onClapCallback, checkHandsCallback);
        }
    }

    async startMic(onClap, checkHandsCallback) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const source = this.ctx.createMediaStreamSource(stream);
            
            // High-pass filter to remove low-frequency speech and background rumble
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 2500; // Claps have lots of high-frequency energy, speech usually doesn't
            
            const analyser = this.ctx.createAnalyser();
            analyser.fftSize = 512;
            
            source.connect(filter);
            filter.connect(analyser);
            
            const micDataArray = new Float32Array(analyser.fftSize);
            let movingAverage = 0;
            let lastClapTime = 0;
            
            const detectClap = () => {
                requestAnimationFrame(detectClap);
                analyser.getFloatTimeDomainData(micDataArray);
                
                let sumSquares = 0;
                for (let i = 0; i < micDataArray.length; i++) {
                    sumSquares += micDataArray[i] * micDataArray[i];
                }
                const rms = Math.sqrt(sumSquares / micDataArray.length);
                
                const now = performance.now();
                
                // Transient detection: look for a sharp volume spike in the high frequencies
                // 1. Must be louder than an absolute baseline (prevents triggering in dead silence)
                // 2. Must be a sudden spike compared to the recent moving average
                if (rms > 0.025 && rms > movingAverage * 3.0 && (now - lastClapTime > 250)) {
                    // Check if hands were recently close (vision)
                    if (!checkHandsCallback || checkHandsCallback()) {
                        lastClapTime = now;
                        if (onClap) onClap();
                    }
                }
                
                // Track background noise envelope (adapts quickly to reject sustained noises)
                movingAverage = movingAverage * 0.8 + rms * 0.2;
            };
            
            detectClap();
        } catch (err) {
            console.warn('Microphone access denied or failed. Clapping feature disabled.', err);
        }
    }

    async load(name, url) {
        try {
            const response = await fetch(url);
            const arrayBuffer = await response.arrayBuffer();
            this.buffers[name] = await this.ctx.decodeAudioData(arrayBuffer);
        } catch (e) {
            console.error(`Failed to load audio: ${url}`, e);
            // Fallback synthetic sound if asset fails
            this.buffers[name] = this.createSyntheticBongo(name === 'left' ? 150 : 250, name === 'clap');
        }
    }

    createSyntheticBongo(freq, isClap = false) {
        // Fallback generator just in case assets are missing
        const duration = isClap ? 0.2 : 0.5;
        const sampleRate = this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, sampleRate * duration, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < buffer.length; i++) {
            const t = i / sampleRate;
            if (isClap) {
                // White noise burst for clap fallback
                data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 30);
            } else {
                data[i] = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 10);
            }
        }
        return buffer;
    }

    play(name) {
        if (!this.isLoaded || !this.buffers[name]) return;
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[name];
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = 0.8; // Prevent clipping
        
        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        source.start(0);
    }
}