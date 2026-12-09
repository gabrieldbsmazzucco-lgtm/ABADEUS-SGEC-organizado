// ============================================================================
// GUIA DE ORGANIZAÇÃO DO ARQUIVO App.tsx
// Consulte os títulos abaixo para localizar cada área. As linhas são deste arquivo.
//
// Linhas 29–171: TIPOS, CONFIGURAÇÕES E ACESSO À API.
// Linhas 176–430: COMPONENTES VISUAIS COMPARTILHADOS — ÍCONES, LOGO E BOTÕES.
// Linhas 435–910: AUTENTICAÇÃO — REDEFINIÇÃO DE SENHA E LOGIN.
// Linhas 915–1421: PERMISSÕES, NAVEGAÇÃO E ESTRUTURA PRINCIPAL DO LAYOUT.
// Linhas 1426–1514: CABEÇALHOS, STATUS E FUNÇÕES AUXILIARES.
// Linhas 1519–2066: DASHBOARDS — VISÃO GERAL E PAINEL DO USUÁRIO.
// Linhas 2071–2297: CATÁLOGO DE ESPAÇOS E DETALHES DO ESPAÇO.
// Linhas 2302–2761: AGENDA — DATAS, SEMANA E GRADE DE HORÁRIOS.
// Linhas 2766–3274: NOVA RESERVA — FORMULÁRIO E SELEÇÃO DE RECURSOS.
// Linhas 3278–3474: MODAIS PERSONALIZADOS PARA AÇÕES DO SGEC.
// Linhas 3479–3723: MEUS AGENDAMENTOS E COMPONENTES DE RESERVA.
// Linhas 3728–4276: GERENCIAMENTO DE ESPAÇOS E EQUIPAMENTOS.
// Linhas 4281–4652: APROVAÇÕES E DECISÕES SOBRE RESERVAS.
// Linhas 4657–5031: RELATÓRIOS E VISUALIZAÇÃO DE INDICADORES.
// Linhas 5036–5054: FUNÇÕES DE API PARA PERFIS E DADOS DO USUÁRIO.
// Linhas 5059–5170: MEU PERFIL — CONSULTA E ATUALIZAÇÃO.
// Linhas 5175–5606: GERENCIAMENTO DE USUÁRIOS.
// Linhas 5611–6121: CONTROLE DE RECEPÇÃO — CHECK-IN, CHECK-OUT E OCUPAÇÃO.
// Linhas 6126–6385: COMPONENTE PRINCIPAL APP — SESSÃO, NAVEGAÇÃO E RENDERIZAÇÃO.
// ============================================================================

// ============================================================================
// TIPOS, CONFIGURAÇÕES E ACESSO À API
// ============================================================================

import { useState, useEffect } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, configurarLembrarDeMim } from "./lib/supabase";

type Perfil = "ADMIN" | "GESTOR" | "SOLICITANTE" | "RECEPCAO";

type UsuarioSGEC = {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  empresa_id: number | null;
  ativo: boolean;
};

const rotulosPerfil: Record<Perfil, string> = {
  ADMIN: "Administrador",
  GESTOR: "Gestor",
  SOLICITANTE: "Solicitante",
  RECEPCAO: "Recepção",
};

async function buscarMeuPerfil(token: string): Promise<UsuarioSGEC> {
  const resposta = await fetch("http://localhost:3000/api/usuarios/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const resultado = await resposta.json();
  if (!resposta.ok || !resultado.sucesso) {
    throw new Error(
      resultado.mensagem || "Não foi possível carregar o perfil.",
    );
  }
  const usuario = resultado.usuario as UsuarioSGEC;
  if (
    !usuario ||
    !Object.prototype.hasOwnProperty.call(rotulosPerfil, usuario.perfil) ||
    !usuario.ativo
  ) {
    throw new Error("Perfil de usuário inválido ou inativo.");
  }
  return usuario;
}

type Screen =
  | "usuarios"
  | "recepcao"
  | "meu-perfil"
  | "dashboard"
  | "espacos"
  | "detalhes"
  | "agenda"
  | "reservar"
  | "reservar-recepcao"
  | "agendamentos"
  | "gerenciar"
  | "aprovacoes"
  | "relatorios";

type IconName =
  | "grid"
  | "building"
  | "calendar"
  | "clipboard"
  | "settings"
  | "check"
  | "chart"
  | "search"
  | "bell"
  | "chevron"
  | "users"
  | "clock"
  | "plus"
  | "arrow"
  | "map"
  | "wifi"
  | "monitor"
  | "coffee"
  | "edit"
  | "trash"
  | "x"
  | "download"
  | "menu"
  | "logout"
  | "filter"
  | "eye"
  | "shield";

const photos = {
  coworking:
    "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85",
  reuniao:
    "https://images.unsplash.com/photo-1571624436279-b272aff752b5?auto=format&fit=crop&w=1200&q=85",
  lab: "https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=1200&q=85",
  studio:
    "https://images.unsplash.com/photo-1503423571797-2d2bb372094a?auto=format&fit=crop&w=1200&q=85",
};

// Espaços persistidos no PostgreSQL (API Fastify).
type EspacoSGEC = {
  id: string | number;
  nome: string;
  tipo: "COWORKING" | "LABORATORIO" | "SALA_REUNIAO";
  capacidade: number;
  descricao: string | null;
  fuso_horario: string;
  buffer_minutos: number;
  ativo: boolean;
};

const tiposEspaco: Record<EspacoSGEC["tipo"], string> = {
  COWORKING: "Coworking",
  LABORATORIO: "Laboratório",
  SALA_REUNIAO: "Sala de reunião",
};

async function requisitarEspacos<T>(
  token: string,
  caminho = "",
  init: RequestInit = {},
): Promise<T> {
  const resposta = await fetch(`http://localhost:3000/api/espacos${caminho}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
      Authorization: `Bearer ${token}`,
    },
  });
  const resultado = await resposta.json();
  if (!resposta.ok || !resultado.sucesso) {
    throw new Error(resultado.mensagem || `Erro HTTP ${resposta.status}`);
  }
  return resultado as T;
}

function imagemEspaco(tipo: EspacoSGEC["tipo"]) {
  return tipo === "COWORKING"
    ? photos.coworking
    : tipo === "LABORATORIO"
      ? photos.lab
      : photos.reuniao;
}

// ============================================================================
// COMPONENTES VISUAIS COMPARTILHADOS — ÍCONES, LOGO E BOTÕES
// ============================================================================

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    building: (
      <>
        <path d="M4 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16" />
        <path d="M2 21h20M8 7h2m3 0h1M8 11h2m3 0h1M8 15h2m3 0h1M19 9h2v12" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2h6v2M9 10h6m-6 4h6" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chart: (
      <>
        <path d="M4 20V10m6 10V4m6 16v-7m5 7H2" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M19 8v6m3-3h-6" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M19 12H5m6 6-6-6 6-6" />,
    map: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2" />
      </>
    ),
    wifi: (
      <>
        <path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
        <circle cx="12" cy="19" r="1" />
      </>
    ),
    monitor: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8m-4-4v4" />
      </>
    ),
    coffee: (
      <>
        <path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" />
        <path d="M17 10h1a3 3 0 0 1 0 6h-1M8 4v2m4-2v2" />
      </>
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m4 4v7m6-7v7" />
      </>
    ),
    x: <path d="m6 6 12 12M18 6 6 18" />,
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M5 21h14" />
      </>
    ),
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 4 5 5-5 5m5-5H9" />
      </>
    ),
    filter: <path d="M4 5h16M7 12h10m-7 7h4" />,
    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const spaces = [
  {
    name: "Hub Colaborativo",
    type: "Coworking",
    capacity: 24,
    location: "Bloco A · 1º andar",
    image: photos.coworking,
    tag: "Disponível",
  },
  {
    name: "Sala Horizonte",
    type: "Sala de reunião",
    capacity: 12,
    location: "Bloco B · 2º andar",
    image: photos.reuniao,
    tag: "Disponível",
  },
  {
    name: "Lab Conecta",
    type: "Laboratório",
    capacity: 18,
    location: "Bloco C · Térreo",
    image: photos.lab,
    tag: "Alta demanda",
  },
  {
    name: "Estúdio Criativo",
    type: "Multidisciplinar",
    capacity: 10,
    location: "Bloco A · 3º andar",
    image: photos.studio,
    tag: "Disponível",
  },
];

const reservations = [
  {
    person: "Marina Oliveira",
    initials: "MO",
    space: "Sala Horizonte",
    date: "18 jun, 2025",
    time: "09:00 – 11:00",
    status: "Pendente",
  },
  {
    person: "Carlos Eduardo",
    initials: "CE",
    space: "Lab Conecta",
    date: "18 jun, 2025",
    time: "14:00 – 16:00",
    status: "Pendente",
  },
  {
    person: "Ana Beatriz",
    initials: "AB",
    space: "Hub Colaborativo",
    date: "19 jun, 2025",
    time: "10:00 – 12:00",
    status: "Aprovada",
  },
  {
    person: "Rafael Mendes",
    initials: "RM",
    space: "Estúdio Criativo",
    date: "20 jun, 2025",
    time: "13:00 – 15:00",
    status: "Pendente",
  },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="logo-wrap">
      <div className="logo-mark">
        <span></span>
        <span></span>
        <span></span>
      </div>
      {!compact && (
        <div>
          <strong>SGEC</strong>
          <small>Gestão de espaços</small>
        </div>
      )}
    </div>
  );
}

function Button({
  children,
  variant = "primary",
  icon,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: IconName;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button type={type} className={`btn btn-${variant}`} onClick={onClick}>
      {icon && <Icon name={icon} size={17} />}
      <span>{children}</span>
    </button>
  );
}

// ============================================================================
// AUTENTICAÇÃO — REDEFINIÇÃO DE SENHA E LOGIN
// ============================================================================

function RedefinirSenha({ onConcluir }: { onConcluir: () => void }) {
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  async function salvarNovaSenha(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");

    if (senha.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: senha,
      });

      if (error) throw error;

      alert("Senha alterada com sucesso!");

      // Encerra a sessão de recuperação.
      const { error: logoutError } = await supabase.auth.signOut();

      if (logoutError) throw logoutError;

      onConcluir();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível redefinir a senha.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-overlay"></div>
        <img src={photos.coworking} alt="Espaço de coworking moderno" />
        <div className="login-brand">
          <Logo />
          <div className="login-copy">
            <span className="eyebrow light">Segurança da conta</span>
            <h1>
              Sua conta,
              <br />
              sempre protegida.
            </h1>
            <p>
              Escolha uma nova senha para continuar utilizando o sistema de
              gestão de espaços.
            </p>
          </div>
        </div>
      </section>

      <section className="login-form-wrap">
        <form className="login-form" onSubmit={salvarNovaSenha}>
          <span className="eyebrow">ABADEUS SGEC</span>
          <h2>Redefinir senha</h2>
          <p>Digite e confirme sua nova senha.</p>

          <label>
            Nova senha
            <div className="input-icon">
              <input
                type={mostrarSenha ? "text" : "password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite a nova senha"
                minLength={6}
                required
              />
              <button
                type="button"
                onClick={() => setMostrarSenha(!mostrarSenha)}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                <Icon name="eye" size={18} />
              </button>
            </div>
          </label>

          <label>
            Confirmar nova senha
            <input
              type={mostrarSenha ? "text" : "password"}
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              placeholder="Repita a nova senha"
              minLength={6}
              required
            />
          </label>

          {erro && (
            <p role="alert" style={{ color: "#dc2626" }}>
              {erro}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Salvando..." : "Salvar nova senha"}
          </button>
        </form>
      </section>
    </main>
  );
}

function Login({ onLogin }: { onLogin: () => void }) {
  const [register, setRegister] = useState(false);
  const [perfilSolicitado, setPerfilSolicitado] = useState<
    "SOLICITANTE" | "GESTOR" | "RECEPCAO"
  >("SOLICITANTE");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrarDeMim, setLembrarDeMim] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro("");
    setMensagem("");

    if (register && !nome.trim()) {
      setErro("Informe seu nome completo.");
      return;
    }

    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);

    try {
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              nome: nome.trim(),
              perfil_solicitado: perfilSolicitado,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          onLogin();
        } else {
          setMensagem(
            "Cadastro solicitado! Verifique seu e-mail para confirmar sua conta.",
          );
        }
      } else {
        configurarLembrarDeMim(lembrarDeMim);

        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        });

        if (error) throw error;

        onLogin();
      }
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar a operação.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function recuperarSenha() {
    setErro("");
    setMensagem("");

    if (!email.trim()) {
      setErro("Digite seu e-mail antes de recuperar a senha.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/`,
        },
      );

      if (error) throw error;

      setMensagem(
        "Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.",
      );
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao solicitar recuperação de senha.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-overlay"></div>

        <img src={photos.coworking} alt="Espaço de coworking moderno" />

        <div className="login-brand">
          <Logo />

          <div className="login-copy">
            <span className="eyebrow light">Espaços que conectam</span>

            <h1>
              Um novo jeito de
              <br />
              compartilhar e criar.
            </h1>

            <p>
              Gerencie ambientes, conecte pessoas e transforme cada reserva em
              uma experiência simples.
            </p>
          </div>
        </div>
      </section>

      <section className="login-form-wrap">
        <div className="login-mobile-logo">
          <Logo />
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <span className="eyebrow">Bem-vindo ao SGEC</span>

          <h2>{register ? "Crie sua conta" : "Acesse sua conta"}</h2>

          <p>
            {register
              ? "Preencha seus dados para começar."
              : "Entre para reservar e gerenciar espaços compartilhados."}
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={!register ? "active" : ""}
              onClick={() => {
                setRegister(false);
                setErro("");
                setMensagem("");
              }}
            >
              Entrar
            </button>

            <button
              type="button"
              className={register ? "active" : ""}
              onClick={() => {
                setRegister(true);
                setErro("");
                setMensagem("");
              }}
            >
              Criar conta
            </button>
          </div>

          {register && (
            <label>
              Nome completo
              <input
                placeholder="Digite seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </label>
          )}

          {register && (
            <label>
              Função desejada
              <select
                value={perfilSolicitado}
                onChange={(e) =>
                  setPerfilSolicitado(
                    e.target.value as "SOLICITANTE" | "GESTOR" | "RECEPCAO",
                  )
                }
              >
                <option value="SOLICITANTE">Solicitante</option>
                <option value="GESTOR">Gestor (precisa de aprovação)</option>
                <option value="RECEPCAO">
                  Recepção (precisa de aprovação)
                </option>
              </select>
              {perfilSolicitado !== "SOLICITANTE" && (
                <small>
                  Você terá acesso de Solicitante até a aprovação de um
                  administrador.
                </small>
              )}
            </label>
          )}

          <label>
            E-mail institucional
            <input
              type="email"
              placeholder="seuemail@instituicao.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Senha
            <div className="input-icon">
              <input
                type={mostrarSenha ? "text" : "password"}
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                minLength={6}
                required
              />

              <button
                type="button"
                onClick={() => setMostrarSenha(!mostrarSenha)}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                title={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "inherit",
                  padding: 0,
                }}
              >
                <Icon name="eye" size={18} />
              </button>
            </div>
          </label>

          {!register && (
            <div className="form-row">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={lembrarDeMim}
                  onChange={(e) => setLembrarDeMim(e.target.checked)}
                />
                Lembrar de mim
              </label>

              <button
                type="button"
                className="text-button"
                onClick={recuperarSenha}
                disabled={loading}
              >
                Esqueci minha senha
              </button>
            </div>
          )}

          {erro && (
            <p role="alert" style={{ color: "#dc2626" }}>
              {erro}
            </p>
          )}

          {mensagem && (
            <p role="status" style={{ color: "#15803d" }}>
              {mensagem}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            <span>
              {loading
                ? "Aguarde..."
                : register
                  ? "Criar minha conta"
                  : "Entrar no sistema"}
            </span>
          </button>

          <div className="secure-note">
            <Icon name="shield" size={16} />
            Seus dados estão protegidos e seguros.
          </div>
        </form>
      </section>
    </main>
  );
}

const navAdmin: { id: Screen; label: string; icon: IconName }[] = [
  { id: "dashboard", label: "Visão geral", icon: "grid" },
  { id: "espacos", label: "Catálogo de espaços", icon: "building" },
  { id: "agenda", label: "Agenda", icon: "calendar" },
  { id: "reservar", label: "Nova reserva", icon: "plus" },
  { id: "agendamentos", label: "Meus agendamentos", icon: "clipboard" },
  { id: "aprovacoes", label: "Aprovações", icon: "check" },
  { id: "gerenciar", label: "Gerenciar espaços", icon: "settings" },
  { id: "relatorios", label: "Relatórios", icon: "chart" },
  { id: "usuarios", label: "Gerenciar usuários", icon: "users" },
  { id: "recepcao", label: "Controle de ocupação", icon: "check" },
];
const navUser: { id: Screen; label: string; icon: IconName }[] = [
  { id: "dashboard", label: "Início", icon: "grid" },
  { id: "espacos", label: "Explorar espaços", icon: "building" },
  { id: "agenda", label: "Agenda", icon: "calendar" },
  { id: "reservar", label: "Nova reserva", icon: "plus" },
  { id: "agendamentos", label: "Meus agendamentos", icon: "clipboard" },
  { id: "meu-perfil", label: "Minha função", icon: "shield" },
];

const navRecepcao: { id: Screen; label: string; icon: IconName }[] = [
  { id: "recepcao", label: "Controle de ocupação", icon: "check" },
  {
    id: "reservar-recepcao",
    label: "Nova reserva para terceiro",
    icon: "plus",
  },
  { id: "dashboard", label: "Início", icon: "grid" },
  { id: "espacos", label: "Catálogo de espaços", icon: "building" },
  { id: "agenda", label: "Agenda", icon: "calendar" },
  { id: "agendamentos", label: "Meus agendamentos", icon: "calendar" },
];

// ============================================================================
// PERMISSÕES, NAVEGAÇÃO E ESTRUTURA PRINCIPAL DO LAYOUT
// ============================================================================

function podeAcessarTela(perfil: Perfil, tela: Screen): boolean {
  if (tela === "usuarios") return perfil === "ADMIN";

  if (tela === "recepcao")
    return ["ADMIN", "GESTOR", "RECEPCAO"].includes(perfil);

  if (tela === "meu-perfil") return perfil === "SOLICITANTE";

  // Somente a RECEPCAO pode criar reservas para terceiros.
  if (tela === "reservar-recepcao") return perfil === "RECEPCAO";

  if (perfil === "ADMIN" || perfil === "GESTOR") return true;

  if (perfil === "RECEPCAO")
    return [
      "dashboard",
      "espacos",
      "detalhes",
      "agenda",
      "agendamentos",
    ].includes(tela);

  return !["gerenciar", "aprovacoes", "relatorios", "usuarios"].includes(tela);
}

type ResultadoPesquisa = {
  id: number;
  tipo: "ESPAÇO" | "RESERVA" | "USUÁRIO";
  titulo: string;
  descricao: string;
  tela: Screen;
};

type NotificacaoInterna = {
  id: number;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criado_em: string;
  reserva_id: number | null;
};

function Shell({
  screen,
  setScreen,
  role,
  usuario,
  onLogout,
  token,
  children,
}: {
  screen: Screen;
  setScreen: (s: Screen) => void;
  role: "admin" | "user";
  usuario: UsuarioSGEC;
  onLogout: () => void;
  token: string;
  children: React.ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  const [busca, setBusca] = useState("");
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [resultados, setResultados] = useState<ResultadoPesquisa[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState("");
  const [sinoAberto, setSinoAberto] = useState(false);
  const [notificacoes, setNotificacoes] = useState<NotificacaoInterna[]>([]);
  const [erroNotificacao, setErroNotificacao] = useState("");
  const [carregandoNotificacoes, setCarregandoNotificacoes] = useState(false);
  const [marcando, setMarcando] = useState(false);

  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (
        (evento.ctrlKey || evento.metaKey) &&
        evento.key.toLowerCase() === "k"
      ) {
        evento.preventDefault();
        setBuscaAberta(true);
        setSinoAberto(false);
        window.setTimeout(
          () => document.getElementById("sgec-busca-global")?.focus(),
          0,
        );
      }
      if (evento.key === "Escape") {
        setBuscaAberta(false);
        setSinoAberto(false);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  useEffect(() => {
    if (!buscaAberta || !busca.trim()) {
      setResultados([]);
      setErroBusca("");
      return;
    }
    const abort = new AbortController();
    const timer = window.setTimeout(async () => {
      setBuscando(true);
      setErroBusca("");
      try {
        const resposta = await fetch(
          `http://localhost:3000/api/pesquisa?q=${encodeURIComponent(busca.trim())}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: abort.signal,
          },
        );
        const dados = await resposta.json();
        if (!resposta.ok || !dados.sucesso)
          throw new Error(dados.mensagem || "Falha na pesquisa.");
        setResultados(dados.resultados || []);
      } catch (erro) {
        if (!abort.signal.aborted)
          setErroBusca(
            erro instanceof Error ? erro.message : "Erro na pesquisa.",
          );
      } finally {
        if (!abort.signal.aborted) setBuscando(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      abort.abort();
    };
  }, [busca, buscaAberta, token]);

  async function carregarNotificacoes() {
    setCarregandoNotificacoes(true);
    try {
      const resposta = await fetch(
        "http://localhost:3000/api/notificacoes-internas",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const dados = await resposta.json();
      if (!resposta.ok || !dados.sucesso)
        throw new Error(dados.mensagem || "Erro ao consultar notificações.");
      setNotificacoes(dados.notificacoes || []);
      setErroNotificacao("");
    } catch (erro) {
      setErroNotificacao(
        erro instanceof Error
          ? erro.message
          : "Erro ao consultar notificações.",
      );
    } finally {
      setCarregandoNotificacoes(false);
    }
  }

  useEffect(() => {
    void carregarNotificacoes();
    const timer = window.setInterval(() => void carregarNotificacoes(), 60000);
    return () => window.clearInterval(timer);
  }, [token]);

  async function marcarLidas(id?: number) {
    setMarcando(true);
    try {
      const resposta = await fetch(
        `http://localhost:3000/api/notificacoes-internas/${id ? `${id}/ler` : "ler-todas"}`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const dados = await resposta.json();
      if (!resposta.ok || !dados.sucesso)
        throw new Error(dados.mensagem || "Não foi possível marcar como lida.");
      await carregarNotificacoes();
    } catch (erro) {
      setErroNotificacao(
        erro instanceof Error ? erro.message : "Falha ao marcar como lida.",
      );
    } finally {
      setMarcando(false);
    }
  }

  const naoLidas = notificacoes.filter((n) => !n.lida).length;
  function irParaResultado(resultado: ResultadoPesquisa) {
    if (podeAcessarTela(usuario.perfil, resultado.tela)) {
      setScreen(resultado.tela);
      setBuscaAberta(false);
      setBusca("");
    }
  }

  const nav =
    usuario.perfil === "RECEPCAO"
      ? navRecepcao
      : role === "admin"
        ? usuario.perfil === "ADMIN"
          ? navAdmin
          : navAdmin.filter(
              (item) => item.id !== "usuarios" && item.id !== "recepcao",
            )
        : navUser;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <div className="side-logo">
          <Logo />
          <button className="mobile-close" onClick={() => setMenu(false)}>
            <Icon name="x" />
          </button>
        </div>
        <nav>
          <small>MENU PRINCIPAL</small>
          {nav.map((item) => (
            <button
              key={item.id}
              className={
                screen === item.id ||
                (screen === "detalhes" && item.id === "espacos") ||
                (screen === "reservar" && item.id === "agenda")
                  ? "active"
                  : ""
              }
              onClick={() => {
                setScreen(item.id);
                setMenu(false);
              }}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div
            className="role-card"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              justifyContent: "center",
              gap: 6,
              padding: "12px 14px",
              minHeight: 64,
              boxSizing: "border-box",
            }}
          >
            <span
              style={{
                display: "block",
                fontSize: 10,
                lineHeight: 1.3,
                letterSpacing: "0.08em",
              }}
            >
              PERFIL DE ACESSO
            </span>
            <strong style={{ display: "block", fontSize: 14, lineHeight: 1.3 }}>
              {rotulosPerfil[usuario.perfil]}
            </strong>
          </div>
          <button className="logout" onClick={onLogout}>
            <Icon name="logout" />
            <span>Sair do sistema</span>
          </button>
        </div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenu(false)}></div>}
      <section className="main-area">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMenu(true)}>
            <Icon name="menu" />
          </button>
          <div className="global-search" style={{ position: "relative" }}>
            <Icon name="search" size={18} />
            <input
              id="sgec-busca-global"
              value={busca}
              onFocus={() => {
                setBuscaAberta(true);
                setSinoAberto(false);
              }}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar espaço, reserva ou usuário..."
              aria-label="Pesquisa global"
            />
            <kbd>Ctrl K</kbd>
            {buscaAberta && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 10px)",
                  left: 0,
                  width: "min(480px, 85vw)",
                  maxHeight: 380,
                  overflowY: "auto",
                  zIndex: 100,
                  background: "white",
                  border: "1px solid #dbe3ef",
                  borderRadius: 12,
                  padding: 12,
                  boxShadow: "0 12px 32px #142d4d25",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <strong>Resultados da pesquisa</strong>
                  <button
                    type="button"
                    onClick={() => setBuscaAberta(false)}
                    aria-label="Fechar pesquisa"
                  >
                    <Icon name="x" size={16} />
                  </button>
                </div>
                {!busca.trim() && (
                  <p>Digite o nome de um espaço, reserva ou usuário.</p>
                )}
                {buscando && <p>Pesquisando...</p>}
                {erroBusca && (
                  <p role="alert" style={{ color: "#dc2626" }}>
                    {erroBusca}
                  </p>
                )}
                {!buscando &&
                  busca.trim() &&
                  !erroBusca &&
                  resultados.length === 0 && (
                    <p>Nenhum resultado encontrado.</p>
                  )}
                {resultados.map((resultado) => (
                  <button
                    key={`${resultado.tipo}-${resultado.id}`}
                    type="button"
                    onClick={() => irParaResultado(resultado)}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: "10px 8px",
                      borderBottom: "1px solid #edf0f5",
                      background: "transparent",
                      cursor: "pointer",
                    }}
                  >
                    <strong>{resultado.titulo}</strong>
                    <small style={{ display: "block", color: "#64748b" }}>
                      {resultado.tipo} · {resultado.descricao}
                    </small>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="top-actions" style={{ position: "relative" }}>
            <button
              className="bell"
              type="button"
              onClick={() => {
                setSinoAberto(!sinoAberto);
                setBuscaAberta(false);
              }}
              aria-label={`Notificações: ${naoLidas} não lidas`}
              aria-expanded={sinoAberto}
            >
              <Icon name="bell" />
              {naoLidas > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    minWidth: 17,
                    height: 17,
                    borderRadius: 20,
                    background: "#dc2626",
                    color: "white",
                    fontSize: 11,
                    textAlign: "center",
                    lineHeight: "17px",
                  }}
                >
                  {naoLidas > 99 ? "99+" : naoLidas}
                </span>
              )}
            </button>
            {sinoAberto && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 16px)",
                  right: 0,
                  width: "min(380px, 88vw)",
                  maxHeight: 460,
                  overflowY: "auto",
                  zIndex: 110,
                  background: "white",
                  border: "1px solid #dbe3ef",
                  borderRadius: 12,
                  padding: 16,
                  boxShadow: "0 12px 32px #142d4d25",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <strong>Notificações ({naoLidas} não lidas)</strong>
                  <button
                    type="button"
                    onClick={() => setSinoAberto(false)}
                    aria-label="Fechar notificações"
                  >
                    <Icon name="x" size={16} />
                  </button>
                </div>
                {erroNotificacao && (
                  <p role="alert" style={{ color: "#dc2626", marginTop: 10 }}>
                    {erroNotificacao}
                  </p>
                )}
                {carregandoNotificacoes && <p>Atualizando...</p>}
                {!carregandoNotificacoes && notificacoes.length === 0 && (
                  <p style={{ marginTop: 12 }}>
                    Nenhuma notificação por enquanto.
                  </p>
                )}
                {notificacoes.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: "12px 0",
                      borderBottom: "1px solid #e5e7eb",
                      opacity: n.lida ? 0.7 : 1,
                    }}
                  >
                    <strong>{n.titulo}</strong>
                    <p style={{ margin: "4px 0" }}>{n.mensagem}</p>
                    <small>
                      {new Date(n.criado_em).toLocaleString("pt-BR", {
                        timeZone: "America/Sao_Paulo",
                      })}
                    </small>
                    {!n.lida && (
                      <button
                        type="button"
                        disabled={marcando}
                        onClick={() => void marcarLidas(n.id)}
                        style={{
                          display: "block",
                          marginTop: 6,
                          color: "#2563eb",
                        }}
                      >
                        Marcar como lida
                      </button>
                    )}
                  </div>
                ))}
                {naoLidas > 0 && (
                  <button
                    type="button"
                    disabled={marcando}
                    onClick={() => void marcarLidas()}
                    className="btn btn-secondary"
                    style={{ marginTop: 12 }}
                  >
                    Marcar todas como lidas
                  </button>
                )}
              </div>
            )}
            <div className="profile">
              <span>
                {usuario.nome
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((parte) => parte[0]?.toUpperCase() ?? "")
                  .join("")}
              </span>
              <div>
                <strong>{usuario.nome}</strong>
                <small>{rotulosPerfil[usuario.perfil]}</small>
              </div>
              <Icon name="chevron" size={16} />
            </div>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </section>
    </div>
  );
}

// ============================================================================
// CABEÇALHOS, STATUS E FUNÇÕES AUXILIARES
// ============================================================================

function PageHeader({
  eyebrow,
  title,
  text,
  actions,
}: {
  eyebrow?: string;
  title: string;
  text: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {actions && <div className="header-actions">{actions}</div>}
    </div>
  );
}

function Status({ children }: { children: string }) {
  const cls = children
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return (
    <span className={`status status-${cls}`}>
      <i></i>
      {children}
    </span>
  );
}

function saudacaoAtual(): string {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia!";
  if (hora < 18) return "Boa tarde!";
  return "Boa noite!";
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] || "usuário";
}

type ReservaResumoDashboard = {
  id: string | number;
  inicio: string;
  fim: string;
  status: string;
  participantes: number;
  espaco_id: string | number;
  espaco: string;
  solicitante: string;
};

type ResumoDashboard = {
  indicadores: {
    espacos_ativos: number;
    reservas_hoje: number;
    aguardando_aprovacao: number;
    espacos_em_uso: number;
    espacos_disponiveis: number;
    taxa_ocupacao: number;
  };
  reservas_pendentes: ReservaResumoDashboard[];
  agenda_hoje: ReservaResumoDashboard[];
  atualizado_em: string;
};

function dataReserva(data: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(data));
}

function horaReserva(data: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(data));
}

// ============================================================================
// DASHBOARDS — VISÃO GERAL E PAINEL DO USUÁRIO
// ============================================================================

function Dashboard({
  role,
  go,
  usuario,
  token,
}: {
  role: "admin" | "user";
  go: (s: Screen) => void;
  usuario: UsuarioSGEC;
  token: string;
}) {
  const [dados, setDados] = useState<ResumoDashboard | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (role === "user") return;
    let ativo = true;
    const controller = new AbortController();
    async function carregar() {
      setCarregando(true);
      setErro("");
      try {
        const resposta = await fetch(
          "http://localhost:3000/api/dashboard/resumo",
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          },
        );
        const resultado = await resposta.json();
        if (!resposta.ok || !resultado.sucesso) {
          throw new Error(
            resultado.mensagem || "Erro ao carregar o Dashboard.",
          );
        }
        if (ativo) setDados(resultado as ResumoDashboard);
      } catch (e) {
        if (ativo) {
          setDados(null);
          setErro(
            e instanceof Error ? e.message : "Erro ao carregar o Dashboard.",
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    void carregar();
    // Revalida os indicadores a cada minuto enquanto a tela estiver aberta.
    const intervalo = window.setInterval(() => {
      void carregar();
    }, 60000);
    return () => {
      ativo = false;
      controller.abort();
      window.clearInterval(intervalo);
    };
  }, [role, token]);

  if (role === "user")
    return <UserDashboard go={go} usuario={usuario} token={token} />;

  const ind = dados?.indicadores;
  const percentual = Math.max(
    0,
    Math.min(100, Number(ind?.taxa_ocupacao ?? 0)),
  );
  const valor = (numero: number | undefined) =>
    dados ? String(numero ?? 0) : "—";

  return (
    <>
      <PageHeader
        eyebrow={new Date()
          .toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })
          .toLocaleUpperCase("pt-BR")}
        title={`Olá, ${primeiroNome(usuario.nome)}! ${saudacaoAtual()}`}
        text="Acompanhe o que está acontecendo nos espaços hoje."
        actions={
          <Button icon="plus" onClick={() => go("gerenciar")}>
            Novo espaço
          </Button>
        }
      />
      {erro && (
        <p role="alert" style={{ color: "#dc2626", marginBottom: 16 }}>
          Não foi possível atualizar os indicadores: {erro}
        </p>
      )}
      {carregando && !dados && (
        <p role="status">Carregando informações reais...</p>
      )}
      <div className="metrics">
        <Metric
          icon="building"
          label="Espaços ativos"
          value={valor(ind?.espacos_ativos)}
          note="Cadastrados e ativos"
          color="blue"
        />
        <Metric
          icon="calendar"
          label="Reservas hoje"
          value={valor(ind?.reservas_hoje)}
          note="Reservas aprovadas para hoje"
          color="cyan"
        />
        <Metric
          icon="clock"
          label="Aguardando aprovação"
          value={valor(ind?.aguardando_aprovacao)}
          note="Solicitações pendentes"
          color="amber"
        />
        <Metric
          icon="chart"
          label="Taxa de ocupação"
          value={dados ? `${percentual.toLocaleString("pt-BR")}%` : "—"}
          note="Espaços com check-in aberto"
          color="violet"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel span-2">
          <div className="panel-head">
            <div>
              <h2>Reservas pendentes</h2>
              <p>Solicitações que precisam da sua análise</p>
            </div>
            <button className="text-button" onClick={() => go("aprovacoes")}>
              Ver todas <Icon name="chevron" size={15} />
            </button>
          </div>
          <div className="reservation-list">
            {dados && dados.reservas_pendentes.length === 0 && (
              <p style={{ padding: 20 }}>Nenhuma reserva pendente.</p>
            )}
            {dados?.reservas_pendentes.slice(0, 3).map((r, i) => (
              <div className="reservation-row" key={String(r.id)}>
                <div className={`avatar avatar-${i}`}>
                  {r.solicitante
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((parte) => parte[0]?.toUpperCase() ?? "")
                    .join("")}
                </div>
                <div className="res-person">
                  <strong>{r.solicitante}</strong>
                  <span>{r.espaco}</span>
                </div>
                <div>
                  <small>DATA</small>
                  <span>{dataReserva(r.inicio)}</span>
                </div>
                <div>
                  <small>HORÁRIO</small>
                  <span>
                    {horaReserva(r.inicio)} – {horaReserva(r.fim)}
                  </span>
                </div>
                <Status>Pendente</Status>
                <button
                  className="icon-button"
                  onClick={() => go("aprovacoes")}
                  aria-label="Abrir aprovações"
                >
                  <Icon name="chevron" size={17} />
                </button>
              </div>
            ))}
          </div>
        </section>
        <section className="panel occupancy">
          <div className="panel-head">
            <div>
              <h2>Ocupação agora</h2>
              <p>
                {dados
                  ? `Atualizado às ${horaReserva(dados.atualizado_em)}`
                  : "Aguardando dados"}
              </p>
            </div>
          </div>
          <div className="donut-wrap">
            <div
              className="donut"
              style={{
                background: `conic-gradient(#3978f6 0% ${percentual}%, #e8edf5 ${percentual}% 100%)`,
              }}
            >
              <div>
                <strong>
                  {dados ? `${percentual.toLocaleString("pt-BR")}%` : "—"}
                </strong>
                <span>ocupado</span>
              </div>
            </div>
          </div>
          <div className="legend">
            <span>
              <i className="dot blue"></i>Em uso{" "}
              <b>{valor(ind?.espacos_em_uso)}</b>
            </span>
            <span>
              <i className="dot light"></i>Disponível{" "}
              <b>{valor(ind?.espacos_disponiveis)}</b>
            </span>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Agenda de hoje</h2>
            <p>Visão geral das reservas confirmadas</p>
          </div>
          <button className="text-button" onClick={() => go("agenda")}>
            Abrir agenda <Icon name="chevron" size={15} />
          </button>
        </div>
        {dados && dados.agenda_hoje.length === 0 && (
          <p style={{ padding: 20 }}>Nenhuma reserva aprovada para hoje.</p>
        )}
        <div className="timeline">
          {dados?.agenda_hoje.map((r) => (
            <div className="timeline-row" key={String(r.id)}>
              <strong>{r.espaco}</strong>
              <div
                className="time-track"
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 12px",
                }}
              >
                <span>
                  {horaReserva(r.inicio)} – {horaReserva(r.fim)} ·{" "}
                  {r.solicitante}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function UserDashboard({
  go,
  usuario,
  token,
}: {
  go: (s: Screen) => void;
  usuario: UsuarioSGEC;
  token: string;
}) {
  const recepcao = usuario.perfil === "RECEPCAO";
  const [reservas, setReservas] = useState<MinhaReserva[]>([]);
  const [ocupacoes, setOcupacoes] = useState<ReservaRecepcao[]>([]);
  const [espacos, setEspacos] = useState<EspacoSGEC[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    const controller = new AbortController();

    async function consultar<T>(caminho: string): Promise<T> {
      const resposta = await fetch(`http://localhost:3000/api${caminho}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      const dados = await resposta.json();
      if (!resposta.ok || !dados.sucesso) {
        throw new Error(dados.mensagem || "Erro ao consultar os dados.");
      }
      return dados as T;
    }

    async function carregar() {
      setCarregando(true);
      setErro("");
      try {
        const listaEspacos = consultar<{ espacos: EspacoSGEC[] }>("/espacos");
        if (recepcao) {
          const [resultadoEspacos, resultadoOcupacoes] = await Promise.all([
            listaEspacos,
            consultar<{ reservas: ReservaRecepcao[] }>("/recepcao/reservas"),
          ]);
          if (ativo) {
            setEspacos(resultadoEspacos.espacos.filter((e) => e.ativo));
            setOcupacoes(resultadoOcupacoes.reservas);
          }
        } else {
          const [resultadoEspacos, resultadoReservas] = await Promise.all([
            listaEspacos,
            consultar<{ reservas: MinhaReserva[] }>("/reservas/minhas"),
          ]);
          if (ativo) {
            setEspacos(resultadoEspacos.espacos.filter((e) => e.ativo));
            setReservas(resultadoReservas.reservas);
          }
        }
      } catch (e) {
        if (ativo && !controller.signal.aborted) {
          setErro(
            e instanceof Error ? e.message : "Falha ao carregar o início.",
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [token, recepcao]);

  const agora = new Date();
  const futuras = reservas
    .filter((r) => r.status === "APROVADA" && new Date(r.fim) >= agora)
    .sort(
      (a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime(),
    );
  const proxima = futuras[0];
  const confirmadas = reservas.filter((r) => r.status === "APROVADA").length;
  const pendentes = reservas.filter((r) => r.status === "PENDENTE").length;

  const aguardando = ocupacoes.filter((r) => !r.entrada_em).length;
  const presentes = ocupacoes.filter((r) => r.entrada_em && !r.saida_em).length;
  const concluidas = ocupacoes.filter((r) => r.saida_em).length;

  return (
    <>
      <div className="welcome-banner">
        <div>
          <span className="eyebrow light">
            {recepcao ? "PAINEL DA RECEPÇÃO" : "BEM-VINDO DE VOLTA"}
          </span>
          <h1>
            Olá, {primeiroNome(usuario.nome)}! {saudacaoAtual()}
          </h1>
          <p>
            {recepcao
              ? "Acompanhe as entradas, saídas e reservas de hoje."
              : "Encontre o ambiente ideal para transformar suas ideias em resultados."}
          </p>
          <Button
            variant="secondary"
            onClick={() => go(recepcao ? "recepcao" : "espacos")}
          >
            {recepcao ? "Controle de ocupação" : "Explorar espaços"}
          </Button>
        </div>
        <div className="banner-shape">
          <Icon name="building" size={90} />
        </div>
      </div>

      {carregando && <p role="status">Carregando informações reais...</p>}
      {erro && (
        <p role="alert" style={{ color: "#dc2626", marginBottom: 16 }}>
          {erro}
        </p>
      )}

      <div className="metrics user-metrics">
        {recepcao ? (
          <>
            <Metric
              icon="clock"
              label="Aguardando entrada"
              value={carregando || erro ? "—" : String(aguardando)}
              note="Reservas de hoje"
              color="amber"
            />
            <Metric
              icon="users"
              label="Em atendimento"
              value={carregando || erro ? "—" : String(presentes)}
              note="Check-in registrado"
              color="blue"
            />
            <Metric
              icon="check"
              label="Saídas registradas"
              value={carregando || erro ? "—" : String(concluidas)}
              note="Check-out registrado"
              color="cyan"
            />
          </>
        ) : (
          <>
            <Metric
              icon="calendar"
              label="Próxima reserva"
              value={
                carregando || erro
                  ? "—"
                  : proxima
                    ? new Intl.DateTimeFormat("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        timeZone: "America/Sao_Paulo",
                      }).format(new Date(proxima.inicio))
                    : "Nenhuma"
              }
              note={
                proxima
                  ? `${proxima.espaco} · ${horaReserva(proxima.inicio)}`
                  : "Sem reservas futuras aprovadas"
              }
              color="blue"
            />
            <Metric
              icon="clipboard"
              label="Meus agendamentos"
              value={carregando || erro ? "—" : String(reservas.length)}
              note={`${confirmadas} ${confirmadas === 1 ? "aprovado" : "aprovados"}`}
              color="cyan"
            />
            <Metric
              icon="clock"
              label="Em análise"
              value={carregando || erro ? "—" : String(pendentes)}
              note="Solicitações pendentes"
              color="amber"
            />
          </>
        )}
      </div>

      <section className="section-block">
        <div className="section-title">
          <div>
            <h2>
              {recepcao ? "Espaços ativos" : "Espaços disponíveis para reserva"}
            </h2>
            <p>Espaços cadastrados no sistema</p>
          </div>
          <button className="text-button" onClick={() => go("espacos")}>
            Ver catálogo <Icon name="chevron" size={15} />
          </button>
        </div>
        {!carregando && !erro && espacos.length === 0 && (
          <p>Nenhum espaço ativo cadastrado.</p>
        )}
        <div className="space-grid">
          {espacos.slice(0, 3).map((espaco) => (
            <article className="space-card" key={String(espaco.id)}>
              <div className="space-image">
                <img src={imagemEspaco(espaco.tipo)} alt={espaco.nome} />
                <Status>Disponível</Status>
              </div>
              <div className="space-body">
                <span className="space-type">{tiposEspaco[espaco.tipo]}</span>
                <h2>{espaco.nome}</h2>
                <p>{espaco.descricao || "Sem descrição cadastrada."}</p>
                <div className="space-meta">
                  <span>
                    <Icon name="users" size={17} /> Até {espaco.capacidade}{" "}
                    pessoas
                  </span>
                  <button onClick={() => go("espacos")}>
                    Ver detalhes <Icon name="chevron" size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function Metric({
  icon,
  label,
  value,
  note,
  color,
}: {
  icon: IconName;
  label: string;
  value: string;
  note: string;
  color: string;
}) {
  return (
    <div className="metric">
      <div className={`metric-icon ${color}`}>
        <Icon name={icon} />
      </div>
      <div className="metric-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
      <Icon name="chevron" size={18} />
    </div>
  );
}

function SpaceCard({
  space,
  go,
}: {
  space: (typeof spaces)[0];
  go: (s: Screen) => void;
}) {
  return (
    <article className="space-card">
      <button className="space-image" onClick={() => go("detalhes")}>
        <img src={space.image} alt={space.name} />
        <Status>{space.tag}</Status>
      </button>
      <div className="space-body">
        <span className="space-type">{space.type}</span>
        <h2>{space.name}</h2>
        <p>
          <Icon name="map" size={15} />
          {space.location}
        </p>
        <div className="space-meta">
          <span>
            <Icon name="users" size={17} />
            Até {space.capacity} pessoas
          </span>
          <button onClick={() => go("detalhes")}>
            Ver detalhes <Icon name="chevron" size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

// ============================================================================
// CATÁLOGO DE ESPAÇOS E DETALHES DO ESPAÇO
// ============================================================================

function Catalog({
  go,
  token,
  onSelecionar,
}: {
  go: (s: Screen) => void;
  token: string;
  onSelecionar: (espaco: EspacoSGEC) => void;
}) {
  const [itens, setItens] = useState<EspacoSGEC[]>([]);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    requisitarEspacos<{ espacos: EspacoSGEC[] }>(token)
      .then((res) => {
        if (ativo) setItens(res.espacos.filter((e) => e.ativo));
      })
      .catch((e) => {
        if (ativo)
          setErro(e instanceof Error ? e.message : "Erro ao listar espaços.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [token]);

  const filtrados = itens.filter(
    (e) =>
      e.nome
        .toLocaleLowerCase("pt-BR")
        .includes(busca.toLocaleLowerCase("pt-BR")) &&
      (!tipo || e.tipo === tipo),
  );

  return (
    <>
      <PageHeader
        title="Catálogo de espaços"
        text="Espaços cadastrados e ativos no SGEC."
        actions={
          <Button icon="calendar" onClick={() => go("agenda")}>
            Ver disponibilidade
          </Button>
        }
      />
      <div className="catalog-tools">
        <div className="search-field">
          <Icon name="search" size={18} />
          <input
            placeholder="Buscar por nome..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos os tipos</option>
          {Object.entries(tiposEspaco).map(([valor, nome]) => (
            <option key={valor} value={valor}>
              {nome}
            </option>
          ))}
        </select>
      </div>
      {erro && (
        <p role="alert" style={{ color: "#dc2626" }}>
          {erro}
        </p>
      )}
      {carregando ? (
        <p>Carregando espaços...</p>
      ) : (
        <>
          <div className="results-line">
            <span>
              <strong>{filtrados.length} espaços</strong> encontrados
            </span>
          </div>
          {filtrados.length === 0 && <p>Nenhum espaço ativo encontrado.</p>}
          <div className="space-grid">
            {filtrados.map((e) => (
              <article
                className="space-card"
                key={String(e.id)}
                onClick={() => onSelecionar(e)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelecionar(e);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Ver detalhes de ${e.nome}`}
                style={{ cursor: "pointer" }}
              >
                <div className="space-image">
                  <img src={imagemEspaco(e.tipo)} alt={e.nome} />
                  <Status>Disponível</Status>
                </div>
                <div className="space-body">
                  <span className="space-type">{tiposEspaco[e.tipo]}</span>
                  <h2>{e.nome}</h2>
                  <p>{e.descricao || "Sem descrição cadastrada."}</p>
                  <div className="space-meta">
                    <span>
                      <Icon name="users" size={17} /> Até {e.capacidade} pessoas
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Details({
  go,
  espaco,
  onReservar,
}: {
  go: (s: Screen) => void;
  espaco: EspacoSGEC | null;
  onReservar: (espaco: EspacoSGEC) => void;
}) {
  if (!espaco) {
    return (
      <section className="panel" style={{ padding: 24 }}>
        <h2>Espaço não selecionado</h2>
        <p>Escolha um espaço no catálogo para visualizar os detalhes.</p>
        <Button onClick={() => go("espacos")}>Voltar ao catálogo</Button>
      </section>
    );
  }
  return (
    <>
      <button className="back" onClick={() => go("espacos")}>
        <Icon name="arrow" size={18} /> Voltar para o catálogo
      </button>
      <div className="detail-hero">
        <img src={imagemEspaco(espaco.tipo)} alt={espaco.nome} />
      </div>
      <div className="detail-layout">
        <section className="detail-main">
          <span className="space-type">{tiposEspaco[espaco.tipo]}</span>
          <h1>{espaco.nome}</h1>
          <div className="quick-info">
            <span>
              <Icon name="users" />
              <b>{espaco.capacidade} pessoas</b>
              <small>Capacidade máxima</small>
            </span>
            <span>
              <Icon name="clock" />
              <b>{espaco.buffer_minutos} minutos</b>
              <small>Intervalo entre reservas</small>
            </span>
            <span>
              <Icon name="building" />
              <b>{espaco.ativo ? "Ativo" : "Inativo"}</b>
              <small>Situação do espaço</small>
            </span>
          </div>
          <div className="detail-section">
            <h2>Sobre o espaço</h2>
            <p>{espaco.descricao?.trim() || "Sem descrição cadastrada."}</p>
          </div>
          <div className="detail-section">
            <h2>Fuso horário</h2>
            <p>{espaco.fuso_horario}</p>
          </div>
        </section>
        <aside className="booking-card">
          <span className="eyebrow">RESERVA DO ESPAÇO</span>
          <h2>Consulte a disponibilidade</h2>
          <p>
            Consulte os horários na Agenda ou faça uma solicitação para este
            espaço. A confirmação depende de aprovação.
          </p>
          <Button
            variant="secondary"
            icon="calendar"
            onClick={() => go("agenda")}
          >
            Ver disponibilidade
          </Button>
          <Button onClick={() => onReservar(espaco)}>Solicitar reserva</Button>
        </aside>
      </div>
    </>
  );
}

// Grade da agenda: intervalos de 15 minutos, das 08:00 às 20:00.
const hours = Array.from({ length: 48 }, (_, indice) => {
  const minutos = 8 * 60 + indice * 15;
  return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
});

type ReservaAgenda = {
  id: string | number;
  espaco_id: string | number;
  espaco: string;
  inicio: string;
  fim: string;
  status: "APROVADA" | "PENDENTE";
  solicitante: string;
  buffer_minutos: number;
};

type RespostaAgenda = {
  sucesso: boolean;
  espacos: EspacoSGEC[];
  reservas: ReservaAgenda[];
  mensagem?: string;
};

// ============================================================================
// AGENDA — DATAS, SEMANA E GRADE DE HORÁRIOS
// ============================================================================

function dataLocalISO(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;
}

function adicionarDias(data: Date, dias: number): Date {
  const resultado = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate(),
    12,
  );
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
}

function inicioSemana(data: Date): Date {
  const dia = data.getDay();
  return adicionarDias(data, -((dia + 6) % 7));
}

function dataHoraSaoPaulo(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date(iso))
    .replace(" ", "T");
}

function Agenda({
  go,
  token,
  perfil,
}: {
  go: (s: Screen) => void;
  token: string;
  perfil: Perfil;
}) {
  const [referencia, setReferencia] = useState(() => new Date());
  const [visualizacao, setVisualizacao] = useState<"semana" | "dia">("semana");
  const [espacoId, setEspacoId] = useState("");
  const [espacosAgenda, setEspacosAgenda] = useState<EspacoSGEC[]>([]);
  const [reservasAgenda, setReservasAgenda] = useState<ReservaAgenda[]>([]);
  const [selecionado, setSelecionado] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const primeiroDia =
    visualizacao === "semana" ? inicioSemana(referencia) : referencia;
  const diasVisiveis =
    visualizacao === "semana"
      ? Array.from({ length: 6 }, (_, i) => adicionarDias(primeiroDia, i))
      : [primeiroDia];
  const inicio = dataLocalISO(diasVisiveis[0]);
  const fim = dataLocalISO(diasVisiveis[diasVisiveis.length - 1]);

  useEffect(() => {
    let ativo = true;
    const abort = new AbortController();
    setCarregando(true);
    setErro("");
    const params = new URLSearchParams({ inicio, fim });
    if (espacoId) params.set("espaco_id", espacoId);
    fetch(`http://localhost:3000/api/agenda?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: abort.signal,
    })
      .then(async (res) => {
        const dados = (await res.json()) as RespostaAgenda;
        if (!res.ok || !dados.sucesso)
          throw new Error(dados.mensagem || "Erro ao carregar agenda.");
        return dados;
      })
      .then((dados) => {
        if (!ativo) return;
        setEspacosAgenda(dados.espacos);
        setReservasAgenda(dados.reservas);
        if (!espacoId && dados.espacos.length > 0)
          setEspacoId(String(dados.espacos[0].id));
      })
      .catch((e: unknown) => {
        if (ativo && !abort.signal.aborted)
          setErro(e instanceof Error ? e.message : "Erro ao carregar agenda.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
      abort.abort();
    };
  }, [token, inicio, fim, espacoId]);

  const mudarPeriodo = (direcao: number) => {
    setReferencia((atual) =>
      adicionarDias(atual, direcao * (visualizacao === "semana" ? 7 : 1)),
    );
    setSelecionado("");
  };
  const nomePeriodo =
    visualizacao === "dia"
      ? referencia.toLocaleDateString("pt-BR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : `${diasVisiveis[0].toLocaleDateString("pt-BR", { day: "numeric" })} – ${diasVisiveis[diasVisiveis.length - 1].toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}`;
  const hoje = dataLocalISO(new Date());
  const colunas = `66px repeat(${diasVisiveis.length}, minmax(0, 1fr))`;

  return (
    <>
      <PageHeader
        title="Agenda e disponibilidade"
        text="Consulte reservas reais e horários disponíveis dos espaços."
        actions={
          <Button
            icon="plus"
            onClick={() =>
              go(perfil === "RECEPCAO" ? "reservar-recepcao" : "reservar")
            }
          >
            Nova reserva
          </Button>
        }
      />
      <div className="agenda-toolbar">
        <div className="date-nav">
          <button
            type="button"
            onClick={() => mudarPeriodo(-1)}
            aria-label="Período anterior"
          >
            <Icon name="chevron" size={16} />
          </button>
          <strong>{nomePeriodo}</strong>
          <button
            type="button"
            className="next"
            onClick={() => mudarPeriodo(1)}
            aria-label="Próximo período"
          >
            <Icon name="chevron" size={16} />
          </button>
          <button
            type="button"
            className="today"
            onClick={() => {
              setReferencia(new Date());
              setSelecionado("");
            }}
          >
            Hoje
          </button>
        </div>
        <div className="agenda-filters">
          <select
            value={espacoId}
            onChange={(e) => {
              setEspacoId(e.target.value);
              setSelecionado("");
            }}
          >
            {espacosAgenda.length === 0 && (
              <option value="">Nenhum espaço ativo</option>
            )}
            {espacosAgenda.map((e) => (
              <option key={String(e.id)} value={String(e.id)}>
                {e.nome}
              </option>
            ))}
          </select>
          <div className="view-toggle">
            <button
              type="button"
              className={visualizacao === "semana" ? "active" : ""}
              onClick={() => {
                setVisualizacao("semana");
                setSelecionado("");
              }}
            >
              Semana
            </button>
            <button
              type="button"
              className={visualizacao === "dia" ? "active" : ""}
              onClick={() => {
                setVisualizacao("dia");
                setSelecionado("");
              }}
            >
              Dia
            </button>
          </div>
        </div>
      </div>
      {erro && (
        <p role="alert" style={{ color: "#dc2626" }}>
          {erro}
        </p>
      )}
      {carregando && <p>Carregando agenda...</p>}
      {!carregando && !erro && espacosAgenda.length === 0 && (
        <p>Nenhum espaço ativo cadastrado.</p>
      )}
      {!erro && espacosAgenda.length > 0 && (
        <div
          aria-label="Agenda com intervalos de 15 minutos"
          style={{
            display: "grid",
            gridTemplateColumns: colunas,
            width: "100%",
            border: "1px solid #dbe4f0",
            borderRadius: 12,
            overflow: "hidden",
            background: "#ffffff",
          }}
        >
          <div
            style={{
              background: "#f8fafc",
              borderRight: "1px solid #dbe4f0",
              borderBottom: "1px solid #dbe4f0",
              minHeight: 55,
            }}
          />
          {diasVisiveis.map((dia) => {
            const iso = dataLocalISO(dia);
            return (
              <div
                style={{
                  minHeight: 55,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  background: iso === hoje ? "#eff6ff" : "#f8fafc",
                  borderRight: "1px solid #e2e8f0",
                  borderBottom: "1px solid #dbe4f0",
                  color: "#0f172a",
                  fontSize: 12,
                }}
                key={iso}
              >
                <span>
                  {dia.toLocaleDateString("pt-BR", { weekday: "short" })}
                </span>
                <strong>{dia.getDate()}</strong>
              </div>
            );
          })}
          {hours.map((hora) => (
            <div key={hora} style={{ display: "contents" }}>
              <div
                style={{
                  boxSizing: "border-box",
                  minWidth: 0,
                  height: 30,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  background: hora.endsWith(":00") ? "#f1f5f9" : "#f8fafc",
                  fontSize: hora.endsWith(":00") ? 11 : 10,
                  fontWeight: hora.endsWith(":00") ? 700 : 400,
                  color: hora.endsWith(":00") ? "#334155" : "#94a3b8",
                  borderRight: "1px solid #dbe4f0",
                  borderBottom: "1px solid #e2e8f0",
                  borderTop: hora.endsWith(":00")
                    ? "1px solid #cbd5e1"
                    : undefined,
                }}
              >
                {hora}
              </div>
              {diasVisiveis.map((dia) => {
                const data = dataLocalISO(dia);
                const chave = `${data}T${hora}`;
                const inicioCelula = chave;
                const minutosFim =
                  Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5)) + 15;
                const fimCelula = `${data}T${String(Math.floor(minutosFim / 60)).padStart(2, "0")}:${String(minutosFim % 60).padStart(2, "0")}`;
                const conflitos = reservasAgenda.filter(
                  (r) =>
                    String(r.espaco_id) === espacoId &&
                    dataHoraSaoPaulo(r.inicio) < fimCelula &&
                    dataHoraSaoPaulo(r.fim) > inicioCelula,
                );
                const aprovada = conflitos.some((r) => r.status === "APROVADA");
                const pendente =
                  !aprovada && conflitos.some((r) => r.status === "PENDENTE");
                const ocupado = aprovada || pendente;
                const reservaAtual =
                  conflitos.find((r) => r.status === "APROVADA") ??
                  conflitos[0];
                const inicioReserva = reservaAtual
                  ? dataHoraSaoPaulo(reservaAtual.inicio)
                  : "";
                const fimReserva = reservaAtual
                  ? dataHoraSaoPaulo(reservaAtual.fim)
                  : "";
                const minutosAnterior =
                  Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5)) - 15;
                const inicioAnterior = `${data}T${String(Math.floor(minutosAnterior / 60)).padStart(2, "0")}:${String(minutosAnterior % 60).padStart(2, "0")}`;
                const primeiroIntervalo =
                  reservaAtual &&
                  (hora === "08:00" || inicioReserva > inicioAnterior) &&
                  inicioReserva < fimCelula;
                return (
                  <button
                    key={chave}
                    type="button"
                    disabled={ocupado || carregando}
                    style={{
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "100%",
                      minWidth: 0,
                      height: 30,
                      minHeight: 30,
                      margin: 0,
                      borderRadius: 0,
                      border: "none",
                      borderRight: "1px solid #e2e8f0",
                      borderBottom: "1px solid #e2e8f0",
                      borderTop: hora.endsWith(":00")
                        ? "1px solid #cbd5e1"
                        : undefined,
                      padding: "2px 4px",
                      background: aprovada
                        ? "#dbeafe"
                        : pendente
                          ? "#fef3c7"
                          : selecionado === chave
                            ? "#e0f2fe"
                            : "#ffffff",
                      color: aprovada
                        ? "#1d4ed8"
                        : pendente
                          ? "#92400e"
                          : "#334155",
                      fontSize: 10,
                      fontWeight: ocupado ? 600 : 400,
                      textAlign: "center",
                      cursor: ocupado || carregando ? "default" : "pointer",
                      overflow: "hidden",
                    }}
                    title={
                      aprovada
                        ? `Reserva aprovada: ${inicioReserva.slice(11, 16)} às ${fimReserva.slice(11, 16)}`
                        : pendente
                          ? `Solicitação pendente: ${inicioReserva.slice(11, 16)} às ${fimReserva.slice(11, 16)}`
                          : "Horário sem reserva aprovada ou pendente"
                    }
                    onClick={() => setSelecionado(chave)}
                  >
                    {aprovada ? (
                      primeiroIntervalo ? (
                        <span>
                          Reservado · {inicioReserva.slice(11, 16)}–
                          {fimReserva.slice(11, 16)}
                        </span>
                      ) : null
                    ) : pendente ? (
                      primeiroIntervalo ? (
                        <span>
                          Pendente · {inicioReserva.slice(11, 16)}–
                          {fimReserva.slice(11, 16)}
                        </span>
                      ) : null
                    ) : selecionado === chave ? (
                      <span>
                        <Icon name="check" size={14} /> Selecionado
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
          <div
            style={{
              height: 24,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#f1f5f9",
              color: "#334155",
              fontSize: 11,
              fontWeight: 700,
              borderRight: "1px solid #dbe4f0",
            }}
          >
            20:00
          </div>
          {diasVisiveis.map((dia) => (
            <div
              key={`fim-${dataLocalISO(dia)}`}
              style={{
                height: 24,
                background: "#f8fafc",
                borderRight: "1px solid #e2e8f0",
              }}
            />
          ))}
        </div>
      )}
      <div className="calendar-legend">
        <span>
          <i className="free"></i>Sem reserva
        </span>
        <span>
          <i className="busy-dot"></i>Reservado / pendente
        </span>
        <span>
          <i className="selected-dot"></i>Selecionado
        </span>
        <Button
          onClick={() =>
            go(perfil === "RECEPCAO" ? "reservar-recepcao" : "reservar")
          }
        >
          Continuar para solicitação
        </Button>
      </div>
      <p style={{ marginTop: 12, fontSize: 12, color: "#64748b" }}>
        A agenda mostra reservas aprovadas e pendentes. A ausência de reservas
        não garante disponibilidade: a validação definitiva ocorrerá no backend
        ao solicitar a reserva. O formulário de solicitação ainda será
        integrado.
      </p>
    </>
  );
}

type RecursoReserva = {
  id: string | number;
  nome: string;
  tipo: string;
  unidade: string;
  descricao: string | null;
};
type RecursoEspacoReserva = {
  espaco_id: string | number;
  recurso_id: string | number;
  quantidade: string | number;
};

type TermoReserva = {
  id: string | number;
  espaco_id: string | number;
  versao: number;
  conteudo: string;
};

// ============================================================================
// NOVA RESERVA — FORMULÁRIO E SELEÇÃO DE RECURSOS
// ============================================================================

function Reserve({
  go,
  token,
  espacoInicialId,
  modoRecepcao = false,
}: {
  go: (s: Screen) => void;
  token: string;
  espacoInicialId?: string;
  modoRecepcao?: boolean;
}) {
  const [espacos, setEspacos] = useState<EspacoSGEC[]>([]);
  const [recursos, setRecursos] = useState<RecursoReserva[]>([]);
  const [recursosEspaco, setRecursosEspaco] = useState<RecursoEspacoReserva[]>(
    [],
  );
  const [termos, setTermos] = useState<TermoReserva[]>([]);
  const [espacoId, setEspacoId] = useState("");
  const [data, setData] = useState(() => dataLocalISO(new Date()));
  const [inicio, setInicio] = useState("09:00");
  const [fim, setFim] = useState("10:00");
  const [participantes, setParticipantes] = useState(1);
  const [finalidade, setFinalidade] = useState("Reunião de equipe");
  const [descricao, setDescricao] = useState("");
  const [selecionados, setSelecionados] = useState<Record<string, number>>({});
  const [aceitou, setAceitou] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [protocolo, setProtocolo] = useState("");
  const [nomeExterno, setNomeExterno] = useState("");
  const [telefoneExterno, setTelefoneExterno] = useState("");
  const [emailExterno, setEmailExterno] = useState("");
  const [instituicaoExterna, setInstituicaoExterna] = useState("");

  useEffect(() => {
    let ativo = true;
    fetch("http://localhost:3000/api/reservas/opcoes", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const dados = await res.json();
        if (!res.ok || !dados.sucesso)
          throw new Error(dados.mensagem || "Erro ao carregar formulário.");
        return dados;
      })
      .then((dados) => {
        if (!ativo) return;
        setEspacos(dados.espacos);
        setRecursos(dados.recursos);
        setRecursosEspaco(dados.recursos_espaco ?? []);
        setTermos(dados.termos);
        setEspacoId(
          String(
            dados.espacos.find(
              (e: EspacoSGEC) => String(e.id) === espacoInicialId,
            )?.id ??
              dados.espacos[0]?.id ??
              "",
          ),
        );
      })
      .catch((e) => {
        if (ativo)
          setErro(
            e instanceof Error ? e.message : "Erro ao carregar formulário.",
          );
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [token]);

  const espaco = espacos.find((e) => String(e.id) === espacoId);
  const termo = termos.find((t) => String(t.espaco_id) === espacoId);
  const recursosDisponiveis = recursosEspaco
    .filter((associacao) => String(associacao.espaco_id) === espacoId)
    .map((associacao) => ({
      ...associacao,
      recurso: recursos.find(
        (r) => String(r.id) === String(associacao.recurso_id),
      ),
    }))
    .filter((item) => item.recurso && Number(item.quantidade) > 0);
  const horarios = Array.from({ length: 49 }, (_, i) => {
    const minutos = 8 * 60 + i * 15;
    return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
  });

  async function enviar() {
    setErro("");
    if (modoRecepcao) {
      if (!nomeExterno.trim()) {
        return setErro("Informe o nome completo da pessoa solicitante.");
      }

      if (!telefoneExterno.trim()) {
        return setErro("Informe o telefone da pessoa solicitante.");
      }

      if (
        emailExterno.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailExterno.trim())
      ) {
        return setErro("Informe um e-mail válido.");
      }
    }
    if (!espaco) return setErro("Selecione um espaço ativo.");
    if (!data || inicio >= fim) return setErro("Confira a data e os horários.");
    if (participantes < 1 || participantes > espaco.capacidade)
      return setErro(`Informe entre 1 e ${espaco.capacidade} participantes.`);
    if (!aceitou)
      return setErro("Confirme a leitura e aceitação das normas de uso.");
    for (const [id, quantidade] of Object.entries(selecionados)) {
      const permitido = recursosDisponiveis.find(
        (r) => String(r.recurso_id) === id,
      );
      if (
        !permitido ||
        !Number.isInteger(quantidade) ||
        quantidade < 1 ||
        quantidade > Number(permitido.quantidade)
      ) {
        return setErro("Revise os recursos e as quantidades selecionadas.");
      }
    }
    setEnviando(true);
    try {
      const resposta = await fetch("http://localhost:3000/api/reservas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          espaco_id: Number(espacoId),
          inicio: `${data}T${inicio}`,
          fim: `${data}T${fim}`,
          participantes,
          observacoes: `${finalidade} — ${descricao.trim()}`,
          aceitou_termo: aceitou,
          termo_uso_id: termo?.id ?? null,
          recursos: Object.entries(selecionados).map(([id, quantidade]) => ({
            id: Number(id),
            quantidade,
          })),
        }),
      });
      const resultado = await resposta.json();
      if (!resposta.ok || !resultado.sucesso)
        throw new Error(
          resultado.mensagem || "Não foi possível enviar a reserva.",
        );
      setProtocolo(String(resultado.reserva.id));
    } catch (e) {
      setErro(
        e instanceof Error ? e.message : "Não foi possível enviar a reserva.",
      );
    } finally {
      setEnviando(false);
    }
  }

  if (protocolo)
    return (
      <div className="success-state">
        <div className="success-icon">
          <Icon name="check" size={40} />
        </div>
        <span className="eyebrow">SOLICITAÇÃO ENVIADA</span>
        <h1>Reserva recebida!</h1>
        <p>
          Sua solicitação para {espaco?.nome} foi registrada com status pendente
          e aguarda análise.
        </p>
        <div className="protocol">
          <span>PROTOCOLO</span>
          <strong>#{protocolo}</strong>
        </div>
        <Button onClick={() => go("agendamentos")}>
          Acompanhar agendamento
        </Button>
        <Button variant="ghost" onClick={() => go("espacos")}>
          Voltar ao catálogo
        </Button>
      </div>
    );

  return (
    <>
      <PageHeader
        title="Solicitar reserva"
        text="Preencha os dados abaixo para enviar sua solicitação."
      />
      {erro && (
        <p role="alert" style={{ color: "#dc2626", marginBottom: 16 }}>
          {erro}
        </p>
      )}
      {carregando ? (
        <p>Carregando espaços e recursos...</p>
      ) : (
        <div className="form-layout">
          <section className="form-card">
            <div className="form-step">
              <span>1</span>
              <div>
                <h2>Dados da reserva</h2>
                <p>Informe quando e como o espaço será utilizado.</p>
              </div>
            </div>
            <div className="form-grid">
              {modoRecepcao && (
                <>
                  <div className="full">
                    <h3>Dados da pessoa solicitante</h3>
                    <p>
                      Informe os dados da pessoa que entrou em contato com a
                      recepção.
                    </p>
                  </div>

                  <label className="full">
                    Nome completo *
                    <input
                      type="text"
                      value={nomeExterno}
                      onChange={(e) => setNomeExterno(e.target.value)}
                      placeholder="Nome completo da pessoa"
                      maxLength={150}
                      required
                    />
                  </label>

                  <label>
                    Telefone *
                    <input
                      type="tel"
                      value={telefoneExterno}
                      onChange={(e) => setTelefoneExterno(e.target.value)}
                      placeholder="(00) 00000-0000"
                      maxLength={30}
                      required
                    />
                  </label>

                  <label>
                    E-mail (opcional)
                    <input
                      type="email"
                      value={emailExterno}
                      onChange={(e) => setEmailExterno(e.target.value)}
                      placeholder="email@exemplo.com"
                      maxLength={150}
                    />
                  </label>

                  <label className="full">
                    Empresa ou instituição (opcional)
                    <input
                      type="text"
                      value={instituicaoExterna}
                      onChange={(e) => setInstituicaoExterna(e.target.value)}
                      placeholder="Nome da empresa ou instituição"
                      maxLength={150}
                    />
                  </label>
                </>
              )}
              <label className="full">
                Espaço selecionado
                <select
                  value={espacoId}
                  onChange={(e) => {
                    setEspacoId(e.target.value);
                    setSelecionados({});
                    setAceitou(false);
                  }}
                >
                  {espacos.length === 0 && (
                    <option value="">Nenhum espaço ativo</option>
                  )}
                  {espacos.map((e) => (
                    <option key={String(e.id)} value={String(e.id)}>
                      {e.nome} — até {e.capacidade} pessoas
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Data da reserva
                <input
                  type="date"
                  min={dataLocalISO(new Date())}
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                />
              </label>
              <label>
                Número de participantes
                <input
                  type="number"
                  min={1}
                  max={espaco?.capacidade ?? 1}
                  value={participantes}
                  onChange={(e) => setParticipantes(Number(e.target.value))}
                />
              </label>
              <label>
                Horário inicial
                <select
                  value={inicio}
                  onChange={(e) => setInicio(e.target.value)}
                >
                  {horarios.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </label>
              <label>
                Horário final
                <select value={fim} onChange={(e) => setFim(e.target.value)}>
                  {horarios.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </label>
              <label className="full">
                Finalidade da reserva
                <select
                  value={finalidade}
                  onChange={(e) => setFinalidade(e.target.value)}
                >
                  {[
                    "Reunião de equipe",
                    "Workshop",
                    "Apresentação",
                    "Aula prática",
                    "Outra atividade",
                  ].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label className="full">
                Descrição da atividade
                <textarea
                  placeholder="Conte brevemente o objetivo da atividade..."
                  rows={4}
                  maxLength={300}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
                <small>{descricao.length} / 300 caracteres</small>
              </label>
            </div>
            <div className="form-step second">
              <span>2</span>
              <div>
                <h2>Recursos adicionais</h2>
                <p>Selecione os itens necessários cadastrados no sistema.</p>
              </div>
            </div>
            {recursosDisponiveis.length === 0 ? (
              <p>Nenhum equipamento disponível para esta sala.</p>
            ) : (
              <div className="resource-checks">
                {recursosDisponiveis.map((item) => {
                  const id = String(item.recurso_id);
                  const limite = Number(item.quantidade);
                  const selecionado = selecionados[id] !== undefined;
                  return (
                    <div
                      key={id}
                      style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "center",
                        flexWrap: "wrap",
                        marginBottom: 12,
                      }}
                    >
                      <label>
                        <input
                          type="checkbox"
                          checked={selecionado}
                          onChange={(e) =>
                            setSelecionados((anterior) => {
                              const proximo = { ...anterior };
                              if (e.target.checked) proximo[id] = 1;
                              else delete proximo[id];
                              return proximo;
                            })
                          }
                        />
                        {item.recurso?.nome} (total na sala: {limite})
                      </label>
                      {selecionado && (
                        <label>
                          Quantidade
                          <input
                            type="number"
                            min={1}
                            max={limite}
                            step={1}
                            value={selecionados[id]}
                            onChange={(e) => {
                              const valor = Number(e.target.value);
                              setSelecionados((anterior) => ({
                                ...anterior,
                                [id]: valor,
                              }));
                            }}
                            style={{ width: 85, marginLeft: 8 }}
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
                <small>
                  A disponibilidade final será verificada ao enviar a reserva.
                </small>
              </div>
            )}
          </section>
          <aside className="summary-card">
            <h2>Resumo da solicitação</h2>
            <div className="summary-image">
              <img
                src={espaco ? imagemEspaco(espaco.tipo) : photos.reuniao}
                alt={espaco?.nome ?? "Espaço"}
              />
            </div>
            <strong>{espaco?.nome ?? "Selecione um espaço"}</strong>
            <span>
              <Icon name="calendar" size={17} />
              {data ? data.split("-").reverse().join("/") : "—"}
            </span>
            <span>
              <Icon name="clock" size={17} />
              {inicio} às {fim}
            </span>
            <span>
              <Icon name="users" size={17} />
              {participantes} participantes
            </span>
            <hr />
            {termo && (
              <div
                style={{
                  maxHeight: 150,
                  overflowY: "auto",
                  whiteSpace: "pre-wrap",
                  fontSize: 12,
                  marginBottom: 12,
                }}
              >
                <strong>Termo de uso — versão {termo.versao}</strong>
                <p>{termo.conteudo}</p>
              </div>
            )}
            <label className="terms">
              <input
                type="checkbox"
                checked={aceitou}
                onChange={(e) => setAceitou(e.target.checked)}
              />
              Li e concordo com{" "}
              {termo
                ? "o termo de uso do espaço"
                : "as normas de uso dos espaços"}
              .
            </label>
            <button
              className="btn btn-primary"
              type="button"
              disabled={enviando || !espaco}
              onClick={() => void enviar()}
            >
              {enviando ? "Enviando..." : "Enviar solicitação"}
            </button>
            <Button variant="ghost" onClick={() => go("agenda")}>
              Cancelar
            </Button>
          </aside>
        </div>
      )}
    </>
  );
}

type MinhaReserva = {
  id: string | number;
  inicio: string;
  fim: string;
  participantes: number;
  observacoes: string | null;
  status: "PENDENTE" | "APROVADA" | "RECUSADA" | "CANCELADA";
  justificativa: string | null;
  espaco: string;
  tipo_espaco: EspacoSGEC["tipo"];
};

// Modal reutilizável para confirmar ações sem janelas nativas do navegador.
// ============================================================================
// MODAIS PERSONALIZADOS PARA AÇÕES DO SGEC
// ============================================================================

function ModalAcaoSGEC({
  titulo,
  descricao,
  pedirMotivo = false,
  motivo,
  onMotivo,
  confirmar,
  fechar,
  processando = false,
  perigoso = false,
}: {
  titulo: string;
  descricao: string;
  pedirMotivo?: boolean;
  motivo: string;
  onMotivo: (valor: string) => void;
  confirmar: () => void;
  fechar: () => void;
  processando?: boolean;
  perigoso?: boolean;
}) {
  const valido =
    !pedirMotivo || (motivo.trim().length >= 3 && motivo.trim().length <= 500);

  const [mostrarErro, setMostrarErro] = useState(false);
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape" && !processando) fechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [fechar, processando]);

  return (
    <div
      role="presentation"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !processando) fechar();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        background: "rgba(9, 25, 49, 0.58)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sgec-modal-titulo"
        style={{
          width: "100%",
          maxWidth: 460,
          background: "#fff",
          color: "#10233f",
          borderRadius: 18,
          padding: 26,
          boxShadow: "0 24px 70px #09193145",
          border: "1px solid #e0e8f2",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "start",
            gap: 12,
          }}
        >
          <h2 id="sgec-modal-titulo" style={{ margin: 0, fontSize: 20 }}>
            {titulo}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            disabled={processando}
            onClick={fechar}
            style={{
              background: "transparent",
              border: 0,
              cursor: "pointer",
              color: "#64748b",
            }}
          >
            <Icon name="x" size={20} />
          </button>
        </div>
        <p
          style={{ color: "#64748b", lineHeight: 1.55, margin: "12px 0 18px" }}
        >
          {descricao}
        </p>
        {pedirMotivo && (
          <label
            style={{
              display: "block",
              fontWeight: 600,
              fontSize: 13,
              marginBottom: 20,
            }}
          >
            Justificativa
            <textarea
              autoFocus
              value={motivo}
              onChange={(evento) => onMotivo(evento.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Informe o motivo (mínimo de 3 caracteres)..."
              style={{
                display: "block",
                width: "100%",
                boxSizing: "border-box",
                marginTop: 8,
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                padding: 12,
                font: "inherit",
                resize: "vertical",
                color: "#10233f",
                background: "white",
              }}
            />
            <small
              style={{
                display: "block",
                marginTop: 6,
                color: "#64748b",
                fontWeight: 400,
              }}
            >
              {motivo.trim().length}/500 caracteres (mínimo 3)
            </small>
            {mostrarErro && !valido && (
              <p
                role="alert"
                style={{
                  color: "#b42318",
                  fontSize: 13,
                  margin: "8px 0 0",
                }}
              >
                Atenção! Informe uma justificativa com pelo menos 3 caracteres.
              </p>
            )}
          </label>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            className="btn btn-secondary"
            disabled={processando}
            onClick={fechar}
          >
            Voltar
          </button>
          <button
            type="button"
            className={`btn ${perigoso ? "btn-danger" : "btn-primary"}`}
            disabled={processando}
            onClick={() => {
              if (!valido) {
                setMostrarErro(true);
                return;
              }

              confirmar();
            }}
            style={
              perigoso
                ? {
                    background: "#b91c1c",
                    color: "#fff",
                    borderColor: "#b91c1c",
                  }
                : undefined
            }
          >
            {processando ? "Processando..." : "Confirmar"}
          </button>
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// MEUS AGENDAMENTOS E COMPONENTES DE RESERVA
// ============================================================================

function MyBookings({
  go,
  token,
  perfil,
}: {
  go: (s: Screen) => void;
  token: string;
  perfil: Perfil;
}) {
  const [reservas, setReservas] = useState<MinhaReserva[]>([]);
  const [filtro, setFiltro] = useState("todos");
  const [carregando, setCarregando] = useState(true);
  const [cancelando, setCancelando] = useState<string | null>(null);
  const [reservaParaCancelar, setReservaParaCancelar] =
    useState<MinhaReserva | null>(null);
  const [motivoCancelamento, setMotivoCancelamento] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const resposta = await fetch(
        "http://localhost:3000/api/reservas/minhas",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const resultado = await resposta.json();
      if (!resposta.ok || !resultado.sucesso)
        throw new Error(resultado.mensagem || "Erro ao carregar reservas.");
      setReservas(resultado.reservas);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar reservas.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregar();
  }, [token]);

  async function cancelar(reserva: MinhaReserva) {
    const id = String(reserva.id);
    const justificativa = motivoCancelamento.trim();
    if (justificativa.length < 3 || justificativa.length > 500) return;
    setCancelando(id);
    setErro("");
    setMensagem("");
    try {
      const resposta = await fetch(
        `http://localhost:3000/api/reservas/${encodeURIComponent(id)}/cancelar`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ justificativa: justificativa.trim() }),
        },
      );
      const resultado = await resposta.json();
      if (!resposta.ok || !resultado.sucesso)
        throw new Error(resultado.mensagem || "Não foi possível cancelar.");
      setMensagem("Reserva cancelada com sucesso.");
      setReservaParaCancelar(null);
      setMotivoCancelamento("");
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao cancelar reserva.");
    } finally {
      setCancelando(null);
    }
  }

  const agora = new Date();
  const proximos = reservas.filter(
    (r) => r.status === "APROVADA" && new Date(r.fim) >= agora,
  );
  const pendentes = reservas.filter((r) => r.status === "PENDENTE");
  const historico = reservas.filter(
    (r) =>
      r.status === "RECUSADA" ||
      r.status === "CANCELADA" ||
      (r.status === "APROVADA" && new Date(r.fim) < agora),
  );
  const filtradas =
    filtro === "proximos"
      ? proximos
      : filtro === "pendentes"
        ? pendentes
        : filtro === "historico"
          ? historico
          : reservas;
  const abas = [
    { id: "todos", nome: "Todos", total: reservas.length },
    { id: "proximos", nome: "Próximos", total: proximos.length },
    { id: "pendentes", nome: "Em análise", total: pendentes.length },
    { id: "historico", nome: "Histórico", total: historico.length },
  ];

  return (
    <>
      <PageHeader
        title="Meus agendamentos"
        text="Acompanhe suas solicitações e reservas confirmadas."
        actions={
          <Button
            icon="plus"
            onClick={() =>
              go(perfil === "RECEPCAO" ? "reservar-recepcao" : "reservar")
            }
          >
            Nova reserva
          </Button>
        }
      />
      <div className="tabs-line">
        {abas.map((aba) => (
          <button
            key={aba.id}
            className={filtro === aba.id ? "active" : ""}
            onClick={() => setFiltro(aba.id)}
          >
            {aba.nome} <b>{aba.total}</b>
          </button>
        ))}
      </div>
      {carregando && <p>Carregando agendamentos...</p>}
      {erro && (
        <p role="alert" style={{ color: "#dc2626" }}>
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" style={{ color: "#15803d" }}>
          {mensagem}
        </p>
      )}
      {!carregando && !erro && filtradas.length === 0 && (
        <p>Nenhuma reserva encontrada nesta categoria.</p>
      )}
      <div className="booking-list">
        {filtradas.map((reserva) => (
          <BookingItem
            key={String(reserva.id)}
            reserva={reserva}
            onCancelar={() => {
              setReservaParaCancelar(reserva);
              setMotivoCancelamento("");
            }}
            cancelando={cancelando === String(reserva.id)}
          />
        ))}
      </div>
      {reservaParaCancelar && (
        <ModalAcaoSGEC
          titulo={`Cancelar reserva #${reservaParaCancelar.id}`}
          descricao="Informe o motivo do cancelamento. Essa ação ficará registrada no histórico da reserva."
          pedirMotivo
          motivo={motivoCancelamento}
          onMotivo={setMotivoCancelamento}
          confirmar={() => void cancelar(reservaParaCancelar)}
          fechar={() => {
            setReservaParaCancelar(null);
            setMotivoCancelamento("");
          }}
          processando={cancelando !== null}
          perigoso
        />
      )}
    </>
  );
}

function BookingItem({
  reserva,
  onCancelar,
  cancelando,
}: {
  reserva: MinhaReserva;
  onCancelar: () => void;
  cancelando: boolean;
}) {
  const [detalhes, setDetalhes] = useState(false);
  const rotulos: Record<MinhaReserva["status"], string> = {
    PENDENTE: "Pendente",
    APROVADA: "Aprovada",
    RECUSADA: "Recusada",
    CANCELADA: "Cancelada",
  };
  const podeCancelar =
    (reserva.status === "PENDENTE" || reserva.status === "APROVADA") &&
    new Date(reserva.inicio).getTime() > Date.now();

  return (
    <article className="booking-item">
      <img src={imagemEspaco(reserva.tipo_espaco)} alt={reserva.espaco} />
      <div className="booking-info">
        <div>
          <span className="space-type">RESERVA #{reserva.id}</span>
          <h2>{reserva.espaco}</h2>
          <p>
            <Icon name="users" size={15} /> {reserva.participantes}{" "}
            participantes
          </p>
        </div>
        <div className="booking-date">
          <span>
            <Icon name="calendar" size={18} />
            <b>{dataReserva(reserva.inicio)}</b>
          </span>
          <span>
            <Icon name="clock" size={18} />
            {horaReserva(reserva.inicio)} às {horaReserva(reserva.fim)}
          </span>
        </div>
        {detalhes && (
          <div style={{ marginTop: 12 }}>
            <p>
              <strong>Observações:</strong> {reserva.observacoes || "Nenhuma"}
            </p>
            {reserva.justificativa && (
              <p>
                <strong>Justificativa:</strong> {reserva.justificativa}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="booking-actions">
        <Status>{rotulos[reserva.status]}</Status>
        <Button variant="secondary" onClick={() => setDetalhes(!detalhes)}>
          {detalhes ? "Ocultar detalhes" : "Ver detalhes"}
        </Button>
        {podeCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            disabled={cancelando}
            style={{
              border: "none",
              background: "transparent",
              color: "#b91c1c",
              cursor: cancelando ? "wait" : "pointer",
              padding: "8px",
            }}
          >
            {cancelando ? "Cancelando..." : "Cancelar reserva"}
          </button>
        )}
      </div>
    </article>
  );
}

// ============================================================================
// GERENCIAMENTO DE ESPAÇOS E EQUIPAMENTOS
// ============================================================================

function Manage({ token }: { token: string }) {
  const vazio = {
    nome: "",
    tipo: "SALA_REUNIAO" as EspacoSGEC["tipo"],
    capacidade: 1,
    descricao: "",
    fuso_horario: "America/Sao_Paulo",
    buffer_minutos: 15,
    ativo: true,
  };
  const [equipamentos, setEquipamentos] = useState<
    Array<{ nome: string; unidade: string; quantidade: number }>
  >([]);
  const [itens, setItens] = useState<EspacoSGEC[]>([]);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("todos");
  const [formulario, setFormulario] = useState(false);
  const [editando, setEditando] = useState<string | number | null>(null);
  const [dados, setDados] = useState(vazio);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [espacoParaAlterar, setEspacoParaAlterar] = useState<EspacoSGEC | null>(
    null,
  );
  const [alterandoAtivo, setAlterandoAtivo] = useState(false);

  async function carregar() {
    const res = await requisitarEspacos<{ espacos: EspacoSGEC[] }>(token);
    setItens(res.espacos);
  }

  useEffect(() => {
    let ativo = true;
    requisitarEspacos<{ espacos: EspacoSGEC[] }>(token)
      .then((res) => {
        if (ativo) setItens(res.espacos);
      })
      .catch((e) => {
        if (ativo)
          setErro(
            e instanceof Error ? e.message : "Falha ao carregar espaços.",
          );
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [token]);

  function abrirNovo() {
    setEditando(null);
    setEquipamentos([]);
    setDados({ ...vazio });
    setErro("");
    setMensagem("");
    setFormulario(true);
  }
  async function abrirEdicao(e: EspacoSGEC) {
    setEditando(e.id);
    setEquipamentos([]);
    try {
      const resposta = await requisitarEspacos<{
        espaco: EspacoSGEC & {
          recursos?: Array<{
            nome: string;
            unidade: string;
            quantidade: number | string;
          }>;
        };
      }>(token, `/${e.id}`);
      setEquipamentos(
        (resposta.espaco.recursos ?? []).map((r) => ({
          nome: r.nome,
          unidade: r.unidade,
          quantidade: Number(r.quantidade),
        })),
      );
    } catch (erroCarregamento) {
      setErro(
        erroCarregamento instanceof Error
          ? erroCarregamento.message
          : "Falha ao carregar equipamentos.",
      );
      return;
    }
    setDados({
      nome: e.nome,
      tipo: e.tipo,
      capacidade: e.capacidade,
      descricao: e.descricao ?? "",
      fuso_horario: e.fuso_horario,
      buffer_minutos: e.buffer_minutos,
      ativo: e.ativo,
    });
    setErro("");
    setMensagem("");
    setFormulario(true);
  }
  async function salvar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setMensagem("");
    setSalvando(true);
    try {
      await requisitarEspacos(token, editando === null ? "" : `/${editando}`, {
        method: editando === null ? "POST" : "PUT",
        body: JSON.stringify({
          ...dados,
          nome: dados.nome.trim(),
          recursos: equipamentos,
        }),
      });
      await carregar();
      setFormulario(false);
      setMensagem(
        editando === null
          ? "Espaço cadastrado com sucesso!"
          : "Espaço atualizado com sucesso!",
      );
    } catch (e) {
      setErro(
        e instanceof Error ? e.message : "Não foi possível salvar o espaço.",
      );
    } finally {
      setSalvando(false);
    }
  }
  async function confirmarAlteracaoAtivo() {
    const e = espacoParaAlterar;
    if (!e || alterandoAtivo) return;
    setAlterandoAtivo(true);
    setErro("");
    setMensagem("");
    try {
      await requisitarEspacos(token, `/${e.id}/ativo`, {
        method: "PATCH",
        body: JSON.stringify({ ativo: !e.ativo }),
      });
      await carregar();
      setMensagem(`Espaço ${e.ativo ? "desativado" : "ativado"} com sucesso!`);
      setEspacoParaAlterar(null);
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível alterar o status.",
      );
      setEspacoParaAlterar(null);
    } finally {
      setAlterandoAtivo(false);
    }
  }
  const filtrados = itens.filter(
    (e) =>
      e.nome
        .toLocaleLowerCase("pt-BR")
        .includes(busca.toLocaleLowerCase("pt-BR")) &&
      (status === "todos" || (status === "ativos" ? e.ativo : !e.ativo)),
  );
  return (
    <>
      <style>{`
        .sgec-manage-switch-row { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px; border: 1px solid #dbe4f0; border-radius: 12px; background: #f8fafc; }
        .sgec-manage-switch-text { display: flex; flex-direction: column; gap: 4px; }
        .sgec-manage-switch-text strong { color: #122342; font-size: 14px; }
        .sgec-manage-switch-text small { color: #64748b; font-size: 12px; }
        .sgec-manage-switch { flex: 0 0 auto; width: 52px; height: 30px; min-width: 52px; padding: 4px; border: none; border-radius: 999px; background: #94a3b8; cursor: pointer; display: flex; align-items: center; justify-content: flex-start; transition: background .2s ease; }
        .sgec-manage-switch[aria-checked="true"] { background: #16a34a; justify-content: flex-end; }
        .sgec-manage-switch:focus-visible { outline: 3px solid #93c5fd; outline-offset: 3px; }
        .sgec-manage-switch-knob { width: 22px; height: 22px; background: #fff; border-radius: 50%; box-shadow: 0 1px 4px #0002; }
        .sgec-manage-table { width: 100%; overflow-x: auto; }
        .sgec-manage-table .table-head, .sgec-manage-table .table-row { min-width: 0; grid-template-columns: minmax(190px, 2fr) minmax(115px, 1fr) minmax(90px, .8fr) minmax(80px, .7fr) minmax(105px, .8fr) !important; gap: 12px; align-items: center; }
        .sgec-manage-table .space-cell { min-width: 0; }
        .sgec-manage-table .space-cell span { min-width: 0; }
        .sgec-manage-table .space-cell strong, .sgec-manage-table .space-cell small { overflow-wrap: anywhere; }
        .sgec-manage-table .row-actions { display: flex; gap: 8px; align-items: center; justify-content: flex-start; }
        @media (max-width: 900px) {
          .sgec-manage-table .table-head { display: none; }
          .sgec-manage-table .table-row { display: flex; flex-wrap: wrap; gap: 12px 18px; padding: 16px; border-bottom: 1px solid #e2e8f0; }
          .sgec-manage-table .table-row > .space-cell { flex: 1 1 100%; }
          .sgec-manage-table .table-row > span { flex: 1 1 auto; }
          .sgec-manage-table .table-row > .row-actions { margin-left: auto; }
        }
      `}</style>
      <PageHeader
        title="Gerenciamento de espaços"
        text="Cadastre, edite e ative ou desative espaços no banco de dados."
        actions={
          <Button icon="plus" onClick={abrirNovo}>
            Cadastrar espaço
          </Button>
        }
      />
      {mensagem && (
        <p role="status" style={{ color: "#15803d" }}>
          {mensagem}
        </p>
      )}
      {erro && (
        <p role="alert" style={{ color: "#dc2626" }}>
          {erro}
        </p>
      )}
      {formulario && (
        <section
          className="form-card"
          style={{ marginBottom: 24, padding: 24 }}
        >
          <h2>{editando === null ? "Cadastrar espaço" : "Editar espaço"}</h2>
          <form onSubmit={salvar}>
            <div className="form-grid">
              <label className="full">
                Nome
                <input
                  required
                  maxLength={150}
                  value={dados.nome}
                  onChange={(e) => setDados({ ...dados, nome: e.target.value })}
                />
              </label>
              <label>
                Tipo
                <select
                  value={dados.tipo}
                  onChange={(e) =>
                    setDados({
                      ...dados,
                      tipo: e.target.value as EspacoSGEC["tipo"],
                    })
                  }
                >
                  {Object.entries(tiposEspaco).map(([valor, nome]) => (
                    <option key={valor} value={valor}>
                      {nome}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Capacidade
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={dados.capacidade}
                  onChange={(e) =>
                    setDados({ ...dados, capacidade: Number(e.target.value) })
                  }
                />
              </label>
              <label className="full">
                Descrição
                <textarea
                  maxLength={5000}
                  value={dados.descricao}
                  onChange={(e) =>
                    setDados({ ...dados, descricao: e.target.value })
                  }
                />
              </label>
              <label>
                Fuso horário
                <input
                  required
                  value={dados.fuso_horario}
                  onChange={(e) =>
                    setDados({ ...dados, fuso_horario: e.target.value })
                  }
                />
              </label>
              <label>
                Intervalo entre reservas (minutos)
                <input
                  type="number"
                  required
                  min={0}
                  max={1440}
                  step={1}
                  value={dados.buffer_minutos}
                  onChange={(e) =>
                    setDados({
                      ...dados,
                      buffer_minutos: Number(e.target.value),
                    })
                  }
                />
              </label>
              <div className="sgec-manage-switch-row">
                <div className="sgec-manage-switch-text">
                  <strong>Espaço {dados.ativo ? "ativo" : "inativo"}</strong>
                  <small>
                    {dados.ativo
                      ? "Visível no catálogo para os usuários"
                      : "Oculto do catálogo enquanto estiver inativo"}
                  </small>
                </div>
                <button
                  type="button"
                  className="sgec-manage-switch"
                  role="switch"
                  aria-label="Espaço ativo"
                  aria-checked={dados.ativo}
                  onClick={() =>
                    setDados((anterior) => ({
                      ...anterior,
                      ativo: !anterior.ativo,
                    }))
                  }
                >
                  <span className="sgec-manage-switch-knob" />
                </button>
              </div>
            </div>
            <div
              style={{
                marginTop: 22,
                padding: 16,
                border: "1px solid #dbe4f0",
                borderRadius: 12,
              }}
            >
              <h3 style={{ marginTop: 0 }}>Equipamentos da sala</h3>
              <p style={{ color: "#64748b", fontSize: 13 }}>
                Informe os equipamentos e a quantidade de cada um. Esta etapa é
                opcional.
              </p>
              {equipamentos.map((equipamento, indice) => (
                <div
                  key={indice}
                  style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                    alignItems: "end",
                    marginBottom: 12,
                  }}
                >
                  <label style={{ flex: "2 1 180px" }}>
                    Nome do equipamento
                    <input
                      required
                      maxLength={150}
                      placeholder="Ex.: Projetor"
                      value={equipamento.nome}
                      onChange={(ev) =>
                        setEquipamentos((lista) =>
                          lista.map((r, i) =>
                            i === indice ? { ...r, nome: ev.target.value } : r,
                          ),
                        )
                      }
                    />
                  </label>
                  <label style={{ flex: "1 1 100px" }}>
                    Unidade
                    <input
                      required
                      maxLength={30}
                      value={equipamento.unidade}
                      onChange={(ev) =>
                        setEquipamentos((lista) =>
                          lista.map((r, i) =>
                            i === indice
                              ? { ...r, unidade: ev.target.value }
                              : r,
                          ),
                        )
                      }
                    />
                  </label>
                  <label style={{ flex: "1 1 100px" }}>
                    Quantidade
                    <input
                      required
                      type="number"
                      min={1}
                      step={1}
                      value={equipamento.quantidade}
                      onChange={(ev) =>
                        setEquipamentos((lista) =>
                          lista.map((r, i) =>
                            i === indice
                              ? { ...r, quantidade: Number(ev.target.value) }
                              : r,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEquipamentos((lista) =>
                        lista.filter((_, i) => i !== indice),
                      )
                    }
                    style={{
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      cursor: "pointer",
                    }}
                  >
                    Remover
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setEquipamentos((lista) => [
                    ...lista,
                    { nome: "", unidade: "UN", quantidade: 1 },
                  ])
                }
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid #2563eb",
                  background: "#eff6ff",
                  color: "#1d4ed8",
                  cursor: "pointer",
                }}
              >
                + Adicionar equipamento
              </button>
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
              <Button type="submit">
                {salvando ? "Salvando..." : "Salvar espaço"}
              </Button>
              <Button variant="secondary" onClick={() => setFormulario(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      )}
      <div className="table-tools">
        <div className="search-field">
          <Icon name="search" size={18} />
          <input
            placeholder="Buscar espaço..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="todos">Todos os status</option>
          <option value="ativos">Ativos</option>
          <option value="inativos">Inativos</option>
        </select>
      </div>
      {carregando ? (
        <p>Carregando espaços...</p>
      ) : (
        <div className="data-table sgec-manage-table">
          <div className="table-head">
            <span>ESPAÇO</span>
            <span>TIPO</span>
            <span>CAPACIDADE</span>
            <span>STATUS</span>
            <span>AÇÕES</span>
          </div>
          {filtrados.length === 0 && (
            <p style={{ padding: 20 }}>
              Nenhum espaço cadastrado com esses filtros.
            </p>
          )}
          {filtrados.map((e) => (
            <div className="table-row" key={String(e.id)}>
              <div className="space-cell">
                <img src={imagemEspaco(e.tipo)} alt="" />
                <span>
                  <strong>{e.nome}</strong>
                  <small>{e.descricao || "Sem descrição"}</small>
                </span>
              </div>
              <span>{tiposEspaco[e.tipo]}</span>
              <span>{e.capacidade} pessoas</span>
              <Status>{e.ativo ? "Ativo" : "Inativo"}</Status>
              <div className="row-actions">
                <button
                  title="Editar"
                  aria-label={`Editar ${e.nome}`}
                  onClick={() => abrirEdicao(e)}
                >
                  <Icon name="edit" size={17} />
                </button>
                <button
                  title={e.ativo ? "Desativar" : "Ativar"}
                  aria-label={`${e.ativo ? "Desativar" : "Ativar"} ${e.nome}`}
                  onClick={() => setEspacoParaAlterar(e)}
                >
                  <Icon name={e.ativo ? "trash" : "check"} size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="pagination">
        <span>
          Mostrando {filtrados.length} de {itens.length} espaços
        </span>
      </div>
      {espacoParaAlterar && (
        <ModalAcaoSGEC
          titulo={
            espacoParaAlterar.ativo ? "Desativar espaço" : "Ativar espaço"
          }
          descricao={`Deseja ${espacoParaAlterar.ativo ? "desativar" : "ativar"} o espaço ${espacoParaAlterar.nome}? ${espacoParaAlterar.ativo ? "Ele deixará de aparecer no catálogo de espaços ativos." : "Ele voltará a aparecer no catálogo de espaços ativos."}`}
          motivo=""
          onMotivo={() => {}}
          perigoso={espacoParaAlterar.ativo}
          processando={alterandoAtivo}
          confirmar={() => void confirmarAlteracaoAtivo()}
          fechar={() => setEspacoParaAlterar(null)}
        />
      )}
    </>
  );
}

type ReservaPendenteSGEC = {
  id: string | number;
  espaco_id: string | number;
  solicitante_id: string | number;
  inicio: string;
  fim: string;
  participantes: number;
  observacoes: string | null;
  status: "PENDENTE";
  criado_em: string;
  buffer_minutos: number;
  espaco: string;
  tipo_espaco: string;
  capacidade: number;
  espaco_ativo: boolean;
  solicitante: string;
};

type DecisaoAprovacao = "aprovar" | "recusar";

// ============================================================================
// APROVAÇÕES E DECISÕES SOBRE RESERVAS
// ============================================================================

function Approvals({ token }: { token: string }) {
  const [items, setItems] = useState<ReservaPendenteSGEC[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [ordenacao, setOrdenacao] = useState("recentes");
  const [filtro, setFiltro] = useState(false);
  const [busca, setBusca] = useState("");
  const [decisao, setDecisao] = useState<{
    reserva: ReservaPendenteSGEC;
    acao: DecisaoAprovacao;
  } | null>(null);
  const [justificativa, setJustificativa] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function carregar(signal?: AbortSignal) {
    setErro("");
    try {
      const resposta = await fetch("http://localhost:3000/api/aprovacoes", {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });
      const dados = await resposta.json();
      if (!resposta.ok || !dados.sucesso || !Array.isArray(dados.reservas)) {
        throw new Error(
          dados.mensagem || "Não foi possível consultar as solicitações.",
        );
      }
      setItems(dados.reservas);
    } catch (e) {
      if (signal?.aborted) return;
      setErro(e instanceof Error ? e.message : "Erro ao carregar aprovações.");
    } finally {
      if (!signal?.aborted) setCarregando(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setCarregando(true);
    void carregar(controller.signal);
    return () => controller.abort();
  }, [token]);

  const visiveis = items
    .filter(
      (r) =>
        !busca.trim() ||
        `${r.solicitante} ${r.espaco} ${r.id}`
          .toLocaleLowerCase("pt-BR")
          .includes(busca.trim().toLocaleLowerCase("pt-BR")),
    )
    .sort((a, b) => {
      const ordem =
        new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime();
      return ordenacao === "recentes" ? ordem : -ordem;
    });

  function dataBR(valor: string) {
    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(valor));
  }

  function horaBR(valor: string) {
    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(valor));
  }

  async function confirmarDecisao() {
    if (!decisao || salvando) return;
    if (!justificativa.trim()) {
      setErro(
        "Atenção! Você precisa informar uma justificativa antes de confirmar a decisão.",
      );
      return;
    }
    setSalvando(true);
    setErro("");
    setSucesso("");
    try {
      const resposta = await fetch(
        `http://localhost:3000/api/aprovacoes/${encodeURIComponent(String(decisao.reserva.id))}/${decisao.acao}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ justificativa: justificativa.trim() }),
        },
      );
      const dados = await resposta.json();
      if (!resposta.ok || !dados.sucesso) {
        throw new Error(
          dados.mensagem || "Não foi possível registrar a decisão.",
        );
      }
      setSucesso(dados.mensagem || "Decisão registrada com sucesso.");
      setDecisao(null);
      setJustificativa("");
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao registrar decisão.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Aprovação de reservas"
        text="Analise as solicitações pendentes de forma rápida e segura."
      />
      <div className="approval-summary">
        <span>
          <b>{items.length}</b> solicitações aguardando análise
        </span>
        <div>
          <Button
            variant="secondary"
            icon="filter"
            onClick={() => setFiltro(!filtro)}
          >
            Filtrar
          </Button>
          <select
            aria-label="Ordenar solicitações"
            value={ordenacao}
            onChange={(e) => setOrdenacao(e.target.value)}
          >
            <option value="recentes">Mais recentes</option>
            <option value="antigas">Mais antigas</option>
          </select>
        </div>
      </div>
      {filtro && (
        <div style={{ margin: "12px 0" }}>
          <input
            aria-label="Buscar solicitações"
            placeholder="Buscar por solicitante, espaço ou número..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{
              width: "100%",
              maxWidth: 420,
              padding: 12,
              border: "1px solid #d5dfed",
              borderRadius: 10,
            }}
          />
        </div>
      )}
      {erro && (
        <p role="alert" style={{ color: "#b42318", margin: "14px 0" }}>
          {erro}
        </p>
      )}
      {sucesso && (
        <p role="status" style={{ color: "#087443", margin: "14px 0" }}>
          {sucesso}
        </p>
      )}
      {carregando ? (
        <p style={{ padding: 24 }}>Carregando solicitações...</p>
      ) : (
        <div className="approval-list">
          {visiveis.map((r, i) => (
            <article className="approval-card" key={String(r.id)}>
              <div className={`avatar avatar-${i % 3}`}>
                {r.solicitante
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((n) => n.charAt(0))
                  .join("")
                  .toUpperCase()}
              </div>
              <div className="approval-person">
                <span className="space-type">SOLICITAÇÃO #{r.id}</span>
                <h2>{r.solicitante}</h2>
                <p>{r.observacoes || "Sem observações"}</p>
              </div>
              <div className="approval-detail">
                <small>ESPAÇO</small>
                <strong>{r.espaco}</strong>
                <span>
                  <Icon name="users" size={15} /> {r.participantes}{" "}
                  participantes
                </span>
                {!r.espaco_ativo && (
                  <span style={{ color: "#b42318" }}>Espaço inativo</span>
                )}
              </div>
              <div className="approval-detail">
                <small>DATA E HORÁRIO</small>
                <strong>{dataBR(r.inicio)}</strong>
                <span>
                  <Icon name="clock" size={15} /> {horaBR(r.inicio)} –{" "}
                  {horaBR(r.fim)}
                </span>
              </div>
              <div className="approve-actions">
                <button
                  className="reject"
                  onClick={() => {
                    setErro("");
                    setSucesso("");
                    setJustificativa("");
                    setDecisao({ reserva: r, acao: "recusar" });
                  }}
                >
                  <Icon name="x" size={17} /> Rejeitar
                </button>
                <button
                  className="approve"
                  onClick={() => {
                    setErro("");
                    setSucesso("");
                    setJustificativa("");
                    setDecisao({ reserva: r, acao: "aprovar" });
                  }}
                >
                  <Icon name="check" size={17} /> Aprovar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {!carregando && !erro && visiveis.length === 0 && (
        <div className="empty-state">
          <div>
            <Icon name="check" size={30} />
          </div>
          <h2>{items.length === 0 ? "Tudo em dia!" : "Nenhum resultado"}</h2>
          <p>
            {items.length === 0
              ? "Não há solicitações pendentes para analisar."
              : "Nenhuma solicitação corresponde ao filtro."}
          </p>
        </div>
      )}
      {decisao && (
        <div
          role="presentation"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 26, 52, 0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
            zIndex: 9999,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-decisao"
            style={{
              width: "100%",
              maxWidth: 480,
              background: "white",
              padding: 26,
              borderRadius: 18,
              boxShadow: "0 16px 55px #15274630",
            }}
          >
            <h2 id="titulo-decisao" style={{ marginTop: 0 }}>
              {decisao.acao === "aprovar"
                ? "Aprovar reserva"
                : "Rejeitar reserva"}
            </h2>
            <p style={{ marginBottom: 18 }}>
              {decisao.reserva.solicitante} · {decisao.reserva.espaco}
            </p>
            <label
              htmlFor="justificativa-decisao"
              style={{ display: "block", fontWeight: 600, marginBottom: 8 }}
            >
              Justificativa obrigatória
            </label>
            <textarea
              id="justificativa-decisao"
              autoFocus
              rows={4}
              maxLength={2000}
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Descreva o motivo da decisão..."
              style={{
                width: "100%",
                resize: "vertical",
                padding: 12,
                border: "1px solid #cdd8e6",
                borderRadius: 10,
                font: "inherit",
              }}
            />
            {erro && (
              <p role="alert" style={{ color: "#b42318", marginTop: 10 }}>
                {erro}
              </p>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 18,
                flexWrap: "wrap",
              }}
            >
              <button
                className="btn btn-secondary"
                disabled={salvando}
                onClick={() => {
                  setDecisao(null);
                  setErro("");
                }}
              >
                Cancelar
              </button>
              <button
                className="btn btn-primary"
                disabled={salvando}
                onClick={() => void confirmarDecisao()}
              >
                {salvando ? "Salvando..." : "Confirmar decisão"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

type RelatorioUtilizacao = {
  periodo: { inicio: string; fim: string };
  criterio: string;
  indicadores: {
    espacos_ativos: number;
    usuarios_ativos: number;
    total_reservas: number;
    reservas_aprovadas: number;
    horas_reservadas: number;
    taxa_ocupacao: number;
  };
  tipos: { tipo: string; quantidade: number }[];
  ranking: {
    id: string | number;
    nome: string;
    tipo: EspacoSGEC["tipo"];
    reservas: number;
    horas: number;
    ocupacao: number;
  }[];
  diario: { data: string; horas: number; ocupacao: number }[];
  espacos: { id: string | number; nome: string; tipo: string }[];
};

// ============================================================================
// RELATÓRIOS E VISUALIZAÇÃO DE INDICADORES
// ============================================================================

function dataBrasilISO(data = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
}

function Reports({ token }: { token: string }) {
  const hoje = dataBrasilISO();
  const [inicio, setInicio] = useState(hoje.slice(0, 7) + "-01");
  const [fim, setFim] = useState(hoje);
  const [espacoId, setEspacoId] = useState("");
  const [dados, setDados] = useState<RelatorioUtilizacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!inicio || !fim || inicio > fim) {
      setErro("Selecione um período válido.");
      setCarregando(false);
      return;
    }
    let ativo = true;
    const controller = new AbortController();
    setCarregando(true);
    setErro("");
    const params = new URLSearchParams({ inicio, fim });
    if (espacoId) params.set("espaco_id", espacoId);
    fetch(`http://localhost:3000/api/relatorios/utilizacao?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.sucesso)
          throw new Error(json.mensagem || "Falha ao carregar relatório.");
        return json as RelatorioUtilizacao;
      })
      .then((json) => {
        if (ativo) setDados(json);
      })
      .catch((e) => {
        if (ativo) {
          setDados(null);
          setErro(e instanceof Error ? e.message : "Erro desconhecido.");
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
      controller.abort();
    };
  }, [inicio, fim, espacoId, token]);

  function exportarCSV() {
    if (!dados) return;
    const linhas: (string | number)[][] = [
      ["Relatório SGEC", inicio, fim],
      ["Critério", dados.criterio],
      ["Indicador", "Valor"],
      ["Total de reservas", dados.indicadores.total_reservas],
      ["Reservas aprovadas", dados.indicadores.reservas_aprovadas],
      ["Horas reservadas", dados.indicadores.horas_reservadas],
      ["Taxa de ocupação (%)", dados.indicadores.taxa_ocupacao],
      ["Usuários ativos", dados.indicadores.usuarios_ativos],
      [],
      ["Data", "Horas aprovadas", "Ocupação (%)"],
      ...dados.diario.map((d) => [d.data, d.horas, d.ocupacao]),
      [],
      ["Espaço", "Tipo", "Reservas aprovadas", "Horas", "Ocupação (%)"],
      ...dados.ranking.map((r) => [
        r.nome,
        tiposEspaco[r.tipo] || r.tipo,
        r.reservas,
        r.horas,
        r.ocupacao,
      ]),
    ];
    const csv =
      "\uFEFF" +
      linhas
        .map((l) =>
          l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"),
        )
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `SGEC_relatorio_${inicio}_${fim}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const indicadores = dados?.indicadores;
  const serie = dados?.diario || [];
  const pontos = serie.map((d, i) => ({
    x: serie.length === 1 ? 350 : (i * 700) / (serie.length - 1),
    y: 210 - Math.max(0, Math.min(100, d.ocupacao)) * 2.1,
  }));
  const linha = pontos
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(" ");
  const area = pontos.length ? `${linha} L700 210 L0 210 Z` : "";
  const tipoLabels: Record<string, string> = {
    SALA_REUNIAO: "Salas de reunião",
    COWORKING: "Coworking",
    LABORATORIO: "Laboratórios",
  };
  const cores = ["blue", "cyan", "violet", "amber"];
  const totalTipos =
    dados?.tipos.reduce((acc, t) => acc + t.quantidade, 0) || 0;
  const maxTipo = Math.max(1, ...(dados?.tipos.map((t) => t.quantidade) || []));
  const maxRanking = Math.max(
    1,
    ...(dados?.ranking.map((r) => r.reservas) || []),
  );
  const formatar = (n: number) =>
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n);

  return (
    <>
      <PageHeader
        title="Relatórios de utilização"
        text="Acompanhe indicadores de ocupação e desempenho dos espaços."
        actions={
          <>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                flexWrap: "wrap",
              }}
            >
              <span>De</span>
              <input
                type="date"
                value={inicio}
                max={fim}
                onChange={(e) => setInicio(e.target.value)}
              />
              <span>até</span>
              <input
                type="date"
                value={fim}
                min={inicio}
                onChange={(e) => setFim(e.target.value)}
              />
            </label>
            <Button icon="download" onClick={exportarCSV}>
              Exportar CSV
            </Button>
          </>
        }
      />
      {erro && (
        <p role="alert" style={{ color: "#dc2626" }}>
          {erro}
        </p>
      )}
      {carregando && <p role="status">Carregando relatório...</p>}
      {dados && !carregando && (
        <>
          <p style={{ fontSize: 12, color: "#64748b", marginBottom: 14 }}>
            Ocupação histórica: horas de reservas aprovadas ÷ (espaços ativos ×
            24h × dias). Apenas espaços atualmente ativos entram no cálculo.
          </p>
          <div className="metrics">
            <Metric
              icon="chart"
              label="Taxa média de ocupação"
              value={`${formatar(indicadores!.taxa_ocupacao)}%`}
              note="Base de 24 horas por dia"
              color="blue"
            />
            <Metric
              icon="calendar"
              label="Total de reservas"
              value={String(indicadores!.total_reservas)}
              note={`${indicadores!.reservas_aprovadas} aprovadas no período`}
              color="cyan"
            />
            <Metric
              icon="clock"
              label="Horas reservadas"
              value={`${formatar(indicadores!.horas_reservadas)}h`}
              note="Horas de reservas aprovadas"
              color="violet"
            />
            <Metric
              icon="users"
              label="Usuários ativos"
              value={String(indicadores!.usuarios_ativos)}
              note="Total atual no sistema"
              color="amber"
            />
          </div>
          <div className="reports-grid">
            <section className="panel span-2">
              <div className="panel-head">
                <div>
                  <h2>Ocupação no período</h2>
                  <p>Percentual diário de utilização</p>
                </div>
                <select
                  value={espacoId}
                  onChange={(e) => setEspacoId(e.target.value)}
                >
                  <option value="">Todos os espaços</option>
                  {dados.espacos.map((e) => (
                    <option key={String(e.id)} value={String(e.id)}>
                      {e.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="chart-area">
                <div className="y-axis">
                  <span>100%</span>
                  <span>75%</span>
                  <span>50%</span>
                  <span>25%</span>
                  <span>0%</span>
                </div>
                <div className="line-chart">
                  <svg
                    viewBox="0 0 700 210"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Gráfico diário de ocupação real"
                  >
                    <defs>
                      <linearGradient
                        id="areaRelatorio"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0" stopColor="#2563eb" stopOpacity=".2" />
                        <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      className="area"
                      d={area}
                      fill="url(#areaRelatorio)"
                    />
                    <path className="line" d={linha} fill="none" />
                  </svg>
                  <div className="x-axis">
                    {[0, 1, 2, 3, 4].map((i) => {
                      const dia =
                        serie[Math.round((i * (serie.length - 1)) / 4)];
                      return (
                        <span key={i}>
                          {dia
                            ? new Date(
                                `${dia.data}T12:00:00`,
                              ).toLocaleDateString("pt-BR", {
                                day: "2-digit",
                                month: "short",
                              })
                            : "—"}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Por tipo de espaço</h2>
                  <p>Reservas aprovadas</p>
                </div>
              </div>
              <div className="bar-list">
                {dados.tipos.length === 0 && (
                  <p>Nenhum espaço ativo encontrado.</p>
                )}
                {dados.tipos.map((t, i) => (
                  <Bar
                    key={t.tipo}
                    label={tipoLabels[t.tipo] || t.tipo}
                    value={t.quantidade}
                    max={maxTipo}
                    total={totalTipos}
                    color={cores[i % cores.length]}
                  />
                ))}
              </div>
            </section>
          </div>
          <section className="panel ranking">
            <div className="panel-head">
              <div>
                <h2>Espaços mais utilizados</h2>
                <p>Ranking por reservas aprovadas no período</p>
              </div>
            </div>
            {dados.ranking.length === 0 && (
              <p>Nenhum espaço ativo encontrado.</p>
            )}
            {dados.ranking.map((e, i) => (
              <div className="rank-row" key={String(e.id)}>
                <b>{String(i + 1).padStart(2, "0")}</b>
                <img src={imagemEspaco(e.tipo)} alt="" />
                <div>
                  <strong>{e.nome}</strong>
                  <span>{tiposEspaco[e.tipo] || e.tipo}</span>
                </div>
                <div className="rank-bar">
                  <i style={{ width: `${(e.reservas / maxRanking) * 100}%` }} />
                </div>
                <strong>{e.reservas} reservas</strong>
                <span>{formatar(e.ocupacao)}% ocupação</span>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}

function Bar({
  label,
  value,
  max,
  total,
  color,
}: {
  label: string;
  value: number;
  max: number;
  total: number;
  color: string;
}) {
  return (
    <div className="bar-item">
      <div>
        <span>{label}</span>
        <b>{value}</b>
      </div>
      <div className="bar-track">
        <i
          className={color}
          style={{ width: `${max ? (value / max) * 100 : 0}%` }}
        />
      </div>
      <small>{total ? Math.round((value / total) * 100) : 0}% do total</small>
    </div>
  );
}

type SolicitacaoPerfil = {
  id: number;
  usuario_id: number;
  nome?: string;
  email?: string;
  perfil_atual?: Perfil;
  perfil_solicitado: "GESTOR" | "RECEPCAO";
  status: "PENDENTE" | "APROVADA" | "REJEITADA";
  solicitado_em: string;
  observacao?: string | null;
};

// ============================================================================
// FUNÇÕES DE API PARA PERFIS E DADOS DO USUÁRIO
// ============================================================================

async function apiPerfis<T = unknown>(
  token: string,
  rota: string,
  opcoes: RequestInit = {},
): Promise<T> {
  const resposta = await fetch(`http://localhost:3000/api${rota}`, {
    ...opcoes,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...opcoes.headers,
    },
  });
  const dados = await resposta.json();
  if (!resposta.ok || !dados.sucesso)
    throw new Error(dados.mensagem || "Erro ao acessar o servidor.");
  return dados as T;
}

// ============================================================================
// MEU PERFIL — CONSULTA E ATUALIZAÇÃO
// ============================================================================

function MinhaFuncao({
  token,
  usuario,
}: {
  token: string;
  usuario: UsuarioSGEC;
}) {
  const [solicitacao, setSolicitacao] = useState<SolicitacaoPerfil | null>(
    null,
  );
  const [perfil, setPerfil] = useState<"GESTOR" | "RECEPCAO">("GESTOR");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  async function atualizar() {
    setCarregando(true);
    try {
      const dados = await apiPerfis<{ solicitacao: SolicitacaoPerfil | null }>(
        token,
        "/perfis/minha-solicitacao",
      );
      setSolicitacao(dados.solicitacao);
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar solicitação.");
    } finally {
      setCarregando(false);
    }
  }
  useEffect(() => {
    void atualizar();
  }, [token]);
  async function solicitar() {
    setSalvando(true);
    setErro("");
    setMensagem("");
    try {
      await apiPerfis(token, "/perfis/solicitar", {
        method: "POST",
        body: JSON.stringify({ perfil }),
      });
      setMensagem("Solicitação enviada para análise do administrador.");
      await atualizar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao solicitar função.");
    } finally {
      setSalvando(false);
    }
  }
  return (
    <>
      <PageHeader
        title="Minha função"
        text={`Seu perfil atual é ${rotulosPerfil[usuario.perfil]}.`}
      />
      <section className="panel" style={{ padding: 24, maxWidth: 760 }}>
        <h2>Solicitação de acesso</h2>
        {carregando ? (
          <p>Carregando...</p>
        ) : solicitacao?.status === "PENDENTE" ? (
          <p>
            Você solicitou o perfil{" "}
            <strong>{rotulosPerfil[solicitacao.perfil_solicitado]}</strong>. Sua
            solicitação está pendente de aprovação.
          </p>
        ) : (
          <>
            {solicitacao && (
              <p>
                Última solicitação: <strong>{solicitacao.status}</strong> (
                {rotulosPerfil[solicitacao.perfil_solicitado]}).
              </p>
            )}
            <label>
              Função desejada
              <select
                value={perfil}
                onChange={(e) =>
                  setPerfil(e.target.value as "GESTOR" | "RECEPCAO")
                }
              >
                <option value="GESTOR">Gestor</option>
                <option value="RECEPCAO">Recepção</option>
              </select>
            </label>
            <div style={{ marginTop: 16 }}>
              <button
                className="btn btn-primary"
                disabled={salvando}
                onClick={solicitar}
              >
                {salvando ? "Enviando..." : "Solicitar função"}
              </button>
            </div>
          </>
        )}
        {erro && (
          <p role="alert" style={{ color: "#dc2626" }}>
            {erro}
          </p>
        )}
        {mensagem && (
          <p role="status" style={{ color: "#15803d" }}>
            {mensagem}
          </p>
        )}
      </section>
    </>
  );
}

// ============================================================================
// GERENCIAMENTO DE USUÁRIOS
// ============================================================================

function GerenciarUsuarios({
  token,
  usuarioAtual,
}: {
  token: string;
  usuarioAtual: UsuarioSGEC;
}) {
  const [usuarios, setUsuarios] = useState<UsuarioSGEC[]>([]);
  const [pendentes, setPendentes] = useState<SolicitacaoPerfil[]>([]);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<UsuarioSGEC | null>(
    null,
  );

  const [formEdicao, setFormEdicao] = useState({
    nome: "",
    email: "",
    perfil: "SOLICITANTE" as Perfil,
  });
  async function atualizar() {
    setCarregando(true);
    try {
      const [u, p] = await Promise.all([
        apiPerfis<{ usuarios: UsuarioSGEC[] }>(token, "/usuarios"),
        apiPerfis<{ solicitacoes: SolicitacaoPerfil[] }>(
          token,
          "/perfis/pendentes",
        ),
      ]);
      setUsuarios(u.usuarios);
      setPendentes(p.solicitacoes);
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar usuários.");
    } finally {
      setCarregando(false);
    }
  }
  useEffect(() => {
    void atualizar();
  }, [token]);
  async function analisar(id: number, aprovar: boolean) {
    if (
      !window.confirm(
        aprovar ? "Aprovar a função solicitada?" : "Rejeitar esta solicitação?",
      )
    )
      return;
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await apiPerfis(token, `/perfis/${id}/analisar`, {
        method: "PATCH",
        body: JSON.stringify({ aprovar }),
      });
      setMensagem(aprovar ? "Solicitação aprovada." : "Solicitação rejeitada.");
      await atualizar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao analisar solicitação.");
    } finally {
      setOcupado(false);
    }
  }

  function abrirEdicao(usuario: UsuarioSGEC) {
    setUsuarioEditando(usuario);

    setFormEdicao({
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
    });

    setErro("");
    setMensagem("");
  }

  async function salvarEdicao() {
    if (!usuarioEditando) return;

    setOcupado(true);
    setErro("");
    setMensagem("");

    try {
      await apiPerfis(token, `/usuarios/${usuarioEditando.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          nome: formEdicao.nome.trim(),
          email: formEdicao.email.trim().toLowerCase(),
          perfil: formEdicao.perfil,
        }),
      });

      setMensagem("Usuário atualizado com sucesso.");
      setUsuarioEditando(null);

      await atualizar();
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível editar o usuário.",
      );
    } finally {
      setOcupado(false);
    }
  }

  async function alterarStatus(usuarioId: number, ativo: boolean) {
    setOcupado(true);
    setErro("");
    setMensagem("");

    try {
      await apiPerfis(token, `/usuarios/${usuarioId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ ativo }),
      });

      setMensagem(
        ativo
          ? "Usuário ativado com sucesso."
          : "Usuário desativado com sucesso.",
      );

      await atualizar();
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível alterar o status do usuário.",
      );
    } finally {
      setOcupado(false);
    }
  }

  async function alterarPerfil(id: number, perfil: Perfil) {
    const alvo = usuarios.find((u) => u.id === id);
    if (!alvo || alvo.perfil === perfil) return;
    if (
      !window.confirm(
        `Alterar o perfil de ${alvo.nome} para ${rotulosPerfil[perfil]}?`,
      )
    )
      return;
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await apiPerfis(token, `/usuarios/${id}/perfil`, {
        method: "PATCH",
        body: JSON.stringify({ perfil }),
      });
      setMensagem("Perfil alterado com sucesso.");
      await atualizar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao alterar perfil.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <>
      <PageHeader
        title="Gerenciar usuários"
        text="Aprove solicitações e defina permissões dos usuários do SGEC."
        actions={
          <Button variant="secondary" onClick={() => void atualizar()}>
            Atualizar
          </Button>
        }
      />
      {erro && (
        <p role="alert" style={{ color: "#dc2626" }}>
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" style={{ color: "#15803d" }}>
          {mensagem}
        </p>
      )}
      {carregando ? (
        <p>Carregando usuários...</p>
      ) : (
        <>
          <section className="panel" style={{ padding: 24, marginBottom: 24 }}>
            <h2>Solicitações pendentes ({pendentes.length})</h2>
            {pendentes.length === 0 ? (
              <p>Nenhuma solicitação pendente.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "separate",
                    borderSpacing: "0 12px",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr>
                      <th>Usuário</th>
                      <th>Função solicitada</th>
                      <th>Data</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendentes.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.nome}</strong>
                          <div>
                            <small>{p.email}</small>
                          </div>
                        </td>
                        <td>{rotulosPerfil[p.perfil_solicitado]}</td>
                        <td>
                          {new Date(p.solicitado_em).toLocaleDateString(
                            "pt-BR",
                          )}
                        </td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <button
                              className="btn btn-primary"
                              disabled={ocupado}
                              onClick={() => void analisar(p.id, true)}
                            >
                              Aprovar
                            </button>
                            <button
                              className="btn btn-danger"
                              disabled={ocupado}
                              onClick={() => void analisar(p.id, false)}
                            >
                              Rejeitar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="panel" style={{ padding: 24 }}>
            <h2>Usuários cadastrados ({usuarios.length})</h2>
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "separate",
                  borderSpacing: "0 12px",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Situação</th>
                    <th style={{ width: 1, whiteSpace: "nowrap" }}>Perfil</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.nome}</strong>
                        {u.id === usuarioAtual.id && <small> (você)</small>}
                      </td>
                      <td>{u.email}</td>
                      <td>{u.ativo ? "Ativo" : "Inativo"}</td>
                      <td>
                        <div className="perfil-acoes">
                          <select
                            aria-label={`Perfil de ${u.nome}`}
                            value={u.perfil}
                            disabled={
                              ocupado || !u.ativo || u.id === usuarioAtual.id
                            }
                            onChange={(e) =>
                              void alterarPerfil(u.id, e.target.value as Perfil)
                            }
                          >
                            <option value="SOLICITANTE">Solicitante</option>
                            <option value="GESTOR">Gestor</option>
                            <option value="RECEPCAO">Recepção</option>
                            <option value="ADMIN">Administrador</option>
                          </select>

                          <div className="acoes-usuario">
                            <button
                              type="button"
                              className="botao-editar"
                              disabled={ocupado || !u.ativo}
                              onClick={() => abrirEdicao(u)}
                            >
                              Editar
                            </button>

                            <button
                              type="button"
                              className={
                                u.ativo ? "botao-desativar" : "botao-ativar"
                              }
                              disabled={ocupado || u.id === usuarioAtual.id}
                              onClick={() => void alterarStatus(u.id, !u.ativo)}
                            >
                              {u.ativo ? "Desativar" : "Ativar"}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {usuarioEditando && (
            <div className="modal-overlay">
              <div className="modal">
                <h2>Editar usuário</h2>

                <label>
                  Nome
                  <input
                    type="text"
                    value={formEdicao.nome}
                    onChange={(e) =>
                      setFormEdicao({
                        ...formEdicao,
                        nome: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  E-mail
                  <input
                    type="email"
                    value={formEdicao.email}
                    onChange={(e) =>
                      setFormEdicao({
                        ...formEdicao,
                        email: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Perfil
                  <select
                    value={formEdicao.perfil}
                    onChange={(e) =>
                      setFormEdicao({
                        ...formEdicao,
                        perfil: e.target.value as Perfil,
                      })
                    }
                  >
                    <option value="SOLICITANTE">Solicitante</option>
                    <option value="GESTOR">Gestor</option>
                    <option value="RECEPCAO">Recepção</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                </label>

                <div>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => void salvarEdicao()}
                  >
                    Salvar alterações
                  </button>

                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => setUsuarioEditando(null)}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}

type ReservaRecepcao = {
  id: number;
  inicio: string;
  fim: string;
  participantes: number;
  status: string;
  espaco: string;
  solicitante: string;
  justificativa: string | null;
  decidido_em: string | null;
  decidido_por_nome: string | null;
  entrada_em: string | null;
  saida_em: string | null;
  registrado_por: string | null;
  saida_registrada_por: string | null;
  ocorrencia_tipo: string | null;
  ocorrencia_justificativa: string | null;
};

// ============================================================================
// CONTROLE DE RECEPÇÃO — CHECK-IN, CHECK-OUT E OCUPAÇÃO
// ============================================================================

function ControleRecepcao({
  token,
  perfil,
}: {
  token: string;
  perfil: Perfil;
}) {
  const podeRegistrar = perfil === "ADMIN" || perfil === "RECEPCAO";
  const [reservas, setReservas] = useState<ReservaRecepcao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState<number | null>(null);
  const [acaoPendente, setAcaoPendente] = useState<{
    id: number;
    tipo: "checkin" | "checkout" | "ausencia" | "cancelar";
  } | null>(null);
  const [motivoOcorrencia, setMotivoOcorrencia] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [filtro, setFiltro] = useState<
    "TODAS" | "APROVADAS" | "AUSENCIAS" | "CANCELADAS"
  >("TODAS");

  async function requisitar<T>(
    caminho: string,
    method = "GET",
    body?: object,
  ): Promise<T> {
    const resposta = await fetch(`http://localhost:3000/api${caminho}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const resultado = await resposta.json();
    if (!resposta.ok || !resultado.sucesso) {
      throw new Error(
        resultado.mensagem || "Não foi possível concluir a operação.",
      );
    }
    return resultado as T;
  }

  async function carregar() {
    setCarregando(true);
    setErro("");
    try {
      const resultado = await requisitar<{ reservas: ReservaRecepcao[] }>(
        "/recepcao/reservas",
      );
      setReservas(resultado.reservas);
    } catch (error) {
      setErro(
        error instanceof Error ? error.message : "Falha ao consultar reservas.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregar();
  }, [token]);

  async function registrar(id: number, tipo: "checkin" | "checkout") {
    const descricao = tipo === "checkin" ? "entrada" : "saída";
    setProcessando(id);
    setErro("");
    setMensagem("");
    try {
      await requisitar(`/recepcao/reservas/${id}/${tipo}`, "PATCH");
      setMensagem(`Registro de ${descricao} realizado com sucesso.`);
      setAcaoPendente(null);
      await carregar();
    } catch (error) {
      setErro(
        error instanceof Error ? error.message : "Falha ao registrar operação.",
      );
    } finally {
      setProcessando(null);
    }
  }

  async function registrarOcorrencia(
    id: number,
    tipo: "ausencia" | "cancelar",
  ) {
    const titulo =
      tipo === "ausencia" ? "não comparecimento" : "cancelamento informado";
    const justificativa = motivoOcorrencia.trim();
    if (justificativa.length < 3) {
      setErro(
        "Atenção! Informe uma justificativa com pelo menos 3 caracteres antes de confirmar o cancelamento.",
      );
      return;
    }

    if (justificativa.length > 500) {
      setErro("A justificativa não pode ultrapassar 500 caracteres.");
      return;
    }
    setProcessando(id);
    setErro("");
    setMensagem("");
    try {
      await requisitar(`/recepcao/reservas/${id}/${tipo}`, "PATCH", {
        justificativa: justificativa.trim(),
      });
      await carregar();
      setMensagem(`Registro de ${titulo} realizado com sucesso.`);
      setAcaoPendente(null);
      setMotivoOcorrencia("");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Falha ao registrar ocorrência.",
      );
    } finally {
      setProcessando(null);
    }
  }

  const formatarData = (valor: string) =>
    new Date(valor).toLocaleString("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Sao_Paulo",
    });
  const hoje = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Sao_Paulo",
  });
  const dataLocal = (valor: string) =>
    new Date(valor).toLocaleDateString("en-CA", {
      timeZone: "America/Sao_Paulo",
    });
  const presentes = reservas.filter(
    (r) => r.status === "APROVADA" && r.entrada_em && !r.saida_em,
  ).length;
  const aguardando = reservas.filter(
    (r) =>
      r.status === "APROVADA" &&
      !r.entrada_em &&
      !r.ocorrencia_tipo &&
      dataLocal(r.inicio) === hoje &&
      new Date(r.fim).getTime() >= Date.now(),
  ).length;
  const concluidas = reservas.filter(
    (r) => r.status === "APROVADA" && Boolean(r.saida_em),
  ).length;
  const ausencias = reservas.filter(
    (r) => r.ocorrencia_tipo === "NAO_COMPARECEU",
  ).length;
  const canceladas = reservas.filter((r) => r.status === "CANCELADA").length;
  const reservasFiltradas = reservas.filter((r) => {
    if (filtro === "APROVADAS")
      return r.status === "APROVADA" && r.ocorrencia_tipo !== "NAO_COMPARECEU";
    if (filtro === "AUSENCIAS") return r.ocorrencia_tipo === "NAO_COMPARECEU";
    if (filtro === "CANCELADAS") return r.status === "CANCELADA";
    return true;
  });

  return (
    <>
      {acaoPendente && (
        <ModalAcaoSGEC
          titulo={
            acaoPendente.tipo === "checkin"
              ? `Registrar entrada — reserva #${acaoPendente.id}`
              : acaoPendente.tipo === "checkout"
                ? `Registrar saída — reserva #${acaoPendente.id}`
                : acaoPendente.tipo === "ausencia"
                  ? `Registrar ausência — reserva #${acaoPendente.id}`
                  : `Registrar cancelamento — reserva #${acaoPendente.id}`
          }
          descricao={
            acaoPendente.tipo === "checkin"
              ? "Confirme que o solicitante chegou e está entrando no espaço."
              : acaoPendente.tipo === "checkout"
                ? "Confirme que o uso do espaço foi encerrado."
                : "Informe o motivo da ocorrência para registrar no histórico da reserva."
          }
          pedirMotivo={
            acaoPendente.tipo === "ausencia" || acaoPendente.tipo === "cancelar"
          }
          motivo={motivoOcorrencia}
          onMotivo={setMotivoOcorrencia}
          confirmar={() => {
            if (
              acaoPendente.tipo === "checkin" ||
              acaoPendente.tipo === "checkout"
            )
              void registrar(acaoPendente.id, acaoPendente.tipo);
            else void registrarOcorrencia(acaoPendente.id, acaoPendente.tipo);
          }}
          fechar={() => {
            setAcaoPendente(null);
            setMotivoOcorrencia("");
          }}
          processando={processando !== null}
          perigoso={
            acaoPendente.tipo === "ausencia" || acaoPendente.tipo === "cancelar"
          }
        />
      )}
      <PageHeader
        eyebrow={perfil === "GESTOR" ? "GESTÃO" : "RECEPÇÃO"}
        title="Controle de ocupação"
        text={
          podeRegistrar
            ? "Consulte reservas, registre entradas, saídas, cancelamentos informados e ausências."
            : "Acompanhe as reservas aprovadas e a ocupação dos espaços em tempo real (somente leitura)."
        }
        actions={
          <Button
            variant="secondary"
            icon="clock"
            onClick={() => void carregar()}
          >
            Atualizar
          </Button>
        }
      />
      <div className="metrics">
        <Metric
          icon="clock"
          label="Aguardando entrada"
          value={String(aguardando)}
          note="Reservas de hoje"
          color="amber"
        />
        <Metric
          icon="users"
          label="Em atendimento"
          value={String(presentes)}
          note="Check-in registrado"
          color="blue"
        />
        <Metric
          icon="check"
          label="Saídas registradas"
          value={String(concluidas)}
          note="Reservas listadas"
          color="cyan"
        />
        <Metric
          icon="clock"
          label="Não compareceram"
          value={String(ausencias)}
          note="Ausências registradas nos últimos 30 dias"
          color="amber"
        />
        <Metric
          icon="calendar"
          label="Reservas canceladas"
          value={String(canceladas)}
          note="Cancelamentos dos últimos 30 dias"
          color="amber"
        />
      </div>
      {erro && (
        <p role="alert" style={{ color: "#b91c1c", marginBottom: 16 }}>
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" style={{ color: "#15803d", marginBottom: 16 }}>
          {mensagem}
        </p>
      )}
      <section className="panel" style={{ padding: 24 }}>
        <div className="panel-head">
          <div>
            <h2>Histórico e controle de reservas</h2>
            <p>
              Reservas aprovadas, ausências e cancelamentos dos últimos 30 dias.
            </p>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 24,
          }}
        >
          {(
            [
              ["TODAS", "Todas"],
              ["APROVADAS", "Aprovadas"],
              ["AUSENCIAS", "Não compareceram"],
              ["CANCELADAS", "Canceladas"],
            ] as const
          ).map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              className={
                filtro === valor ? "btn btn-primary" : "btn btn-secondary"
              }
              onClick={() => setFiltro(valor)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        {carregando ? (
          <p>Carregando reservas...</p>
        ) : reservasFiltradas.length === 0 ? (
          <p style={{ padding: "20px 0" }}>
            Nenhuma reserva encontrada para este filtro.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
              }}
            >
              <thead>
                <tr>
                  <th style={{ padding: 12 }}>Reserva</th>
                  <th style={{ padding: 12 }}>Solicitante</th>
                  <th style={{ padding: 12 }}>Horário</th>
                  <th style={{ padding: 12 }}>Situação</th>
                  <th style={{ padding: 12 }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {reservasFiltradas.map((r) => {
                  const situacao =
                    r.status === "CANCELADA"
                      ? "Cancelada"
                      : r.ocorrencia_tipo === "NAO_COMPARECEU"
                        ? "Não compareceu"
                        : r.saida_em
                          ? "Finalizada"
                          : r.entrada_em
                            ? "Presente"
                            : "Aguardando entrada";
                  const agora = Date.now();
                  const inicio = new Date(r.inicio).getTime();
                  const fim = new Date(r.fim).getTime();
                  const muitoCedo = agora < inicio - 30 * 60000;
                  const horarioEncerrado = agora > fim;
                  const podeEntrar =
                    !r.entrada_em &&
                    !r.ocorrencia_tipo &&
                    !muitoCedo &&
                    !horarioEncerrado;
                  return (
                    <tr key={r.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                      <td style={{ padding: 12 }}>
                        <strong>
                          #{r.id} · {r.espaco}
                        </strong>
                        <div>
                          <small>{r.participantes} participante(s)</small>
                        </div>
                      </td>
                      <td style={{ padding: 12 }}>{r.solicitante}</td>
                      <td style={{ padding: 12 }}>
                        <small>
                          {formatarData(r.inicio)} até {formatarData(r.fim)}
                        </small>
                      </td>
                      <td style={{ padding: 12 }}>
                        <strong>{situacao}</strong>
                        {r.status === "CANCELADA" && (
                          <div style={{ marginTop: 6 }}>
                            {r.justificativa && (
                              <div>
                                <small>Motivo: {r.justificativa}</small>
                              </div>
                            )}
                            {r.decidido_por_nome && (
                              <div>
                                <small>
                                  Responsável: {r.decidido_por_nome}
                                </small>
                              </div>
                            )}
                            {r.decidido_em && (
                              <div>
                                <small>
                                  Cancelada em: {formatarData(r.decidido_em)}
                                </small>
                              </div>
                            )}
                          </div>
                        )}
                        {r.ocorrencia_justificativa && (
                          <div>
                            <small>Motivo: {r.ocorrencia_justificativa}</small>
                          </div>
                        )}
                        {r.entrada_em && (
                          <div>
                            <small>
                              Entrada: {formatarData(r.entrada_em)} ·{" "}
                              {r.registrado_por}
                            </small>
                          </div>
                        )}
                        {r.saida_em && (
                          <div>
                            <small>
                              Saída: {formatarData(r.saida_em)} ·{" "}
                              {r.saida_registrada_por}
                            </small>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: 12 }}>
                        {r.status === "CANCELADA" ? (
                          <span>Cancelada</span>
                        ) : !podeRegistrar ? (
                          <span>Somente consulta</span>
                        ) : r.ocorrencia_tipo ? (
                          <span>Ausência registrada</span>
                        ) : !r.entrada_em ? (
                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <button
                              className="btn btn-primary"
                              disabled={processando !== null || !podeEntrar}
                              title={
                                muitoCedo
                                  ? "Check-in permitido somente a partir de 30 minutos antes da reserva."
                                  : horarioEncerrado
                                    ? "O horário desta reserva já terminou."
                                    : undefined
                              }
                              onClick={() => {
                                setAcaoPendente({ id: r.id, tipo: "checkin" });
                                setMotivoOcorrencia("");
                              }}
                            >
                              {horarioEncerrado
                                ? "Horário encerrado"
                                : muitoCedo
                                  ? "Aguardando horário"
                                  : "Check-in"}
                            </button>
                            {horarioEncerrado && (
                              <button
                                className="btn btn-secondary"
                                disabled={processando !== null}
                                onClick={() => {
                                  setAcaoPendente({
                                    id: r.id,
                                    tipo: "ausencia",
                                  });
                                  setMotivoOcorrencia("");
                                }}
                              >
                                Não compareceu
                              </button>
                            )}
                            {agora < inicio && (
                              <button
                                className="btn btn-secondary"
                                disabled={processando !== null}
                                onClick={() => {
                                  setAcaoPendente({
                                    id: r.id,
                                    tipo: "cancelar",
                                  });
                                  setMotivoOcorrencia("");
                                }}
                              >
                                Registrar cancelamento
                              </button>
                            )}
                          </div>
                        ) : !r.saida_em ? (
                          <button
                            className="btn btn-secondary"
                            disabled={processando !== null}
                            onClick={() => {
                              setAcaoPendente({ id: r.id, tipo: "checkout" });
                              setMotivoOcorrencia("");
                            }}
                          >
                            Check-out
                          </button>
                        ) : (
                          <span>Concluído</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL APP — SESSÃO, NAVEGAÇÃO E RENDERIZAÇÃO
// ============================================================================

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [recuperandoSenha, setRecuperandoSenha] = useState(false);
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [espacoSelecionado, setEspacoSelecionado] = useState<EspacoSGEC | null>(
    null,
  );

  const [usuario, setUsuario] = useState<UsuarioSGEC | null>(null);
  const [carregandoPerfil, setCarregandoPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState("");

  const role: "admin" | "user" =
    usuario?.perfil === "ADMIN" || usuario?.perfil === "GESTOR"
      ? "admin"
      : "user";

  useEffect(() => {
    let ativo = true;

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, novaSession) => {
        if (!ativo) return;

        setSession(novaSession);

        if (event === "PASSWORD_RECOVERY") {
          setRecuperandoSenha(true);
        }

        setCarregando(false);
      },
    );

    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return;

      setSession(data.session);
      setCarregando(false);
    });

    return () => {
      ativo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let ativo = true;
    setUsuario(null);
    setErroPerfil("");

    if (!session || recuperandoSenha) {
      setCarregandoPerfil(false);
      return () => {
        ativo = false;
      };
    }

    setCarregandoPerfil(true);
    buscarMeuPerfil(session.access_token)
      .then((dados) => {
        if (ativo) {
          setUsuario(dados);
          setScreen("dashboard");
        }
      })
      .catch((erro: unknown) => {
        if (ativo)
          setErroPerfil(
            erro instanceof Error ? erro.message : "Erro ao carregar perfil.",
          );
      })
      .finally(() => {
        if (ativo) setCarregandoPerfil(false);
      });

    return () => {
      ativo = false;
    };
  }, [session?.access_token, recuperandoSenha]);

  // O metadado de cadastro indica apenas uma SOLICITAÇÃO; nunca concede privilégios.
  useEffect(() => {
    if (!session || !usuario || usuario.perfil !== "SOLICITANTE") return;
    const desejado = session.user.user_metadata?.perfil_solicitado;
    if (desejado !== "GESTOR" && desejado !== "RECEPCAO") return;
    let cancelado = false;
    (async () => {
      try {
        const atual = await apiPerfis<{
          solicitacao: SolicitacaoPerfil | null;
        }>(session.access_token, "/perfis/minha-solicitacao");
        if (cancelado || atual.solicitacao) return;
        await apiPerfis(session.access_token, "/perfis/solicitar", {
          method: "POST",
          body: JSON.stringify({ perfil: desejado }),
        });
      } catch (erro) {
        console.error(
          "Não foi possível enviar a solicitação inicial de perfil:",
          erro,
        );
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [session?.access_token, usuario?.id, usuario?.perfil]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Não foi possível sair: " + error.message);
      return;
    }

    setSession(null);
    setUsuario(null);
    setScreen("dashboard");
  }

  if (carregando) {
    return <div>Carregando...</div>;
  }

  if (recuperandoSenha) {
    return (
      <RedefinirSenha
        onConcluir={() => {
          setRecuperandoSenha(false);
          setSession(null);
          setScreen("dashboard");
        }}
      />
    );
  }

  if (!session) {
    return <Login onLogin={() => setScreen("dashboard")} />;
  }

  if (carregandoPerfil || (!usuario && !erroPerfil)) {
    return <div>Carregando perfil do usuário...</div>;
  }

  if (erroPerfil || !usuario) {
    return (
      <main style={{ padding: 32 }}>
        <h2>Não foi possível acessar o SGEC</h2>
        <p role="alert">{erroPerfil || "Perfil não encontrado."}</p>
        <button onClick={handleLogout}>Sair do sistema</button>
      </main>
    );
  }

  const telaAtual = podeAcessarTela(usuario.perfil, screen)
    ? screen
    : "dashboard";
  const navegar = (destino: Screen) => {
    if (podeAcessarTela(usuario.perfil, destino)) {
      if (destino === "reservar" && screen !== "detalhes")
        setEspacoSelecionado(null);
      setScreen(destino);
    }
  };

  const selecionarEspaco = (espaco: EspacoSGEC) => {
    setEspacoSelecionado(espaco);
    navegar("detalhes");
  };
  const reservarEspaco = (espaco: EspacoSGEC) => {
    setEspacoSelecionado(espaco);
    navegar("reservar");
  };

  let content: React.ReactNode;

  if (telaAtual === "recepcao")
    content = (
      <ControleRecepcao token={session.access_token} perfil={usuario.perfil} />
    );
  else if (telaAtual === "usuarios")
    content = (
      <GerenciarUsuarios token={session.access_token} usuarioAtual={usuario} />
    );
  else if (telaAtual === "meu-perfil")
    content = <MinhaFuncao token={session.access_token} usuario={usuario} />;
  else if (telaAtual === "dashboard")
    content = (
      <Dashboard
        key={`${usuario.id}-${usuario.perfil}`}
        role={role}
        go={navegar}
        usuario={usuario}
        token={session.access_token}
      />
    );
  else if (telaAtual === "espacos")
    content = (
      <Catalog
        go={navegar}
        token={session.access_token}
        onSelecionar={selecionarEspaco}
      />
    );
  else if (telaAtual === "detalhes")
    content = (
      <Details
        go={navegar}
        espaco={espacoSelecionado}
        onReservar={reservarEspaco}
      />
    );
  else if (telaAtual === "agenda")
    content = (
      <Agenda
        go={navegar}
        token={session.access_token}
        perfil={usuario.perfil}
      />
    );
  else if (telaAtual === "reservar")
    content = (
      <Reserve
        go={navegar}
        token={session.access_token}
        espacoInicialId={
          espacoSelecionado ? String(espacoSelecionado.id) : undefined
        }
      />
    );
  else if (telaAtual === "reservar-recepcao")
    content = (
      <Reserve go={navegar} token={session.access_token} modoRecepcao={true} />
    );
  else if (telaAtual === "agendamentos")
    content = (
      <MyBookings
        go={navegar}
        token={session.access_token}
        perfil={usuario.perfil}
      />
    );
  else if (telaAtual === "gerenciar")
    content = <Manage token={session.access_token} />;
  else if (telaAtual === "aprovacoes")
    content = <Approvals token={session.access_token} />;
  else content = <Reports token={session.access_token} />;

  return (
    <Shell
      screen={telaAtual}
      setScreen={navegar}
      role={role}
      usuario={usuario}
      onLogout={handleLogout}
      token={session.access_token}
    >
      {content}
    </Shell>
  );
}
