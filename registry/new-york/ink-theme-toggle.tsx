"use client";

// React 18+. Self-contained: styles and liquid-ink renderer are included.
// Geometry adapted from vishalkaithoju.com; please credit the inspiration.
// Mount one provider per document. The application owns its light/dark palette.

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type InkTheme = "light" | "dark";

export interface InkThemeContextValue {
  theme: InkTheme;
  ready: boolean;
  toggle: (button: HTMLElement) => void;
  setTheme: (theme: InkTheme) => void;
}

export interface InkThemeProviderProps {
  children: ReactNode;
  storageKey?: string;
  preserveSelector?: string;
  defaultTheme?: InkTheme;
  /** Read and write the theme to localStorage. Disable when a host owns persistence. */
  persist?: boolean;
}

export interface InkThemeToggleProps extends Omit<
  ComponentPropsWithoutRef<"button">,
  "type"
> {
  showLabel?: boolean;
}

interface Point {
  x: number;
  y: number;
  r: number;
  phase: number;
  nx: number;
  ny: number;
  light: number;
  glint: number;
}

interface RunningTransition {
  dark: boolean;
  finish: () => void;
  resetTimeout: () => void;
}

interface Arm {
  angle: number;
  seed: number;
  dx: number;
  dy: number;
  length: number;
  size: number;
  speed: number;
  side: number;
}

const createPoint = (
  x: number,
  y: number,
  r: number,
  phase: number
): Point => ({
  glint: 0,
  light: 0,
  nx: 0,
  ny: 0,
  phase,
  r,
  x,
  y,
});

export const transitionDuration = (dark: boolean, mobile: boolean) => {
  if (mobile) {
    return dark ? 1280 : 1140;
  }
  return dark ? 1780 : 1620;
};

export const advanceProgress = (
  progress: number,
  dark: boolean,
  elapsed: number,
  duration: number
) =>
  Math.max(0, Math.min(1, progress + (dark ? elapsed : -elapsed) / duration));

const ThemeContext = createContext<InkThemeContextValue | null>(null);

const INK_THEME_CSS = `
/* Portable styles. Your application supplies the light/dark palette. */
.ink-theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
  transition: background-color 180ms ease, transform 120ms ease;
}
.ink-theme-toggle--labeled {
  width: auto;
  gap: 8px;
  padding: 0 12px;
  border-radius: 999px;
  font: inherit;
  font-size: 13px;
  white-space: nowrap;
}
.ink-theme-toggle:is(:hover, :focus-visible):not(:disabled) {
  background: color-mix(in srgb, currentColor 7%, transparent);
}
.ink-theme-toggle:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}
.ink-theme-toggle:active:not(:disabled) {
  transform: scale(0.95);
}
.ink-theme-toggle:disabled {
  cursor: wait;
  opacity: 0.6;
}
@media (prefers-reduced-motion: reduce) {
  .ink-theme-toggle {
    transition: none;
  }
}
.ink-theme-wash,
.ink-theme-edge {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2147483647;
}
.ink-theme-wash {
  mix-blend-mode: difference;
}
.ink-theme-instant *,
.ink-theme-instant *::before,
.ink-theme-instant *::after,
.ink-theme-running *,
.ink-theme-running *::before,
.ink-theme-running *::after {
  transition: none !important;
}
`;

/** One provider per document. No animation libraries or framework dependencies. */
export const InkThemeProvider = ({
  children,
  storageKey = "ink-theme",
  preserveSelector = "img, video, [data-ink-preserve]",
  defaultTheme = "light",
  persist = true,
}: InkThemeProviderProps) => {
  const [theme, setThemeState] = useState<InkTheme>(defaultTheme);
  const [ready, setReady] = useState(false);
  const running = useRef<RunningTransition | null>(null);
  const graphicsLost = useRef(false);
  const mounted = useRef(true);
  const appliedTheme = useRef<InkTheme | null>(null);

  const apply = useCallback((dark: boolean) => {
    const root = document.documentElement;
    const next = dark ? "dark" : "light";
    appliedTheme.current = next;
    root.classList.add("ink-theme-instant");
    root.dataset.theme = next;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = next;
    if (mounted.current) {
      setThemeState(dark ? "dark" : "light");
    }
    void root.offsetWidth;
    root.classList.remove("ink-theme-instant");
  }, []);

  useEffect(() => {
    mounted.current = true;
    const root = document.documentElement;
    const previousDataTheme = root.dataset.theme;
    const previousColorScheme = root.style.colorScheme;
    let initial = defaultTheme === "dark";
    if (persist) {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          initial = saved === "dark";
        }
      } catch {
        // Storage can be unavailable.
      }
    }
    apply(initial);
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) {
        return;
      }
      const dark = event.newValue === "dark";
      if (running.current) {
        running.current.dark = dark;
        running.current.finish();
      } else {
        apply(dark);
      }
    };
    if (persist) {
      window.addEventListener("storage", sync);
    }
    return () => {
      mounted.current = false;
      running.current?.finish();
      if (persist) {
        window.removeEventListener("storage", sync);
      }
      // Restore attributes this provider introduced, but only if a host has not
      // changed them since. The `dark` class is owned by the host (for example
      // next-themes) and is always left in place.
      if (root.dataset.theme === appliedTheme.current) {
        if (previousDataTheme === undefined) {
          delete root.dataset.theme;
        } else {
          root.dataset.theme = previousDataTheme;
        }
      }
      if (root.style.colorScheme === appliedTheme.current) {
        root.style.colorScheme = previousColorScheme;
      }
    };
  }, [apply, defaultTheme, persist, storageKey]);

  const toggle = useCallback(
    (button: HTMLElement) => {
      const root = document.documentElement;
      const dark = running.current
        ? !running.current.dark
        : root.dataset.theme !== "dark";
      try {
        if (persist) {
          localStorage.setItem(storageKey, dark ? "dark" : "light");
        }
      } catch {
        // Keep working without persistence.
      }
      if (running.current) {
        running.current.dark = dark;
        running.current.resetTimeout();
        return;
      }
      const reduced = matchMedia("(prefers-reduced-motion: reduce)");
      if (
        reduced.matches ||
        document.hidden ||
        graphicsLost.current ||
        !CSS.supports("mix-blend-mode", "difference") ||
        !window.Path2D
      ) {
        apply(dark);
        return;
      }
      const mobile = matchMedia(
        "(max-width: 767px), (pointer: coarse)"
      ).matches;
      const duration = transitionDuration(dark, mobile);
      const wash = document.createElement("canvas");
      const ink = document.createElement("canvas");
      wash.className = "ink-theme-wash";
      ink.className = "ink-theme-edge";
      wash.setAttribute("aria-hidden", "true");
      ink.setAttribute("aria-hidden", "true");
      const events = new AbortController();
      let frame = 0;
      let timeout = 0;
      const state = { dark } as RunningTransition;

      const finish = () => {
        if (running.current !== state) {
          return;
        }
        running.current = null;
        events.abort();
        window.clearTimeout(timeout);
        cancelAnimationFrame(frame);
        wash.remove();
        ink.remove();
        wash.width = 0;
        ink.width = 0;
        root.classList.remove("ink-theme-running");
        apply(state.dark);
      };
      const resetTimeout = () => {
        window.clearTimeout(timeout);
        timeout = window.setTimeout(finish, duration + 1000);
      };
      state.finish = finish;
      state.resetTimeout = resetTimeout;
      running.current = state;

      try {
        const rect = button.getBoundingClientRect();
        // eslint-disable-next-line no-use-before-define
        const render = makeField(
          ink,
          wash,
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          dark,
          mobile,
          preserveSelector
        );
        if (!render) {
          finish();
          return;
        }
        document.body.append(wash, ink);
        root.classList.add("ink-theme-running");
        const options = { passive: true, signal: events.signal };
        for (const event of ["resize", "scroll", "pagehide"]) {
          window.addEventListener(event, finish, options);
        }
        document.addEventListener("visibilitychange", finish, options);
        reduced.addEventListener("change", finish, options);
        window.visualViewport?.addEventListener("resize", finish, options);
        let previous = performance.now();
        let progress = dark ? 0 : 1;

        const paint = (now: number) => {
          if (running.current !== state) {
            return;
          }
          try {
            const elapsed = now - previous;
            if (elapsed > 250) {
              finish();
              return;
            }
            if (elapsed >= 15) {
              previous = now;
              progress = advanceProgress(
                progress,
                state.dark,
                elapsed,
                duration
              );
              if (progress === 0 || progress === 1) {
                finish();
                return;
              }
              render(progress);
            }
            frame = requestAnimationFrame(paint);
          } catch {
            graphicsLost.current = true;
            finish();
          }
        };
        resetTimeout();
        frame = requestAnimationFrame(paint);
      } catch {
        graphicsLost.current = true;
        finish();
      }
    },
    [apply, persist, preserveSelector, storageKey]
  );

  const setTheme = useCallback(
    (next: InkTheme) => {
      const dark = next === "dark";
      if (running.current) {
        running.current.dark = dark;
        running.current.finish();
        return;
      }
      apply(dark);
    },
    [apply]
  );

  const value = useMemo(
    () => ({ ready, setTheme, theme, toggle }),
    [ready, setTheme, theme, toggle]
  );

  return (
    <ThemeContext.Provider value={value}>
      <style>{INK_THEME_CSS}</style>
      {children}
    </ThemeContext.Provider>
  );
};

export const useInkTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useInkTheme must be used within an InkThemeProvider.");
  }
  return context;
};

export const InkThemeToggle = forwardRef<
  HTMLButtonElement,
  InkThemeToggleProps
>(function InkThemeToggle(
  {
    "aria-label": ariaLabel,
    className,
    disabled,
    onClick,
    showLabel = false,
    ...props
  },
  ref
) {
  const { theme, toggle, ready } = useInkTheme();
  const label =
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button
      {...props}
      ref={ref}
      type="button"
      className={cn(
        "ink-theme-toggle",
        showLabel && "ink-theme-toggle--labeled",
        className
      )}
      onClick={(event) => {
        toggle(event.currentTarget);
        onClick?.(event);
      }}
      disabled={!ready || disabled}
      aria-label={ariaLabel ?? (showLabel ? undefined : label)}
    >
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {theme === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
          </>
        ) : (
          <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
        )}
      </svg>
      {showLabel && (
        <span>Switch to {theme === "dark" ? "light" : "dark"}</span>
      )}
    </button>
  );
});

/** Backwards-compatible alias for the original `ThemeToggle` export. */
export const ThemeToggle = InkThemeToggle;

// Ink contour geometry adapted from the inspected vishalkaithoju.com reference.
// Browser APIs are only accessed when makeField is called; safe to import during SSR.
const makeWash = (
  canvas: HTMLCanvasElement,
  spreading: boolean,
  w: number,
  h: number,
  preserveSelector: string
) => {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }
  ctx.scale(canvas.width / w, canvas.height / h);
  const holes = [...document.querySelectorAll(preserveSelector)].map((el) =>
    el.getBoundingClientRect()
  );
  return (boundary: Path2D) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (!spreading) {
      boundary.rect(0, 0, w, h);
    }
    ctx.clip(boundary, "evenodd");
    ctx.fillStyle = spreading ? "#f5f5f5" : "#ffffff";
    ctx.fillRect(0, 0, w, h);
    for (const r of holes) {
      ctx.clearRect(r.left, r.top, r.width, r.height);
    }
    ctx.restore();
  };
};

const { min, max, hypot, sin, cos, PI } = Math;
const tau = 2 * PI;
const clamp = (u: number) => max(0, min(1, u));

const smooth = (u: number) => {
  const s = clamp(u);
  return s * s * (3 - 2 * s);
};

// Draw contours with a changing cross section instead of constant-width strokes.
// Highlights follow the normals of the strand and break up around each bend.
const ribbon = (
  c: CanvasRenderingContext2D,
  points: Point[],
  color: string,
  offset: number,
  thickness: number | ((point: Point) => number),
  closed = false
) => {
  const count = points.length;
  const path = new Path2D();
  for (const side of [1, -1]) {
    for (let j = 0; j <= count; j += 1) {
      const n = closed ? j % count : min(j, count - 1);
      const p = points[side === 1 ? n : count - 1 - n];
      const half = typeof thickness === "number" ? thickness : thickness(p);
      const d = p.r * (offset + side * half);
      path.lineTo(p.x + p.nx * d, p.y + p.ny * d);
    }
  }
  c.fillStyle = color;
  c.fill(path);
};

const coat = (c: CanvasRenderingContext2D, points: Point[], closed = false) => {
  // Round tight turns before offsetting the spine into two edges.
  if (!closed) {
    for (let pass = 0; pass < 2; pass += 1) {
      let [prev] = points;
      for (let i = 1; i < points.length - 1; i += 1) {
        const p = points[i];
        const next = points[i + 1];
        const x = (prev.x + 2 * p.x + next.x) / 4;
        const y = (prev.y + 2 * p.y + next.y) / 4;
        prev = p;
        points[i] = { ...p, x, y };
      }
    }
  }
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const prev = points[i - 1] ?? (closed ? (points.at(-1) ?? p) : p);
    const next = points[i + 1] ?? (closed ? (points[0] ?? p) : p);
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const length = hypot(dx, dy) || 1;
    p.nx = -dy / length;
    p.ny = dx / length;
    const facing = 0.55 * p.nx + 0.83 * p.ny;
    p.light = smooth(0.57 + 0.48 * facing + 0.34 * sin(p.phase));
    p.glint = smooth(2.8 * (p.light - 0.67) + 0.27 * cos(1.7 * p.phase));
  }
  // Paint a narrow contact shadow along the body, avoiding a full-screen blur.
  c.save();
  c.translate(0, 2);
  ribbon(c, points, "#00091a14", 0, 1.2, closed);
  ribbon(c, points, "#00091a1a", 0, 1.07, closed);
  c.restore();
  ribbon(c, points, "#040508", 0, 1, closed);
  ribbon(c, points, "#11151d", -0.29, (p) => 0.31 * p.light, closed);
  ribbon(c, points, "#28313e", -0.44, (p) => 0.16 * p.light, closed);
  ribbon(c, points, "#627589", -0.49, (p) => 0.07 * p.glint, closed);
  ribbon(c, points, "#c1d4e5", -0.51, (p) => 0.026 * p.glint * p.glint, closed);
  ribbon(c, points, "#1b232e", 0.69, (p) => 0.14 * (1 - 0.8 * p.light), closed);
  ribbon(
    c,
    points,
    "#8e9bae",
    0.7,
    (p) => 0.032 * smooth(0.75 - p.light + 0.32 * cos(p.phase)),
    closed
  );
};

const makeField = (
  canvas: HTMLCanvasElement,
  wash: HTMLCanvasElement,
  x: number,
  y: number,
  spreading: boolean,
  mobile: boolean,
  preserveSelector: string
) => {
  const root = document.documentElement;
  const w = root.clientWidth;
  const h = root.clientHeight;
  if (!w || !h) {
    return null;
  }
  const far = hypot(max(x, w - x), max(y, h - y));
  const scale = min(mobile ? min(w, h) / 530 : 1.55, far / 1110);
  // A bounded, CPU-backed drawing surface keeps ribbon tessellation off the GPU.
  // Devices with few cores get a smaller budget to keep frame fills affordable.
  const cores = navigator.hardwareConcurrency ?? 8;
  let budget = 1_250_000;
  if (mobile) {
    budget = 540_000;
  } else if (cores <= 4) {
    budget = 820_000;
  }
  const dpr = min(1.25, window.devicePixelRatio, Math.sqrt(budget / (w * h)));
  canvas.width = Math.ceil(w * dpr);
  wash.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * dpr);
  wash.height = Math.ceil(h * dpr);
  const c = canvas.getContext("2d", { willReadFrequently: true });
  const shade = makeWash(wash, spreading, w, h, preserveSelector);
  if (!c || !shade) {
    return null;
  }
  c.scale(canvas.width / w, canvas.height / h);
  const count = mobile ? 36 : 54;
  const arms: Arm[] = Array.from({ length: count }, (_, i) => {
    const angle = (tau * (i + 0.31 * sin(i * 31))) / count;
    const seed = 3.71 * i;
    return {
      angle,
      dx: cos(angle),
      dy: sin(angle),
      length: 153 + 80 * sin(8.6 * i) + 46 * cos(i * 17),
      seed,
      side: i % 2 ? 1 : -1,
      size: 20 + 8 * cos(i * 5.6) + 5 * sin(i * 7.8),
      speed: 17 + 4 * sin(i * 7),
    };
  });
  const segments = mobile ? 160 : 352;
  const trunkSteps = mobile ? 26 : 48;
  const forkSteps = mobile ? 12 : 22;
  const rootSteps = mobile ? 6 : 12;
  const angles = Array.from({ length: segments }, (_, i) => {
    const a = (i * tau) / segments;
    return { a, dx: cos(a), dy: sin(a) };
  });

  return (t: number) => {
    c.clearRect(0, 0, w, h);
    const pulse = sin(PI * t);
    const strength = scale * smooth(t * 3.8) * smooth((1 - t) * 4.4);
    const radius = (far + 8) * (0.62 * t + 0.38 * smooth(t));
    const wave = t * 7.5;
    const boundary = (a: number) => {
      const folds =
        44 * sin(5 * a + wave * 0.4) +
        33 * cos(9 * a - wave * 0.36) +
        20 * sin(16 * a + wave * 0.7) +
        8 * cos(29 * a - wave) +
        4 * sin(43 * a + wave);
      return radius + folds * strength;
    };
    const rim: Point[] = [];
    const path = new Path2D();
    for (const { a, dx, dy } of angles) {
      const r = boundary(a);
      const px = x + dx * r;
      const py = y + dy * r;
      const phase = 23 * a + wave;
      rim.push(
        createPoint(
          px,
          py,
          strength * (11 + 4 * sin(phase) + 3 * cos(7 * a - wave)),
          phase
        )
      );
      path.lineTo(px, py);
    }
    path.closePath();
    shade(path);
    if (strength < 0.01) {
      return;
    }
    coat(c, rim, true);

    for (const { angle, seed, dx, dy, length, size, speed, side } of arms) {
      const base = boundary(angle);
      const bx = x + dx * base;
      const by = y + dy * base;
      if (
        bx < -90 * scale ||
        bx > w + 90 * scale ||
        by < -90 * scale ||
        by > h + 90 * scale
      ) {
        continue;
      }
      // The tip finds purchase, stretches out and waits while the root catches up.
      // On release, adhesion holds each tip a little longer before it lets go.
      const cycle = t * speed + seed;
      const grip = smooth(0.5 + 0.5 * sin(cycle));
      const pull = spreading
        ? 1
        : 0.88 + 0.34 * smooth(0.45 + 0.65 * sin(cycle - 1));
      const reach =
        strength *
        (length * (0.74 + 0.32 * grip) + 14 * sin(cycle * 0.63)) *
        pull;
      const thickness =
        (size * strength * (0.91 - 0.24 * grip)) / Math.sqrt(pull);
      const bend = 0.55 + 0.45 * pulse;
      // Sample along a trail fixed in page coordinates. As the root advances,
      // the same bends travel down the body rather than sliding over the page.
      const trail = (distance: number) => {
        const k = distance / scale;
        return (
          (25 * sin(k * 0.025 + seed) +
            10 * cos(k * 0.049 + seed * 3) +
            22 * sin(k * 0.014 - seed)) *
          strength *
          bend
        );
      };
      const start = trail(base);
      const center = (u: number) => {
        const distance = base + reach * u;
        const offset =
          trail(distance) -
          start * (1 - smooth(u * 1.4)) +
          strength *
            u *
            (11 * sin(cycle - 5 * u) + 18 * side * cos(cycle * 0.52 - 6 * u));
        return {
          x: x + dx * distance - dy * offset,
          y: y + dy * distance + dx * offset,
        };
      };
      const points: Point[] = [];
      // A submerged root narrows into the dark surface behind the advancing rim.
      for (let i = rootSteps; i > 0; i -= 1) {
        const v = i / rootSteps;
        const distance = base - 58 * strength * v;
        const offset = (trail(distance) - start) * 0.56;
        points.push(
          createPoint(
            x + distance * dx - offset * dy,
            y + distance * dy + offset * dx,
            thickness * (1 - smooth(v)),
            (distance / scale) * 0.064 - wave + seed
          )
        );
      }
      for (let i = 0; i <= trunkSteps; i += 1) {
        const u = i / trunkSteps;
        const phase = ((base + reach * u) / scale) * 0.064 - wave + seed;
        const taper = 0.72 * (1 - u) ** 2 + 0.28 * (1 - u) + 0.08;
        const bulge =
          (0.15 * sin(phase) + 0.09 * cos(phase * 1.86)) * smooth(u * 6);
        const tip = 0.11 * grip * smooth((u - 0.84) * 9);
        const r =
          thickness *
          (taper * (1 + bulge) + tip) *
          Math.sqrt(clamp((1 - u) * 18));
        const position = center(u);
        points.push(createPoint(position.x, position.y, r, phase));
      }
      // Smaller filaments split away from the trunk on their own rhythm.
      const forks = length > (mobile ? 205 : 140) ? 2 : 1;
      for (let j = 0; j < forks; j += 1) {
        const fork: Point[] = [];
        const origin = j ? 0.53 : 0.25;
        const sign = j ? -side : side;
        const split = seed + j * 2 + wave * 1.43;
        const span = 0.53 + 0.2 * sin(split);
        for (let i = 0; i <= forkSteps; i += 1) {
          const u = i / forkSteps;
          const p = center(origin + u * span);
          const spread =
            sign *
            strength *
            u *
            (49 + 22 * sin(split + 4 * u) + 13 * sin(seed - u * 9));
          fork.push(
            createPoint(
              p.x - dy * spread,
              p.y + dx * spread,
              thickness * (j ? 0.16 : 0.25) * (1 - u) ** 1.25,
              split + u * 9
            )
          );
        }
        coat(c, fork);
      }
      coat(c, points);
    }
  };
};
