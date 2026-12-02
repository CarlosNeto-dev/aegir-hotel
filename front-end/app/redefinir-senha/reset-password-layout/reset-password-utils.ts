function isDigit(character: string): boolean {
  return (
    /\p{Nd}/u.test(character) ||
    /^\p{Nd}$/u.test(character.normalize("NFKC"))
  );
}

const PASSWORD_RULES = [
  {
    label: "uma letra maiúscula",
    matches: (character: string) => /\p{Lu}/u.test(character),
  },
  {
    label: "uma letra minúscula",
    matches: (character: string) => /\p{Ll}/u.test(character),
  },
  {
    label: "um número",
    matches: isDigit,
  },
  {
    label: "um símbolo",
    matches: (character: string) =>
      !/[\p{L}\s]/u.test(character) && !isDigit(character),
  },
] as const;

export function readRecoveryToken(hash: string): string | null {
  const fragment = hash.startsWith("#") ? hash.slice(1) : hash;
  return new URLSearchParams(fragment).get("token") || null;
}

export function validateStrongPassword(password: string): string | null {
  const length = Array.from(password).length;
  if (length < 8) return "A senha deve conter pelo menos 8 caracteres.";
  if (length > 128) return "A senha deve conter no máximo 128 caracteres.";

  const characters = Array.from(password);
  const missing = PASSWORD_RULES.filter(
    (rule) => !characters.some((character) => rule.matches(character)),
  ).map((rule) => rule.label);

  if (missing.length === 0) return null;

  const requirements =
    missing.length > 1
      ? `${missing.slice(0, -1).join(", ")} e ${missing.at(-1)}`
      : missing[0];

  return `A senha deve conter ao menos ${requirements}.`;
}
