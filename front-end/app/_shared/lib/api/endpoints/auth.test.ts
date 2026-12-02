import { afterEach, expect, it, vi } from "vitest";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock("../core/client", () => ({
  client: { POST: post },
}));

import { requestPasswordReset, resetPassword } from "./auth";

afterEach(() => {
  post.mockReset();
});

it("envia o e-mail para solicitar recuperação", async () => {
  post.mockResolvedValue(undefined);

  await requestPasswordReset(" teste@example.com ");

  expect(post).toHaveBeenCalledOnce();
  expect(post).toHaveBeenCalledWith("/api/auth/forgot-password", {
    body: { email: "teste@example.com" },
  });
});

it("envia token e senha para redefinição", async () => {
  post.mockResolvedValue(undefined);

  await resetPassword("token-teste", "SenhaForte1!");

  expect(post).toHaveBeenCalledOnce();
  expect(post).toHaveBeenCalledWith("/api/auth/reset-password", {
    body: { token: "token-teste", senha: "SenhaForte1!" },
  });
});
