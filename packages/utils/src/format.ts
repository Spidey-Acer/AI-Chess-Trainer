import { format, formatDistanceToNow, parseISO } from "date-fns";

/**
 * Format a date to a readable string
 */
export function formatDate(date: Date | string, pattern = "MMM d, yyyy"): string {
  const dateObj = typeof date === "string" ? parseISO(date) : date;
  return format(dateObj, pattern);
}

/**
 * Format time remaining/elapsed
 */
export function formatTimeAgo(date: Date | string): string {
  const dateObj = typeof date === "string" ? parseISO(date) : date;
  return formatDistanceToNow(dateObj, { addSuffix: true });
}

/**
 * Format chess rating with appropriate color
 */
export function formatRating(rating: number): { value: string; color: string } {
  const value = rating.toString();
  let color = "text-gray-600";
  
  if (rating >= 2400) color = "text-purple-600";
  else if (rating >= 2000) color = "text-red-600";
  else if (rating >= 1600) color = "text-orange-600";
  else if (rating >= 1200) color = "text-yellow-600";
  else color = "text-green-600";
  
  return { value, color };
}

/**
 * Format file size to human readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

/**
 * Format percentage
 */
export function formatPercentage(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Format duration in milliseconds to readable format
 */
export function formatDuration(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}