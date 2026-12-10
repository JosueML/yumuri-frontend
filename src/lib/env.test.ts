import { afterEach, describe, expect, it, vi } from "vitest";
import { apiUrl, forwardClientIp } from "./env";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("apiUrl", () => {
  it("usa localhost:3000 por defecto", () => {
    vi.stubEnv("API_URL", "");
    expect(apiUrl()).toBe("http://localhost:3000");
  });

  it("quita las barras finales", () => {
    vi.stubEnv("API_URL", "https://api.yumuri.test//");
    expect(apiUrl()).toBe("https://api.yumuri.test");
  });
});

describe("forwardClientIp", () => {
  it("está desactivado por defecto", () => {
    vi.stubEnv("FORWARD_CLIENT_IP", "");
    expect(forwardClientIp()).toBe(false);
  });

  it.each(["1", "true", "sí"])("acepta %s", (valor) => {
    vi.stubEnv("FORWARD_CLIENT_IP", valor);
    expect(forwardClientIp()).toBe(true);
  });
});
