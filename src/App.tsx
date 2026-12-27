import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Code2,
  DoorOpen,
  Globe2,
  Heart,
  MapPin,
  Menu,
  Music4,
  Pause,
  Play,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { startAmbience } from "./hackathon/music";

/* ------------------------------------------------------------------ */
/*  MUSUBI 結び HACKATHON 2027 — a Japanese-aesthetic hackathon site  */
/*  結び (musubi) = "to tie / to knot" — tying people, ideas & code   */
/*  into one thread, like the journey in Suzume.                      */
/* ------------------------------------------------------------------ */

const EVENT_DATE = new Date("2027-01-30T09:00:00+05:30").getTime();

function useCountdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, EVENT_DATE - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    mins: Math.floor((diff / 60_000) % 60),
    secs: Math.floor((diff / 1_000) % 60),
  };
}

type Petal = { left: string; size: number; duration: number; delay: number; opacity: number };

function usePetals(count: number): Petal[] {
  return useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: `${(i * 53 + 7) % 100}%`,
        size: 8 + ((i * 7) % 12),
        duration: 11 + ((i * 13) % 12),
        delay: -((i * 17) % 18),
        opacity: 0.45 + ((i * 11) % 50) / 100,
      })),
    [count],
  );
}

const TRACKS = [
  {
    jp: "未来の扉",
    romaji: "Mirai no Tobira",
    en: "AI & Future Tech",
    icon: Sparkles,
    color: "from-violet-500/25 to-fuchsia-500/10 border-violet-300/30",
    chip: "bg-violet-400 text-[#141b3d]",
    desc: "Build with models, agents and new intelligence. Find the door to tomorrow's technology.",
    ideas: ["AI study buddy", "Voice-first apps", "Smart agents"],
    prize: "₹50,000",
  },
  {
    jp: "命の扉",
    romaji: "Inochi no Tobira",
    en: "Climate & Health",
    icon: Heart,
    color: "from-emerald-500/25 to-teal-500/10 border-emerald-300/30",
    chip: "bg-emerald-300 text-[#141b3d]",
    desc: "Code that cares for people and the planet — health, climate, accessibility and safety.",
    ideas: ["Air-quality maps", "Health reminders", "Disaster alerts"],
    prize: "₹50,000",
  },
  {
    jp: "繋がりの扉",
    romaji: "Tsunagari no Tobira",
    en: "Web, Community & Creators",
    icon: Users,
    color: "from-amber-500/25 to-orange-500/10 border-amber-300/30",
    chip: "bg-amber-300 text-[#141b3d]",
    desc: "Tools that tie people together — communities, learning, art, music and storytelling.",
    ideas: ["Creator platforms", "Local help networks", "Story games"],
    prize: "₹50,000",
  },
  {
    jp: "自由の扉",
    romaji: "Jiyū no Tobira",
    en: "Open / Wildcard",
    icon: DoorOpen,
    color: "from-rose-500/25 to-pink-500/10 border-rose-300/30",
    chip: "bg-rose-300 text-[#141b3d]",
    desc: "No rules, no walls. Any idea that makes people say “wow” — this door is always open.",
    ideas: ["Anything goes", "Hardware hacks", "Glorious nonsense"],
    prize: "₹50,000",
  },
];

const SCHEDULE: { time: string; title: string; jp: string; desc: string; highlight?: boolean }[] = [
  { time: "09:00", jp: "開門", title: "Doors Open & Check-in", desc: "Arrive, grab your MUSUBI wristband, meet your team at the giant knot board." },
  { time: "10:00", jp: "開会", title: "Opening Ceremony", desc: "The story of Musubi, rules, tracks and the 36-hour journey begins." },
  { time: "11:00", jp: "結び", title: "Team Musubi Meetup", desc: "Find teammates, pitch your door, tie your team together." },
  { time: "12:00", jp: "開始", title: "Hacking Begins!", desc: "36 hours on the clock. Mentors, snacks and whiteboards are unlocked.", highlight: true },
  { time: "18:00", jp: "学び", title: "Workshops & Mentor Rounds", desc: "AI tools, pitching, design — plus 1:1 mentor sessions at every table." },
  { time: "23:59", jp: "真夜中", title: "Midnight Ramen Break", desc: "A very serious part of the schedule. Hot noodles, then back to building." },
  { time: "06:00", jp: "朝日", title: "Sunrise Demo Practice", desc: "Polish your story. Judges love a demo that starts with the problem." },
  { time: "09:00", jp: "提出", title: "Submissions Close", desc: "Final push — submit your project, repo link and 2-minute demo video.", highlight: true },
  { time: "11:00", jp: "発表", title: "Live Demos", desc: "Every team presents live. 3 minutes to open your door to the world." },
  { time: "16:00", jp: "閉会", title: "Closing & Prizes", desc: "Winners, certificates, group photo under the torii — and new friends for life." },
];

const PRIZES = [
  { jp: "大賞", title: "Grand Champion", amount: "₹1,00,000", desc: "For the team that ties the strongest knot — idea, product and story." },
  { jp: "準優勝", title: "Runner-Up", amount: "₹50,000", desc: "Second place, fiercely contested. Runner-up takes the silver thread." },
  { jp: "各部門", title: "Best Each Track", amount: "₹50,000 × 4", desc: "One winner per door — AI, Climate & Health, Community, and Wildcard." },
  { jp: "人気賞", title: "Community Favourite", amount: "₹25,000", desc: "Voted live by every hacker at MUSUBI. The people's door." },
];

const FAQS = [
  {
    q: "Who can join MUSUBI?",
    a: "Anyone aged 16+ — students, professionals, designers, writers and curious first-timers. You don't need to be a coder; every team needs storytellers, designers and organisers too.",
  },
  {
    q: "Do I need a team?",
    a: "No. Come solo and we'll tie you into a team at the Team Musubi Meetup on Day 1. Teams are 2–5 people. You can also register a ready-made team.",
  },
  {
    q: "Is it offline or online?",
    a: "Both. Join in person in New Delhi, or hack from anywhere in the world. Mentors, workshops and judging run live for both rooms — one hackathon, two skies.",
  },
  {
    q: "What should I bring?",
    a: "A laptop, charger, and your favourite hoodie. We cover food, coffee, Wi-Fi, mattresses for power-naps, and a sunset walk at golden hour.",
  },
  {
    q: "How much does it cost?",
    a: "MUSUBI is free for all selected hackers. Seats are limited to 500 in-person + unlimited online, so register early and block your calendar.",
  },
];

const NAV = [
  { label: "Story", jp: "物語", href: "#story" },
  { label: "Tracks", jp: "部門", href: "#tracks" },
  { label: "Schedule", jp: "日程", href: "#schedule" },
  { label: "Prizes", jp: "賞品", href: "#prizes" },
  { label: "FAQ", jp: "質問", href: "#faq" },
];

/* ----------------------------- music ------------------------------ */

function equaliser() {
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="eq-bar w-[3px] rounded-full bg-[#ffd166]"
          style={{ height: "100%", animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </span>
  );
}

export default function App() {
  const { days, hours, mins, secs } = useCountdown();
  const petals = usePetals(16);
  const [menuOpen, setMenuOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [musicBusy, setMusicBusy] = useState(false);
  const ambienceRef = useRef<{ stop: () => void } | null>(null);

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [form, setForm] = useState({ name: "", email: "", track: TRACKS[0].en, size: "Solo — tie me to a team", why: "" });
  const [ticket, setTicket] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    return () => ambienceRef.current?.stop();
  }, []);

  const toggleMusic = async () => {
    if (musicBusy) return;
    setMusicBusy(true);
    try {
      if (musicOn) {
        ambienceRef.current?.stop();
        ambienceRef.current = null;
        setMusicOn(false);
      } else {
        ambienceRef.current = startAmbience();
        setMusicOn(true);
      }
    } finally {
      setMusicBusy(false);
    }
  };

  const submitRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setFormError("Please tell us your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setFormError("Please enter a valid email — your ticket goes there.");
    setFormError("");
    const code = `MUSUBI-2027-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const record = { ...form, code, at: new Date().toISOString() };
    try {
      const prev = JSON.parse(localStorage.getItem("musubi-registrations") || "[]") as unknown[];
      localStorage.setItem("musubi-registrations", JSON.stringify([...prev, record]));
    } catch {
      /* storage unavailable — ticket still shown */
    }
    setTicket(code);
  };

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="min-h-screen bg-[#0a0f2a] text-[#fff6e9] antialiased">
      {/* ======================= NAV ======================= */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#0a0f2a]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-3">
            <span className="hanko font-mincho flex h-10 w-10 items-center justify-center rounded-lg text-lg font-bold">結</span>
            <span className="leading-none">
              <span className="block text-lg font-black tracking-[0.22em]">MUSUBI</span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.3em] text-[#ffb37a]">Hackathon 2027</span>
            </span>
          </a>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-full px-4 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <span className="font-mincho mr-1.5 text-[#ffc2d4]">{n.jp}</span>
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMusic}
              disabled={musicBusy}
              className="hidden items-center gap-2 rounded-full border border-[#ffd166]/50 bg-[#ffd166]/10 px-4 py-2 text-sm font-bold text-[#ffd166] transition hover:bg-[#ffd166] hover:text-[#141b3d] sm:flex"
              aria-pressed={musicOn}
            >
              {musicOn ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {musicOn ? equaliser() : <Music4 className="h-4 w-4" />}
              {musicOn ? "Playing…" : "Suzume-style music"}
            </button>
            <a
              href="#register"
              className="glow-pulse hidden rounded-full bg-[#e63946] px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-red-900/40 transition hover:bg-[#f04b5a] sm:block"
            >
              Register Free
            </a>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="rounded-lg border border-white/15 p-2 lg:hidden"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="border-t border-white/10 bg-[#0a0f2a]/95 px-4 py-3 lg:hidden" aria-label="Mobile">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 font-semibold text-white/85 hover:bg-white/10"
              >
                <span className="font-mincho mr-2 text-[#ffc2d4]">{n.jp}</span> {n.label}
              </a>
            ))}
            <button
              onClick={toggleMusic}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-[#ffd166]/50 px-4 py-2.5 font-bold text-[#ffd166]"
            >
              {musicOn ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {musicOn ? "Stop music" : "Play Suzume-style music"}
            </button>
          </nav>
        )}
      </header>

      {/* ======================= HERO ======================= */}
      <section id="top" className="relative flex min-h-[100svh] items-end overflow-hidden">
        <img
          src="/images/hero-door.jpg"
          alt="A glowing wooden door standing open on a green hill at sunset, a white cat and a small chair beside it, under a vast anime sky"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0f2a]/70 via-transparent to-[#0a0f2a]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0f2a]/55 via-transparent to-transparent" />
        {petals.map((p, i) => (
          <span
            key={i}
            className="petal"
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 0.72,
              opacity: p.opacity,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}

        {/* vertical Japanese title — right edge */}
        <div className="vertical-jp font-mincho absolute right-4 top-24 hidden text-sm font-bold text-white/85 md:block lg:right-8 lg:text-base" aria-hidden>
          結びハッカソン二千二十七
        </div>
        <div className="vertical-jp font-mincho absolute left-4 top-24 hidden text-sm font-bold text-white/70 md:block lg:left-8" aria-hidden>
          星に願いを結べ
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-14 pt-36 sm:px-6">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffd166] backdrop-blur sm:text-sm sm:tracking-[0.2em]">
              <Sparkles className="h-4 w-4 shrink-0" /> <span>36 Hours · New Delhi + Online · Free Entry</span>
            </p>
            <h1 className="font-mincho whitespace-nowrap text-[13.5vw] font-black leading-[0.95] tracking-tight drop-shadow-2xl sm:text-7xl lg:text-8xl">
              MUSUBI
              <span className="font-jp ml-2 align-middle text-[0.48em] font-black text-[#ffd166] sm:ml-3 sm:text-[0.55em]">結び</span>
            </h1>
            <p className="font-mincho mt-3 text-xl font-semibold text-[#ffc2d4] sm:text-2xl">あなたの発想を、星に結べ。</p>
            <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-white/90 drop-shadow sm:text-lg">
              <strong className="text-white">Tie your idea to the stars.</strong> MUSUBI is a 36-hour hackathon where
              strangers become a team, a spark becomes a product — and you walk through a door you built yourself.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#register"
                className="inline-flex items-center gap-2 rounded-full bg-[#e63946] px-7 py-3.5 text-base font-black text-white shadow-xl shadow-red-950/50 transition hover:-translate-y-0.5 hover:bg-[#f04b5a]"
              >
                <Ticket className="h-5 w-5" /> Register — it's free <ArrowRight className="h-5 w-5" />
              </a>
              <button
                onClick={toggleMusic}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/35 px-6 py-3.5 font-bold text-white backdrop-blur transition hover:bg-black/55"
                aria-pressed={musicOn}
              >
                {musicOn ? <Pause className="h-5 w-5 text-[#ffd166]" /> : <Play className="h-5 w-5 text-[#ffd166]" />}
                {musicOn ? "Music playing — tap to stop" : "Play the Suzume-style ambience"}
              </button>
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-white/75">
              <Music4 className="h-3.5 w-3.5" /> Original generative piano &amp; koto-style plucks made live in your browser — no download, no copyrighted track.
            </p>
          </div>

          {/* countdown + facts bar */}
          <div className="mt-12 grid gap-3 rounded-3xl border border-white/20 bg-[#0a0f2a]/70 p-4 shadow-2xl backdrop-blur-xl sm:grid-cols-[1.3fr_repeat(4,1fr)] sm:p-5">
            <div className="flex items-center gap-3">
              <CalendarDays className="h-9 w-9 shrink-0 text-[#ffb37a]" />
              <div>
                <p className="font-black leading-tight">30–31 January 2027</p>
                <p className="text-xs font-semibold text-white/70">Sat 9:00 AM IST · 12:30 PM JST · Online worldwide</p>
              </div>
            </div>
            {[
              { v: pad(days), l: "Days" },
              { v: pad(hours), l: "Hours" },
              { v: pad(mins), l: "Minutes" },
              { v: pad(secs), l: "Seconds" },
            ].map((c) => (
              <div key={c.l} className="rounded-2xl bg-white/[0.07] px-3 py-2 text-center">
                <p className="font-display text-2xl font-black tabular-nums text-[#ffd166] sm:text-3xl">{c.v}</p>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/65">{c.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* marquee */}
      <div className="overflow-hidden border-y border-[#ffd166]/25 bg-[#141b3d] py-3" aria-hidden>
        <div className="animate-marquee flex w-max gap-8 whitespace-nowrap font-mincho text-sm font-bold tracking-[0.25em] text-[#ffb37a]">
          {Array.from({ length: 2 }).map((_, dup) => (
            <span key={dup} className="flex gap-8">
              {["結ぶ — TIE", "開く — OPEN", "作る — BUILD", "跳ぶ — LEAP", "MUSUBI 2027", "36 HOURS", "NEW DELHI × ONLINE"].map((w) => (
                <span key={w}>{w} ✦</span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ======================= STORY ======================= */}
      <section id="story" className="washi relative scroll-mt-20 bg-[#fff6e9] text-[#141b3d]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#e63946]">物語 — THE STORY</p>
          <h2 className="font-mincho mt-3 max-w-3xl text-4xl font-black leading-tight sm:text-5xl">
            Every great product starts as a closed door.
            <span className="text-[#e63946]"> Ours opens in 36 hours.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#141b3d]/75">
            In Suzume, a journey across Japan ties strangers, places and memories into one thread. MUSUBI works the
            same way: we bring 500+ hackers together, and every team picks a <em>door</em> — a problem worth opening.
            Then you build, before the sun sets twice.
          </p>

          <div className="mt-12 grid items-center gap-10 lg:grid-cols-2">
            <figure className="group relative overflow-hidden rounded-[2rem] shadow-2xl shadow-indigo-900/30">
              <img
                src="/images/team-night.jpg"
                alt="Students laughing and coding together at night under lanterns, Mt Fuji and a starry sky outside the window"
                className="aspect-[4/3] w-full object-cover object-[center_80%] transition duration-700 group-hover:scale-105"
              />
              <figcaption className="absolute bottom-4 left-4 rounded-full bg-[#0a0f2a]/85 px-4 py-2 text-sm font-bold text-[#ffd166] backdrop-blur">
                <span className="font-mincho mr-2">真夜中</span> Midnight hacking, 2026 edition
              </figcaption>
              <span className="hanko font-mincho absolute right-5 top-5 flex h-14 w-14 rotate-6 items-center justify-center rounded-xl text-xl font-black">結</span>
            </figure>

            <div className="space-y-4">
              {[
                {
                  icon: DoorOpen,
                  jp: "扉を探す",
                  title: "1. Find your door",
                  desc: "Choose a track, spot a real problem in your town, campus or timeline. That's your door.",
                },
                {
                  icon: Users,
                  jp: "糸を結ぶ",
                  title: "2. Tie your team",
                  desc: "結び means “to tie”. Solo? We'll knot you into a team of coders, designers and storytellers at the meetup.",
                },
                {
                  icon: Zap,
                  jp: "未来を開く",
                  title: "3. Open the future",
                  desc: "Ship a working demo in 36 hours, present it live on stage, and take the prize money home.",
                },
              ].map((s) => (
                <article key={s.title} className="reveal-card flex gap-4 rounded-3xl border border-[#141b3d]/10 bg-white/80 p-5 shadow-sm hover:border-[#e63946]/30 hover:shadow-xl">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#141b3d] text-[#ffd166]">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="font-mincho text-xs font-bold tracking-[0.25em] text-[#e63946]">{s.jp}</p>
                    <h3 className="text-lg font-black">{s.title}</h3>
                    <p className="mt-1 leading-relaxed text-[#141b3d]/70">{s.desc}</p>
                  </div>
                </article>
              ))}

              <div className="grid grid-cols-3 gap-3 pt-2 text-center">
                {[
                  { v: "500+", l: "Hackers" },
                  { v: "36h", l: "Non-stop" },
                  { v: "₹3L+", l: "Prize pool" },
                ].map((s) => (
                  <div key={s.l} className="rounded-2xl bg-[#141b3d] px-3 py-4 text-[#fff6e9]">
                    <p className="font-display text-2xl font-black text-[#ffd166]">{s.v}</p>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">{s.l}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================= TRACKS ======================= */}
      <section id="tracks" className="shoji-dark scroll-mt-20 bg-[#0a0f2a]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffb37a]">部門 — THE FOUR DOORS</p>
              <h2 className="font-mincho mt-3 text-4xl font-black sm:text-5xl">Pick a door. <span className="text-[#ffd166]">Build what's behind it.</span></h2>
            </div>
            <p className="max-w-sm text-white/70">Four tracks, one winner each — plus the Grand Champion across all doors.</p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {TRACKS.map((t) => (
              <article key={t.en} className={`reveal-card group relative overflow-hidden rounded-[1.75rem] border bg-gradient-to-b p-6 backdrop-blur ${t.color}`}>
                <p className="text-hollow font-mincho absolute -right-2 top-2 text-6xl font-black opacity-60" aria-hidden>{t.jp.slice(0, 1)}</p>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${t.chip}`}>
                  <t.icon className="h-3.5 w-3.5" /> {t.prize}
                </span>
                <p className="font-mincho mt-6 text-3xl font-black">{t.jp}</p>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/60">{t.romaji}</p>
                <h3 className="mt-2 text-xl font-black">{t.en}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{t.desc}</p>
                <ul className="mt-4 space-y-1.5">
                  {t.ideas.map((i) => (
                    <li key={i} className="flex items-center gap-2 text-sm font-semibold text-white/85">
                      <Check className="h-4 w-4 shrink-0 text-[#ffd166]" /> {i}
                    </li>
                  ))}
                </ul>
                <a href="#register" className="mt-6 inline-flex items-center gap-1.5 text-sm font-black text-[#ffd166] hover:gap-2.5 transition-all">
                  Enter this track <ArrowRight className="h-4 w-4" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ======================= SCHEDULE ======================= */}
      <section id="schedule" className="scroll-mt-20 bg-[#141b3d]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffc2d4]">日程 — 36 HOURS, PLANNED</p>
          <h2 className="font-mincho mt-3 max-w-3xl text-4xl font-black leading-tight sm:text-5xl">
            How we organise the magic, <span className="text-[#ffb37a]">hour by hour.</span>
          </h2>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-white/70">
            <Clock3 className="h-4 w-4 text-[#ffd166]" /> All times IST (JST = IST + 3:30) · <Globe2 className="h-4 w-4 text-[#ffd166]" /> Online room runs the same clock
          </p>

          <ol className="relative mt-12 space-y-3 before:absolute before:bottom-4 before:left-[74px] before:top-2 before:w-px before:bg-gradient-to-b before:from-[#ffd166] before:via-[#ff7a59] before:to-[#e63946] sm:before:left-[150px]">
            {SCHEDULE.map((s) => (
              <li key={s.time + s.title} className="relative flex items-start gap-4 sm:gap-6">
                <div className="relative z-10 w-[52px] shrink-0 text-right sm:w-[120px]">
                  <span className={`font-display text-base font-black tabular-nums sm:text-lg ${s.highlight ? "text-[#ffd166]" : "text-white"}`}>{s.time}</span>
                  <span className="font-mincho block text-xs font-bold text-[#ffc2d4]">{s.jp}</span>
                </div>
                <span className={`relative z-10 mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#0a0f2a] ${s.highlight ? "bg-[#ffd166] shadow-[0_0_0_4px_rgba(255,209,102,0.3)]" : "bg-[#ff7a59]"}`} />
                <article
                  className={`reveal-card flex-1 rounded-2xl border p-4 sm:p-5 ${
                    s.highlight ? "border-[#ffd166]/50 bg-[#ffd166]/10" : "border-white/10 bg-white/[0.04] hover:border-white/25"
                  }`}
                >
                  <h3 className="font-black sm:text-lg">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/70">{s.desc}</p>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ======================= PRIZES + VENUE ======================= */}
      <section id="prizes" className="shoji-dark scroll-mt-20 bg-[#0a0f2a]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffd166]">賞品 — PRIZES</p>
          <h2 className="font-mincho mt-3 text-4xl font-black sm:text-5xl">₹3,00,000+ on the table. <span className="text-[#ffb37a]">And glory.</span></h2>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {PRIZES.map((p, i) => (
              <article
                key={p.title}
                className={`reveal-card relative overflow-hidden rounded-[1.75rem] border p-6 ${
                  i === 0 ? "border-[#ffd166]/60 bg-gradient-to-b from-[#ffd166]/20 to-[#ff7a59]/10" : "border-white/12 bg-white/[0.045]"
                }`}
              >
                {i === 0 && <Trophy className="absolute right-5 top-5 h-8 w-8 text-[#ffd166]" />}
                <p className="font-mincho text-2xl font-black text-[#ffc2d4]">{p.jp}</p>
                <h3 className="mt-1 font-black">{p.title}</h3>
                <p className={`font-display mt-4 text-3xl font-black ${i === 0 ? "text-[#ffd166]" : "text-white"}`}>{p.amount}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{p.desc}</p>
              </article>
            ))}
          </div>

          <div className="group relative mt-12 overflow-hidden rounded-[2rem]">
            <img
              src="/images/torii-dawn.jpg"
              alt="A vermilion torii gate among cherry blossoms at dawn, students walking up the steps toward the sunrise"
              className="h-[420px] w-full object-cover transition duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f2a] via-[#0a0f2a]/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
              <p className="font-mincho flex items-center gap-2 text-sm font-bold tracking-[0.3em] text-[#ffd166]"><MapPin className="h-4 w-4" /> 会場 — THE VENUE</p>
              <h3 className="font-mincho mt-2 max-w-2xl text-3xl font-black leading-tight sm:text-4xl">New Delhi campus + every screen on Earth.</h3>
              <p className="mt-3 max-w-2xl text-white/85">
                In person in New Delhi with lantern-lit halls, a torii photo corner and a sunrise ceremony. Online hackers
                get the same mentors, workshops, food vouchers and live judging — one thread, two skies.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["500 in-person seats", "Unlimited online", "Food & coffee covered", "Mentors from IN · JP · SG", "Certificates for all"].map((b) => (
                  <span key={b} className="rounded-full border border-white/30 bg-black/35 px-3.5 py-1.5 text-xs font-bold backdrop-blur">{b}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================= FAQ ======================= */}
      <section id="faq" className="washi scroll-mt-20 bg-[#fff6e9] text-[#141b3d]">
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:py-28">
          <p className="font-mincho text-center text-sm font-bold tracking-[0.35em] text-[#e63946]">質問 — QUESTIONS</p>
          <h2 className="font-mincho mt-3 text-center text-4xl font-black sm:text-5xl">Before you knock on the door</h2>

          <div className="mt-12 space-y-3">
            {FAQS.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={f.q} className="overflow-hidden rounded-2xl border border-[#141b3d]/12 bg-white/85 shadow-sm">
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-black sm:text-lg"
                    aria-expanded={open}
                  >
                    {f.q}
                    <ChevronDown className={`h-5 w-5 shrink-0 text-[#e63946] transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && <p className="border-t border-[#141b3d]/10 px-5 py-4 leading-relaxed text-[#141b3d]/75">{f.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================= REGISTER ======================= */}
      <section id="register" className="relative scroll-mt-20 overflow-hidden bg-[#141b3d]">
        <img src="/images/hero-door.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-[2px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#141b3d] via-[#141b3d]/80 to-[#0a0f2a]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:py-28">
          <div>
            <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffb37a]">登録 — REGISTER</p>
            <h2 className="font-mincho mt-3 text-4xl font-black leading-tight sm:text-5xl">
              Your door is <span className="text-[#ffd166]">waiting.</span>
              <span className="font-jp mt-2 block text-2xl font-bold text-[#ffc2d4]">扉の向こうで会おう。</span>
            </h2>
            <p className="mt-5 max-w-lg leading-relaxed text-white/80">
              Seats are free but limited (500 in person). Register now to lock your spot — we'll email your ticket,
              team-matching invite and the organiser's handbook before the event.
            </p>
            <ul className="mt-7 space-y-3 font-semibold text-white/85">
              {[
                "Free entry, food & certificate included",
                "Solo? We match you into a team on Day 1",
                "Beginners welcome — mentors at every table",
              ].map((r) => (
                <li key={r} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd166] text-[#141b3d]"><Check className="h-4 w-4" /></span>
                  {r}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur"><Code2 className="h-4 w-4 text-[#ffd166]" /> Beginner-friendly</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur"><Users className="h-4 w-4 text-[#ffd166]" /> Teams of 2–5</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur"><Globe2 className="h-4 w-4 text-[#ffd166]" /> IN · JP · Worldwide</span>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/20 bg-[#0a0f2a]/85 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
            {ticket ? (
              <div className="text-center">
                <span className="hanko font-mincho mx-auto flex h-16 w-16 rotate-3 items-center justify-center rounded-2xl text-3xl font-black">結</span>
                <h3 className="font-mincho mt-5 text-2xl font-black">You're in, {form.name.split(" ")[0]}!</h3>
                <p className="mt-2 text-white/75">Your MUSUBI ticket code is saved in this browser. Backend email confirmation comes in the next step.</p>
                <p className="font-display mt-6 rounded-2xl border border-dashed border-[#ffd166]/60 bg-[#ffd166]/10 px-4 py-4 text-2xl font-black tracking-widest text-[#ffd166]">{ticket}</p>
                <dl className="mt-6 space-y-2 text-left text-sm">
                  <div className="flex justify-between rounded-xl bg-white/[0.06] px-4 py-2.5"><dt className="text-white/60">Track</dt><dd className="font-bold">{form.track}</dd></div>
                  <div className="flex justify-between rounded-xl bg-white/[0.06] px-4 py-2.5"><dt className="text-white/60">Team</dt><dd className="font-bold">{form.size}</dd></div>
                  <div className="flex justify-between rounded-xl bg-white/[0.06] px-4 py-2.5"><dt className="text-white/60">When</dt><dd className="font-bold">30–31 Jan 2027 · 9:00 AM IST</dd></div>
                </dl>
                <button
                  onClick={() => { setTicket(null); setForm({ name: "", email: "", track: TRACKS[0].en, size: "Solo — tie me to a team", why: "" }); }}
                  className="mt-6 text-sm font-bold text-[#ffb37a] underline-offset-4 hover:underline"
                >
                  Register another hacker
                </button>
              </div>
            ) : (
              <form onSubmit={submitRegistration} noValidate>
                <h3 className="font-mincho text-2xl font-black">Claim your free seat</h3>
                <p className="mt-1 text-sm text-white/65">Takes 30 seconds. Frontend only for now — we wire the real backend next.</p>
                <div className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="f-name" className="mb-1.5 block text-sm font-bold">Full name</label>
                    <input id="f-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Piyush Singh" className="w-full rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                  </div>
                  <div>
                    <label htmlFor="f-email" className="mb-1.5 block text-sm font-bold">Email</label>
                    <input id="f-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className="w-full rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="f-track" className="mb-1.5 block text-sm font-bold">Choose your door</label>
                      <select id="f-track" value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} className="w-full rounded-xl border border-white/20 bg-[#141b3d] px-4 py-3 font-medium focus:border-[#ffd166] focus:outline-none">
                        {TRACKS.map((t) => (
                          <option key={t.en} value={t.en}>{t.jp} — {t.en}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="f-size" className="mb-1.5 block text-sm font-bold">Team</label>
                      <select id="f-size" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="w-full rounded-xl border border-white/20 bg-[#141b3d] px-4 py-3 font-medium focus:border-[#ffd166] focus:outline-none">
                        <option>Solo — tie me to a team</option>
                        <option>2 people</option>
                        <option>3 people</option>
                        <option>4 people</option>
                        <option>5 people</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="f-why" className="mb-1.5 block text-sm font-bold">Why do you want to join? <span className="font-medium text-white/50">(optional)</span></label>
                    <textarea id="f-why" rows={3} value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} placeholder="Tell us the problem you're dreaming about…" className="w-full resize-none rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                  </div>
                </div>
                {formError && <p role="alert" className="mt-4 rounded-xl bg-[#e63946]/20 px-4 py-3 text-sm font-bold text-rose-200">{formError}</p>}
                <button type="submit" className="glow-pulse mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#e63946] px-6 py-4 text-base font-black text-white transition hover:bg-[#f04b5a]">
                  <Ticket className="h-5 w-5" /> Register free — MUSUBI 2027
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ======================= FOOTER ======================= */}
      <footer className="border-t border-white/10 bg-[#0a0f2a]">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-12 text-center sm:px-6">
          <span className="hanko font-mincho flex h-12 w-12 items-center justify-center rounded-xl text-2xl font-black">結</span>
          <p className="font-mincho text-xl font-bold">結び — tie your idea to the stars.</p>
          <nav className="flex flex-wrap justify-center gap-2" aria-label="Footer">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">{n.label}</a>
            ))}
          </nav>
          <p className="max-w-xl text-sm leading-relaxed text-white/55">
            MUSUBI Hackathon · 30–31 January 2027 · New Delhi + Online.
            Artwork &amp; music on this prototype are original and generated for this project — the backend (registrations,
            email tickets, teams) is the next step.
          </p>
        </div>
      </footer>

      {/* floating music pill (mobile-first access) */}
      <button
        onClick={toggleMusic}
        aria-pressed={musicOn}
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full border border-[#ffd166]/60 bg-[#141b3d]/95 py-2 pl-2.5 pr-4 font-bold text-[#ffd166] shadow-2xl shadow-black/60 backdrop-blur transition hover:scale-[1.03] sm:bottom-5 sm:right-5 sm:gap-2.5 sm:py-3 sm:pl-4 sm:pr-5"
      >
        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ffd166] text-[#141b3d] sm:h-9 sm:w-9">
          {musicOn ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
        </span>
        <span className="text-left leading-tight">
          <span className="block text-sm">{musicOn ? "Now playing" : "Suzume-style music"}</span>
          <span className="hidden text-[11px] font-semibold text-white/60 sm:block">{musicOn ? "Tap to stop · original ambience" : "Tap to play · original ambience"}</span>
        </span>
        {musicOn && equaliser()}
      </button>
    </div>
  );
}
