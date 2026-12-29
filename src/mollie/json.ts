import type { JsonValue } from "./types";

/** Whether `value` is JSON data, checked all the way down. */
export function IsJsonValue(value: unknown): value is JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.every((item) => IsJsonValue(item));
  }
  if (typeof value !== "object") {
    return false;
  }
  return Object.values(value).every((item) => IsJsonValue(item));
}
