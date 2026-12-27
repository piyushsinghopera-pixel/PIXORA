import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Code2,
  DoorOpen,
  EyeOff,
  Heart,
  Lock,
  MapPin,
  Menu,
  Music4,
  Pause,
  Play,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  UtensilsCrossed,
  X,
  Zap,
} from "lucide-react";
import { startAmbience } from "./hackathon/music";
import {
  BACKEND_CONFIGURED,
  fetchRegistrationCount,
  registerHacker,
} from "./hackathon/registrations";

/* ------------------------------------------------------------------ */
/*  MUSUBI 結び HACKATHON — 12 hours in New Delhi                     */
/*  結び (musubi) = "to tie / to knot" — tying people, ideas & code   */
/*  into one thread, like the journey in Suzume.                      */
/*  Exact Delhi venue reveals soon · topic revealed only at venue     */
/*  Backend: Supabase project “MUSUBI HACKATHON” (real registrations) */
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

/** Scroll-triggered fade/rise reveal wrapper. */
function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`reveal-base ${visible ? "is-visible" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function fireCelebration() {
  const colors = ["#ffd166", "#ff7a59", "#ffc2d4", "#fff6e9", "#8ec5ff"];
  const base = { colors, zIndex: 9999, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 85, spread: 80, origin: { y: 0.65 } });
  window.setTimeout(
    () => confetti({ ...base, particleCount: 50, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }),
    180,
  );
  window.setTimeout(
    () => confetti({ ...base, particleCount: 50, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }),
    340,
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
    desc: "Models, agents and new intelligence. Find the door to tomorrow — the exact statement drops at the venue.",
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
  { time: "09:00", jp: "開門", title: "Doors Open & Check-in", desc: "Arrive at the Delhi venue, grab your MUSUBI wristband, free breakfast and coffee on us." },
  { time: "09:30", jp: "開会", title: "Opening Ceremony", desc: "How the 12 hours run, meet your mentors, and the rules of the door." },
  { time: "10:00", jp: "発表", title: "Topic Reveal — Shh!", desc: "The real problem statements are revealed here, live at the venue and nowhere before. No peeking, no pre-building.", highlight: true },
  { time: "10:30", jp: "結び", title: "Team Formation (2–4)", desc: "Solo hackers get matched into teams of 2–4. Tie your knot, pick your door, lock your team." },
  { time: "11:00", jp: "開始", title: "Hacking Begins!", desc: "12 hours on the clock from doors-open — mentors and whiteboards unlocked at every table.", highlight: true },
  { time: "13:00", jp: "昼食", title: "Free Lunch", desc: "Hot, free lunch for every hacker. Energy first, code second." },
  { time: "16:00", jp: "おやつ", title: "Snacks & Mentor Rounds", desc: "Free snacks and coffee, plus 1:1 mentor sessions at every table." },
  { time: "18:30", jp: "夕食", title: "Free Dinner", desc: "Free dinner to fuel the final sprint. Veg, non-veg and vegan options." },
  { time: "19:30", jp: "提出", title: "Submissions Close", desc: "Final push — submit your project, repo link and 2-minute demo video.", highlight: true },
  { time: "20:00", jp: "発表", title: "Live Demos", desc: "Every team presents live. 3 minutes to open your door to the whole room." },
  { time: "21:00", jp: "閉会", title: "Closing & Prizes", desc: "Winners, certificates, group photo — and 12 hours you'll talk about all year." },
];

const PRIZES = [
  { jp: "大賞", title: "Grand Champion", amount: "₹1,00,000", desc: "For the team that ties the strongest knot — idea, product and story." },
  { jp: "準優勝", title: "Runner-Up", amount: "₹50,000", desc: "Second place, fiercely contested. Runner-up takes the silver thread." },
  { jp: "各部門", title: "Best Each Track", amount: "₹50,000 × 4", desc: "One winner per door — AI, Climate & Health, Community, and Wildcard." },
  { jp: "人気賞", title: "Community Favourite", amount: "₹25,000", desc: "Voted live by every hacker at MUSUBI. The people's door." },
];

const FAQS = [
  {
    q: "Where in Delhi is it? When do I get the exact location?",
    a: "The venue is in New Delhi — and the exact location reveals soon. Registered hackers will get the venue address by email before the event. The topic, however, is revealed only at the venue on the day.",
  },
  {
    q: "When is the topic revealed?",
    a: "At 10:00 AM sharp, live at the venue, after the opening ceremony. Nobody gets it early — that's what makes it fair. Come ready to think on your feet, not to pre-build.",
  },
  {
    q: "How big is a team?",
    a: "Teams are 2–4 people. Coming solo? Register as “Solo — match me into a team” and we'll tie you into a team at the team-formation session at 10:30 AM.",
  },
  {
    q: "Is the food really free?",
    a: "Yes — completely free, all day. Breakfast, lunch, dinner, snacks and coffee are on us. Tell us your preference (vegetarian / non-vegetarian / vegan) in the registration form and we'll keep your plate ready.",
  },
  {
    q: "Who can join, and does it cost anything?",
    a: "Anyone 16+ — students, professionals, designers, writers and first-time hackers. MUSUBI is free for selected hackers, but seats are limited, so register early to lock yours.",
  },
  {
    q: "What should I bring?",
    a: "A laptop, charger, and your favourite hoodie. We'll cover food, coffee, Wi-Fi, mentors, whiteboards and a certificate for every participant.",
  },
];

const NAV = [
  { label: "Story", jp: "物語", href: "#story" },
  { label: "Tracks", jp: "部門", href: "#tracks" },
  { label: "Schedule", jp: "日程", href: "#schedule" },
  { label: "Prizes", jp: "賞品", href: "#prizes" },
  { label: "FAQ", jp: "質問", href: "#faq" },
];

const TEAM_SIZES = [
  "Solo — match me into a team",
  "Team of 2",
  "Team of 3",
  "Team of 4",
];

const DIETARY = ["Vegetarian", "Non-vegetarian", "Vegan"];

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
  const [scrollPct, setScrollPct] = useState(0);
  const ambienceRef = useRef<{ stop: () => void } | null>(null);

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    track: TRACKS[0].en,
    teamSize: TEAM_SIZES[0],
    teamName: "",
    dietary: DIETARY[0],
    why: "",
  });
  const [ticket, setTicket] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registeredCount, setRegisteredCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetchRegistrationCount()
      .then((n) => {
        if (alive) setRegisteredCount(n);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setScrollPct(max > 0 ? (h.scrollTop / max) * 100 : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  const submitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (form.name.trim().length < 2) return setFormError("Please tell us your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setFormError("Please enter a valid email — your ticket and the venue reveal go there.");
    setFormError("");
    setSubmitting(true);
    try {
      const result = await registerHacker(form);
      setTicket(result.ticketCode);
      setRegisteredCount((c) => (typeof c === "number" ? c + 1 : c));
      fireCelebration();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setTicket(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      track: TRACKS[0].en,
      teamSize: TEAM_SIZES[0],
      teamName: "",
      dietary: DIETARY[0],
      why: "",
    });
  };

  const pad = (n: number) => String(n).padStart(2, "0");
  const isTeam = form.teamSize.startsWith("Team");

  return (
    <div className="min-h-screen bg-[#0a0f2a] text-[#fff6e9] antialiased">
      {/* scroll progress */}
      <div
        className="fixed left-0 top-0 z-[70] h-[3px] bg-gradient-to-r from-[#ff7a59] via-[#ffb37a] to-[#ffd166] transition-[width] duration-150 ease-out"
        style={{ width: `${scrollPct}%` }}
        aria-hidden
      />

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
                className="nav-link rounded-full px-4 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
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
          className="hero-img absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0f2a]/70 via-transparent to-[#0a0f2a]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0f2a]/55 via-transparent to-transparent" />
        <span className="shooting-star" style={{ top: "16%", right: "12%", animationDelay: "1.5s" }} aria-hidden />
        <span className="shooting-star" style={{ top: "9%", right: "38%", animationDelay: "5s" }} aria-hidden />
        <span className="shooting-star" style={{ top: "24%", right: "55%", animationDelay: "7.5s" }} aria-hidden />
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

        <div className="vertical-jp font-mincho absolute right-4 top-24 hidden text-sm font-bold text-white/85 md:block lg:right-8 lg:text-base" aria-hidden>
          結びハッカソン二千二十七
        </div>
        <div className="vertical-jp font-mincho absolute left-4 top-24 hidden text-sm font-bold text-white/70 md:block lg:left-8" aria-hidden>
          星に願いを結べ
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-14 pt-36 sm:px-6">
          <div className="max-w-3xl">
            <p className="fade-up mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffd166] backdrop-blur sm:text-sm sm:tracking-[0.2em]" style={{ animationDelay: "0.1s" }}>
              <Sparkles className="h-4 w-4 shrink-0" /> <span>12 Hours · New Delhi · Free Food All Day</span>
            </p>
            <h1 className="font-mincho whitespace-nowrap text-[13.5vw] font-black leading-[0.95] tracking-tight drop-shadow-2xl sm:text-7xl lg:text-8xl">
              <span className="sr-only">MUSUBI</span>
              <span aria-hidden>
                {"MUSUBI".split("").map((ch, i) => (
                  <span key={i} className="hero-letter" style={{ animationDelay: `${0.15 + i * 0.09}s` }}>{ch}</span>
                ))}
              </span>
              <span className="hero-letter font-jp ml-2 align-middle text-[0.48em] font-black text-[#ffd166] sm:ml-3 sm:text-[0.55em]" style={{ animationDelay: "0.75s" }}>結び</span>
            </h1>
            <p className="fade-up font-mincho mt-3 text-xl font-semibold text-[#ffc2d4] sm:text-2xl" style={{ animationDelay: "0.85s" }}>あなたの発想を、星に結べ。</p>
            <p className="fade-up mt-4 max-w-xl text-base font-medium leading-relaxed text-white/90 drop-shadow sm:text-lg" style={{ animationDelay: "1s" }}>
              <strong className="text-white">Tie your idea to the stars.</strong> A 12-hour hackathon in New Delhi.
              The topic stays secret until you walk through our door — then you and your team of 2–4
              have until 9 PM to build it.
            </p>

            <div className="fade-up mt-5 flex flex-wrap gap-2" style={{ animationDelay: "1.15s" }}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e63946] px-3.5 py-1.5 text-xs font-black text-white shadow-lg sm:text-sm">
                <EyeOff className="h-4 w-4" /> Topic reveals only at the venue
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/40 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur sm:text-sm">
                <MapPin className="h-4 w-4 text-[#ffd166]" /> Delhi venue — exact location reveals soon
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/40 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur sm:text-sm">
                <UtensilsCrossed className="h-4 w-4 text-[#ffd166]" /> Breakfast · Lunch · Dinner — all free
              </span>
            </div>

            <div className="fade-up mt-7 flex flex-wrap items-center gap-3" style={{ animationDelay: "1.3s" }}>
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
            <p className="fade-up mt-3 flex items-center gap-2 text-xs font-medium text-white/75" style={{ animationDelay: "1.45s" }}>
              <Music4 className="h-3.5 w-3.5" /> Original generative piano &amp; koto-style plucks made live in your browser — no download, no copyrighted track.
            </p>
          </div>

          <div className="fade-up mt-12 grid gap-3 rounded-3xl border border-white/20 bg-[#0a0f2a]/70 p-4 shadow-2xl backdrop-blur-xl sm:grid-cols-[1.3fr_repeat(4,1fr)] sm:p-5" style={{ animationDelay: "1.6s" }}>
            <div className="flex items-center gap-3">
              <CalendarDays className="h-9 w-9 shrink-0 text-[#ffb37a]" />
              <div>
                <p className="font-black leading-tight">Saturday, 30 January 2027</p>
                <p className="text-xs font-semibold text-white/70">9:00 AM – 9:00 PM IST · 12-hour hackathon · New Delhi</p>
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
              {["結ぶ — TIE", "開く — OPEN", "作る — BUILD", "跳ぶ — LEAP", "MUSUBI 2027", "12 HOURS", "FREE FOOD ALL DAY", "VENUE REVEALS SOON"].map((w) => (
                <span key={w}>{w} ✦</span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ======================= STORY ======================= */}
      <section id="story" className="washi relative scroll-mt-20 bg-[#fff6e9] text-[#141b3d]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <Reveal>
            <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#e63946]">物語 — THE STORY</p>
            <h2 className="font-mincho mt-3 max-w-3xl text-4xl font-black leading-tight sm:text-5xl">
              Every great product starts as a closed door.
              <span className="text-[#e63946]"> Ours opens at 10 AM — and you have 12 hours.</span>
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#141b3d]/75">
              In Suzume, a journey across Japan ties strangers, places and memories into one thread. MUSUBI works
              the same way: we bring hackers together in New Delhi, reveal the secret topic only when you arrive,
              and every team of 2–4 builds before the sun sets at 9 PM. The exact venue in Delhi reveals soon —
              registered hackers get it first.
            </p>
          </Reveal>

          <div className="mt-12 grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <figure className="group relative overflow-hidden rounded-[2rem] shadow-2xl shadow-indigo-900/30">
                <img
                  src="/images/team-night.jpg"
                  alt="Students laughing and coding together at night under lanterns, Mt Fuji and a starry sky outside the window"
                  className="aspect-[4/3] w-full object-cover object-[center_80%] transition duration-700 group-hover:scale-105"
                />
                <figcaption className="absolute bottom-4 left-4 rounded-full bg-[#0a0f2a]/85 px-4 py-2 text-sm font-bold text-[#ffd166] backdrop-blur">
                  <span className="font-mincho mr-2">真夜中</span> Midnight hacking, 2026 edition
                </figcaption>
                <span className="hanko animate-float-slow font-mincho absolute right-5 top-5 flex h-14 w-14 rotate-6 items-center justify-center rounded-xl text-xl font-black">結</span>
              </figure>
            </Reveal>

            <Reveal delay={140}>
              <div className="space-y-4">
                {[
                  {
                    icon: Lock,
                    jp: "扉を探す",
                    title: "1. The topic drops at the venue",
                    desc: "No peeking, no pre-building. The real problem statements are revealed live at 10:00 AM in Delhi — that door opens only for people in the room.",
                  },
                  {
                    icon: Users,
                    jp: "糸を結ぶ",
                    title: "2. Tie your team of 2–4",
                    desc: "結び means “to tie”. Solo? Register solo and we'll knot you into a team of 2–4 coders, designers and storytellers at 10:30 AM.",
                  },
                  {
                    icon: Zap,
                    jp: "未来を開く",
                    title: "3. Build & open the future by 9 PM",
                    desc: "Ship a working demo in one day, present it live on stage at 8 PM, and take the prize money home — fed free all day long.",
                  },
                ].map((s) => (
                  <article key={s.title} className="shine-card reveal-card flex gap-4 rounded-3xl border border-[#141b3d]/10 bg-white/80 p-5 shadow-sm hover:border-[#e63946]/30 hover:shadow-xl">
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
                    { v: "12h", l: "Non-stop" },
                    { v: "2–4", l: "Team size" },
                    { v: "₹3L+", l: "Prize pool" },
                  ].map((s) => (
                    <div key={s.l} className="rounded-2xl bg-[#141b3d] px-3 py-4 text-[#fff6e9]">
                      <p className="font-display text-2xl font-black text-[#ffd166]">{s.v}</p>
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">{s.l}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ======================= TRACKS ======================= */}
      <section id="tracks" className="shoji-dark scroll-mt-20 bg-[#0a0f2a]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffb37a]">部門 — THE FOUR DOORS</p>
                <h2 className="font-mincho mt-3 text-4xl font-black sm:text-5xl">Pick a door. <span className="text-[#ffd166]">The topic stays secret.</span></h2>
              </div>
              <p className="max-w-sm text-white/70">
                Four broad doors to register for today. The exact problem statements behind them are revealed only at
                the venue at 10:00 AM — so nobody gets a head start.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {TRACKS.map((t, i) => (
              <Reveal key={t.en} delay={i * 110} className="h-full">
                <article className={`shine-card reveal-card group relative h-full overflow-hidden rounded-[1.75rem] border bg-gradient-to-b p-6 backdrop-blur ${t.color}`}>
                  <p className="text-hollow font-mincho absolute -right-2 top-2 text-6xl font-black opacity-60" aria-hidden>{t.jp.slice(0, 1)}</p>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${t.chip}`}>
                    <t.icon className="h-3.5 w-3.5" /> {t.prize}
                  </span>
                  <p className="font-mincho mt-6 text-3xl font-black">{t.jp}</p>
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/60">{t.romaji}</p>
                  <h3 className="mt-2 text-xl font-black">{t.en}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{t.desc}</p>
                  <ul className="mt-4 space-y-1.5">
                    {t.ideas.map((idea) => (
                      <li key={idea} className="flex items-center gap-2 text-sm font-semibold text-white/85">
                        <Check className="h-4 w-4 shrink-0 text-[#ffd166]" /> {idea}
                      </li>
                    ))}
                  </ul>
                  <a href="#register" className="mt-6 inline-flex items-center gap-1.5 text-sm font-black text-[#ffd166] hover:gap-2.5 transition-all">
                    Enter this track <ArrowRight className="h-4 w-4" />
                  </a>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ======================= SCHEDULE ======================= */}
      <section id="schedule" className="scroll-mt-20 bg-[#141b3d]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <Reveal>
            <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffc2d4]">日程 — 12 HOURS, PLANNED</p>
            <h2 className="font-mincho mt-3 max-w-3xl text-4xl font-black leading-tight sm:text-5xl">
              One day in Delhi. <span className="text-[#ffb37a]">Door to door in 12 hours.</span>
            </h2>
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold text-white/70">
              <Clock3 className="h-4 w-4 text-[#ffd166]" /> Saturday 30 Jan 2027 · 9:00 AM – 9:00 PM IST ·
              <UtensilsCrossed className="h-4 w-4 text-[#ffd166]" /> Breakfast, lunch &amp; dinner free
            </p>
          </Reveal>

          <ol className="relative mt-12 space-y-3 before:absolute before:bottom-4 before:left-[74px] before:top-2 before:w-px before:bg-gradient-to-b before:from-[#ffd166] before:via-[#ff7a59] before:to-[#e63946] sm:before:left-[150px]">
            {SCHEDULE.map((s, i) => (
              <li key={s.time + s.title} className="relative flex items-start gap-4 sm:gap-6">
                <div className="relative z-10 w-[52px] shrink-0 text-right sm:w-[120px]">
                  <span className={`font-display text-base font-black tabular-nums sm:text-lg ${s.highlight ? "text-[#ffd166]" : "text-white"}`}>{s.time}</span>
                  <span className="font-mincho block text-xs font-bold text-[#ffc2d4]">{s.jp}</span>
                </div>
                <span className={`relative z-10 mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#0a0f2a] ${s.highlight ? "bg-[#ffd166] shadow-[0_0_0_4px_rgba(255,209,102,0.3)]" : "bg-[#ff7a59]"}`} />
                <Reveal delay={Math.min(i * 60, 300)} className="flex-1">
                  <article
                    className={`shine-card reveal-card rounded-2xl border p-4 sm:p-5 ${
                      s.highlight ? "border-[#ffd166]/50 bg-[#ffd166]/10" : "border-white/10 bg-white/[0.04] hover:border-white/25"
                    }`}
                  >
                    <h3 className="font-black sm:text-lg">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/70">{s.desc}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ======================= PRIZES + VENUE ======================= */}
      <section id="prizes" className="shoji-dark scroll-mt-20 bg-[#0a0f2a]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <Reveal>
            <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffd166]">賞品 — PRIZES</p>
            <h2 className="font-mincho mt-3 text-4xl font-black sm:text-5xl">₹3,00,000+ on the table. <span className="text-[#ffb37a]">And glory.</span></h2>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {PRIZES.map((p, i) => (
              <Reveal key={p.title} delay={i * 110} className="h-full">
                <article
                  className={`shine-card reveal-card relative h-full overflow-hidden rounded-[1.75rem] border p-6 ${
                    i === 0 ? "border-[#ffd166]/60 bg-gradient-to-b from-[#ffd166]/20 to-[#ff7a59]/10" : "border-white/12 bg-white/[0.045]"
                  }`}
                >
                  {i === 0 && <Trophy className="absolute right-5 top-5 h-8 w-8 text-[#ffd166]" />}
                  <p className="font-mincho text-2xl font-black text-[#ffc2d4]">{p.jp}</p>
                  <h3 className="mt-1 font-black">{p.title}</h3>
                  <p className={`font-display mt-4 text-3xl font-black ${i === 0 ? "text-[#ffd166]" : "text-white"}`}>{p.amount}</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{p.desc}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal delay={120}>
            <div className="group relative mt-12 overflow-hidden rounded-[2rem]">
              <img
                src="/images/torii-dawn.jpg"
                alt="A vermilion torii gate among cherry blossoms at dawn, students walking up the steps toward the sunrise"
                className="h-[420px] w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f2a] via-[#0a0f2a]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
                <p className="font-mincho flex items-center gap-2 text-sm font-bold tracking-[0.3em] text-[#ffd166]"><MapPin className="h-4 w-4" /> 会場 — THE VENUE</p>
                <h3 className="font-mincho mt-2 max-w-2xl text-3xl font-black leading-tight sm:text-4xl">New Delhi — exact venue reveals soon.</h3>
                <p className="mt-3 max-w-2xl text-white/85">
                  One day, one room, one secret topic. The exact Delhi location will be revealed soon to registered
                  hackers by email — and the topic itself stays locked until 10:00 AM at the venue. Register now so
                  the venue drop lands in your inbox first.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {["Delhi venue · reveals soon", "Free breakfast · lunch · dinner", "Teams of 2–4", "Topic revealed at venue", "Certificates for all"].map((b) => (
                    <span key={b} className="rounded-full border border-white/30 bg-black/35 px-3.5 py-1.5 text-xs font-bold backdrop-blur">{b}</span>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================= FAQ ======================= */}
      <section id="faq" className="washi scroll-mt-20 bg-[#fff6e9] text-[#141b3d]">
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:py-28">
          <Reveal>
            <p className="font-mincho text-center text-sm font-bold tracking-[0.35em] text-[#e63946]">質問 — QUESTIONS</p>
            <h2 className="font-mincho mt-3 text-center text-4xl font-black sm:text-5xl">Before you knock on the door</h2>
          </Reveal>

          <div className="mt-12 space-y-3">
            {FAQS.map((f, i) => {
              const open = openFaq === i;
              return (
                <Reveal key={f.q} delay={i * 60}>
                  <div className="overflow-hidden rounded-2xl border border-[#141b3d]/12 bg-white/85 shadow-sm">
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
                </Reveal>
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
          <Reveal>
            <div>
              <p className="font-mincho text-sm font-bold tracking-[0.35em] text-[#ffb37a]">登録 — REGISTER</p>
              <h2 className="font-mincho mt-3 text-4xl font-black leading-tight sm:text-5xl">
                Your door is <span className="text-[#ffd166]">waiting.</span>
                <span className="font-jp mt-2 block text-2xl font-bold text-[#ffc2d4]">扉の向こうで会おう。</span>
              </h2>
              <p className="mt-5 max-w-lg leading-relaxed text-white/80">
                Registration is free and takes 30 seconds. You'll get your ticket code instantly — and registered
                hackers are the first to know the exact Delhi venue when it reveals.
              </p>
              <ul className="mt-7 space-y-3 font-semibold text-white/85">
                {[
                  "Free entry + free food all day (breakfast, lunch, dinner & snacks)",
                  "Teams of 2–4 — solo? We match you at team formation",
                  "Topic revealed only at the venue, 10:00 AM sharp",
                  "Beginners welcome — mentors at every table",
                ].map((r) => (
                  <li key={r} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ffd166] text-[#141b3d]"><Check className="h-4 w-4" /></span>
                    {r}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur"><Code2 className="h-4 w-4 text-[#ffd166]" /> Beginner-friendly</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur"><Users className="h-4 w-4 text-[#ffd166]" /> Teams of 2–4</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur"><UtensilsCrossed className="h-4 w-4 text-[#ffd166]" /> Food covered</span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur"><EyeOff className="h-4 w-4 text-[#ffd166]" /> Secret topic</span>
              </div>
              {typeof registeredCount === "number" && registeredCount > 0 && (
                <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-400/10 px-4 py-2 text-sm font-bold text-emerald-200">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-300" />
                  </span>
                  {registeredCount} hacker{registeredCount === 1 ? "" : "s"} already registered
                </p>
              )}
            </div>
          </Reveal>

          <Reveal delay={150}>
            <div className="rounded-[2rem] border border-white/20 bg-[#0a0f2a]/85 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
              {ticket ? (
                <div className="text-center">
                  <span className="hanko font-mincho mx-auto flex h-16 w-16 rotate-3 items-center justify-center rounded-2xl text-3xl font-black">結</span>
                  <h3 className="font-mincho mt-5 text-2xl font-black">You're in, {form.name.split(" ")[0]}!</h3>
                  <p className="mt-2 text-white/75">
                    Your registration is saved in the MUSUBI database. Keep this ticket code safe — you'll need it at check-in in Delhi.
                  </p>
                  <p className="font-display mt-6 rounded-2xl border border-dashed border-[#ffd166]/60 bg-[#ffd166]/10 px-4 py-4 text-2xl font-black tracking-widest text-[#ffd166]">{ticket}</p>
                  <dl className="mt-6 space-y-2 text-left text-sm">
                    <div className="flex justify-between rounded-xl bg-white/[0.06] px-4 py-2.5"><dt className="text-white/60">Door (track)</dt><dd className="font-bold">{form.track}</dd></div>
                    <div className="flex justify-between rounded-xl bg-white/[0.06] px-4 py-2.5"><dt className="text-white/60">Team</dt><dd className="font-bold">{form.teamSize}{isTeam && form.teamName ? ` · ${form.teamName}` : ""}</dd></div>
                    <div className="flex justify-between rounded-xl bg-white/[0.06] px-4 py-2.5"><dt className="text-white/60">Food</dt><dd className="font-bold">{form.dietary} · free</dd></div>
                    <div className="flex justify-between rounded-xl bg-white/[0.06] px-4 py-2.5"><dt className="text-white/60">When &amp; where</dt><dd className="font-bold">30 Jan 2027 · 9 AM–9 PM · Delhi</dd></div>
                  </dl>
                  <button
                    onClick={resetForm}
                    className="mt-6 text-sm font-bold text-[#ffb37a] underline-offset-4 hover:underline"
                  >
                    Register another hacker
                  </button>
                </div>
              ) : (
                <form onSubmit={submitRegistration} noValidate>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-mincho text-2xl font-black">Claim your free seat</h3>
                      <p className="mt-1 text-sm text-white/65">Saved straight to the MUSUBI database the moment you submit.</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider ${
                        BACKEND_CONFIGURED
                          ? "bg-emerald-400/15 text-emerald-300"
                          : "bg-amber-400/15 text-amber-300"
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${BACKEND_CONFIGURED ? "bg-emerald-300" : "bg-amber-300"}`} />
                      {BACKEND_CONFIGURED ? "Live registration" : "Opening soon"}
                    </span>
                  </div>
                  <div className="mt-6 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="f-name" className="mb-1.5 block text-sm font-bold">Full name *</label>
                        <input id="f-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Piyush Singh" className="w-full rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                      </div>
                      <div>
                        <label htmlFor="f-phone" className="mb-1.5 block text-sm font-bold">Phone (optional)</label>
                        <input id="f-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 …" className="w-full rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="f-email" className="mb-1.5 block text-sm font-bold">Email *</label>
                      <input id="f-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className="w-full rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                      <p className="mt-1.5 text-xs text-white/50">Your ticket, the Delhi venue reveal and event updates go to this email.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="f-track" className="mb-1.5 block text-sm font-bold">Choose your door *</label>
                        <select id="f-track" value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} className="w-full rounded-xl border border-white/20 bg-[#141b3d] px-4 py-3 font-medium focus:border-[#ffd166] focus:outline-none">
                          {TRACKS.map((t) => (
                            <option key={t.en} value={t.en}>{t.jp} — {t.en}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="f-size" className="mb-1.5 block text-sm font-bold">Team size *</label>
                        <select id="f-size" value={form.teamSize} onChange={(e) => setForm({ ...form, teamSize: e.target.value })} className="w-full rounded-xl border border-white/20 bg-[#141b3d] px-4 py-3 font-medium focus:border-[#ffd166] focus:outline-none">
                          {TEAM_SIZES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {isTeam && (
                      <div>
                        <label htmlFor="f-teamname" className="mb-1.5 block text-sm font-bold">Team name (optional)</label>
                        <input id="f-teamname" value={form.teamName} onChange={(e) => setForm({ ...form, teamName: e.target.value })} placeholder="e.g. Knot Sleepy Coders" className="w-full rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                      </div>
                    )}
                    <div>
                      <label htmlFor="f-dietary" className="mb-1.5 block text-sm font-bold">Food preference *</label>
                      <select id="f-dietary" value={form.dietary} onChange={(e) => setForm({ ...form, dietary: e.target.value })} className="w-full rounded-xl border border-white/20 bg-[#141b3d] px-4 py-3 font-medium focus:border-[#ffd166] focus:outline-none">
                        {DIETARY.map((d) => (
                          <option key={d} value={d}>{d} — free all day</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="f-why" className="mb-1.5 block text-sm font-bold">Why do you want to join? <span className="font-medium text-white/50">(optional)</span></label>
                      <textarea id="f-why" rows={3} value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} placeholder="Tell us the problem you're dreaming about…" className="w-full rounded-xl border border-white/20 bg-white/[0.07] px-4 py-3 font-medium placeholder:text-white/35 focus:border-[#ffd166] focus:outline-none" />
                    </div>
                  </div>
                  {formError && <p role="alert" className="mt-4 rounded-xl bg-[#e63946]/20 px-4 py-3 text-sm font-bold text-rose-200">{formError}</p>}
                  <button type="submit" disabled={submitting || !BACKEND_CONFIGURED} className="glow-pulse mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#e63946] px-6 py-4 text-base font-black text-white transition hover:bg-[#f04b5a] disabled:cursor-not-allowed disabled:opacity-60">
                    <Ticket className="h-5 w-5" /> {submitting ? "Saving your seat…" : BACKEND_CONFIGURED ? "Register free — MUSUBI 2027" : "Registration opening soon"}
                  </button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================= FOOTER ======================= */}
      <footer className="border-t border-white/10 bg-[#0a0f2a]">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-12 text-center sm:px-6">
          <span className="hanko font-mincho flex h-14 w-14 items-center justify-center rounded-xl text-2xl font-black">結</span>
          <p className="font-mincho text-xl font-bold">結び — tie your idea to the stars.</p>
          <nav className="flex flex-wrap justify-center gap-2" aria-label="Footer">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">{n.label}</a>
            ))}
          </nav>
          <p className="max-w-xl text-sm leading-relaxed text-white/55">
            MUSUBI Hackathon · Saturday 30 January 2027 · 9 AM–9 PM · New Delhi (exact venue reveals soon) ·
            Topic revealed at the venue. Artwork &amp; music are original creations made for this project.
            Registrations are stored securely in our database.
          </p>
        </div>
      </footer>

      {/* floating music pill */}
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
