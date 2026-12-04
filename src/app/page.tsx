import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  Check,
  Clapperboard,
  Film,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { CountUp } from "@/components/motion/CountUp";
import { FloatingScene3D } from "@/components/motion/FloatingScene3D";
import { LandingHeader } from "@/components/motion/LandingHeader";
import { LandingMotionController } from "@/components/motion/LandingMotionController";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { WorkflowStory } from "@/components/motion/WorkflowStory";

const highlights = [
  {
    icon: Clapperboard,
    title: "Characters that stay consistent",
    description: "Build a cast with a clear look, voice, and point of view before the first scene.",
  },
  {
    icon: WandSparkles,
    title: "A story you can shape",
    description: "Turn a simple idea into a structured script and scenes you can refine.",
  },
  {
    icon: AudioLines,
    title: "A complete studio workflow",
    description: "Create, review, edit, and export your video without losing your creative thread.",
  },
];

const scenes = [
  { title: "A city wakes up", label: "DOCUMENTARY", gradient: "from-blue-500/60 via-indigo-900/70 to-slate-950" },
  { title: "The last lantern", label: "FOLKLORE", gradient: "from-amber-400/50 via-rose-950/80 to-slate-950" },
  { title: "A brighter idea", label: "BRAND STORY", gradient: "from-fuchsia-500/45 via-violet-950/80 to-slate-950" },
  { title: "Small steps, big sky", label: "EDUCATION", gradient: "from-cyan-400/45 via-blue-950/80 to-slate-950" },
];

export default function LandingPage() {
  return (
    <MotionProvider>
      <div className="min-h-screen overflow-hidden bg-[#0B0B10] text-white">
        <LandingMotionController />
        <LandingHeader />

        <main>
          <section className="relative isolate min-h-[calc(100svh-72px)] overflow-hidden">
            <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
              <ParallaxLayer speed={0.05} className="absolute -left-32 top-20 h-96 w-96 rounded-full bg-violet-700/20 blur-[110px]" />
              <ParallaxLayer speed={0.13} className="absolute right-[8%] top-32 h-72 w-72 rounded-full bg-blue-600/20 blur-[100px]" />
              <ParallaxLayer speed={0.22} className="absolute bottom-[-8rem] left-[42%] h-80 w-80 rounded-full bg-indigo-600/15 blur-[110px]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(124,92,255,0.12),transparent_58%)]" />
            </div>

            <div className="mx-auto grid min-h-[calc(100svh-72px)] max-w-7xl items-center gap-8 px-5 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-20">
              <div className="relative z-10 mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
                <ScrollReveal>
                  <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#D4D4DC] shadow-[0_8px_40px_rgba(27,22,54,0.2)]">
                    <Sparkles className="h-3.5 w-3.5 text-[#B9A8FF]" aria-hidden="true" />
                    From first thought to final cut
                  </div>
                </ScrollReveal>
                <ScrollReveal delay={0.05}>
                  <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-white sm:text-6xl lg:text-7xl">
                    Create complete AI videos from{" "}
                    <span className="studio-gradient-text">just an idea.</span>
                  </h1>
                </ScrollReveal>
                <ScrollReveal delay={0.1}>
                  <p className="mx-auto mt-6 max-w-xl text-pretty text-base leading-relaxed text-[#C2C2CE] sm:text-lg lg:mx-0">
                    Shape a character, build a story, and bring every scene together in one calm, guided studio.
                  </p>
                </ScrollReveal>
                <ScrollReveal delay={0.15}>
                  <div className="mt-9 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                    <Link
                      href="/projects/new"
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl studio-gradient px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_42px_rgba(91,70,199,0.3)] transition-transform hover:scale-[1.025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                    >
                      Start Creating Free
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <a
                      href="#how-it-works"
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B9A8FF]"
                    >
                      See How It Works
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </ScrollReveal>
                <ScrollReveal delay={0.2}>
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#B8B8C5] lg:justify-start">
                    <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> Your story stays yours</span>
                    <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> Guided, not complicated</span>
                  </div>
                </ScrollReveal>
              </div>

              <div className="relative mx-auto w-full max-w-[580px] lg:max-w-none">
                <div className="absolute inset-8 rounded-full bg-violet-500/20 blur-[90px]" aria-hidden="true" />
                <div className="relative aspect-[1.12] overflow-hidden rounded-[2rem] border border-white/10 bg-[#101019]/90 shadow-[0_35px_120px_rgba(30,25,66,0.45)]">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(124,92,255,0.14),transparent_55%)]" aria-hidden="true" />
                  <FloatingScene3D />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#0B0B10] via-[#0B0B10]/70 to-transparent p-5 pt-20 sm:p-7 sm:pt-24">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.22em] text-[#B9A8FF]">YOUR CREATIVE STUDIO</p>
                      <p className="mt-1 text-sm font-medium text-white sm:text-base">Idea → Character → Story → Video</p>
                    </div>
                    <span className="hidden rounded-full border border-white/15 bg-black/30 px-3 py-1 font-mono text-[10px] text-[#D4D4DC] sm:inline-flex">
                      READY WHEN YOU ARE
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <WorkflowStory />

          <section className="mx-auto max-w-7xl px-5 py-8 sm:px-6 lg:py-12" aria-label="Studio capabilities">
            <div className="grid gap-4 rounded-3xl border border-white/10 bg-white/[0.025] p-5 sm:grid-cols-3 sm:p-8">
              <ScrollReveal>
                <p className="text-sm text-[#A1A1AA]">A storyboard, ready to grow</p>
                <p className="mt-2 text-3xl font-semibold text-white"><CountUp value={90} suffix="+" /></p>
                <p className="mt-1 text-xs text-[#B8B8C5]">scenes you can shape</p>
              </ScrollReveal>
              <ScrollReveal delay={0.06}>
                <p className="text-sm text-[#A1A1AA]">Room for a full story</p>
                <p className="mt-2 text-3xl font-semibold text-white"><CountUp value={30} suffix=" min" /></p>
                <p className="mt-1 text-xs text-[#B8B8C5]">long-form creative projects</p>
              </ScrollReveal>
              <ScrollReveal delay={0.12}>
                <p className="text-sm text-[#A1A1AA]">Made for the big screen</p>
                <p className="mt-2 text-3xl font-semibold text-white"><CountUp value={1080} suffix="p" /></p>
                <p className="mt-1 text-xs text-[#B8B8C5]">export options for your vision</p>
              </ScrollReveal>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:py-28">
            <ScrollReveal>
              <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#A78BFA]">Made for your imagination</p>
                  <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Every story has a first frame.</h2>
                </div>
                <p className="max-w-md text-sm leading-relaxed text-[#B8B8C5]">
                  Start with a documentary, a folklore epic, a product story, or whatever you can imagine next.
                </p>
              </div>
            </ScrollReveal>
            <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:mx-0 sm:px-0">
              {scenes.map((scene, index) => (
                <ScrollReveal key={scene.title} delay={index * 0.04} className="min-w-[78vw] snap-start sm:min-w-[44vw] lg:min-w-[calc(25%-12px)]">
                  <div className={`group relative flex aspect-[0.82] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${scene.gradient} p-5 transition-transform duration-300 hover:-translate-y-1`}>
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,255,255,0.16),transparent_50%)] opacity-70" aria-hidden="true" />
                    <div className="relative flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.18em] text-white/75">{scene.label}</span>
                      <span className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/15 text-xs text-white/80">{String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <div className="relative">
                      <div className="mb-3 h-px w-14 origin-left scale-x-[0.64] bg-white/70 transition-transform duration-300 group-hover:scale-x-100" />
                      <h3 className="text-xl font-semibold text-white">{scene.title}</h3>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-6 lg:pb-32">
            <div className="grid gap-5 md:grid-cols-3">
              {highlights.map((item, index) => {
                const Icon = item.icon;
                return (
                  <ScrollReveal key={item.title} delay={index * 0.05}>
                    <TiltCard maxTilt={4} className="h-full rounded-2xl border border-white/10 bg-[#15151C] p-6">
                      <span className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-violet-400/10 text-[#B9A8FF]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#B8B8C5]">{item.description}</p>
                    </TiltCard>
                  </ScrollReveal>
                );
              })}
            </div>
          </section>

          <footer className="border-t border-white/10 bg-[#0A0A0E]">
            <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-lg font-semibold text-white">Your next story starts here.</p>
                <p className="mt-1 text-sm text-[#A1A1AA]">A thoughtful studio for ideas worth sharing.</p>
              </div>
              <Link
                href="/projects/new"
                className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl studio-gradient px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:self-auto"
              >
                Start Creating Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mx-auto flex max-w-7xl items-center justify-between px-5 pb-7 text-xs text-[#8F8F9D] sm:px-6">
              <span className="inline-flex items-center gap-2"><Film className="h-4 w-4" aria-hidden="true" /> AKUKO AI Video Studio</span>
              <span>Idea → Character → Story → Video</span>
            </div>
          </footer>
        </main>
      </div>
    </MotionProvider>
  );
}
