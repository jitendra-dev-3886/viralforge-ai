import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Film,
  Image,
  Layers,
  Menu,
  Mic,
  Palette,
  Pause,
  Play,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  WandSparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

const showcaseCards = [
  {
    title: "AI Reel · Product Launch",
    tag: "9:16 Video",
    duration: "0:15",
    image: "/demo/reel-launch.webp",
    video: "/promo/promo-1.mp4",
    gradient: "from-[#2d1b69] via-[#151d32] to-[#0c3547]",
    accent: "text-[#27d9e8]",
    icon: Film,
  },
  {
    title: "Hook Script & Voiceover",
    tag: "Script → Audio",
    duration: "0:30",
    image: "/demo/script-voice.webp",
    video: "/promo/promo-2.mp4",
    gradient: "from-[#1a1438] via-[#2b1f5e] to-[#10162a]",
    accent: "text-[#c4b5fd]",
    icon: Mic,
  },
  {
    title: "Carousel · Growth Tips",
    tag: "5 Slides",
    duration: "HD",
    image: "/demo/carousel-tips.webp",
    video: "/promo/promo-3.mp4",
    gradient: "from-[#0e2a47] via-[#151d32] to-[#3b1d5e]",
    accent: "text-[#67e8f9]",
    icon: Layers,
  },
  {
    title: "Visual Pack · Brand Kit",
    tag: "AI Image",
    duration: "4K",
    image: "/demo/brand-kit.webp",
    video: "/promo/promo-4.mp4",
    gradient: "from-[#3b1d5e] via-[#181633] to-[#080b18]",
    accent: "text-[#e879f9]",
    icon: Image,
  },
];

const workflowSteps = [
  { number: "01", title: "Studio Brief", text: "Define topic, niche, platform, format, and brand voice in seconds.", icon: WandSparkles, image: "/demo/brand-kit.webp" },
  { number: "02", title: "AI Script", text: "Generate hooks, scene-by-scene scripts, captions, and CTAs.", icon: FileText, image: "/demo/script-voice.webp" },
  { number: "03", title: "Media & Visuals", text: "Match every scene with curated visuals or AI-generated assets.", icon: Image, image: "/demo/carousel-tips.webp" },
  { number: "04", title: "Voice & Render", text: "Add natural voiceover, music, and export ready-to-post video.", icon: Mic, image: "/demo/reel-launch.webp" },
  { number: "05", title: "Schedule & Publish", text: "Queue across connected social accounts or automate your calendar.", icon: Send, image: "/demo/brand-kit.webp" },
];

const features = [
  { icon: Film, title: "AI Video & Reel Studio", text: "Turn a single idea into scene-by-scene scripts, visuals, voiceovers, and final rendered videos." },
  { icon: Image, title: "Image & Carousel Engine", text: "Create cohesive visual posts and multi-slide carousels tailored to every social platform." },
  { icon: Palette, title: "Brand Kit Consistency", text: "Save your brand identity, tone, colors, and defaults so every campaign stays on-brand." },
  { icon: CalendarDays, title: "Auto Mode & Scheduler", text: "Plan ahead and automate recurring generation and publishing on your own schedule." },
  { icon: BarChart3, title: "Unified Workspace", text: "Manage projects, content history, media assets, and compliance in one streamlined studio." },
  { icon: Sparkles, title: "Multi-Provider AI", text: "Use your preferred AI workflow and stay in full control of drafts before anything goes live." },
];

// Live published reels and shorts embedded on the homepage.
const liveEmbeds = [
  {
    platform: "YouTube",
    label: "YouTube Short #1",
    embedUrl: "https://www.youtube.com/embed/aBdVLe__EBU?autoplay=1&mute=1&loop=1&playlist=aBdVLe__EBU&playsinline=1",
    accent: "text-red-400 border-red-500/30 bg-red-500/10",
  },
  {
    platform: "YouTube",
    label: "YouTube Short #2",
    embedUrl: "https://www.youtube.com/embed/B9ha4_ibiz4?autoplay=1&mute=1&loop=1&playlist=B9ha4_ibiz4&playsinline=1",
    accent: "text-red-400 border-red-500/30 bg-red-500/10",
  },
  {
    platform: "Instagram",
    label: "Instagram Reel #1",
    embedUrl: "https://www.instagram.com/reel/Dg_j7UIvVHH/embed",
    accent: "text-pink-400 border-pink-500/30 bg-pink-500/10",
  },
];

const faqs = [
  {
    q: "Can I review content before it is published?",
    a: "Yes. Every draft can be edited scene-by-scene and reviewed inside your workspace before approving or scheduling it for publication.",
  },
  {
    q: "Which content formats does ViralFlow support?",
    a: "ViralFlow supports social posts, short-form reel scripts, carousels, blog outlines, AI images, voiceovers, and rendered videos.",
  },
  {
    q: "Do I keep my existing projects and brand kits?",
    a: "Yes. All projects, brands, media assets, schedules, and history live inside your connected workspace.",
  },
  {
    q: "Is there a free way to get started?",
    a: "Yes. Create an account to explore the workspace and generate your first drafts right away.",
  },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-white" aria-label="ViralFlow home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-white shadow-lg shadow-[#8057ff]/30">
        <Sparkles size={18} />
      </span>
      <span className="text-lg font-bold tracking-tight">
        Viral<span className="text-[#27d9e8]">Flow</span>
      </span>
    </Link>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(true);
  const [unmutedVideo, setUnmutedVideo] = useState(null);
  const [zoomedVideo, setZoomedVideo] = useState(null);

  useEffect(() => {
    if (!demoPlaying) return;
    const timer = setInterval(() => {
      setDemoStep((s) => (s + 1) % workflowSteps.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [demoPlaying]);

  const activeDemo = workflowSteps[demoStep];
  const DemoIcon = activeDemo.icon;

  return (
    <div className="min-h-screen bg-[#080b18] pb-20 text-[#f8fafc] selection:bg-[#8057ff]/40 selection:text-white md:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#8057ff] focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080b18]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Brand />

          <nav className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2 py-1.5 md:flex" aria-label="Main navigation">
            {[
              ["Features", "#features"],
              ["Workflow", "#workflow"],
              ["Showcase", "#showcase"],
              ["Pricing", "#pricing"],
              ["FAQ", "#faq"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="rounded-full px-4 py-1.5 text-sm font-medium text-[#9aa7bd] transition hover:bg-white/10 hover:text-white"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/login" className="hidden text-sm font-medium text-[#9aa7bd] transition hover:text-white sm:inline-block">
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#8057ff] to-[#5b8cff] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#8057ff]/25 transition hover:opacity-95"
            >
              Start Creating <ArrowUpRight size={15} />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-[#9aa7bd] hover:bg-white/10 hover:text-white md:hidden"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-white/10 bg-[#080b18] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {["#features", "#workflow", "#showcase", "#faq"].map((href, i) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#9aa7bd] hover:bg-white/5 hover:text-white"
                >
                  {["Features", "Workflow", "Showcase", "FAQ"][i]}
                </a>
              ))}
              <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-white/5">
                Sign in
              </Link>
            </div>
          </div>
        )}
      </header>

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden pb-20 pt-20 sm:pt-28">
          {/* Horizon glow */}
          <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[1100px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#8057ff]/30 via-[#27d9e8]/15 to-transparent blur-3xl" />
          <div className="pointer-events-none absolute left-1/2 top-28 h-[420px] w-[900px] -translate-x-1/2 rounded-[100%] border-t border-[#8057ff]/40 bg-gradient-to-b from-[#8057ff]/10 to-transparent" />

          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <div className="vf-animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#27d9e8]">
              <Sparkles size={13} /> Your AI-Powered Social Content Creation Studio
            </div>

            <h1 className="vf-animate-fade-up mt-7 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Create Scroll-Stopping
              <br />
              <span className="bg-gradient-to-r from-[#a78bfa] via-[#8057ff] to-[#27d9e8] bg-clip-text text-transparent">
                Content With AI.
              </span>
            </h1>

            <p className="vf-animate-fade-up mx-auto mt-6 max-w-2xl text-base leading-7 text-[#9aa7bd] sm:text-lg">
              Go from a single idea to scripted scenes, stunning visuals, natural voiceovers, and scheduled social posts — all inside one unified creative studio.
            </p>

            <div className="vf-animate-fade-up mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#8057ff] to-[#27d9e8] px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#8057ff]/30 transition hover:opacity-95 sm:text-base"
              >
                Start Creating <ArrowRight size={17} />
              </Link>
              <a
                href="#workflow"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10 sm:text-base"
              >
                <Play size={15} /> Explore Features
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#9aa7bd] sm:text-sm">
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#27d9e8]" /> Studio Brief to Final Video</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#27d9e8]" /> Brand Kit Consistency</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#27d9e8]" /> Multi-Platform Scheduling</span>
            </div>
          </div>

          {/* Cinematic horizontal preview strip */}
          <div id="showcase" className="relative mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 items-start gap-5 lg:grid-cols-4">
              {showcaseCards.map(({ title, tag, duration, image, video, gradient, accent, icon: Icon }, i) => {
                const isUnmuted = unmutedVideo === video;
                return (
                  <div
                    key={title}
                    className={`group relative transition duration-300 hover:-translate-y-1.5 ${
                      i % 2 === 0 ? "vf-animate-float" : "vf-animate-float-delayed"
                    }`}
                  >
                    {/* Hover glow ring around card */}
                    <div className="pointer-events-none absolute -inset-1 rounded-[20px] bg-gradient-to-br from-[#8057ff] via-[#27d9e8] to-[#e879f9] opacity-0 blur-md transition duration-500 group-hover:opacity-65" />
                    <div
                      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${gradient} p-4 shadow-2xl transition duration-300 group-hover:border-white/35 group-hover:shadow-[0_0_32px_rgba(128,87,255,0.4)]`}
                    >
                    <div className="flex items-center justify-between">
                      <span className={`rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold ${accent}`}>
                        {tag}
                      </span>
                      <span className="text-xs font-medium text-[#9aa7bd]">{duration}</span>
                    </div>
                    <div className="relative mt-4 overflow-hidden rounded-xl border border-white/10 bg-black">
                      <video
                        src={video}
                        poster={image}
                        aria-label={title}
                        autoPlay
                        muted={!isUnmuted}
                        loop
                        playsInline
                        preload="metadata"
                        className="block h-auto w-full"
                      />
                      <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setUnmutedVideo(isUnmuted ? null : video)}
                          aria-label={isUnmuted ? `Mute ${title}` : `Unmute ${title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur transition hover:bg-black/85"
                        >
                          {isUnmuted ? <Volume2 size={14} /> : <VolumeX size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setZoomedVideo({ title, tag, duration, image, video })}
                          aria-label={`Zoom ${title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur transition hover:bg-black/85"
                        >
                          <ZoomIn size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <p className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Icon size={14} className={accent} /> {title}
                      </p>
                      <ArrowUpRight size={15} className="text-[#9aa7bd] transition group-hover:text-white" />
                    </div>
                  </div>
                  </div>
                );
              })}
            </div>
          </div>

          {zoomedVideo && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
              onClick={() => setZoomedVideo(null)}
              role="dialog"
              aria-modal="true"
              aria-label={zoomedVideo.title}
            >
              <div
                className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#0f1629] p-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-white">{zoomedVideo.title}</p>
                    <p className="text-xs text-[#9aa7bd]">{zoomedVideo.tag} · {zoomedVideo.duration}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setUnmutedVideo((cur) => (cur === zoomedVideo.video ? null : zoomedVideo.video))
                      }
                      aria-label={unmutedVideo === zoomedVideo.video ? "Mute video" : "Unmute video"}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                    >
                      {unmutedVideo === zoomedVideo.video ? (
                        <>
                          <Volume2 size={14} /> Sound On
                        </>
                      ) : (
                        <>
                          <VolumeX size={14} /> Sound Off
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomedVideo(null)}
                      aria-label="Close zoomed video"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                    >
                      <ZoomOut size={14} /> Close
                    </button>
                  </div>
                </div>
                <video
                  src={zoomedVideo.video}
                  poster={zoomedVideo.image}
                  autoPlay
                  muted={unmutedVideo !== zoomedVideo.video}
                  loop
                  playsInline
                  controls
                  controlsList="nofullscreen"
                  className="max-h-[70vh] w-full rounded-xl bg-black object-contain"
                />
              </div>
            </div>
          )}
        </section>

        {/* 5-Step Workflow */}
        <section id="workflow" className="border-t border-white/10 bg-[#10162a]/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#27d9e8]">
                From Idea To Video In 5 Steps
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                One streamlined creative workflow.
              </h2>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {workflowSteps.map(({ number, title, text, icon: Icon }, i) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => { setDemoStep(i); setDemoPlaying(false); }}
                  className={`rounded-2xl border p-5 text-left transition ${
                    demoStep === i
                      ? "border-[#8057ff] bg-[#151d32] shadow-lg shadow-[#8057ff]/20"
                      : "border-white/10 bg-[#151d32]/60 hover:border-[#8057ff]/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-[#27d9e8]">{number}</span>
                    <Icon size={18} className="text-[#a78bfa]" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#9aa7bd]">{text}</p>
                </button>
              ))}
            </div>

            {/* Interactive Workflow Demo Player */}
            <div className="mt-10 overflow-hidden rounded-3xl border border-white/10 bg-[#080b18] shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#10162a] px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-3 text-xs font-medium text-[#9aa7bd]">
                    ViralFlow Interactive Workflow Demo — Step {activeDemo.number} / 05
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { setDemoStep((s) => (s - 1 + workflowSteps.length) % workflowSteps.length); setDemoPlaying(false); }}
                    className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-[#cbd5e1] hover:bg-white/10"
                    aria-label="Previous step"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8057ff] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6d42f5]"
                  >
                    {demoPlaying ? <><Pause size={13} /> Pause</> : <><Play size={13} /> Play</>}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDemoStep((s) => (s + 1) % workflowSteps.length); setDemoPlaying(false); }}
                    className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-[#cbd5e1] hover:bg-white/10"
                    aria-label="Next step"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              <div className="relative grid gap-6 p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
                <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#8057ff]/20 blur-3xl" />
                <div className="relative">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#27d9e8]/30 bg-[#27d9e8]/10 px-3 py-1 text-xs font-semibold text-[#27d9e8]">
                    <DemoIcon size={14} /> Step {activeDemo.number}
                  </span>
                  <h3 className="mt-4 text-2xl font-bold text-white sm:text-3xl">{activeDemo.title}</h3>
                  <p className="mt-3 text-base leading-7 text-[#9aa7bd]">{activeDemo.text}</p>
                  <div className="mt-6 flex gap-2">
                    {workflowSteps.map((s, idx) => (
                      <span
                        key={s.number}
                        className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                          idx <= demoStep ? "bg-gradient-to-r from-[#8057ff] to-[#27d9e8]" : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#10162a] shadow-2xl">
                  <img
                    key={activeDemo.image}
                    src={activeDemo.image}
                    alt={activeDemo.title}
                    className="aspect-video w-full object-cover transition duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080b18]/90 via-[#080b18]/40 to-transparent p-4">
                    <p className="text-sm font-semibold text-white">{activeDemo.title}</p>
                    <p className="text-xs text-[#cbd5e1]">Preview inside ViralFlow Studio</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a78bfa]">
                Built for Modern Creators
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Everything you need to create, finish, and publish faster.
              </h2>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <div
                  key={title}
                  className="group rounded-2xl border border-white/10 bg-[#151d32]/70 p-6 transition hover:-translate-y-0.5 hover:border-[#8057ff]/40"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#8057ff]/25 to-[#27d9e8]/20 text-[#27d9e8]">
                    <Icon size={21} />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#9aa7bd]">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Social Embeds Showcase */}
        <section id="social-embeds" className="border-t border-white/10 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a78bfa]">
                Publish Everywhere
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Built for YouTube, Instagram &amp; Facebook.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-[#9aa7bd]">
                Embed your live published reels, shorts, and videos directly from every platform.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {liveEmbeds.map((item) => (
                <div
                  key={item.label}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#151d32]/80 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${item.accent}`}>
                      {item.platform}
                    </span>
                    <span className="text-xs text-[#9aa7bd]">{item.label}</span>
                  </div>

                  {item.embedUrl ? (
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                      <iframe
                        src={item.embedUrl}
                        title={item.label}
                        className="aspect-[9/14] min-h-[480px] w-full"
                        loading="lazy"
                        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-video flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#080b18] p-6 text-center">
                      <Play size={28} className="text-[#8057ff]" />
                      <p className="mt-3 text-sm font-medium text-white">{item.label}</p>
                      <p className="mt-1 text-xs text-[#9aa7bd]">{item.hint}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-t border-white/10 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#27d9e8]">
                Simple, Transparent Plans
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Start free, upgrade when you grow.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-[#9aa7bd]">
                View live plan limits and billing details inside your workspace anytime.
              </p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {[
                { name: "Starter", badge: "Free to start", desc: "Explore the AI studio, create projects, and draft scripts.", cta: "Start Free", highlight: false },
                { name: "Creator", badge: "Most popular", desc: "Unlock more generations, voiceovers, renders, and scheduling.", cta: "Get Started", highlight: true },
                { name: "Studio", badge: "For teams", desc: "Scale brand kits, Auto Mode workflows, and publishing volume.", cta: "Create Workspace", highlight: false },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                    plan.highlight
                      ? "border-[#8057ff] bg-gradient-to-b from-[#1a1438] to-[#10162a] shadow-xl shadow-[#8057ff]/20"
                      : "border-white/10 bg-[#151d32]/70"
                  }`}
                >
                  <div>
                    <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${plan.highlight ? "bg-[#8057ff]/25 text-[#c4b5fd]" : "bg-white/[0.06] text-[#9aa7bd]"}`}>
                      {plan.badge}
                    </span>
                    <h3 className="mt-4 text-2xl font-bold text-white">{plan.name}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#9aa7bd]">{plan.desc}</p>
                  </div>
                  <Link
                    to="/register"
                    className={`mt-8 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      plan.highlight
                        ? "bg-gradient-to-r from-[#8057ff] to-[#27d9e8] text-white hover:opacity-95"
                        : "border border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
                    }`}
                  >
                    {plan.cta} <ArrowRight size={15} />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-white/10 bg-[#10162a]/40 py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Frequently asked questions
            </h2>
            <div className="mt-10 space-y-3">
              {faqs.map(({ q, a }, i) => {
                const isOpen = openFaq === i;
                return (
                  <div key={q} className="overflow-hidden rounded-2xl border border-white/10 bg-[#151d32]/80">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : i)}
                      className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-white sm:text-base"
                    >
                      {q}
                      <ChevronDown size={18} className={`shrink-0 text-[#9aa7bd] transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && (
                      <div className="border-t border-white/10 px-6 py-4 text-sm leading-6 text-[#9aa7bd]">
                        {a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#1a1438] via-[#10162a] to-[#0c2d42] px-6 py-14 text-center shadow-2xl sm:px-12">
              <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#8057ff]/30 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-[#27d9e8]/20 blur-3xl" />
              <div className="relative">
                <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Ready to transform your content workflow?
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#9aa7bd] sm:text-base">
                  Start creating scripts, visuals, voiceovers, and scheduled campaigns in one AI-powered studio.
                </p>
                <Link
                  to="/register"
                  className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#8057ff] to-[#27d9e8] px-8 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#8057ff]/30 transition hover:opacity-95 sm:text-base"
                >
                  Start Creating Free <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <Brand />
          <p className="text-xs text-[#9aa7bd]">© {new Date().getFullYear()} ViralFlow. All rights reserved.</p>
          <div className="flex items-center gap-6 text-xs font-medium text-[#9aa7bd]">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#workflow" className="hover:text-white">Workflow</a>
            <Link to="/login" className="hover:text-white">Sign in</Link>
          </div>
        </div>
      </footer>

      {/* Mobile App Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#080b18]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto flex h-16 max-w-md items-center justify-around">
          <a
            href="#features"
            className="flex min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium text-[#9aa7bd] transition active:text-white"
          >
            <Layers size={19} />
            <span>Features</span>
          </a>
          <a
            href="#workflow"
            className="flex min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium text-[#9aa7bd] transition active:text-white"
          >
            <WandSparkles size={19} />
            <span>Workflow</span>
          </a>
          <Link
            to="/register"
            aria-label="Start Creating"
            className="-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-white shadow-lg shadow-[#8057ff]/35 transition active:scale-95"
          >
            <Sparkles size={21} />
          </Link>
          <a
            href="#showcase"
            className="flex min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium text-[#9aa7bd] transition active:text-white"
          >
            <Film size={19} />
            <span>Showcase</span>
          </a>
          <Link
            to="/login"
            className="flex min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium text-[#9aa7bd] transition active:text-white"
          >
            <ArrowRight size={19} />
            <span>Sign in</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
