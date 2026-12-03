import type { SessionUser } from "@/app/_shared/lib/api/endpoints/auth";

/*
 * A pessoa logada no formato da tela (nomes em inglês, como o resto do
 * código). Vem sempre da API, por toGuest(): não existe mais hóspede de
 * demonstração.
 */
export type Guest = {
  name: string;
  email: string;
  profile: SessionUser["perfil"];
};

/*
 * A fronteira entre a API e a tela: se a API renomear um campo, só esta
 * função muda, e os componentes continuam lendo guest.name.
 */
export function toGuest(user: SessionUser): Guest {
  return { name: user.nome, email: user.email, profile: user.perfil };
}

export function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

export function firstName(name: string) {
  return name.split(" ")[0];
}
