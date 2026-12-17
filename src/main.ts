import { MycoralGame } from './Game';
import { renderWebGLFallbackOverlay, WebGLInitError } from './webglRecovery';

async function bootstrap(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Continue even if font readiness check fails
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) {
    console.warn('Mycoral Paradise: Missing #game-canvas or #ui-root');
    return;
  }

  const existingOverlay = uiRoot.querySelector('.webgl-recovery-backdrop');
  if (existingOverlay) existingOverlay.remove();

  try {
    const game = new MycoralGame(canvas, uiRoot);
    await game.init();
  } catch (err) {
    const isWebGLError =
      err instanceof WebGLInitError ||
      (err instanceof Error && /webgl/i.test(err.message));

    console.warn('Mycoral Paradise startup failed:', err);

    renderWebGLFallbackOverlay(uiRoot, {
      title: isWebGLError ? '3D Graphics Unavailable' : 'Unable to Start Game',
      message: isWebGLError
        ? 'Your browser could not create a WebGL 3D context for Mycoral Paradise right now.'
        : 'Mycoral Paradise encountered an unexpected startup issue.',
      detail: err instanceof Error ? err.message : String(err),
      onRetry: () => {
        void bootstrap();
      },
      showReload: true,
    });
  }
}

void bootstrap();

