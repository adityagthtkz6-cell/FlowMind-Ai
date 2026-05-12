import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), "MMM d, yyyy");
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), "MMM d, yyyy 'at' h:mm a");
}

export function formatRelativeTime(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength)}...`;
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    success: "text-emerald-500",
    active: "text-emerald-500",
    failed: "text-red-500",
    error: "text-red-500",
    pending: "text-yellow-500",
    running: "text-blue-500",
    waiting: "text-yellow-500",
    inactive: "text-gray-400",
    draft: "text-gray-400",
    cancelled: "text-gray-400",
  };
  return map[status] || "text-gray-400";
}

export function getStatusBg(status: string): string {
  const map: Record<string, string> = {
    success: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    active: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    failed: "bg-red-500/10 text-red-500 border-red-500/20",
    error: "bg-red-500/10 text-red-500 border-red-500/20",
    pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    running: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    waiting: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    inactive: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    draft: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    cancelled: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  };
  return map[status] || "bg-gray-500/10 text-gray-400 border-gray-500/20";
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

export const NODE_COLORS: Record<string, string> = {
  trigger: "#8b5cf6",
  http_request: "#3b82f6",
  ai_agent: "#f59e0b",
  email: "#10b981",
  whatsapp: "#22c55e",
  delay: "#6b7280",
  condition: "#f97316",
  database: "#14b8a6",
  webhook: "#8b5cf6",
  google_sheets: "#22c55e",
  transform: "#6366f1",
};

export const NODE_ICONS: Record<string, string> = {
  trigger: "Zap",
  http_request: "Globe",
  ai_agent: "Bot",
  email: "Mail",
  whatsapp: "MessageCircle",
  delay: "Clock",
  condition: "GitBranch",
  database: "Database",
  webhook: "Webhook",
  google_sheets: "Table",
  transform: "Shuffle",
};
