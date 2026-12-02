// Quick check of the app's transcript code, without the website or the AI.
// Run: npx tsx scripts/test-transcript.mjs <youtube-url-or-id>
import { getTranscript, getVideoTitle } from "../src/lib/transcript.ts";
import { extractVideoId } from "../src/lib/youtube.ts";

const input = process.argv[2] ?? "https://www.youtube.com/watch?v=aircAruvnKk";
const id = extractVideoId(input);
if (!id) {
  console.error("Not a YouTube link:", input);
  process.exit(1);
}

try {
  const [title, transcript] = await Promise.all([getVideoTitle(id), getTranscript(id)]);
  console.log(`Title: ${title}`);
  console.log(`Transcript: ${transcript.length} characters, ${transcript.split("\n").length} blocks`);
  console.log(transcript.split("\n").slice(0, 3).join("\n"));
} catch (err) {
  console.error("FAILED:", err?.message ?? err);
  process.exit(1);
}
