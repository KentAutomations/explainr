// Reading streamed text from our API routes, so explanations appear word by word.
// Used in the browser; the marker constant is shared with the server.

/** If something fails after streaming has started, the server sends this marker followed by the error message. */
export const ERROR_MARKER = "\u0000ERROR:";

/**
 * Reads a streamed text response, calling onText with everything received so far.
 * Resolves with the full text, or throws an Error with a user-friendly message.
 */
export async function readTextStream(
  res: Response,
  onText: (textSoFar: string) => void,
): Promise<string> {
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // Body wasn't JSON — keep the generic message.
    }
    throw new Error(message);
  }
  if (!res.body) throw new Error("No response from the server.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    full += decoder.decode(value, { stream: true });
    const markerAt = full.indexOf(ERROR_MARKER);
    onText(markerAt === -1 ? full : full.slice(0, markerAt));
  }
  full += decoder.decode();

  const markerAt = full.indexOf(ERROR_MARKER);
  if (markerAt !== -1) {
    onText(full.slice(0, markerAt));
    throw new Error(full.slice(markerAt + ERROR_MARKER.length));
  }
  return full;
}
