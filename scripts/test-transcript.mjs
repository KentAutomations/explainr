// Quick check of the app's transcript code, without the website or the AI.
//   npx tsx scripts/test-transcript.mjs <youtube-url-or-id>
// Test the Supadata fallback directly (uses 1 credit, needs SUPADATA_API_KEY):
//   npx tsx --env-file=.env.local scripts/test-transcript.mjs <url> --supadata
import { fetchFromSupadata, formatTranscript, getTranscript, getVideoTitle } from "../src/lib/transcript.ts";
import { extractVideoId } from "../src/lib/youtube.ts";

const args = process.argv.slice(2);
const useSupadata = args.includes("--supadata");
const input = args.find((a) => !a.startsWith("--")) ?? "https://www.youtube.com/watch?v=aircAruvnKk";
const id = extractVideoId(input);
if (!id) {
  console.error("Not a YouTube link:", input);
  process.exit(1);
}

try {
  const transcript = useSupadata ? formatTranscript(await fetchFromSupadata(id)) : await getTranscript(id);
  const title = await getVideoTitle(id);
  console.log(`Source: ${useSupadata ? "Supadata" : "YouTube direct (Supadata if that fails)"}`);
  console.log(`Title: ${title}`);
  console.log(`Transcript: ${transcript.length} characters, ${transcript.split("\n").length} blocks`);
  console.log(transcript.split("\n").slice(0, 3).join("\n"));
} catch (err) {
  console.error("FAILED:", err?.message ?? err);
  process.exit(1);
}
