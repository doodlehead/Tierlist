import axios from "axios";
import * as z from "zod/mini";
import { nonBlank } from "./characterSchema";

const nameSchema = z.union([
  nonBlank,
  z.object({ kinds: z.array(z.string()) }),
]);
const listSchema = z.object({
  items: z.array(nonBlank),
  // Usually empty for ideas and opinions. Missing when the server couldn't tell.
  kinds: z.optional(z.array(z.string())),
});

// Asks for a list and reports its names while they are being written. The answer
// has one JSON value per line: names, what kind of thing they are once that is
// known, then the finished list.
export async function fetchItems(
  category: string,
  signal: AbortSignal,
  onNames: (names: string[], kinds?: string[]) => void,
) {
  const { data } = await axios.get<ReadableStream<Uint8Array<ArrayBuffer>>>(
    "/api/items",
    {
      params: { q: category },
      signal,
      adapter: "fetch",
      responseType: "stream",
    },
  );
  const reader = data.pipeThrough(new TextDecoderStream()).getReader();
  // A backup that starts over repeats names.
  const names = new Set<string>();
  let kinds: string[] | undefined;
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    if (!lines.length) continue;
    for (const line of lines) {
      const value = nameSchema.parse(JSON.parse(line));
      if (typeof value === "string") names.add(value);
      else kinds = value.kinds;
    }
    onNames([...names], kinds);
  }
  // An answer that was cut short doesn't end with a list.
  return listSchema.parse(JSON.parse(rest));
}
