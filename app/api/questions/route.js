import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import questions from "../../../data/questions.json";

// As questões só são entregues a usuários aprovados (ou ao administrador).
// Usuário pendente/revogado recebe 403, mesmo chamando a API direto.
export async function GET(request) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);
  if (userError || !user) {
    return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("status, is_admin")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return NextResponse.json({ error: "Perfil não encontrado." }, { status: 403 });
  }
  if (!profile.is_admin && profile.status !== "approved") {
    return NextResponse.json(
      { error: "Acesso ainda não liberado." },
      { status: 403 }
    );
  }

  return NextResponse.json({ questions });
}
