import { describeFilters, type QuizFilters } from "./filters";
import type { Template } from "./templates";

/**
 * Rounds you've built and named yourself. Kept client-side in localStorage
 * rather than the database: the quiz is playable signed-out, and a template
 * is just a saved filter shape, not data worth syncing across devices.
 */
const STORAGE_KEY = "wta:custom-templates";

function readAll(): Template[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(templates: Template[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function loadCustomTemplates(): Template[] {
  return readAll();
}

export function saveCustomTemplate(name: string, filters: QuizFilters): Template {
  const template: Template = {
    id: `custom:${crypto.randomUUID()}`,
    name,
    blurb: describeFilters(filters),
    filters,
  };
  writeAll([...readAll(), template]);
  return template;
}

export function deleteCustomTemplate(id: string): void {
  writeAll(readAll().filter((template) => template.id !== id));
}

export function isCustomTemplate(id: string): boolean {
  return id.startsWith("custom:");
}
