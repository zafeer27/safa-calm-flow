import { createClient } from "@supabase/supabase-js";

interface ExternalDatabase {
  public: {
    Tables: {
      incidents: {
        Row: {
          id: string | number;
          phone_number: string | null;
          transcript: unknown;
          address: string | null;
          lat: number | string | null;
          lon: number | string | null;
          location: string | null;
          created_at: string | null;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

const client = createClient<ExternalDatabase>(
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
  lat: number | null;
  lon: number | null;
  location: string | null;
  created_at: string | null;
}

function textValue(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (value != null) {
    try {
      return JSON.stringify(value);
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeIncident(value: unknown): ExternalIncident | null {
  if (!value || typeof value !== "object") return null;

  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" && typeof row.id !== "number") return null;
  const lat = row.lat == null || row.lat === "" ? null : Number(row.lat);
  const lon = row.lon == null || row.lon === "" ? null : Number(row.lon);

  return {
    id: String(row.id),
    phone_number: textValue(row.phone_number),
    transcript: textValue(row.transcript),
    address: textValue(row.address),
    lat: lat !== null && Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : null,
    lon: lon !== null && Number.isFinite(lon) && lon >= -180 && lon <= 180 ? lon : null,
    location: textValue(row.location),
    created_at: textValue(row.created_at),
  };
}

export function hasIncidentCoordinates(
  incident: ExternalIncident,
): incident is ExternalIncident & { lat: number; lon: number } {
  return incident.lat !== null && incident.lon !== null;
}

export async function fetchExternalIncidents(): Promise<ExternalIncident[]> {
  const pageSize = 1000;
  const rows: unknown[] = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await client
      .from("incidents")
      .select("id, phone_number, transcript, address, lat, lon, location, created_at")
      .order("created_at", { ascending: false, nullsFirst: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }

  return rows
    .map((row) => normalizeIncident(row))
    .filter((incident): incident is ExternalIncident => incident !== null);
}

export function subscribeToExternalIncidentInserts(
  onIncident: (incident: ExternalIncident) => void,
  onStatus: (status: string) => void,
) {
  return client
    .channel(`safa-external-incidents-${crypto.randomUUID()}`)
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