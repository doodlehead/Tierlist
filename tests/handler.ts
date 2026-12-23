import type { IncomingMessage, ServerResponse } from "node:http";

// Calls a serverless handler in Node and collects what it answers.
export async function callHandler(
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<unknown>,
  url: string,
  method = "GET",
) {
  const result = {
    status: 200,
    body: "",
    headers: {} as Record<string, unknown>,
  };
  const res = {
    setHeader: (name: string, value: unknown) => {
      result.headers[name] = value;
    },
    writeHead(status: number) {
      result.status = status;
      return this;
    },
    end: (body = "") => {
      result.body = body;
    },
  };
  await handler(
    { method, url } as IncomingMessage,
    res as unknown as ServerResponse,
  );
  return result;
}
