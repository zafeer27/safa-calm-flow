import { createClient } from "@supabase/supabase-js";

const client = createClient(
  "https://merigrxgdnoyfjimlfqb.supabase.co",
  "sb_publishable_G8ThFxhIiFogbMpGaW_0ug_gTc3ENyb",
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);

export interface ExternalIncident {
  id: string;
  phone_number: string | null;
  transcript: string | null;
  address: string | null;
  lat: number;
  lon: number;
  location: string | null;
  created_at: string | null;
}

function normalizeIncident(value: unknown): ExternalIncident | null {
  if (!value || typeof value !== "object") return null;

  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" && typeof row.id !== "number") return null;
  if (row.lat == null || row.lon == null) return null;

  const lat = Number(row.lat);
  const lon = Number(row.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  return {
    id: String(row.id),
    phone_number: typeof row.phone_number === "string" ? row.phone_number : null,
    transcript: typeof row.transcript === "string" ? row.transcript : null,
    address: typeof row.address === "string" ? row.address : null,
    lat,
    lon,
    location: typeof row.location === "string" ? row.location : null,
    created_at: typeof row.created_at === "string" ? row.created_at : null,
  };
}

export async function fetchExternalIncidents(): Promise<ExternalIncident[]> {
  const { data, error } = await client
    .from("incidents")
    .select("id, phone_number, transcript, address, lat, lon, location, created_at")
    .not("lat", "is", null)
    .not("lon", "is", null)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? [])
    .map((row) => normalizeIncident(row))
    .filter((incident): incident is ExternalIncident => incident !== null);
}

export function subscribeToExternalIncidentInserts(
  onIncident: (incident: ExternalIncident) => void,
  onStatus: (status: string) => void,
) {
  return client
    .channel(`safa-external-incidents-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "incidents" },
      (payload) => {
        const incident = normalizeIncident(payload.new);
        if (incident) onIncident(incident);
      },
    )
    .subscribe(onStatus);
}