import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "../../context/ThemeContext";

const OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function ThemeSwitcher({ showLabel = false }: { showLabel?: boolean }) {
  const { mode, resolved, setMode } = useTheme();
  const ActiveIcon = mode === "system" ? Monitor : resolved === "dark" ? Moon : Sun;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`Theme: ${mode}`}
          className="inline-flex items-center gap-2 h-9 px-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
        >
          <ActiveIcon size={15} aria-hidden="true" />
          {showLabel && <span className="capitalize">{mode}</span>}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-[152px] rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-lg)]"
        >
          {OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.value;
            return (
              <DropdownMenu.Item
                key={opt.value}
                onSelect={() => setMode(opt.value)}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-medium rounded-[8px] cursor-pointer outline-none transition-colors ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text)] hover:bg-[var(--surface-subtle)] focus:bg-[var(--surface-subtle)]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon size={14} aria-hidden="true" />
                  {opt.label}
                </span>
                {active && <Check size={14} aria-hidden="true" />}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
