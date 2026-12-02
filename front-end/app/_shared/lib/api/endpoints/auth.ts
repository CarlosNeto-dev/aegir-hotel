import { client } from "../core/client";

export function requestPasswordReset(email: string) {
  return client.POST("/api/auth/forgot-password", {
    body: { email: email.trim() },
  });
}

export function resetPassword(token: string, senha: string) {
  return client.POST("/api/auth/reset-password", {
    body: { token, senha },
  });
}