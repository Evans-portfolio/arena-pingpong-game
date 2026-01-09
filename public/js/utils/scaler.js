
export function initScaler() {
    const gameContainer = document.getElementById('game');
    if (!gameContainer) return;

    // Base dimensions we want to maintain (Desktop View)
    // Arena is 800x800 (User Config). HUD is ~100. Menu ~60. Padding ~40.
    // Total approx 800x1000.
    const BASE_WIDTH = 800;

    // Apply base styles to lock the resolution
    gameContainer.style.width = `${BASE_WIDTH}px`;
    // Height is dynamic (content-driven). Forcing a fixed height here causes
    // flexbox to shrink the arena, which desyncs it from server coordinates.
    gameContainer.style.height = 'auto';
    // Center it relative to the viewport to make scaling stable across layouts
    gameContainer.style.position = 'fixed';
    gameContainer.style.left = '50%';
    gameContainer.style.top = '50%';
    gameContainer.style.transformOrigin = 'center center';
    gameContainer.style.willChange = 'transform';

    // Disable CSS responsive behavior to prevent conflicts
    // We can do this by overriding the variables if needed, 
    // but enforcing width/height on #game container usually is enough 
    // if children use % or flex.
    // However, --arena-width is used in CSS. 
    // Let's force it on the container's style to cascade down.
    gameContainer.style.setProperty('--arena-width', '800px');
    gameContainer.style.setProperty('--arena-height', '800px');

    function getViewportSize() {
        // Prefer visualViewport when available (handles mobile UI bars / zoom better)
        const vv = window.visualViewport;
        if (vv) {
            return { width: vv.width, height: vv.height };
        }

        // clientWidth/clientHeight are less sensitive to scrollbars than innerWidth/innerHeight
        const root = document.documentElement;
        return { width: root.clientWidth, height: root.clientHeight };
    }

    function resize() {
        const { width: viewportWidth, height: viewportHeight } = getViewportSize();

        // Use actual content height so the arena can stay 800px tall.
        // (Transforms do not affect scrollHeight.)
        const contentHeight = gameContainer.scrollHeight || 1000;

        // Calculate available space
        const scaleX = viewportWidth / BASE_WIDTH;
        const scaleY = viewportHeight / contentHeight;

        // Keep aspect ratio, fit within screen
        // Subtract a small margin (e.g. 20px) to avoid scrollbars
        const scale = Math.max(0.1, Math.min(scaleX, scaleY) * 0.95);

        gameContainer.style.transform = `translate(-50%, -50%) scale(${scale})`;
    }

    let scheduled = false;
    function scheduleResize() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
            scheduled = false;
            resize();
        });
    }

    window.addEventListener('resize', scheduleResize);
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', scheduleResize);
        window.visualViewport.addEventListener('scroll', scheduleResize);
    }

    // Initial call
    scheduleResize();

    // Re-scale when content height changes (fonts, HUD changes, legend wrapping, etc.)
    const resizeObserver = new ResizeObserver(() => scheduleResize());
    resizeObserver.observe(gameContainer);

    // Fonts can load after first paint and change metrics -> re-scale once ready
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        document.fonts.ready.then(() => scheduleResize());
    }

    // Also observe mutations in case game becomes visible later
    const observer = new MutationObserver(() => {
        if (!gameContainer.hidden) {
            scheduleResize();
        }
    });
    observer.observe(gameContainer, { attributes: true, attributeFilter: ['hidden'] });
}
