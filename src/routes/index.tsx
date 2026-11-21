import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Toaster, toast } from "sonner";
import "mapbox-gl/dist/mapbox-gl.css";
import type { Map as MapboxMap, Marker as MapboxMarker } from "mapbox-gl";
import { TerritoryToggle, type Territory } from "@/components/territory-toggle";
import { ProfileDropdown, type UserRole } from "@/components/profile-dropdown";
import {
  fetchExternalIncidents,
  hasIncidentCoordinates,
  subscribeToExternalIncidentInserts,
  type ExternalIncident,
} from "@/lib/externalSupabase";

const MAPBOX_PUBLIC_TOKEN =
  "pk.eyJ1IjoiemFmZWVyLWFobWVkIiwiYSI6ImNtd2JldHM4NTBtcHIzMHF3aHRhajk2b3EifQ._NAaYe-HGoQmTYmB1MHQJw";



export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Safa Emergency Triage Dashboard" },
      { name: "description", content: "Monitor mapped emergency incidents, live triage calls, and evacuation operations with Safa." },
      { property: "og:title", content: "Safa Emergency Triage Dashboard" },
      { property: "og:description", content: "Live incident mapping and emergency triage operations with Safa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

type Urgency = "trapped" | "safe";
interface TranscriptLine {
  t: string;
  speaker: "AI" | "Caller";
  text: string;
}
interface Citizen {
  id: string;
  location: string;
  latency: "Streaming Live" | "Archived";
  urgency: Urgency;
  headcount: string;
  summary: string;
  x: number; // 0-100 map percent
  y: number;
  transcript: TranscriptLine[];
}

const INITIAL: Citizen[] = [
  {
    id: "SF-2041",
    location: "Sector G-11, Block 4",
    latency: "Streaming Live",
    urgency: "trapped",
    headcount: "Family of 4",
    summary:
      "Rising groundwater on ground level. Power grid offline. No medical injuries reported. Needs immediate boat evacuation route to elevated ground.",
    x: 32,
    y: 41,
    transcript: [
      { t: "00:00", speaker: "AI", text: "Safa Emergency Assistant. Are you and your family safe right now?" },
      { t: "00:04", speaker: "Caller", text: "The water is inside the house, we moved everyone upstairs." },
      { t: "00:09", speaker: "AI", text: "Understood. Can you confirm your exact block and street number?" },
      { t: "00:13", speaker: "Caller", text: "Sector G-11, Block 4, near the community mosque." },
      { t: "00:18", speaker: "AI", text: "Noted. How many people are with you, and is anyone injured?" },
      { t: "00:22", speaker: "Caller", text: "Four of us. My youngest is scared but no injuries." },
      { t: "00:27", speaker: "AI", text: "Stay on the upper floor. A boat evacuation route is being prepared now." },
    ],
  },
  {
    id: "SF-2042",
    location: "Gulistan-e-Johar, Lane 3",
    latency: "Streaming Live",
    urgency: "trapped",
    headcount: "Elderly Couple",
    summary:
      "Sheltering on second floor. Water approaching balcony. Insulin supply low, mobility limited. Requesting priority medical extraction.",
    x: 68,
    y: 58,
    transcript: [
      { t: "00:00", speaker: "AI", text: "Safa Emergency Assistant, what is your immediate location?" },
      { t: "00:05", speaker: "Caller", text: "Water is rising, we are on the second floor of our house in Gulistan-e-Johar." },
      { t: "00:11", speaker: "AI", text: "Thank you. Is anyone with you, and does anyone need medication?" },
      { t: "00:16", speaker: "Caller", text: "Just my husband and me. He is diabetic, we have insulin for one more day." },
      { t: "00:22", speaker: "AI", text: "Please move to the highest safe room. I am flagging this as a priority medical extraction." },
      { t: "00:28", speaker: "Caller", text: "Please hurry, the water reached the balcony." },
      { t: "00:32", speaker: "AI", text: "A relief team has been notified. Keep this line open, help is on the way." },
    ],
  },
  {
    id: "SF-2038",
    location: "Clifton Block 5",
    latency: "Archived",
    urgency: "safe",
    headcount: "Family of 6",
    summary:
      "Routed to Karsaz Relief Camp via northern service road. Confirmed safe arrival, all members accounted for.",
    x: 54,
    y: 72,
    transcript: [
      { t: "00:00", speaker: "AI", text: "Safa Emergency Assistant. Please describe your situation." },
      { t: "00:05", speaker: "Caller", text: "We are six people, our street is flooded but the car still runs." },
      { t: "00:10", speaker: "AI", text: "Take the northern service road toward Karsaz. It is clear and staffed." },
      { t: "00:16", speaker: "Caller", text: "Understood. We are leaving now." },
      { t: "00:24", speaker: "AI", text: "Route confirmed. Relief camp notified of your arrival." },
    ],
  },
  {
    id: "SF-2035",
    location: "Gulshan-e-Iqbal, Block 13",
    latency: "Archived",
    urgency: "safe",
    headcount: "Family of 3",
    summary:
      "Evacuated to municipal high school shelter. Received dry supplies and drinking water. No further action required.",
    x: 22,
    y: 66,
    transcript: [
      { t: "00:00", speaker: "AI", text: "Safa Emergency Assistant. Are you in a safe location?" },
      { t: "00:04", speaker: "Caller", text: "Not yet, we need somewhere dry for our daughter." },
      { t: "00:09", speaker: "AI", text: "The municipal high school shelter is two blocks north and open now." },
      { t: "00:15", speaker: "Caller", text: "Walking there now, thank you." },
      { t: "00:22", speaker: "AI", text: "Arrival confirmed. Case archived." },
    ],
  },
  {
    id: "SF-2031",
    location: "DHA Phase 6, Street 21",
    latency: "Archived",
    urgency: "safe",
    headcount: "Single Resident",
    summary:
      "Guided along inland pedestrian corridor to community center. Reunited with family. Case closed.",
    x: 78,
    y: 30,
    transcript: [
      { t: "00:00", speaker: "AI", text: "Safa Emergency Assistant. Are you alone, and are you mobile?" },
      { t: "00:05", speaker: "Caller", text: "Yes, alone. I can walk but the main road is submerged." },
      { t: "00:11", speaker: "AI", text: "Use the inland pedestrian corridor behind Street 21 toward the community center." },
      { t: "00:17", speaker: "Caller", text: "Okay, moving now." },
      { t: "00:25", speaker: "AI", text: "Reunion confirmed at community center. Case closed." },
    ],
  },
];

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function Dashboard() {
  const [citizens, setCitizens] = useState<Citizen[]>(INITIAL);
  const [externalIncidents, setExternalIncidents] = useState<ExternalIncident[]>([]);
  const [externalIncidentsError, setExternalIncidentsError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState("Connecting");
  const [selectedExternalIncidentId, setSelectedExternalIncidentId] = useState<string | null>(null);
  const [latestLiveIncidentId, setLatestLiveIncidentId] = useState<string | null>(null);
  const liveIncidentIds = useRef(new Set<string>());
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [territory, setTerritory] = useState<Territory>("urban");
  const [role, setRole] = useState<UserRole>("ndma");
  const now = useClock();

  useEffect(() => {
    let active = true;
    const channel = subscribeToExternalIncidentInserts(
      (incident) => {
        if (!active) return;
        liveIncidentIds.current.add(incident.id);
        setLatestLiveIncidentId(incident.id);
        setExternalIncidents((previous) => [
          incident,
          ...previous.filter((item) => item.id !== incident.id),
        ]);
      },
      (status) => {
        if (active) setRealtimeStatus(status);
      },
    );

    void fetchExternalIncidents()
      .then((incidents) => {
        if (!active) return;
        setExternalIncidents((previous) => {
          const liveArrivals = previous.filter((incident) =>
            liveIncidentIds.current.has(incident.id),
          );
          const merged = new Map<string, ExternalIncident>();
          for (const incident of [...liveArrivals, ...incidents]) {
            if (!merged.has(incident.id)) merged.set(incident.id, incident);
          }
          return [...merged.values()];
        });
        setExternalIncidentsError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setExternalIncidentsError(
          error instanceof Error ? error.message : "Incident data could not be loaded.",
        );
      });

    return () => {
      active = false;
      void channel.unsubscribe();
    };
  }, []);



  useEffect(() => {
    if (!drawerId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerId(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerId]);

  const drawerCitizen = citizens.find((c) => c.id === drawerId) ?? null;

  const dispatch = (id: string) => {
    setCitizens((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, urgency: "safe", latency: "Archived" }
          : c,
      ),
    );
    toast.success("Evacuation routing telemetry successfully transmitted via Safa Voice API.", {
      duration: 4200,
    });
  };

  const orderedCitizens = useMemo(() => {
    if (!focusedId) return citizens;
    const focused = citizens.find((c) => c.id === focusedId);
    const rest = citizens.filter((c) => c.id !== focusedId);
    return focused ? [focused, ...rest] : citizens;
  }, [citizens, focusedId]);

  const activeCount = citizens.filter((c) => c.urgency === "trapped").length;

  return (
    <div className="min-h-screen bg-background text-charcoal">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "oklch(1 0 0)",
            color: "oklch(0.28 0.015 60)",
            border: "1px solid oklch(0.9 0.012 80)",
            borderRadius: "1.25rem",
            padding: "1rem 1.15rem",
            fontFamily: "Inter, sans-serif",
            fontSize: "0.9rem",
            boxShadow: "0 10px 40px -12px rgba(80,60,40,0.15)",
          },
        }}
      />

      {/* Top Nav */}
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-[1600px] px-8 py-5 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-sage flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-sage-deep" />
            </div>
            <div>
              <h1 className="font-serif text-3xl leading-none tracking-tight text-charcoal">
                Safa
              </h1>
              <p className="text-[0.68rem] uppercase tracking-[0.22em] text-muted-foreground mt-1">
                by Luxe Voice AI
              </p>
            </div>
          </div>

          <div className="hidden md:flex flex-1 justify-center items-center gap-3">
            <TerritoryToggle value={territory} onChange={setTerritory} />
          </div>


          <div className="flex items-center gap-4">
            <StatusBadge />
            <LiveRoutingBadge />
            <Clock now={now} />
            <ProfileDropdown role={role} onRoleChange={setRole} />
          </div>

        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-[1600px] px-8 py-8">
        <div className="grid grid-cols-10 gap-6 items-start">
          <div className="col-span-7 min-w-0">
            {territory === "rural" ? (
              <RuralDashboard />
            ) : (
              <>
                <div className="mb-4 flex items-baseline justify-between">
                  <div>
                    <h2 className="font-serif text-2xl text-charcoal">Spatial Triage Map</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Karachi Metropolitan · Live coordinate mesh
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <LegendDot color="peach" label="Active alert" />
                    <LegendDot color="sage" label="Routed safe" />
                  </div>
                </div>
                <MapPanel
                  externalIncidents={externalIncidents}
                  selectedExternalIncidentId={selectedExternalIncidentId}
                  onSelectIncident={setSelectedExternalIncidentId}
                  latestLiveIncidentId={latestLiveIncidentId}
                />
                <div className="mt-8">
                  <KPICards />
                  <ExternalIncidentFeed
                    incidents={externalIncidents}
                    error={externalIncidentsError}
                    realtimeStatus={realtimeStatus}
                    onSelect={setSelectedExternalIncidentId}
                  />
                  <div className="mb-4 flex items-baseline justify-between">
                    <div>
                      <h2 className="font-serif text-2xl text-charcoal">Live AI Triage Stream</h2>
                      <p className="text-sm text-muted-foreground mt-1">
                        {activeCount} awaiting dispatch · {citizens.length - activeCount} routed
                      </p>
                    </div>
                    {focusedId && (
                      <button
                        onClick={() => setFocusedId(null)}
                        className="text-xs text-muted-foreground hover:text-charcoal transition-colors"
                      >
                        Clear focus
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {orderedCitizens.map((c) => (
                      <CareCard
                        key={c.id}
                        citizen={c}
                        focused={c.id === focusedId}
                        onDispatch={() => dispatch(c.id)}
                        onHover={() => setFocusedId(c.id)}
                        onOpen={() => setDrawerId(c.id)}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          <aside className="col-span-3 min-w-0 sticky top-24">
            <div className="mb-4">
              <h2 className="font-serif text-2xl text-charcoal">System Analytics</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Live operational telemetry
              </p>
            </div>
            <AnalyticsPanel citizens={citizens} territory={territory} />
          </aside>
        </div>
      </main>

      <VoiceSessionDrawer citizen={drawerCitizen} onClose={() => setDrawerId(null)} />
    </div>
  );
}

interface CropCommunity {
  id: string;
  location: string;
  status: "critical" | "stable";
  headcount: string;
  floodLevel: string;
  livestock: string;
  cropDamage: string;
  summary: string;
  x: number;
  y: number;
}

const RURAL_COMMUNITIES: CropCommunity[] = [
  {
    id: "RF-1207",
    location: "Thatta District · Village Cluster 4",
    status: "critical",
    headcount: "Community of 82",
    floodLevel: "Critical · 1.4m",
    livestock: "Evacuation In Progress",
    cropDamage: "Est. 68% Rice Paddy Loss",
    summary:
      "Monsoon overflow from Indus tributary. Farmland fully submerged. Livestock corridor opened toward higher ground near District Line.",
    x: 24,
    y: 38,
  },
  {
    id: "RF-1211",
    location: "Dadu · Kacho Belt, Sector 2",
    status: "critical",
    headcount: "Community of 47",
    floodLevel: "Rising · 0.9m",
    livestock: "Awaiting Transport",
    cropDamage: "Est. 42% Cotton Field Loss",
    summary:
      "Standing water on cotton fields for 72 hours. Cattle sheltered on raised embankment. Feed reserves at three-day capacity.",
    x: 62,
    y: 30,
  },
  {
    id: "RF-1198",
    location: "Sanghar · Wheat Belt East",
    status: "stable",
    headcount: "Community of 63",
    floodLevel: "Receding · 0.3m",
    livestock: "Secured on Higher Ground",
    cropDamage: "Est. 18% Wheat Yield Loss",
    summary:
      "Water table receding after upstream diversion. Grain silos intact. Community sheltering at agricultural extension center.",
    x: 46,
    y: 62,
  },
  {
    id: "RF-1189",
    location: "Nawabshah · Sugarcane Fields",
    status: "stable",
    headcount: "Community of 104",
    floodLevel: "Contained · 0.2m",
    livestock: "Fully Accounted For",
    cropDamage: "Est. 9% Sugarcane Loss",
    summary:
      "Drainage channels redirected excess water. Sugarcane crop mostly preserved. All families returned from temporary shelter.",
    x: 74,
    y: 55,
  },
];

function RuralDashboard() {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const critical = RURAL_COMMUNITIES.filter((c) => c.status === "critical").length;
  const stable = RURAL_COMMUNITIES.length - critical;
  const ordered = focusedId
    ? [
        RURAL_COMMUNITIES.find((c) => c.id === focusedId)!,
        ...RURAL_COMMUNITIES.filter((c) => c.id !== focusedId),
      ]
    : RURAL_COMMUNITIES;

  return (
    <>
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <h2 className="font-serif text-2xl text-charcoal">Agricultural Triage Map</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Sindh Rural Belt · Topographic overlay
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <LegendDot color="peach" label="Critical zone" />
          <LegendDot color="sage" label="Stabilizing" />
        </div>
      </div>
      <RuralMapPanel
        communities={RURAL_COMMUNITIES}
        focusedId={focusedId}
        onSelect={setFocusedId}
      />
      <div className="mt-8">
        <RuralKPICards />
        <div className="mb-4 flex items-baseline justify-between">
          <div>
            <h2 className="font-serif text-2xl text-charcoal">Crop-Community Care</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {critical} critical · {stable} stabilizing
            </p>
          </div>
          {focusedId && (
            <button
              onClick={() => setFocusedId(null)}
              className="text-xs text-muted-foreground hover:text-charcoal transition-colors"
            >
              Clear focus
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ordered.map((c) => (
            <CropCommunityCard
              key={c.id}
              community={c}
              focused={c.id === focusedId}
              onHover={() => setFocusedId(c.id)}
            />
          ))}
        </div>
      </div>
    </>
  );
}

function RuralKPICards() {
  return (
    <div className="flex gap-4 overflow-x-auto pb-3 mb-5 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="min-w-[190px] flex-1 snap-start rounded-[2rem] bg-peach p-6 flex flex-col justify-between">
        <div className="text-[0.65rem] tracking-[0.2em] font-medium text-charcoal/70" style={{ fontVariant: "small-caps" }}>
          Peak Flood Level
        </div>
        <div className="mt-4 flex items-baseline gap-2.5">
          <span className="font-serif text-4xl text-charcoal leading-none whitespace-nowrap">1.4m</span>
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-60 soft-pulse" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
        </div>
      </div>

      <div className="min-w-[190px] flex-1 snap-start rounded-[2rem] bg-sage p-6 flex flex-col justify-between">
        <div className="text-[0.65rem] tracking-[0.2em] font-medium text-charcoal/70" style={{ fontVariant: "small-caps" }}>
          Livestock Moved
        </div>
        <div className="mt-4 font-serif text-4xl text-charcoal leading-none whitespace-nowrap">1,240 Head</div>
      </div>

      <div className="min-w-[190px] flex-1 snap-start rounded-[2rem] bg-[oklch(0.97_0.01_85)] border border-border/60 p-6 flex flex-col justify-between">
        <div className="text-[0.65rem] tracking-[0.2em] font-medium text-charcoal/70" style={{ fontVariant: "small-caps" }}>
          Crop Damage
        </div>
        <div className="mt-4 font-serif text-4xl text-charcoal leading-none whitespace-nowrap">34% Avg</div>
      </div>
    </div>
  );
}

function RuralMapPanel({
  communities,
  focusedId,
  onSelect,
}: {
  communities: CropCommunity[];
  focusedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="relative rounded-3xl border border-border bg-card overflow-hidden shadow-[0_20px_60px_-30px_rgba(80,60,40,0.15)]">
      <svg
        viewBox="0 0 100 70"
        className="w-full h-[560px] block"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="terrainGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.95 0.03 130)" />
            <stop offset="100%" stopColor="oklch(0.9 0.05 135)" />
          </linearGradient>
          <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="oklch(0.9 0.03 220)" />
            <stop offset="100%" stopColor="oklch(0.85 0.04 220)" />
          </linearGradient>
        </defs>

        <rect width="100" height="70" fill="url(#terrainGrad)" />

        {/* Topographic contour lines */}
        <g fill="none" stroke="oklch(0.78 0.05 135)" strokeWidth="0.12" opacity="0.55">
          <path d="M -5 20 Q 20 14 45 22 T 105 18" />
          <path d="M -5 26 Q 22 20 48 28 T 105 24" />
          <path d="M -5 34 Q 25 28 50 36 T 105 32" />
          <path d="M -5 44 Q 28 38 52 46 T 105 42" />
          <path d="M -5 54 Q 30 48 55 56 T 105 52" />
          <path d="M -5 62 Q 32 58 58 64 T 105 60" />
        </g>
        <g fill="none" stroke="oklch(0.72 0.06 135)" strokeWidth="0.08" opacity="0.4">
          <path d="M -5 17 Q 20 12 45 19 T 105 15" />
          <path d="M -5 30 Q 25 24 50 32 T 105 28" />
          <path d="M -5 48 Q 30 42 55 50 T 105 46" />
        </g>

        {/* Field parcels — softer, organic */}
        {[
          { x: 10, y: 8, w: 18, h: 10, tint: "oklch(0.93 0.05 130)" },
          { x: 32, y: 6, w: 22, h: 12, tint: "oklch(0.94 0.045 125)" },
          { x: 58, y: 10, w: 26, h: 14, tint: "oklch(0.92 0.055 135)" },
          { x: 14, y: 46, w: 20, h: 12, tint: "oklch(0.94 0.04 128)" },
          { x: 40, y: 48, w: 24, h: 14, tint: "oklch(0.91 0.06 132)" },
          { x: 68, y: 44, w: 18, h: 16, tint: "oklch(0.93 0.05 130)" },
        ].map((p, i) => (
          <rect
            key={i}
            x={p.x}
            y={p.y}
            width={p.w}
            height={p.h}
            rx="1.6"
            fill={p.tint}
            stroke="oklch(0.72 0.06 135)"
            strokeWidth="0.14"
            opacity="0.85"
          />
        ))}

        {/* Meandering river */}
        <path
          d="M -2 34 Q 18 30 32 38 Q 48 46 62 40 Q 78 34 102 42"
          fill="none"
          stroke="url(#riverGrad)"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M -2 34 Q 18 30 32 38 Q 48 46 62 40 Q 78 34 102 42"
          fill="none"
          stroke="oklch(0.82 0.045 220)"
          strokeWidth="0.3"
          strokeLinecap="round"
          opacity="0.6"
        />

        {/* Rural roads */}
        <g stroke="oklch(0.78 0.03 90)" strokeWidth="0.28" fill="none" strokeLinecap="round" strokeDasharray="1.2 0.8">
          <path d="M 0 24 Q 40 22 100 26" />
          <path d="M 20 0 Q 22 30 26 70" />
          <path d="M 70 0 Q 72 32 68 70" opacity="0.7" />
        </g>
      </svg>

      <div className="absolute inset-0">
        {communities.map((c) => (
          <RuralMapPin
            key={c.id}
            community={c}
            focused={c.id === focusedId}
            onClick={() => onSelect(c.id)}
          />
        ))}
      </div>

      <div className="absolute bottom-4 left-5 text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground/70">
        Safa Mesh · Sindh Rural Belt v4.2
      </div>
    </div>
  );
}

function RuralMapPin({
  community,
  focused,
  onClick,
}: {
  community: CropCommunity;
  focused: boolean;
  onClick: () => void;
}) {
  const isCritical = community.status === "critical";
  return (
    <button
      onClick={onClick}
      className="absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none"
      style={{ left: `${community.x}%`, top: `${community.y}%` }}
      aria-label={`Focus ${community.location}`}
    >
      <div className="relative flex items-center justify-center">
        {isCritical && (
          <>
            <span className="pointer-events-none absolute h-10 w-10 rounded-full bg-peach-deep/40 radar-ring" />
            <span
              className="pointer-events-none absolute h-10 w-10 rounded-full bg-peach-deep/30 radar-ring"
              style={{ animationDelay: "1.2s" }}
            />
          </>
        )}
        <span
          className={`relative h-5 w-5 rounded-full border-2 border-background shadow-md transition-colors ${
            isCritical ? "bg-peach-deep" : "bg-sage-deep"
          } ${focused ? "ring-4 ring-charcoal/10" : ""}`}
        />
      </div>
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap px-2.5 py-1 rounded-full bg-card border border-border text-[0.65rem] text-charcoal shadow-sm transition-opacity ${
          focused ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {community.location}
      </div>
    </button>
  );
}

function CropCommunityCard({
  community,
  focused,
  onHover,
}: {
  community: CropCommunity;
  focused: boolean;
  onHover: () => void;
}) {
  const isCritical = community.status === "critical";
  return (
    <article
      onMouseEnter={onHover}
      className={`fade-up rounded-3xl border p-6 transition-all duration-300 ${
        isCritical
          ? "bg-peach border-peach-deep/20"
          : "bg-sage border-sage-deep/15"
      } ${focused ? "ring-2 ring-charcoal/15 shadow-lg" : "shadow-[0_4px_20px_-12px_rgba(80,60,40,0.15)]"}`}
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {isCritical && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-peach-deep opacity-60 soft-pulse" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-peach-deep" />
              </span>
            )}
            <span
              className={`text-[0.65rem] uppercase tracking-[0.2em] font-medium ${
                isCritical ? "text-peach-foreground" : "text-sage-foreground"
              }`}
            >
              {isCritical ? "Critical · Field Response" : "Stabilizing · Monitored"}
            </span>
          </div>
          <h3 className="font-serif text-xl text-charcoal mt-1.5 leading-tight">
            {community.location}
          </h3>
        </div>
        <div className="text-right">
          <div className="text-[0.65rem] uppercase tracking-[0.18em] text-charcoal/50">
            {community.id}
          </div>
          <div className="text-xs mt-1 text-charcoal/60">{community.headcount}</div>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <RuralMetric label="Flood Level" value={community.floodLevel} />
        <RuralMetric label="Livestock" value={community.livestock} />
        <RuralMetric label="Crop Damage" value={community.cropDamage} />
      </div>

      <div className="mt-4 rounded-2xl bg-background/70 border border-border/50 p-4">
        <p className="text-[0.68rem] uppercase tracking-[0.18em] text-charcoal/50 mb-2">
          Field Officer Summary
        </p>
        <p className="text-sm leading-relaxed text-charcoal/85">{community.summary}</p>
      </div>
    </article>
  );
}

function RuralMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-background/60 border border-border/50 px-3 py-2.5">
      <div className="text-[0.58rem] uppercase tracking-[0.16em] text-charcoal/50">
        {label}
      </div>
      <div className="text-[0.72rem] text-charcoal/90 font-medium mt-1 leading-snug">
        {value}
      </div>
    </div>
  );
}

function StatusBadge() {
  return (
    <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-sage/60 border border-sage-deep/15">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-sage-deep opacity-60 soft-pulse" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-sage-deep" />
      </span>
      <span className="text-xs font-medium text-sage-foreground tracking-wide">
        Luxe Voice AI Core: Connected
      </span>
    </div>
  );
}

function LiveRoutingBadge() {
  return (
    <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-peach/60 border border-peach-deep/15">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-peach-deep opacity-60 soft-pulse" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-peach-deep" />
      </span>
      <span className="text-xs font-medium text-charcoal tracking-wide">
        Live Routing: Active
      </span>
    </div>
  );
}

function Clock({ now }: { now: Date | null }) {
  const time = now?.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }) ?? "--:--:--";
  return (
    <div className="px-4 py-2 rounded-full bg-charcoal text-background">
      <span className="font-serif text-lg tabular-nums tracking-wide">{time}</span>
    </div>
  );
}

function LegendDot({ color, label }: { color: "peach" | "sage"; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          color === "peach" ? "bg-peach-deep" : "bg-sage-deep"
        }`}
      />
      <span>{label}</span>
    </div>
  );
}

function MapPanel({
  externalIncidents,
  selectedExternalIncidentId,
  onSelectIncident,
  latestLiveIncidentId,
}: {
  externalIncidents: ExternalIncident[];
  selectedExternalIncidentId: string | null;
  onSelectIncident: (id: string | null) => void;
  latestLiveIncidentId: string | null;
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxRef = useRef<typeof import("mapbox-gl").default | null>(null);
  const markersRef = useRef(new Map<string, MapboxMarker>());
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const selectedIncident = externalIncidents.find(
    (incident) => incident.id === selectedExternalIncidentId,
  );

  useEffect(() => {
    let disposed = false;
    let loaded = false;
    void import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (disposed || !mapContainerRef.current) return;
        mapboxRef.current = mapboxgl;
        mapboxgl.accessToken = MAPBOX_PUBLIC_TOKEN;
        const map = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: "mapbox://styles/mapbox/dark-v11",
          center: [67.0011, 24.8607],
          zoom: 9.5,
          attributionControl: true,
          cooperativeGestures: true,
        });
        mapRef.current = map;
        map.addControl(new mapboxgl.NavigationControl({ showCompass: true }), "top-right");
        map.on("load", () => {
          if (disposed) return;
          loaded = true;
          map.getCanvas().setAttribute("aria-label", "Interactive emergency incident map");
          setMapReady(true);
        });
        map.on("error", () => {
          if (!disposed && !loaded) setMapError(true);
        });
      })
      .catch(() => {
        if (!disposed) setMapError(true);
      });

    return () => {
      disposed = true;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current.clear();
      mapRef.current?.remove();
      mapRef.current = null;
      mapboxRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = mapboxRef.current;
    if (!mapReady || !map || !mapboxgl) return;

    const mappableIncidents = externalIncidents.filter(hasIncidentCoordinates);
    const incidentIds = new Set(mappableIncidents.map((incident) => incident.id));
    for (const [id, marker] of markersRef.current) {
      if (!incidentIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    }

    for (const incident of mappableIncidents) {
      let marker = markersRef.current.get(incident.id);
      if (!marker) {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "safa-map-marker";
        element.setAttribute(
          "aria-label",
          `Show incident at ${incident.address ?? incident.location ?? "unknown location"}`,
        );
        element.title = incident.address ?? incident.location ?? "Emergency incident";
        element.addEventListener("click", () => onSelectIncident(incident.id));
        marker = new mapboxgl.Marker({
          element,
          anchor: "center",
        })
          .setLngLat([incident.lon, incident.lat])
          .addTo(map);
        markersRef.current.set(incident.id, marker);
      }
      marker.getElement().classList.toggle(
        "safa-map-marker--selected",
        incident.id === selectedExternalIncidentId,
      );
    }
  }, [externalIncidents, mapReady, onSelectIncident, selectedExternalIncidentId]);

  useEffect(() => {
    if (!mapReady || !latestLiveIncidentId) return;
    const incident = externalIncidents.find((item) => item.id === latestLiveIncidentId);
    if (!incident) return;
    if (hasIncidentCoordinates(incident)) {
      const map = mapRef.current;
      map?.flyTo({
        center: [incident.lon, incident.lat],
        zoom: Math.max(map.getZoom(), 11),
        duration: 1400,
        essential: true,
      });
    }
    onSelectIncident(incident.id);
  }, [externalIncidents, latestLiveIncidentId, mapReady, onSelectIncident]);

  return (
    <div className="relative rounded-3xl border border-border bg-card overflow-hidden shadow-[0_20px_60px_-30px_rgba(80,60,40,0.15)]">
      <div
        ref={mapContainerRef}
        className="h-[560px] w-full"
        role="region"
        aria-label="Interactive emergency incident map"
      />

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-card/90 p-6 text-center text-sm text-muted-foreground" role="status">
          The interactive map is unavailable right now. The incident feed remains available below.
        </div>
      )}

      {selectedIncident && (
        <section
          className="absolute right-4 top-4 z-20 w-[min(23rem,calc(100%-2rem))] rounded-2xl border border-border bg-card/95 p-4 shadow-md backdrop-blur-sm"
          aria-label="Incident details"
          aria-live="polite"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-serif text-lg leading-tight text-charcoal">
                {selectedIncident.address ?? selectedIncident.location ?? "Emergency incident"}
              </h3>
              <p className="mt-1 break-all text-xs text-muted-foreground">
                {selectedIncident.phone_number ?? "Phone number unavailable"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectIncident(null)}
              className="shrink-0 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted"
              aria-label="Close incident details"
            >
              Close
            </button>
          </div>
          <p className="mt-3 max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-charcoal/85">
            {selectedIncident.transcript ?? "Transcript unavailable"}
          </p>
          <p className="mt-3 text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
            {hasIncidentCoordinates(selectedIncident)
              ? `${selectedIncident.lat.toFixed(5)}, ${selectedIncident.lon.toFixed(5)}`
              : "Coordinates unavailable"}
          </p>
        </section>
      )}

      {/* Corner watermark */}
      <div className="absolute bottom-4 left-5 text-[0.62rem] uppercase tracking-[0.2em] text-muted-foreground/70">
        Safa Mesh · Karachi Grid v4.2
      </div>
    </div>
  );
}

function ExternalIncidentFeed({
  incidents,
  error,
  realtimeStatus,
  onSelect,
}: {
  incidents: ExternalIncident[];
  error: string | null;
  realtimeStatus: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="mb-8" aria-label="Incoming incidents">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl text-charcoal">Incoming Incidents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {incidents.length} incidents · {incidents.filter(hasIncidentCoordinates).length} mapped
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
          <span
            className={`h-2 w-2 rounded-full ${
              realtimeStatus === "SUBSCRIBED" ? "bg-sage-deep" : "bg-peach-deep"
            }`}
          />
          {realtimeStatus === "SUBSCRIBED" ? "Live updates connected" : realtimeStatus}
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-peach-deep/20 bg-peach p-4 text-sm text-peach-foreground" role="status">
          Incident feed unavailable: {error}
        </div>
      ) : incidents.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-5 py-6 text-sm text-muted-foreground" role="status">
          No mapped incidents yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {incidents.map((incident) => (
            <article
              key={incident.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(incident.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(incident.id);
                }
              }}
              className="cursor-pointer rounded-2xl border border-peach-deep/20 bg-peach p-4 text-left transition-colors hover:border-charcoal/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal/20"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 font-serif text-lg leading-tight text-charcoal">
                  {incident.address ?? incident.location ?? "Emergency incident"}
                </h3>
                <span className="shrink-0 text-[0.62rem] uppercase tracking-[0.16em] text-peach-foreground">
                  Live incident
                </span>
              </div>
              <p className="mt-1 break-all text-xs text-charcoal/70">
                {incident.phone_number ?? "Phone number unavailable"}
              </p>
              <p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-charcoal/85">
                {incident.transcript ?? "Transcript unavailable"}
              </p>
              <p className="mt-3 text-[0.65rem] uppercase tracking-[0.14em] text-charcoal/55">
                {incident.created_at
                  ? new Date(incident.created_at).toLocaleString()
                  : "Arrival time unavailable"}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function MapPin({
  citizen,
  focused,
  onClick,
}: {
  citizen: Citizen;
  focused: boolean;
  onClick: () => void;
}) {
  const isActive = citizen.urgency === "trapped";
  return (
    <button
      onClick={onClick}
      className="absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none"
      style={{ left: `${citizen.x}%`, top: `${citizen.y}%` }}
      aria-label={`Focus ${citizen.location}`}
    >
      <div className="relative flex items-center justify-center">
        {isActive && (
          <>
            <span className="pointer-events-none absolute h-10 w-10 rounded-full bg-peach-deep/40 radar-ring" />
            <span
              className="pointer-events-none absolute h-10 w-10 rounded-full bg-peach-deep/30 radar-ring"
              style={{ animationDelay: "1.2s" }}
            />
          </>
        )}
        <span
          className={`relative h-5 w-5 rounded-full border-2 border-background shadow-md transition-colors ${
            isActive ? "bg-peach-deep" : "bg-sage-deep"
          } ${focused ? "ring-4 ring-charcoal/10" : ""}`}
        />
      </div>
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap px-2.5 py-1 rounded-full bg-card border border-border text-[0.65rem] text-charcoal shadow-sm transition-opacity ${
          focused ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {citizen.location}
      </div>
    </button>
  );
}

function CareCard({
  citizen,
  focused,
  onDispatch,
  onHover,
  onOpen,
}: {
  citizen: Citizen;
  focused: boolean;
  onDispatch: () => void;
  onHover: () => void;
  onOpen: () => void;
}) {
  const isActive = citizen.urgency === "trapped";
  return (
    <article
      onMouseEnter={onHover}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen()}
      className={`fade-up cursor-pointer rounded-3xl border p-6 transition-colors duration-300 hover:border-charcoal/20 ${
        isActive
          ? "bg-peach border-peach-deep/20"
          : "bg-sage border-sage-deep/15"
      } ${focused ? "ring-2 ring-charcoal/15 shadow-lg" : "shadow-[0_4px_20px_-12px_rgba(80,60,40,0.15)]"}`}
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {isActive && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-peach-deep opacity-60 soft-pulse" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-peach-deep" />
              </span>
            )}
            <span
              className={`text-[0.65rem] uppercase tracking-[0.2em] font-medium ${
                isActive ? "text-peach-foreground" : "text-sage-foreground"
              }`}
            >
              {isActive ? "Trapped · Urgent Need" : "Routed · Safe"}
            </span>
          </div>
          <h3 className="font-serif text-xl text-charcoal mt-1.5 leading-tight">
            {citizen.location}
          </h3>
        </div>
        <div className="text-right">
          <div className="text-[0.65rem] uppercase tracking-[0.18em] text-charcoal/50">
            {citizen.id}
          </div>
          <div
            className={`text-xs mt-1 ${
              citizen.latency === "Streaming Live"
                ? "text-peach-foreground"
                : "text-charcoal/60"
            }`}
          >
            {citizen.latency}
          </div>
        </div>
      </header>

      <div className="mt-4 flex items-center gap-2">
        <span className="px-2.5 py-1 rounded-full bg-background/60 text-[0.7rem] text-charcoal/80 border border-border/60">
          {citizen.headcount}
        </span>
      </div>

      <div className="mt-4 rounded-2xl bg-background/70 border border-border/50 p-4">
        <p className="text-[0.68rem] uppercase tracking-[0.18em] text-charcoal/50 mb-2">
          AI Extracted Summary
        </p>
        <p className="text-sm leading-relaxed text-charcoal/85">{citizen.summary}</p>
      </div>

      {isActive ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDispatch();
          }}
          className="mt-5 w-full rounded-2xl bg-charcoal text-background py-3.5 text-sm font-medium tracking-wide hover:bg-charcoal/90 transition-all active:scale-[0.99] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)]"
        >
          Dispatch Safe Route SMS
        </button>
      ) : (
        <div className="mt-5 w-full rounded-2xl bg-sage-deep/10 text-sage-foreground py-3.5 text-sm text-center font-medium tracking-wide">
          Route Confirmed · Case Archived
        </div>
      )}
    </article>
  );
}

const CALLS_BY_HOUR = [
  { hour: "08:00", calls: 12 },
  { hour: "09:00", calls: 28 },
  { hour: "10:00", calls: 45 },
  { hour: "11:00", calls: 62 },
  { hour: "12:00", calls: 38 },
  { hour: "13:00", calls: 54 },
  { hour: "14:00", calls: 41 },
];

const FIELD_SENSOR_UPTIME = [
  { region: "Thatta", uptime: 84 },
  { region: "Dadu", uptime: 68 },
  { region: "Sanghar", uptime: 97 },
  { region: "Nawabshah", uptime: 92 },
];

function AnalyticsPanel({
  citizens,
  territory,
}: {
  citizens: Citizen[];
  territory: Territory;
}) {
  const isUrban = territory === "urban";

  const trapped = citizens.filter((c) => c.urgency === "trapped").length;
  const safe = citizens.filter((c) => c.urgency === "safe").length;
  const ruralCritical = RURAL_COMMUNITIES.filter((c) => c.status === "critical").length;
  const ruralStable = RURAL_COMMUNITIES.filter((c) => c.status === "stable").length;

  const urbanStatusData = [
    { name: "Trapped / Urgent", value: trapped, fill: "var(--peach-deep)" },
    { name: "Routed / Safe", value: safe, fill: "var(--sage-deep)" },
  ];

  const ruralStatusData = [
    { name: "Critical", value: ruralCritical, fill: "var(--peach-deep)" },
    { name: "Stabilizing", value: ruralStable, fill: "var(--sage-deep)" },
  ];

  const statusData = isUrban ? urbanStatusData : ruralStatusData;

  const urbanStats = [
    { label: "Average AI Triaging Time", value: "14s", sub: "3.2s faster than yesterday" },
    { label: "Active Streaming Calls", value: String(trapped + 2), sub: "from live voice mesh" },
    { label: "Resolved Cases", value: String(safe), sub: "routed to safety" },
    { label: "Total Tracked", value: String(citizens.length), sub: "citizens on dashboard" },
  ];

  const ruralStats = [
    { label: "Drone Battery Levels", value: "72%", sub: "Avg across fleet" },
    { label: "Mesh Network Latency", value: "34ms", sub: "Stable link" },
    { label: "Livestock Secured", value: "104", sub: "Fully accounted for" },
  ];

  const stats = isUrban ? urbanStats : ruralStats;

  return (
    <div className="fade-up space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-[0_4px_20px_-12px_rgba(80,60,40,0.1)]">
          <h3 className="font-serif text-lg text-charcoal mb-1">
            {isUrban ? "Inbound Calls by Hour" : "Field Sensor Uptime"}
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            {isUrban ? "Peak volume at 11:00" : "Sensor coverage by district"}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={isUrban ? CALLS_BY_HOUR : FIELD_SENSOR_UPTIME}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey={isUrban ? "hour" : "region"}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  contentStyle={{
                    borderRadius: "1rem",
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    color: "var(--charcoal)",
                  }}
                />
                <Bar dataKey={isUrban ? "calls" : "uptime"} radius={[8, 8, 0, 0]} fill="var(--charcoal)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-[0_4px_20px_-12px_rgba(80,60,40,0.1)]">
          <h3 className="font-serif text-lg text-charcoal mb-1">
            {isUrban ? "Status Distribution" : "Asset Status"}
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            {isUrban ? "Trapped vs. Routed Safe" : "Critical vs. Stabilizing"}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={3}
                  stroke="var(--background)"
                  strokeWidth={3}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "1rem",
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    color: "var(--charcoal)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-2">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-peach-deep" />
              <span className="text-xs text-muted-foreground">
                {isUrban ? `Trapped ${trapped}` : `Critical ${ruralCritical}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-sage-deep" />
              <span className="text-xs text-muted-foreground">
                {isUrban ? `Safe ${safe}` : `Stabilizing ${ruralStable}`}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className={`grid gap-4 ${isUrban ? "grid-cols-2 md:grid-cols-4" : "grid-cols-3"}`}>
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-3xl border border-border bg-card p-5 shadow-[0_4px_20px_-12px_rgba(80,60,40,0.1)]"
          >
            <div className="text-[0.68rem] uppercase tracking-[0.18em] text-muted-foreground mb-2">
              {s.label}
            </div>
            <div className="font-serif text-3xl text-charcoal">{s.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{s.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function KPICards() {
  return (
    <div className="flex gap-4 overflow-x-auto pb-3 mb-5 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="min-w-[190px] flex-1 snap-start rounded-[2rem] bg-peach p-6 flex flex-col justify-between">
        <div className="text-[0.65rem] tracking-[0.2em] font-medium text-charcoal/70" style={{ fontVariant: "small-caps" }}>
          Avg Triage Time
        </div>
        <div className="mt-4 flex items-baseline gap-2.5">
          <span className="font-serif text-4xl text-charcoal leading-none whitespace-nowrap">14s</span>
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-60 soft-pulse" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
        </div>
      </div>

      <div className="min-w-[190px] flex-1 snap-start rounded-[2rem] bg-sage p-6 flex flex-col justify-between">
        <div className="text-[0.65rem] tracking-[0.2em] font-medium text-charcoal/70" style={{ fontVariant: "small-caps" }}>
          Dialect Bypasses
        </div>
        <div className="mt-4 font-serif text-4xl text-charcoal leading-none whitespace-nowrap">8 Active</div>
      </div>

      <div className="min-w-[190px] flex-1 snap-start rounded-[2rem] bg-[oklch(0.97_0.01_85)] border border-border/60 p-6 flex flex-col justify-between">
        <div className="text-[0.65rem] tracking-[0.2em] font-medium text-charcoal/70" style={{ fontVariant: "small-caps" }}>
          Active Rescues
        </div>
        <div className="mt-4 font-serif text-4xl text-charcoal leading-none whitespace-nowrap">2 Awaiting</div>
      </div>
    </div>
  );
}

function VoiceSessionDrawer({
  citizen,
  onClose,
}: {
  citizen: Citizen | null;
  onClose: () => void;
}) {
  const open = !!citizen;
  const isActive = citizen?.urgency === "trapped";
  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-charcoal/25 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!open}
      />
      {/* Panel */}
      <aside
        role="dialog"
        aria-label="Live AI Voice Session"
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-[520px] bg-background border-l border-border shadow-[-24px_0_60px_-30px_rgba(80,60,40,0.35)] transition-transform duration-[420ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {citizen && (
          <div className="flex h-full flex-col">
            <header className="px-7 pt-7 pb-5 border-b border-border/60">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-peach-deep opacity-60 soft-pulse" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-peach-deep" />
                      </span>
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-sage-deep" />
                    )}
                    <span className="text-[0.65rem] uppercase tracking-[0.22em] text-charcoal/60">
                      Live AI Voice Session
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl text-charcoal mt-2 leading-tight">
                    {citizen.location}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {citizen.id} · {citizen.headcount} · {citizen.latency}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close voice session"
                  className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center text-charcoal/60 hover:text-charcoal hover:bg-muted transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              <div className="mt-5 flex items-center gap-3 px-4 py-3 rounded-2xl bg-card border border-border/70">
                <div className="flex items-end gap-[3px] h-6">
                  {[0.4, 0.9, 0.6, 1, 0.7, 0.5, 0.85].map((h, i) => (
                    <span
                      key={i}
                      className="w-[3px] rounded-full bg-charcoal/70"
                      style={{
                        height: `${h * 100}%`,
                        animation: `soft-pulse ${1.2 + i * 0.15}s ease-in-out infinite`,
                        animationDelay: `${i * 0.08}s`,
                      }}
                    />
                  ))}
                </div>
                <div className="flex-1">
                  <div className="text-[0.68rem] uppercase tracking-[0.2em] text-charcoal/50">
                    Safa Voice API · Encrypted
                  </div>
                  <div className="text-sm text-charcoal/85 font-medium">
                    Urdu · English mix · Auto-transcribed
                  </div>
                </div>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-7 py-6 space-y-4">
              {citizen.transcript.map((line, i) => {
                const isAI = line.speaker === "AI";
                return (
                  <div
                    key={i}
                    className={`fade-up flex flex-col gap-1 ${isAI ? "items-start" : "items-end"}`}
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <div className="flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.2em] text-charcoal/45">
                      <span>{isAI ? "Safa AI Agent" : "Caller"}</span>
                      <span className="tabular-nums">{line.t}</span>
                    </div>
                    <div
                      className={`max-w-[86%] rounded-3xl px-4 py-3 text-sm leading-relaxed border ${
                        isAI
                          ? "bg-card text-charcoal/90 border-border/70 rounded-tl-md"
                          : "bg-charcoal text-background border-charcoal rounded-tr-md"
                      }`}
                    >
                      {line.text}
                    </div>
                  </div>
                );
              })}
            </div>

            <footer className="px-7 py-5 border-t border-border/60 bg-background/80">
              <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.2em] text-charcoal/50">
                <span>End-to-End Encrypted</span>
                <span>Safa Voice API v2.4</span>
              </div>
            </footer>
          </div>
        )}
      </aside>
    </>
  );
}
