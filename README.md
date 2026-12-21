# Simulado de Pintura Industrial 🎨

Site de simulados criado por **Pedro Henrique**, com venda de acesso por
**R$ 20 via Pix manual**:

1. A pessoa cria conta com e-mail e senha.
2. A conta nasce **pendente** e vê a tela de pagamento (Pix + WhatsApp).
3. Ela paga, manda o comprovante no WhatsApp.
4. Você (administrador) entra no painel e clica em **Liberar acesso**.
5. Só então ela acessa os 5 simulados (20 + 20 + 20 + 20 + 30 = 110 questões).

Tecnologias: Next.js (site) + Supabase (login e banco de dados) + Vercel
(hospedagem). Tudo nos planos gratuitos.

---

## Passo 1 — Criar o projeto no Supabase (grátis)

1. Acesse <https://supabase.com> e crie uma conta.
2. Clique em **New project**, dê um nome (ex.: `simulado-pintura`),
   crie uma senha forte para o banco (guarde ela) e escolha a região
   **South America (São Paulo)** se aparecer.
3. Espere o projeto terminar de criar (1–2 minutos).

## Passo 2 — Rodar o SQL

1. No menu do Supabase, abra **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/schema.sql` deste projeto, copie **tudo**
   e cole no editor.
3. Clique em **Run**. Deve aparecer “Success”.
   - Isso cria a tabela de perfis, as regras de segurança (RLS) e o
     gatilho que cria o perfil pendente a cada cadastro.

## Passo 3 — Pegar as chaves do Supabase

1. No Supabase, vá em **Project Settings → API**.
2. Copie:
   - **Project URL** → será `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** (em “Project API keys”) → será
     `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. ⚠️ **Nunca** use nem compartilhe a chave `service_role`. Ela não é
   necessária neste projeto.

## Passo 4 — (Opcional) Testar no seu computador

Pré-requisito: Node.js instalado (<https://nodejs.org>).

```bash
cd simulado-pintura-industrial-site
cp .env.example .env.local   # depois edite .env.local com suas chaves
npm install
npm run dev
```

Abra <http://localhost:3000>.

> Dica: em **Authentication → Providers → Email** no Supabase, você pode
> desligar **“Confirm email”** para o cadastro funcionar sem a pessoa
> precisar confirmar o e-mail. Para vender, isso facilita bastante.

## Passo 5 — Publicar na Vercel (grátis)

1. Crie uma conta em <https://vercel.com> (pode entrar com GitHub).
2. Suba esta pasta para um repositório no GitHub **ou** use a Vercel CLI:

   ```bash
   npm i -g vercel
   vercel
   ```

   Siga as perguntas (aceite os padrões). Ao final ela mostra a URL.
3. Na Vercel, abra o projeto → **Settings → Environment Variables** e
   cadastre as duas variáveis do Passo 3:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Faça um novo deploy (**Deployments → ⋯ → Redeploy**) para as
   variáveis entrarem em vigor.
5. Pronto: o link `https://seu-projeto.vercel.app` é o que você divulga.

## Passo 6 — Virar o administrador

1. Abra o site publicado e **crie sua conta** com o seu e-mail
   (o que você vai usar para administrar).
2. Volte ao **SQL Editor** do Supabase e rode, trocando pelo seu e-mail:

   ```sql
   update public.profiles
   set is_admin = true, status = 'approved'
   where email = 'seu-email@exemplo.com';
   ```

3. Atualize o site: vai aparecer o botão **Painel do administrador**.

## Como vender no dia a dia

1. Divulgue o link do site.
2. A pessoa cria a conta e cai na tela de pagamento:
   **R$ 20, chave Pix 22997034306**, com botão de copiar a chave e botão
   para te mandar o comprovante no WhatsApp (a mensagem já vai com o
   e-mail de cadastro dela).
3. Confira o Pix na sua conta e o comprovante.
4. Entre no site → **Painel do administrador** → encontre o e-mail dela
   → **Liberar acesso**.
5. Avise a pessoa para atualizar a página. Pronto, ela já entra nos
   simulados.
6. Se precisar, no mesmo painel você pode **Revogar** ou **Excluir**
   o acesso de alguém.

## Segurança — o que já está protegido

- Usuário pendente/revogado **não** recebe as questões: elas são
  entregues por uma rota do servidor (`/api/questions`) que confere o
  login e o status antes de responder.
- As regras RLS do banco impedem um usuário comum de se aprovar
  sozinho ou de ver a lista de cadastros. Só o administrador altera
  status e exclui perfis.
- Senhas ficam com o Supabase Auth (criptografadas); o site nunca vê a
  senha em texto puro depois do login.

## Limitações honestas

- O Pix é **manual**: a liberação depende de você conferir o
  comprovante e clicar em “Liberar acesso”. Não há confirmação
  automática de pagamento.
- Quem foi aprovado pode, em tese, compartilhar a própria senha com
  outra pessoa. Se desconfiar, revogue o acesso no painel.
- “Excluir” no painel apaga o perfil/acesso; a conta de login continua
  existindo no Supabase Auth, mas sem perfil ela não acessa nada. Para
  apagar de vez, exclua também em **Authentication → Users** no Supabase.
- Planos gratuitos têm limites (uso e pausa por inatividade no
  Supabase). Se as vendas crescerem, considere os planos pagos.

## Estrutura do projeto

```
app/page.js              telas: login, pagamento, simulados, painel admin
app/api/questions/route.js  entrega as questões só para aprovados
app/layout.js / globals.css
lib/supabaseClient.js    conexão com o Supabase
data/questions.json      as 110 questões e o gabarito
supabase/schema.sql      tabelas, RLS e gatilho de cadastro
.env.example             modelo das variáveis de ambiente
```
