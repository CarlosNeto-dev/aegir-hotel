import {
  PASSWORD_RULE,
  passwordChecks,
} from "@/app/_shared/panels/account-panel/account-utils/account-rules";
import styles from "./PasswordRules.module.scss";

/*
 * id é o da frase inteira da regra (PASSWORD_RULE): o campo da nova senha a
 * lê como descrição (aria-describedby), de uma vez, em vez de ouvir a lista
 * mudar a cada tecla.
 */
type PasswordRulesProps = { id: string; value: string };

/*
 * A regra da nova senha, marcada ao vivo enquanto se digita. Os itens saem
 * de passwordChecks (account-rules.ts), as mesmas partes que o checkPassword
 * do cadastro e do /redefinir-senha usam: nenhuma regra copiada aqui. Feito
 * é um disco cheio; falta, um anel (forma, não só cor), e o leitor de tela
 * ouve "feito" ou "falta" em cada item.
 */
export default function PasswordRules({ id, value }: PasswordRulesProps) {
  return (
    <>
      <p id={id} className={styles.rule}>
        {PASSWORD_RULE}
      </p>
      <ul className={styles.list} aria-label="A nova senha precisa ter">
        {passwordChecks(value).map((check) => (
          <li key={check.id} className={styles.item} data-ok={check.ok || undefined}>
            {check.label}
            <span className={styles.state}>{check.ok ? ": feito" : ": falta"}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
