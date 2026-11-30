import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Configuração do Supabase não encontrada.");
}

const CHAVE_LEMBRAR = "sgec-lembrar-de-mim";

export function configurarLembrarDeMim(lembrar: boolean) {
  localStorage.setItem(CHAVE_LEMBRAR, String(lembrar));
}

const armazenamento = {
  getItem(chave: string): string | null {
    const lembrar = localStorage.getItem(CHAVE_LEMBRAR) === "true";

    return lembrar
      ? localStorage.getItem(chave)
      : sessionStorage.getItem(chave);
  },

  setItem(chave: string, valor: string): void {
    const lembrar = localStorage.getItem(CHAVE_LEMBRAR) === "true";

    if (lembrar) {
      localStorage.setItem(chave, valor);
      sessionStorage.removeItem(chave);
    } else {
      sessionStorage.setItem(chave, valor);
      localStorage.removeItem(chave);
    }
  },

  removeItem(chave: string): void {
    localStorage.removeItem(chave);
    sessionStorage.removeItem(chave);
  },
};

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: armazenamento,
  },
});
