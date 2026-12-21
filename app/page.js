"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const PIX_KEY = "22997034306";
const PRICE = "R$ 20";
const LETTERS = ["A", "B", "C", "D"];
const SIMULADOS = [
  { name: "Simulado 1", start: 0, end: 20 },
  { name: "Simulado 2", start: 20, end: 40 },
  { name: "Simulado 3", start: 40, end: 60 },
  { name: "Simulado 4", start: 60, end: 80 },
  { name: "Simulado 5 — Simuladão", start: 80, end: 110 },
];

export default function Home() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [questions, setQuestions] = useState(null);
  const [view, setView] = useState("home"); // home | quiz | result | admin
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizName, setQuizName] = useState("");
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminError, setAdminError] = useState("");

  const loadProfile = useCallback(async (currentUser) => {
    if (!currentUser) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("id, email, status, is_admin, created_at")
      .eq("id", currentUser.id)
      .single();
    setProfile(data || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user || null;
      setUser(sessionUser);
      loadProfile(sessionUser);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const sessionUser = session?.user || null;
        setUser(sessionUser);
        setQuestions(null);
        setView("home");
        loadProfile(sessionUser);
      }
    );
    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  const approved = profile && (profile.is_admin || profile.status === "approved");

  useEffect(() => {
    if (!approved || questions) return;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const res = await fetch("/api/questions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const body = await res.json();
        setQuestions(body.questions);
      }
    })();
  }, [approved, questions]);

  async function handleAuth(e) {
    e.preventDefault();
    setAuthError("");
    setAuthNotice("");
    if (authMode === "register") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return setAuthError(error.message);
      if (!data.session) {
        setAuthNotice(
          "Conta criada! Confirme seu e-mail (se o Supabase pedir) e depois faça login."
        );
        setAuthMode("login");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setAuthError("E-mail ou senha incorretos.");
    }
  }

  async function copyPix() {
    try {
      await navigator.clipboard.writeText(PIX_KEY);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function startQuiz(sim) {
    if (!questions) return;
    setQuizQuestions(questions.slice(sim.start, sim.end));
    setQuizName(sim.name);
    setCurrent(0);
    setSelected(null);
    setConfirmed(false);
    setAnswers([]);
    setView("quiz");
  }

  function confirmAnswer() {
    if (selected === null || confirmed) return;
    const q = quizQuestions[current];
    setAnswers((prev) => [
      ...prev,
      { question: q, chosen: LETTERS[selected], correct: LETTERS[selected] === q.answer },
    ]);
    setConfirmed(true);
  }

  function nextQuestion() {
    if (current + 1 >= quizQuestions.length) {
      setView("result");
    } else {
      setCurrent(current + 1);
      setSelected(null);
      setConfirmed(false);
    }
  }

  function redoWrong() {
    const wrong = answers.filter((a) => !a.correct).map((a) => a.question);
    if (!wrong.length) return;
    setQuizQuestions(wrong);
    setQuizName("Revisão das erradas");
    setCurrent(0);
    setSelected(null);
    setConfirmed(false);
    setAnswers([]);
    setView("quiz");
  }

  const score = answers.filter((a) => a.correct).length;
  const percent = quizQuestions.length
    ? Math.round((score / quizQuestions.length) * 100)
    : 0;

  const loadAdminUsers = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, status, is_admin, created_at")
      .order("created_at", { ascending: false });
    if (error) setAdminError(error.message);
    else setAdminUsers(data || []);
  }, []);

  useEffect(() => {
    if (view === "admin" && profile?.is_admin) loadAdminUsers();
  }, [view, profile, loadAdminUsers]);

  async function adminAction(target, action) {
    setAdminError("");
    let error = null;
    if (action === "approve") {
      ({ error } = await supabase
        .from("profiles")
        .update({ status: "approved" })
        .eq("id", target.id));
    } else if (action === "revoke") {
      ({ error } = await supabase
        .from("profiles")
        .update({ status: "revoked" })
        .eq("id", target.id));
    } else if (action === "delete") {
      if (!window.confirm(`Excluir o acesso de ${target.email}?`)) return;
      ({ error } = await supabase.from("profiles").delete().eq("id", target.id));
    }
    if (error) setAdminError(error.message);
    else loadAdminUsers();
  }

  const whatsappLink = useMemo(() => {
    const text = encodeURIComponent(
      `Olá, Pedro! Fiz o Pix de ${PRICE} do Simulado de Pintura Industrial. Meu e-mail de cadastro é: ${profile?.email || email}. Segue o comprovante para liberar meu acesso.`
    );
    return `https://wa.me/55${PIX_KEY}?text=${text}`;
  }, [profile, email]);

  if (loading) {
    return (
      <main className="wrap">
        <p className="muted">Carregando…</p>
      </main>
    );
  }

  return (
    <main className="wrap">
      <header className="hero">
        <h1>Simulado de Pintura Industrial 🎨</h1>
        <p>110 questões com correção imediata, divididas em 5 simulados.</p>
        <p className="credit">Criado por: Pedro Henrique</p>
        {user && (
          <div className="topbar">
            <span>{profile?.email || user.email}</span>
            {profile?.is_admin && (
              <button className="btn ghost" onClick={() => setView(view === "admin" ? "home" : "admin")}>
                {view === "admin" ? "Voltar aos simulados" : "Painel do administrador"}
              </button>
            )}
            <button className="btn ghost" onClick={() => supabase.auth.signOut()}>
              Sair
            </button>
          </div>
        )}
      </header>

      {!user && (
        <section className="card">
          <div className="tabs">
            <button className={authMode === "login" ? "tab active" : "tab"} onClick={() => setAuthMode("login")}>
              Entrar
            </button>
            <button className={authMode === "register" ? "tab active" : "tab"} onClick={() => setAuthMode("register")}>
              Criar conta
            </button>
          </div>
          <form onSubmit={handleAuth} className="form">
            <label>
              E-mail
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
            </label>
            <label>
              Senha
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" />
            </label>
            {authError && <p className="error">{authError}</p>}
            {authNotice && <p className="ok">{authNotice}</p>}
            <button className="btn primary" type="submit">
              {authMode === "login" ? "Entrar" : "Criar minha conta"}
            </button>
          </form>
          <p className="muted">
            Acesso completo por {PRICE} no Pix. Crie a conta, faça o Pix e
            envie o comprovante para liberar seu acesso.
          </p>
        </section>
      )}

      {user && profile && !approved && view !== "admin" && (
        <section className="card">
          <h2>{profile.status === "revoked" ? "Acesso revogado" : "Falta liberar seu acesso 🔓"}</h2>
          <p>
            Sua conta foi criada e está <strong>aguardando liberação</strong>.
            Para acessar os simulados, faça o pagamento abaixo:
          </p>
          <div className="pixbox">
            <p className="price">{PRICE} via Pix</p>
            <p>
              Chave Pix (celular): <strong>{PIX_KEY}</strong>
            </p>
            <button className="btn primary" onClick={copyPix}>
              {copied ? "Chave copiada ✓" : "Copiar chave Pix"}
            </button>
            <a className="btn whatsapp" href={whatsappLink} target="_blank" rel="noreferrer">
              Enviar comprovante no WhatsApp
            </a>
          </div>
          <p className="muted">
            Depois de enviar o comprovante, aguarde a liberação e atualize esta
            página. Seu e-mail de cadastro é <strong>{profile.email}</strong> —
            informe ele na mensagem.
          </p>
          <button className="btn ghost" onClick={() => loadProfile(user)}>
            Já paguei — verificar liberação
          </button>
        </section>
      )}

      {user && approved && view === "home" && (
        <section>
          <h2>Escolha um simulado</h2>
          {!questions && <p className="muted">Carregando questões…</p>}
          <div className="grid">
            {SIMULADOS.map((sim) => (
              <button key={sim.name} className="simcard" disabled={!questions} onClick={() => startQuiz(sim)}>
                <strong>{sim.name}</strong>
                <span>{sim.end - sim.start} questões</span>
              </button>
            ))}
          </div>
          <p className="muted">Aprovação a partir de 70% de acertos.</p>
        </section>
      )}

      {user && approved && view === "quiz" && quizQuestions[current] && (
        <section className="card">
          <div className="quizhead">
            <strong>{quizName}</strong>
            <span>
              Questão {current + 1} de {quizQuestions.length} · Acertos: {score}
            </span>
          </div>
          <div className="progress">
            <div style={{ width: `${((current + (confirmed ? 1 : 0)) / quizQuestions.length) * 100}%` }} />
          </div>
          <h3>{quizQuestions[current].question}</h3>
          <div className="options">
            {quizQuestions[current].options.map((option, idx) => {
              const letter = LETTERS[idx];
              let cls = "option";
              if (selected === idx) cls += " selected";
              if (confirmed && letter === quizQuestions[current].answer) cls += " correct";
              if (confirmed && selected === idx && letter !== quizQuestions[current].answer) cls += " wrong";
              return (
                <button key={letter} className={cls} disabled={confirmed} onClick={() => setSelected(idx)}>
                  <strong>{letter})</strong> {option}
                </button>
              );
            })}
          </div>
          {confirmed && (
            <p className={answers[answers.length - 1]?.correct ? "ok" : "error"}>
              {answers[answers.length - 1]?.correct
                ? "✅ Você acertou!"
                : `❌ Você errou. Resposta certa: ${quizQuestions[current].answer}) ${
                    quizQuestions[current].options[LETTERS.indexOf(quizQuestions[current].answer)]
                  }`}
            </p>
          )}
          {!confirmed ? (
            <button className="btn primary" disabled={selected === null} onClick={confirmAnswer}>
              Confirmar resposta
            </button>
          ) : (
            <button className="btn primary" onClick={nextQuestion}>
              {current + 1 >= quizQuestions.length ? "Ver resultado" : "Próxima questão"}
            </button>
          )}
        </section>
      )}

      {user && approved && view === "result" && (
        <section className="card">
          <h2>Resultado — {quizName}</h2>
          <p className="bigscore">
            {score} de {quizQuestions.length} ({percent}%)
          </p>
          <p className={percent >= 70 ? "ok" : "error"}>
            {percent >= 70
              ? "🎉 Aprovado! Você atingiu os 70%."
              : "Ainda não foi dessa vez — a meta é 70%. Revise as erradas e tente de novo!"}
          </p>
          <div className="actions">
            {answers.some((a) => !a.correct) && (
              <button className="btn primary" onClick={redoWrong}>
                Refazer só as erradas ({answers.filter((a) => !a.correct).length})
              </button>
            )}
            <button className="btn ghost" onClick={() => setView("home")}>
              Voltar aos simulados
            </button>
          </div>
          <h3>Gabarito da tentativa</h3>
          <ol className="review">
            {answers.map((a, i) => (
              <li key={i} className={a.correct ? "ok" : "error"}>
                {a.question.question} — sua resposta: {a.chosen} · correta: {a.question.answer}{" "}
                {a.correct ? "✅" : "❌"}
              </li>
            ))}
          </ol>
        </section>
      )}

      {user && profile?.is_admin && view === "admin" && (
        <section className="card">
          <h2>Painel do administrador</h2>
          <p className="muted">
            Confira o comprovante no WhatsApp e clique em “Liberar acesso”.
          </p>
          {adminError && <p className="error">{adminError}</p>}
          <button className="btn ghost" onClick={loadAdminUsers}>
            Atualizar lista
          </button>
          <div className="adminlist">
            {adminUsers.map((u) => (
              <div key={u.id} className="adminrow">
                <div>
                  <strong>{u.email}</strong>
                  {u.is_admin && <span className="badge">admin</span>}
                  <br />
                  <span className={`badge status-${u.status}`}>
                    {u.status === "pending" && "⏳ pendente"}
                    {u.status === "approved" && "✅ aprovado"}
                    {u.status === "revoked" && "🚫 revogado"}
                  </span>{" "}
                  <span className="muted">
                    cadastro em {new Date(u.created_at).toLocaleString("pt-BR")}
                  </span>
                </div>
                {!u.is_admin && (
                  <div className="actions">
                    {u.status !== "approved" && (
                      <button className="btn primary small" onClick={() => adminAction(u, "approve")}>
                        Liberar acesso
                      </button>
                    )}
                    {u.status === "approved" && (
                      <button className="btn ghost small" onClick={() => adminAction(u, "revoke")}>
                        Revogar
                      </button>
                    )}
                    <button className="btn danger small" onClick={() => adminAction(u, "delete")}>
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            ))}
            {!adminUsers.length && <p className="muted">Nenhum cadastro ainda.</p>}
          </div>
        </section>
      )}

      <footer className="footer">
        Simulado de Pintura Industrial 🎨 · Criado por Pedro Henrique
      </footer>
    </main>
  );
}
