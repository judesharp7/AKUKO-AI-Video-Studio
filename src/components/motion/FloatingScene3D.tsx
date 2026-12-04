"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { shouldEnableWebGL, useReducedMotion } from "@/lib/motion";

type PointerPosition = { x: number; y: number };
type BrowserNavigator = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

const FloatingSceneCanvas = dynamic(() => import("./FloatingSceneCanvas"), {
  ssr: false,
});

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("Decorative landing scene failed to render.", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ScenePoster() {
  return (
    <div className="scene-poster" aria-hidden="true">
      <div className="scene-poster-orbit">
        <div className="scene-poster-reel">
          <span />
          <span />
          <span />
          <span />
          <i />
        </div>
      </div>
      <div className="scene-poster-card">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export function FloatingScene3D() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<PointerPosition>({ x: 0, y: 0 });
  const reducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const capabilities = navigator as BrowserNavigator;
    const evaluate = () => {
      const canRender = shouldEnableWebGL({
        reducedMotion,
        saveData: capabilities.connection?.saveData ?? false,
        screenWidth: window.innerWidth,
        deviceMemory: capabilities.deviceMemory,
        hardwareConcurrency: navigator.hardwareConcurrency,
        webgl: hasWebGL(),
      });
      setEnabled(canRender);
      if (!canRender) setReady(false);
    };
    const onVisibilityChange = () => setVisible(!document.hidden);
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.current = {
        x: (event.clientX / window.innerWidth - 0.5) * 2,
        y: (event.clientY / window.innerHeight - 0.5) * 2,
      };
    };

    evaluate();
    window.addEventListener("resize", evaluate, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    const observer = rootRef.current && "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
          rootMargin: "160px",
        })
      : null;
    if (rootRef.current && observer) observer.observe(rootRef.current);
    else setInView(true);

    return () => {
      window.removeEventListener("resize", evaluate);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      observer?.disconnect();
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} aria-hidden="true" className="relative isolate h-full min-h-[280px] w-full">
      <div className={`absolute inset-0 transition-opacity duration-500 ${ready && enabled ? "opacity-0" : "opacity-100"}`}>
        <ScenePoster />
      </div>
      {enabled && (
        <SceneErrorBoundary>
          <div
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
          >
            <FloatingSceneCanvas
              active={inView && visible}
              pointer={pointer}
              onReady={() => setReady(true)}
            />
          </div>
        </SceneErrorBoundary>
      )}
    </div>
  );
}
