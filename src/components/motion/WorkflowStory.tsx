"use client";

import { useEffect, useRef, useState } from "react";
import { motionDurations, useReducedMotion } from "@/lib/motion";
import Link from "next/link";

const steps = [
  { title: "Idea", description: "Start with a sentence, a theme, or a moment you want to bring to life.", accent: "from-violet-500/60 to-indigo-500/10", mark: "01" },
  { title: "Character", description: "Shape a consistent cast with a look, voice, and point of view.", accent: "from-blue-500/60 to-violet-500/10", mark: "02" },
  { title: "Story", description: "Build a structured script and scene sequence you can refine.", accent: "from-fuchsia-500/50 to-blue-500/10", mark: "03" },
  { title: "Video", description: "Generate, edit, and export a complete video from your studio.", accent: "from-indigo-500/70 to-cyan-500/10", mark: "04" },
];

export function WorkflowStory() {
  const rootRef = useRef<HTMLElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || window.innerWidth < 768 || !rootRef.current) return;

    let context: { revert: () => void } | undefined;
    let disposed = false;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapModule, scrollTriggerModule]) => {
        if (disposed || !rootRef.current) return;
        const gsap = gsapModule.gsap;
        const ScrollTrigger = scrollTriggerModule.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);

        context = gsap.context(() => {
          const panels = rootRef.current?.querySelectorAll<HTMLElement>("[data-story-step]");
          panels?.forEach((panel, index) => {
            ScrollTrigger.create({
              trigger: panel,
              start: "top 58%",
              end: "bottom 42%",
              onEnter: () => setActiveStep(index),
              onEnterBack: () => setActiveStep(index),
            });
          });
        }, rootRef);
      },
    ).catch((error: unknown) => {
      console.error("Workflow scroll story failed to initialize.", error);
    });

    return () => {
      disposed = true;
      context?.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      ref={rootRef}
      id="how-it-works"
      aria-labelledby="workflow-title"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 sm:px-6 lg:py-32"
    >
      <div className="mb-12 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#A78BFA]">From spark to screen</p>
        <h2 id="workflow-title" className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          One idea. A complete story.
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#B8B8C5]">
          A guided workflow keeps the creative decisions in your hands while the studio handles the heavy lifting.
        </p>
      </div>

      <div className="grid gap-10 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
        <div className="space-y-5">
          {steps.map((step, index) => (
            <article
              key={step.title}
              data-story-step
              className="flex min-h-[220px] scroll-mt-28 items-start gap-4 border-l border-[#30303C] py-5 pl-5 sm:min-h-[250px]"
              aria-current={activeStep === index ? "step" : undefined}
            >
              <span className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-mono transition-colors duration-300 ${
                activeStep === index
                  ? "border-[#A78BFA] bg-[#7C5CFF]/20 text-white"
                  : "border-[#3B3B48] text-[#A1A1AA]"
              }`}>
                {step.mark}
              </span>
              <div>
                <h3 className="text-xl font-semibold text-white">{step.title}</h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#B8B8C5]">{step.description}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="hidden md:block">
          <div
            ref={visualRef}
            className={`workflow-visual ${reducedMotion ? "" : "sticky top-[18vh]"} flex aspect-[4/3] items-end overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${steps[activeStep].accent} p-8`}
            style={{ transitionDuration: `${motionDurations.slow}s` }}
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_28%,rgba(255,255,255,0.15),transparent_38%)]" />
            <div className="workflow-visual-frame absolute left-[20%] top-[15%] h-[52%] w-[56%] rounded-2xl border border-white/25 bg-[#11111a]/60 shadow-2xl backdrop-blur-sm" />
            <div className="workflow-visual-frame absolute left-[28%] top-[23%] h-[52%] w-[56%] rounded-2xl border border-white/30 bg-[#171726]/75 shadow-2xl backdrop-blur-sm" />
            <div className="relative z-10">
              <span className="font-mono text-xs tracking-[0.24em] text-white/70">AKUKO / {steps[activeStep].mark}</span>
              <p className="mt-2 text-4xl font-semibold text-white">{steps[activeStep].title}</p>
            </div>
            <div className="absolute right-8 top-8 grid h-14 w-14 place-items-center rounded-full border border-white/20 bg-white/10 font-mono text-sm text-white/80">
              {steps[activeStep].mark}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 md:mt-12">
        <Link
          href="/projects/new"
          className="inline-flex min-h-12 items-center justify-center rounded-xl studio-gradient px-6 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Start Creating Free
        </Link>
      </div>
    </section>
  );
}
