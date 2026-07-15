import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export type UserRole = "ndma" | "ngo";

interface ProfileDropdownProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  name?: string;
  email?: string;
  initials?: string;
}

const ROLES: { value: UserRole; title: string; detail: string }[] = [
  { value: "ndma", title: "NDMA Command View", detail: "National-level coordination" },
  { value: "ngo", title: "Field NGO View", detail: "Relief-agency operations" },
];

export function ProfileDropdown({
  role,
  onRoleChange,
  name = "Amina Rahman",
  email = "amina.rahman@safa.luxe",
  initials = "AR",
}: ProfileDropdownProps) {
  const [open, setOpen] = useState(false);
  const activeRole = ROLES.find((r) => r.value === role) ?? ROLES[0];

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-card border border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-sage-deep/40"
          aria-label="Open profile menu"
        >
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-sage text-sage-foreground font-serif text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-sage-deep border-2 border-background" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className={cn(
          "w-72 max-w-[calc(100vw-2rem)] rounded-3xl border border-peach-deep/15 bg-peach p-5 text-charcoal",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
          "data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2",
          "origin-(--radix-dropdown-menu-content-transform-origin)",
          "shadow-none"
        )}
        collisionPadding={16}


      >
        <div className="flex flex-col gap-5">
          {/* Profile header */}
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 shrink-0">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-sage text-sage-foreground font-serif text-base">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-sage-deep border-2 border-peach" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-lg leading-none text-charcoal">
                {name}
              </span>
              <span className="text-[0.7rem] text-charcoal/60 mt-1 font-sans">
                {email}
              </span>
            </div>
          </div>

          {/* Role switcher */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[0.65rem] uppercase tracking-[0.2em] text-charcoal/60 font-sans">
                Active Role
              </span>
              <span className="text-[0.65rem] uppercase tracking-[0.15em] text-sage-foreground font-sans">
                {activeRole.detail}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Switch role view"
              className="flex flex-col gap-2 rounded-2xl border border-peach-deep/15 bg-background/60 p-2"
            >
              {ROLES.map((r) => {
                const active = r.value === role;
                return (
                  <button
                    key={r.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      onRoleChange(r.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex flex-col items-start gap-0.5 rounded-xl px-3 py-3 text-left transition-colors",
                      active
                        ? "bg-sage text-charcoal"
                        : "hover:bg-background/80 text-charcoal/70"
                    )}
                  >
                    <span className="font-serif text-base leading-tight">
                      {r.title}
                    </span>
                    <span className="text-[0.68rem] font-sans text-charcoal/60">
                      {r.detail}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className="pt-1 border-t border-peach-deep/10">
            <button
              type="button"
              className="w-full text-left text-[0.7rem] uppercase tracking-[0.15em] text-charcoal/60 hover:text-charcoal transition-colors font-sans"
            >
              Sign out of Safa Command
            </button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
