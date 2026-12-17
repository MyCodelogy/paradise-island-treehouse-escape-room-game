import * as THREE from 'three';

export class WebGLInitError extends Error {
  public readonly causeError: unknown;

  constructor(message: string, causeError?: unknown) {
    super(message);
    this.name = 'WebGLInitError';
    this.causeError = causeError;
  }
}

export interface ResilientRendererResult {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  usedFallback: boolean;
}

interface RendererAttempt {
  label: string;
  useFreshCanvas?: boolean;
  params: Omit<THREE.WebGLRendererParameters, 'canvas'>;
}

const RENDERER_ATTEMPTS: RendererAttempt[] = [
  {
    label: 'high-performance-aa',
    params: {
      antialias: true,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    },
  },
  {
    label: 'default-aa',
    params: {
      antialias: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    },
  },
  {
    label: 'default-no-aa',
    params: {
      antialias: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    },
  },
  {
    label: 'fresh-canvas-minimal',
    useFreshCanvas: true,
    params: {
      antialias: false,
      alpha: false,
      stencil: false,
      depth: true,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: false,
    },
  },
];

function createReplacementCanvas(original: HTMLCanvasElement): HTMLCanvasElement {
  const fresh = document.createElement('canvas');
  fresh.id = original.id;
  fresh.className = original.className;
  fresh.width = original.width || original.clientWidth || window.innerWidth || 640;
  fresh.height = original.height || original.clientHeight || window.innerHeight || 480;
  return fresh;
}

/**
 * Attempts to initialize a Three.js WebGLRenderer using progressively more
 * permissive context attributes and, as a last resort, a fresh canvas element
 * before throwing a typed WebGLInitError.
 */
export function createResilientWebGLRenderer(
  canvas: HTMLCanvasElement
): ResilientRendererResult {
  let lastError: unknown = null;

  for (let i = 0; i < RENDERER_ATTEMPTS.length; i++) {
    const attempt = RENDERER_ATTEMPTS[i];
    const targetCanvas = attempt.useFreshCanvas ? createReplacementCanvas(canvas) : canvas;

    try {
      const renderer = new THREE.WebGLRenderer({
        ...attempt.params,
        canvas: targetCanvas,
      });

      const gl = renderer.getContext();
      if (!gl || gl.isContextLost()) {
        renderer.dispose();
        throw new Error(`WebGL context unavailable after ${attempt.label} initialization`);
      }

      if (attempt.useFreshCanvas && canvas.parentElement) {
        canvas.parentElement.replaceChild(targetCanvas, canvas);
      }

      return {
        renderer,
        canvas: targetCanvas,
        usedFallback: i >= 2,
      };
    } catch (err) {
      lastError = err;
    }
  }

  const detail = lastError instanceof Error ? lastError.message : String(lastError ?? 'Unknown WebGL error');
  throw new WebGLInitError(
    `Could not initialize a WebGL 3D context (${detail})`,
    lastError
  );
}

export interface WebGLRecoveryOverlayOptions {
  title: string;
  message: string;
  detail?: string;
  onRetry?: () => void;
  showReload?: boolean;
}

export function renderWebGLFallbackOverlay(
  container: HTMLElement,
  options: WebGLRecoveryOverlayOptions
): HTMLElement {
  const existing = container.querySelector('.webgl-recovery-backdrop');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.className = 'webgl-recovery-backdrop';
  backdrop.setAttribute('role', 'alertdialog');
  backdrop.setAttribute('aria-modal', 'true');

  const card = document.createElement('div');
  card.className = 'webgl-recovery-card';

  const badge = document.createElement('div');
  badge.className = 'webgl-recovery-badge';
  badge.textContent = 'MYCORAL PARADISE';

  const title = document.createElement('h1');
  title.className = 'webgl-recovery-title';
  title.textContent = options.title;

  const text = document.createElement('p');
  text.className = 'webgl-recovery-text';
  text.textContent = options.message;

  const tips = document.createElement('ul');
  tips.className = 'webgl-recovery-tips';
  const tipItems = [
    'Close other heavy 3D tabs or browser windows to free GPU memory.',
    'Ensure hardware acceleration / WebGL is enabled in your browser settings.',
    'Tap Retry below or reload the page to re-initialize 3D graphics.',
  ];
  for (const item of tipItems) {
    const li = document.createElement('li');
    li.textContent = item;
    tips.appendChild(li);
  }

  const actions = document.createElement('div');
  actions.className = 'webgl-recovery-actions';

  if (options.onRetry) {
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'webgl-recovery-btn primary';
    retryBtn.textContent = 'Retry 3D Graphics';
    retryBtn.addEventListener('click', () => {
      options.onRetry?.();
    });
    actions.appendChild(retryBtn);
  }

  if (options.showReload !== false) {
    const reloadBtn = document.createElement('button');
    reloadBtn.type = 'button';
    reloadBtn.className = 'webgl-recovery-btn secondary';
    reloadBtn.textContent = 'Reload Page';
    reloadBtn.addEventListener('click', () => {
      window.location.reload();
    });
    actions.appendChild(reloadBtn);
  }

  card.appendChild(badge);
  card.appendChild(title);
  card.appendChild(text);
  card.appendChild(tips);
  card.appendChild(actions);

  if (options.detail) {
    const detailEl = document.createElement('div');
    detailEl.className = 'webgl-recovery-detail';
    detailEl.textContent = options.detail;
    card.appendChild(detailEl);
  }

  backdrop.appendChild(card);
  container.appendChild(backdrop);
  return backdrop;
}
