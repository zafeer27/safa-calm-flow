import { createClient } from "@supabase/supabase-js";

export type IncidentZone = "urban" | "rural";
export type PriorityLevel = 1 | 2 | 3;

interface ExternalDatabase {
  public: {
    Tables: {
      incidents: {
        Row: {
          id: string;
          created_at: string | null;
          phone_number: string | null;
          transcript: string | null;
          address: string | null;
          lat: number | null;
          lon: number | null;
          zone: string | null;
          priority_level: number | null;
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
  created_at: string | null;
  phone_number: string | null;
  transcript: string | null;
  address: string | null;
  lat: number | null;
  lon: number | null;
  zone: IncidentZone | null;
  priority_level: PriorityLevel;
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

export function normalizeIncident(value: unknown): ExternalIncident | null {
  if (!value || typeof value !== "object") return null;

  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string") return null;
  const lat = row.lat == null || row.lat === "" ? null : Number(row.lat);
  const lon = row.lon == null || row.lon === "" ? null : Number(row.lon);
  const priority = Number(row.priority_level);
  const zone = row.zone === "urban" || row.zone === "rural" ? row.zone : null;

  return {
    id: row.id,
    created_at: textValue(row.created_at),
    phone_number: textValue(row.phone_number),
    transcript: textValue(row.transcript),
    address: textValue(row.address),
    lat: lat !== null && Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : null,
    lon: lon !== null && Number.isFinite(lon) && lon >= -180 && lon <= 180 ? lon : null,
    zone,
    priority_level: priority === 1 || priority === 2 || priority === 3 ? priority : 3,
  };
}

export function sortExternalIncidents(incidents: ExternalIncident[]): ExternalIncident[] {
  return [...incidents].sort((a, b) => {
    const priorityDifference = a.priority_level - b.priority_level;
    if (priorityDifference !== 0) return priorityDifference;
    const aCreated = a.created_at ? Date.parse(a.created_at) : 0;
    const bCreated = b.created_at ? Date.parse(b.created_at) : 0;
    return (Number.isFinite(bCreated) ? bCreated : 0) - (Number.isFinite(aCreated) ? aCreated : 0);
  });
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
      .select("id, created_at, phone_number, transcript, address, lat, lon, zone, priority_level")
      .order("priority_level", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false, nullsFirst: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }

  const incidents = rows
    .map((row) => normalizeIncident(row))
    .filter((incident): incident is ExternalIncident => incident !== null);
  return sortExternalIncidents(incidents);
}

export function subscribeToExternalIncidentChanges(
  onIncident: (incident: ExternalIncident, event: "INSERT" | "UPDATE") => void,
  onStatus: (status: string) => void,
) {
  const handleChange = (payload: { new: unknown }, event: "INSERT" | "UPDATE") => {
    const incident = normalizeIncident(payload.new);
    if (incident) onIncident(incident, event);
  };

  return client
    .channel(`safa-external-incidents-${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "incidents" },
      (payload) => handleChange(payload, "INSERT"),
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "incidents" },
      (payload) => handleChange(payload, "UPDATE"),
    )
    .subscribe(onStatus);
}