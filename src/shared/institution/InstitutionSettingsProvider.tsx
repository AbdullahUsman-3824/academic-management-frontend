import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import apiClient from "../../api/client";

export interface InstitutionSettings {
  name: string;
  logo: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  websiteUrl: string;
  timezone: string;
  dateFormat: "DD-MM-YYYY" | "MM-DD-YYYY" | "YYYY-MM-DD";
  currency: string;
}

const defaults: InstitutionSettings = {
  name: "Muhammadan Law College Sahiwal", logo: "", address: "6-A Stadium Road, Sahiwal",
  contactEmail: "", contactPhone: "040-4221132, 0300-9693059", websiteUrl: "",
  timezone: "Asia/Karachi", dateFormat: "DD-MM-YYYY", currency: "PKR",
};
let currentSettings: InstitutionSettings = defaults;
export function getInstitutionSettingsSnapshot() { return currentSettings; }
const InstitutionContext = createContext<InstitutionSettings>(defaults);

export function InstitutionSettingsProvider({ children }: { children: ReactNode }) {
  const { data } = useQuery({
    queryKey: ["institution-config"],
    queryFn: async () => (await apiClient.get<Partial<InstitutionSettings>>("/system-settings/public/institution")).data,
    staleTime: 30_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  const value = useMemo(() => ({ ...defaults, ...data }), [data]);
  currentSettings = value;
  return <InstitutionContext.Provider value={value}>{children}</InstitutionContext.Provider>;
}

export function useInstitutionSettings() {
  return useContext(InstitutionContext);
}

export function institutionDateKey(value: string | Date, settings: InstitutionSettings = currentSettings): string {
  const raw = typeof value === "string" ? value : value.toISOString();
  const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) return `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: settings.timezone || "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatInstitutionDate(value?: string | Date | null, settings: InstitutionSettings = currentSettings, includeTime = false): string {
  if (!value) return "—";
  const raw = typeof value === "string" ? value : value.toISOString();
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const date = new Date(dateOnly ? `${raw}T12:00:00.000Z` : raw);
  if (Number.isNaN(date.getTime())) return "—";
  let parts: Intl.DateTimeFormatPart[];
  try {
    if (dateOnly && !includeTime) {
      const [, year, month, day] = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/) ?? [];
      const formatted: Record<InstitutionSettings["dateFormat"], string> = {
        "DD-MM-YYYY": `${day}-${month}-${year}`,
        "MM-DD-YYYY": `${month}-${day}-${year}`,
        "YYYY-MM-DD": `${year}-${month}-${day}`,
      };
      return formatted[settings.dateFormat];
    }
    parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: settings.timezone || "Asia/Karachi",
      day: "2-digit", month: "2-digit", year: "numeric",
      ...(includeTime ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" as const } : {}),
    }).formatToParts(date);
  } catch {
    parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi", day: "2-digit", month: "2-digit", year: "numeric",
      ...(includeTime ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" as const } : {}),
    }).formatToParts(date);
  }
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  const dateParts: Record<InstitutionSettings["dateFormat"], string> = {
    "DD-MM-YYYY": `${part("day")}-${part("month")}-${part("year")}`,
    "MM-DD-YYYY": `${part("month")}-${part("day")}-${part("year")}`,
    "YYYY-MM-DD": `${part("year")}-${part("month")}-${part("day")}`,
  };
  return `${dateParts[settings.dateFormat]}${includeTime ? ` ${part("hour")}:${part("minute")}` : ""}`;
}

export function formatInstitutionCurrency(value: number | string | null | undefined, settings: InstitutionSettings = currentSettings): string {
  const amount = Number(value ?? 0);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: settings.currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${settings.currency} ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
}
