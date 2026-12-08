import type { FieldErrors, FormField } from "@/app/_shared/lib/api/endpoints/auth";

/* Os valores do formulário de cadastro, já lidos pelo name de cada campo. */
export type SignUpValues = Record<FormField, string>;

/*
 * Um item da lista de regras da senha que se marca enquanto a pessoa digita
 * (/dados-da-conta): o texto do item e se a senha já cumpre.
 */
export type PasswordCheck = { id: string; label: string; ok: boolean };

/*
 * As regras da conta num lugar só: o cadastro (painel) e a troca de senha
 * (/redefinir-senha) usam as mesmas. Os limites são os da API (register e
 * reset-password), repetidos aqui só para avisar antes de enviar; quem decide
 * continua sendo a API, e o 422 dela aparece no mesmo campo se as regras um
 * dia mudarem.
 */
const NAME_MIN = 3;
const NAME_MAX = 125;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

/* A regra inteira da senha, mostrada como ajuda debaixo do campo. */
export const PASSWORD_RULE =
  "De 8 a 128 caracteres, com ao menos uma letra maiúscula, uma minúscula, um número e um símbolo (como ! ou #).";

/* Um formato simples (algo@algo.algo): a validação completa é da API. */
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/*
 * Um algarismo em outra forma (², ①, dígito de largura total) também conta:
 * normalizado (NFKC) ele vira 0-9, como o isdigit() do Python aceita.
 */
function hasDigit(value: string): boolean {
  return /\p{Nd}/u.test(value.normalize("NFKC"));
}

/*
 * O que a senha precisa ter, na ordem da frase. "Símbolo" é o que a API
 * chama assim: um caractere que não seja letra, número nem espaço. As
 * classes Unicode aceitam letras com acento (É conta como maiúscula).
 * missing entra na frase de erro; label, na lista que se marca ao digitar.
 */
const PASSWORD_PARTS = [
  {
    id: "upper",
    matches: (value: string) => /\p{Lu}/u.test(value),
    missing: "uma letra maiúscula",
    label: "Uma letra maiúscula",
  },
  {
    id: "lower",
    matches: (value: string) => /\p{Ll}/u.test(value),
    missing: "uma letra minúscula",
    label: "Uma letra minúscula",
  },
  { id: "digit", matches: hasDigit, missing: "um número", label: "Um número" },
  {
    id: "symbol",
    matches: (value: string) => /[^\p{L}\p{N}\s]/u.test(value),
    missing: "um símbolo",
    label: "Um símbolo (como ! ou #)",
  },
] as const;

/*
 * O tamanho em caracteres de verdade. O .length do JavaScript conta um emoji
 * como 2, e a API (Python) conta como 1.
 */
function characters(value: string): number {
  return Array.from(value).length;
}

/* Junta "a, b e c", como se escreve em português. */
function listWords(words: readonly string[]): string {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} e ${words[words.length - 1]}`;
}

/* O nome conta sem os espaços das pontas, como a API conta. */
function nameError(value: string): string | null {
  const size = characters(value.trim());
  if (size === 0) return "Informe o seu nome.";
  if (size < NAME_MIN) return `O nome precisa ter pelo menos ${NAME_MIN} caracteres.`;
  if (size > NAME_MAX) return `O nome pode ter no máximo ${NAME_MAX} caracteres.`;
  return null;
}

/*
 * O exemplo na frase mostra o formato em vez de só dizer "inválido".
 * Exportada porque o "Esqueci a senha" só tem esse campo para checar.
 */
export function checkEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return "Informe o e-mail.";
  if (!EMAIL_FORMAT.test(email)) return "Digite um e-mail válido, como voce@email.com.";
  return null;
}

/*
 * Diz tudo o que falta de uma vez, para a pessoa não errar quatro vezes.
 * Exportada porque a troca de senha só tem esse campo para checar.
 */
export function checkPassword(value: string): string | null {
  const size = characters(value);
  if (size === 0) return "Crie uma senha.";
  if (size > PASSWORD_MAX) return `A senha pode ter no máximo ${PASSWORD_MAX} caracteres.`;

  const missing = PASSWORD_PARTS.filter(({ matches }) => !matches(value)).map(
    ({ missing: part }) => part,
  );
  const short = size < PASSWORD_MIN;

  if (short && missing.length > 0) {
    return `A senha precisa ter pelo menos ${PASSWORD_MIN} caracteres e ${listWords(missing)}.`;
  }
  if (short) return `A senha precisa ter pelo menos ${PASSWORD_MIN} caracteres.`;
  if (missing.length > 0) return `Falta na senha: ${listWords(missing)}.`;
  return null;
}

/*
 * A regra da senha como lista, item por item, para marcar ao vivo. Sai das
 * mesmas partes do checkPassword: todos os itens cumpridos é o mesmo que
 * checkPassword devolver null.
 */
export function passwordChecks(value: string): PasswordCheck[] {
  const size = characters(value);
  const length = {
    id: "length",
    label: `De ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres`,
    ok: size >= PASSWORD_MIN && size <= PASSWORD_MAX,
  };

  return [length, ...PASSWORD_PARTS.map(({ id, label, matches }) => ({ id, label, ok: matches(value) }))];
}

/* Uma checagem por campo, na ordem do formulário. */
const CHECKS: Record<FormField, (value: string) => string | null> = {
  name: nameError,
  email: checkEmail,
  password: checkPassword,
};

/* O erro de um campo só, para a checagem ao sair dele. */
export function signUpFieldError(field: FormField, value: string): string | null {
  return CHECKS[field](value);
}

/* Todos os erros antes de enviar. Um objeto vazio quer dizer "pode enviar". */
export function signUpErrors(values: SignUpValues): FieldErrors {
  const errors: FieldErrors = {};

  for (const field of Object.keys(CHECKS) as FormField[]) {
    const message = CHECKS[field](values[field]);
    if (message) errors[field] = message;
  }

  return errors;
}
