import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { profileSchema, type Profile } from "@/lib/cobra";
export function ProfileForm({ profile }: { profile: Profile }) {
  const [message, setMessage] = useState("");
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async (values: { name: string; phone: string }) => {
      const valid = profileSchema.parse(values);
      const result = await supabase
        .from("profiles")
        .update(valid)
        .eq("id", profile.id)
        .select("id")
        .single();
      if (result.error) throw new Error("Não foi possível salvar seu perfil.");
    },
    onSuccess: async () => {
      setMessage("Perfil salvo.");
      await qc.invalidateQueries({ queryKey: ["collections", profile.id] });
    },
    onError: () => setMessage("Não foi possível salvar seu perfil. Tente novamente."),
  });
  return (
    <details className="card account-details">
      <summary>Meu perfil</summary>
      <form
        className="profile-form"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save.mutate({ name: String(f.get("name") || ""), phone: String(f.get("phone") || "") });
        }}
      >
        <div className="f">
          <label htmlFor="profile-name">Nome</label>
          <input
            id="profile-name"
            name="name"
            defaultValue={profile.name}
            maxLength={120}
            autoComplete="name"
          />
        </div>
        <div className="f">
          <label htmlFor="profile-email">E-mail da conta</label>
          <input id="profile-email" value={profile.email} readOnly type="email" />
        </div>
        <div className="f">
          <label htmlFor="profile-phone">Telefone</label>
          <input
            id="profile-phone"
            name="phone"
            defaultValue={profile.phone}
            maxLength={40}
            type="tel"
            autoComplete="tel"
          />
        </div>
        <button className="btn" disabled={save.isPending}>
          Salvar perfil
        </button>
        <span
          role={save.isError ? "alert" : "status"}
          className={save.isError ? "error" : "status"}
        >
          {message}
        </span>
      </form>
    </details>
  );
}
