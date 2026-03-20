export class AudioManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.buffers = {};
        this.isLoaded = false;
    }

    async init() {
        if (this.ctx.state === 'suspended') {
            await this.ctx.resume();
        }
        await Promise.all([
            this.load('left', 'bongo_left.mp3'),
            this.load('right', 'bongo_right.mp3'),
            this.load('clap', 'clap.mp3')
        ]);
        this.isLoaded = true;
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