/**
 * Shared WebGL2 context pool for dashboard-scale rendering.
 *
 * Browsers enforce a per-tab limit of ~8-16 active WebGL contexts; creating a
 * dedicated WebGL2 context per chart evicts earlier charts on multi-chart
 * dashboards. This pool owns a single offscreen WebGL2RenderingContext plus a
 * shared cache of compiled shader programs, and blits each chart's rendered
 * frame onto that chart's lightweight 2D display canvas.
 */

export interface WebGLPoolListener {
  onContextLost(): void;
  onContextRestored(gl: WebGL2RenderingContext | null): void;
}

export interface WebGLContextPoolStats {
  readonly activeSurfaces: number;
  readonly cachedPrograms: number;
  readonly hasContext: boolean;
  readonly isContextLost: boolean;
}

export type ProgramLinkFn = (
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
) => WebGLProgram | null;

const WEBGL2_CONTEXT_ATTRS: WebGLContextAttributes = {
  alpha: true,
  antialias: true,
  premultipliedAlpha: false,
  preserveDrawingBuffer: false
};

export class SharedWebGLContextPool {
  #canvas: HTMLCanvasElement | null = null;
  #gl: WebGL2RenderingContext | null = null;
  #programs = new Map<string, WebGLProgram>();
  #listeners = new Set<WebGLPoolListener>();
  #contextLost = false;
  #onCanvasContextLost = (event: Event): void => {
    this.handleContextLost(event);
  };
  #onCanvasContextRestored = (): void => {
    this.handleContextRestored();
  };

  get canvas(): HTMLCanvasElement | null {
    return this.#canvas;
  }

  get isContextLost(): boolean {
    return this.#contextLost;
  }

  get isAvailable(): boolean {
    return (
      !this.#contextLost &&
      this.#gl !== null &&
      !(typeof this.#gl.isContextLost === 'function' && this.#gl.isContextLost())
    );
  }

  getStats(): WebGLContextPoolStats {
    return {
      activeSurfaces: this.#listeners.size,
      cachedPrograms: this.#programs.size,
      hasContext: this.#gl !== null,
      isContextLost: this.#contextLost
    };
  }

  acquire(listener: WebGLPoolListener): WebGL2RenderingContext | null {
    if (typeof document === 'undefined') return null;

    if (!this.#gl && !this.#contextLost) {
      const canvas = this.#canvas ?? document.createElement('canvas');
      const gl = canvas.getContext('webgl2', WEBGL2_CONTEXT_ATTRS);
      if (!gl) {
        return null;
      }
      if (!this.#canvas) {
        canvas.addEventListener(
          'webglcontextlost',
          this.#onCanvasContextLost,
          false
        );
        canvas.addEventListener(
          'webglcontextrestored',
          this.#onCanvasContextRestored,
          false
        );
        this.#canvas = canvas;
      }
      this.#gl = gl;
    }

    if (this.#gl || this.#contextLost) {
      this.#listeners.add(listener);
    }
    return this.#gl;
  }

  release(listener: WebGLPoolListener): void {
    this.#listeners.delete(listener);
    if (this.#listeners.size > 0) return;

    const gl = this.#gl;
    const isLost =
      this.#contextLost ||
      (gl !== null &&
        typeof gl.isContextLost === 'function' &&
        gl.isContextLost());
    if (gl && !isLost) {
      for (const program of this.#programs.values()) {
        gl.deleteProgram(program);
      }
    }
    this.#programs.clear();

    if (this.#canvas) {
      this.#canvas.removeEventListener(
        'webglcontextlost',
        this.#onCanvasContextLost
      );
      this.#canvas.removeEventListener(
        'webglcontextrestored',
        this.#onCanvasContextRestored
      );
      this.#canvas.width = 0;
      this.#canvas.height = 0;
    }
    this.#canvas = null;
    this.#gl = null;
    this.#contextLost = false;
  }

  getOrCreateProgram(
    key: string,
    vertSrc: string,
    fragSrc: string,
    linkFn: ProgramLinkFn
  ): WebGLProgram | null {
    const gl = this.#gl;
    if (!gl || !this.isAvailable) return null;

    const cached = this.#programs.get(key);
    if (cached) return cached;

    const program = linkFn(gl, vertSrc, fragSrc);
    if (program) {
      this.#programs.set(key, program);
    }
    return program;
  }

  beginFrame(pixelW: number, pixelH: number): void {
    const gl = this.#gl;
    const canvas = this.#canvas;
    if (!gl || !canvas || !this.isAvailable) return;

    const targetW = Math.max(1, pixelW);
    const targetH = Math.max(1, pixelH);
    if (canvas.width < targetW) canvas.width = targetW;
    if (canvas.height < targetH) canvas.height = targetH;

    // WebGL viewport origin is bottom-left while 2D drawImage source origin is
    // top-left, so anchoring at y = canvas.height - targetH aligns the rendered
    // rectangle with (0, 0, targetW, targetH) for a 1:1 blit.
    const viewportY = canvas.height - targetH;
    gl.viewport(0, viewportY, targetW, targetH);

    if (
      (canvas.width !== targetW || canvas.height !== targetH) &&
      typeof gl.scissor === 'function' &&
      gl.SCISSOR_TEST !== undefined
    ) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, viewportY, targetW, targetH);
    }
  }

  presentFrame(
    targetCtx: CanvasRenderingContext2D,
    pixelW: number,
    pixelH: number
  ): void {
    const gl = this.#gl;
    const canvas = this.#canvas;
    if (
      gl &&
      typeof gl.scissor === 'function' &&
      gl.SCISSOR_TEST !== undefined
    ) {
      gl.disable(gl.SCISSOR_TEST);
    }
    if (!canvas || !this.isAvailable) return;

    const targetW = Math.max(1, pixelW);
    const targetH = Math.max(1, pixelH);
    targetCtx.clearRect(0, 0, targetW, targetH);
    targetCtx.drawImage(
      canvas,
      0,
      0,
      targetW,
      targetH,
      0,
      0,
      targetW,
      targetH
    );
  }

  handleContextLost(event?: Event): void {
    event?.preventDefault();
    if (this.#contextLost) return;
    this.#contextLost = true;
    this.#programs.clear();
    for (const listener of this.#listeners) {
      listener.onContextLost();
    }
  }

  handleContextRestored(): void {
    if (!this.#canvas) return;
    this.#contextLost = false;
    this.#programs.clear();
    this.#gl = this.#canvas.getContext('webgl2', WEBGL2_CONTEXT_ATTRS);
    for (const listener of this.#listeners) {
      listener.onContextRestored(this.#gl);
    }
  }

  /**
   * Releases any lingering resources and resets the singleton pool (useful in
   * tests or teardown hooks).
   */
  reset(): void {
    const copy = Array.from(this.#listeners);
    for (const listener of copy) {
      this.release(listener);
    }
    if (this.#listeners.size === 0 && (this.#gl || this.#canvas)) {
      this.release({
        onContextLost: () => undefined,
        onContextRestored: () => undefined
      });
    }
  }
}

const sharedPool = new SharedWebGLContextPool();

export function getSharedWebGLContextPool(): SharedWebGLContextPool {
  return sharedPool;
}

export function getWebGLContextPoolStats(): WebGLContextPoolStats {
  return sharedPool.getStats();
}
