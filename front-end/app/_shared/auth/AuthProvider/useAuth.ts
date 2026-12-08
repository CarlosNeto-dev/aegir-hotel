import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "./AuthProvider";

/*
 * A sessão para qualquer componente. Fora do AuthProvider é erro de
 * montagem, então falha alto em vez de devolver um visitante falso.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth precisa estar dentro do AuthProvider");
  }
  return context;
}
