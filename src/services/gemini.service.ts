import {
  FunctionCallingConfigMode,
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
  type Schema,
} from "@google/genai";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const MAX_PROVIDER_ATTEMPTS = 3;

export class GeminiServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "GeminiServiceError";
  }
}

export type GeminiToolResult<T> =
  | { accepted: true; value: T; response: Record<string, unknown> }
  | { accepted: false; response: Record<string, unknown> };

type RunGeminiToolAgentOptions<T> = {
  prompt: string;
  tool: FunctionDeclaration;
  toolName: string;
  maxTurns: number;
  handleToolCall: (
    args: Record<string, unknown>,
  ) => GeminiToolResult<T> | Promise<GeminiToolResult<T>>;
};

let client: GoogleGenAI | undefined;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GEMINI_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      "Gemini is not configured. Set GEMINI_API_KEY on the backend.",
      503,
    );
  }
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

function getModel() {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

function readErrorDetails(error: unknown) {
  if (!error || typeof error !== "object") return {};
  const value = error as Record<string, unknown>;
  const cause = value.cause && typeof value.cause === "object"
    ? value.cause as Record<string, unknown>
    : undefined;
  const rawStatus = value.status ?? value.statusCode ?? value.code;
  const status = typeof rawStatus === "number"
    ? rawStatus
    : typeof rawStatus === "string" && /^\d{3}$/.test(rawStatus)
      ? Number(rawStatus)
      : undefined;
  const code = String(
    value.code ??
      (typeof value.status === "string" ? value.status : undefined) ??
      cause?.code ??
      "",
  );
  const message = error instanceof Error ? error.message : String(error);
  return { status, code, message };
}

function isTransientProviderError(error: unknown) {
  const { status, code, message } = readErrorDetails(error);
  if (status === 429 || (status !== undefined && status >= 500)) return true;
  if (status !== undefined) return false;
  return /429|RESOURCE_EXHAUSTED|503|UNAVAILABLE|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|UND_ERR|fetch failed|network/i.test(
    `${code} ${message}`,
  );
}

function getProviderRetryDelayMs(error: unknown, attempt: number) {
  const message = readErrorDetails(error).message ?? "";
  const retrySeconds =
    message.match(/retry\s+in\s+(\d+(?:\.\d+)?)\s*s/i)?.[1] ??
    message.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i)?.[1];
  if (retrySeconds) {
    return Math.min(60_000, Math.max(0, Number(retrySeconds) * 1000));
  }

  const fallbackDelay = 1_500 * 2 ** (attempt - 1);
  return Math.min(10_000, fallbackDelay);
}

function toServiceError(error: unknown) {
  if (error instanceof GeminiServiceError) return error;
  const { status, code, message } = readErrorDetails(error);
  if (status === 429 || /429|RESOURCE_EXHAUSTED/i.test(`${code} ${message}`)) {
    return new GeminiServiceError(
      "Gemini is rate limiting requests. Please try again shortly.",
      503,
      { cause: error },
    );
  }
  if (status === 401 || status === 403) {
    return new GeminiServiceError(
      "Gemini rejected the server credentials or project access.",
      503,
      { cause: error },
    );
  }
  if (status === 400 || /INVALID_ARGUMENT|schema.*too complex/i.test(`${code} ${message}`)) {
    return new GeminiServiceError(
      "Gemini rejected the request format. Check the configured model and structured output.",
      502,
      { cause: error },
    );
  }
  if (status === 404) {
    return new GeminiServiceError(
      "The configured Gemini model is unavailable.",
      503,
      { cause: error },
    );
  }
  return new GeminiServiceError(
    "Gemini could not complete the request. Please try again.",
    503,
    { cause: error },
  );
}

async function callWithRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 1; attempt <= MAX_PROVIDER_ATTEMPTS; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === MAX_PROVIDER_ATTEMPTS || !isTransientProviderError(error)) {
        throw toServiceError(error);
      }
      await new Promise((resolve) =>
        setTimeout(resolve, getProviderRetryDelayMs(error, attempt)),
      );
    }
  }
  throw new GeminiServiceError("Gemini request failed.", 503);
}

export async function runGeminiToolAgent<T>(
  options: RunGeminiToolAgentOptions<T>,
): Promise<T> {
  const ai = getClient();
  const conversation: Content[] = [
    { role: "user", parts: [{ text: options.prompt }] },
  ];

  for (let turn = 0; turn < options.maxTurns; turn += 1) {
    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model: getModel(),
        contents: conversation,
        config: {
          tools: [{ functionDeclarations: [options.tool] }],
          toolConfig: {
            functionCallingConfig: {
              mode: FunctionCallingConfigMode.ANY,
              allowedFunctionNames: [options.toolName],
            },
          },
          temperature: 0.2,
        },
      }),
    );

    const modelContent = response.candidates?.[0]?.content;
    const calls = response.functionCalls ?? [];
    if (!modelContent || calls.length === 0 || calls.length > 3) {
      throw new GeminiServiceError(
        "Gemini returned an invalid tool response.",
        502,
      );
    }
    if (calls.some((call) => call.name !== options.toolName)) {
      throw new GeminiServiceError(
        "Gemini requested a tool that is not allowed for this task.",
        502,
      );
    }

    conversation.push(modelContent);
    const functionResponses: Part[] = [];
    let acceptedValue: T | undefined;
    for (const call of calls) {
      const outcome = await options.handleToolCall(call.args ?? {});
      if (outcome.accepted) acceptedValue = outcome.value;
      const functionResponse: NonNullable<Part["functionResponse"]> = {
        name: options.toolName,
        response: outcome.response,
      };
      if (call.id) functionResponse.id = call.id;
      functionResponses.push({ functionResponse });
    }

    if (acceptedValue !== undefined) return acceptedValue;
    conversation.push({ role: "user", parts: functionResponses });
  }

  throw new GeminiServiceError(
    "Gemini could not produce a valid result after the allowed review attempts.",
    502,
  );
}

export async function generateGeminiJson<T>(options: {
  prompt: string;
  schema: Schema;
  validate: (value: unknown) => value is T;
}): Promise<T> {
  const ai = getClient();
  const response = await callWithRetry(() =>
    ai.models.generateContent({
      model: getModel(),
      contents: options.prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: options.schema,
        temperature: 0.2,
      },
    }),
  );

  if (!response.text) {
    throw new GeminiServiceError("Gemini returned an empty response.", 502);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(response.text);
  } catch (error) {
    throw new GeminiServiceError(
      "Gemini returned malformed JSON.",
      502,
      { cause: error },
    );
  }
  if (!options.validate(parsed)) {
    throw new GeminiServiceError(
      "Gemini returned data that failed server validation.",
      502,
    );
  }
  return parsed;
}

export { Type };
