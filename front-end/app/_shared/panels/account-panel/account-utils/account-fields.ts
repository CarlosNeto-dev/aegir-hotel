import type { HTMLAttributes, HTMLInputTypeAttribute } from "react";
import type { FormField } from "@/app/_shared/lib/api/endpoints/auth";
import { PASSWORD_RULE } from "./account-rules";

export type AccountFieldConfig = {
  name: string;
  label: string;
  type: HTMLInputTypeAttribute;
  autoComplete: string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  help?: string;
  error?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
};

export const SIGN_IN_FIELDS = [
  {
    name: "email",
    label: "E-mail",
    type: "email",
    autoComplete: "email",
    placeholder: "voce@email.com",
  },
  {
    name: "password",
    label: "Senha",
    type: "password",
    autoComplete: "current-password",
  },
] as const satisfies readonly AccountFieldConfig[];

/*
 * Só o que a API recebe (nome, email, senha). Cada name é um FormField,
 * para o erro da API e o da checagem local caírem no mesmo campo.
 */
export const SIGN_UP_FIELDS = [
  {
    name: "name",
    label: "Nome completo",
    type: "text",
    autoComplete: "name",
  },
  {
    name: "email",
    label: "E-mail",
    type: "email",
    autoComplete: "email",
    placeholder: "voce@email.com",
  },
  {
    name: "password",
    label: "Senha",
    type: "password",
    autoComplete: "new-password",
    help: PASSWORD_RULE,
  },
] as const satisfies readonly (AccountFieldConfig & { name: FormField })[];

export const FORGOT_PASSWORD_FIELDS = [
  {
    name: "email",
    label: "E-mail da conta",
    type: "email",
    autoComplete: "email",
    placeholder: "voce@email.com",
    required: true,
  },
] as const satisfies readonly AccountFieldConfig[];
