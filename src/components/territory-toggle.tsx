import { cn } from "@/lib/utils";

export type Territory = "urban" | "rural";

interface TerritoryToggleProps {
  value: Territory;
  onChange: (value: Territory) => void;
}

const OPTIONS: { value: Territory; label: string }[] = [
  { value: "all", label: "All Zones" },
  { value: "urban", label: "Urban Grid" },
  { value: "rural", label: "Rural Agriculture" },
];

export function TerritoryToggle({ value, onChange }: TerritoryToggleProps) {
  return (
    <div
      role="group"
      aria-label="Territory view"
      className="inline-flex items-center rounded-full border border-border bg-card p-1"
    >
      {OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "px-4 py-2 rounded-full text-[0.68rem] font-medium uppercase tracking-[0.18em] whitespace-nowrap transition-colors",
              active
                ? "bg-sage text-charcoal"
                : "text-muted-foreground hover:text-charcoal"
            )}

          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
