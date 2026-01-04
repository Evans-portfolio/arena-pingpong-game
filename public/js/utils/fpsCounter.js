/**
 * Simple FPS Counter
 */
export class FpsCounter {
    constructor() {
        this.fps = 0;
        this.frames = 0;
        this.lastTime = performance.now();
        this.element = this.createDisplay();
    }

    createDisplay() {
        const el = document.createElement('div');
        el.id = 'fps-counter';
        el.style.position = 'fixed';
        el.style.top = '10px';
        el.style.right = '10px';
        el.style.color = '#00ff00';
        el.style.fontFamily = 'monospace';
        el.style.fontSize = '14px';
        el.style.zIndex = '1000';
        el.style.pointerEvents = 'none';
        el.style.background = 'rgba(0, 0, 0, 0.5)';
        el.style.padding = '4px 8px';
        el.style.borderRadius = '4px';
        document.body.appendChild(el);
        return el;
    }

    update() {
        this.frames++;
        const now = performance.now();
        const elapsed = now - this.lastTime;

        if (elapsed >= 1000) {
            this.fps = Math.round((this.frames * 1000) / elapsed);
            this.element.textContent = `FPS: ${this.fps}`;
            this.frames = 0;
            this.lastTime = now;

            // Color coding
            if (this.fps >= 55) this.element.style.color = '#00ff00'; // Green
            else if (this.fps >= 30) this.element.style.color = '#ffff00'; // Yellow
            else this.element.style.color = '#ff0000'; // Red
        }
    }
}
