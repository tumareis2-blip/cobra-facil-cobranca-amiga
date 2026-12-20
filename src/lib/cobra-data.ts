import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Charge } from "./cobra";
export function collectionOptions(userId: string) {
  return queryOptions({
    queryKey: ["collections", userId],
    queryFn: async () => {
      const allowed = await supabase.rpc("is_authorized");
      if (allowed.error || !allowed.data)
        throw new Error("Seu acesso não está autorizado. Volte à tela de entrada para verificar.");
      const charges: Charge[] = [];
      let offset = 0;
      for (;;) {
        const page = await supabase
          .from("charges")
          .select("*")
          .eq("user_id", userId)
          .order("due")
          .order("id")
          .range(offset, offset + 499);
        if (page.error) throw new Error("Não foi possível carregar suas cobranças.");
        if (!page.data.length) break;
        charges.push(...page.data);
        offset += page.data.length;
      }
      const profile = await supabase.from("profiles").select("*").eq("id", userId).single();
      if (profile.error) throw new Error("Não foi possível carregar seu perfil.");
      return { charges, profile: profile.data };
    },
    retry: false,
  });
}
