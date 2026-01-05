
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
    // Center it absolutely to make scaling pivot easier
    gameContainer.style.position = 'absolute';
    gameContainer.style.left = '50%';
    gameContainer.style.top = '50%';
    gameContainer.style.transformOrigin = 'center center';

    // Disable CSS responsive behavior to prevent conflicts
    // We can do this by overriding the variables if needed, 
    // but enforcing width/height on #game container usually is enough 
    // if children use % or flex.
    // However, --arena-width is used in CSS. 
    // Let's force it on the container's style to cascade down.
    gameContainer.style.setProperty('--arena-width', '800px');
    gameContainer.style.setProperty('--arena-height', '800px');

    function resize() {
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;

        // Use actual content height so the arena can stay 800px tall.
        // (Transforms do not affect scrollHeight.)
        const contentHeight = gameContainer.scrollHeight || 1000;

        // Calculate available space
        const scaleX = windowWidth / BASE_WIDTH;
        const scaleY = windowHeight / contentHeight;

        // Keep aspect ratio, fit within screen
        // Subtract a small margin (e.g. 20px) to avoid scrollbars
        const scale = Math.min(scaleX, scaleY) * 0.95;

        gameContainer.style.transform = `translate(-50%, -50%) scale(${scale})`;
    }

    window.addEventListener('resize', resize);

    // Initial call
    resize();

    // Also observe mutations in case game becomes visible later
    const observer = new MutationObserver(() => {
        if (!gameContainer.hidden) {
            resize();
        }
    });
    observer.observe(gameContainer, { attributes: true, attributeFilter: ['hidden'] });
}
