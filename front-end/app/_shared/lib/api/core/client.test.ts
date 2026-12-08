import { describe, expect, it, vi } from "vitest";

const { createClient, use, timedFetch } = vi.hoisted(() => {
  const use = vi.fn();
  return { use, createClient: vi.fn((_options: { fetch?: unknown }) => ({ use })), timedFetch: vi.fn() };
});

vi.mock("openapi-fetch", () => ({ default: createClient }));
vi.mock("./timed-fetch", () => ({ withTimeout: () => timedFetch }));

import "./client";

/* Lido agora: o restoreMocks apaga o histórico dos espiões antes de cada teste. */
const options = createClient.mock.calls[0]?.[0];
const middlewares = use.mock.calls.length;

describe("client", () => {
  it("usa o fetch com prazo: um pedido parado não segura a tela para sempre", () => {
    expect(options?.fetch).toBe(timedFetch);
  });

  it("passa todo pedido pela renovação da sessão", () => {
    expect(middlewares).toBe(1);
  });
});
