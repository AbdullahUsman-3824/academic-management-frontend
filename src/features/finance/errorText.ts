/** The message the API wrote for a failed request, or the fallback. */
export function errorText(e: unknown, fallback: string): string {
  const err = e as { response?: { data?: { message?: string | string[] } } };
  const message = err.response?.data?.message;
  return Array.isArray(message) ? message.join(", ") : message ?? fallback;
}
