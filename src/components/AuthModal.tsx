import React, { useState } from 'react';
import { tenantService } from '../services/tenant/TenantService';
import { User, Tenant } from '../types/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: User, activeTenant: Tenant | null) => void;
}

const DEMO_PERSONAS = [
  {
    id: 'persona-lucas',
    name: 'Lucas Silveira',
    username: 'lucas_silveira',
    whatsapp: '(11) 98888-7777',
    email: 'lucas@worksound.com',
    role: 'Owner @ WorkSound HQ',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    brandColor: '#ef4444',
    tenantsCount: 3,
    description: 'Acesso total de administrador e proprietário da sede central.'
  },
  {
    id: 'persona-camila',
    name: 'Camila Rocha',
    username: 'camila_rocha',
    whatsapp: '(11) 97777-6666',
    email: 'camila@devstudio.io',
    role: 'Owner @ DevStudio Hub',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    brandColor: '#8b5cf6',
    tenantsCount: 2,
    description: 'Gestora do espaço de desenvolvimento de software e som binaural.'
  },
  {
    id: 'persona-rafael',
    name: 'Rafael Mendonça',
    username: 'rafael_dj',
    whatsapp: '(11) 96666-5555',
    email: 'rafael@cafelounge.com',
    role: 'Owner @ Café & Lounge Bar',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    brandColor: '#f59e0b',
    tenantsCount: 2,
    description: 'Curador de trilhas acústicas e som ambiente para gastronomia.'
  }
];

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [tab, setTab] = useState<'login' | 'register' | 'tenant_code' | 'personas'>('login');
  
  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register fields
  const [username, setUsername] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');

  // Tenant code fields
  const [tenantCode, setTenantCode] = useState('');
  const [guestIdentifier, setGuestIdentifier] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Format WhatsApp input nicely as user types (e.g. (11) 98765-4321)
  const handleWhatsappChange = (val: string) => {
    const digits = val.replace(/\D/g, '');
    let formatted = digits;
    if (digits.length > 2 && digits.length <= 6) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    } else if (digits.length > 6 && digits.length <= 10) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    } else if (digits.length > 10) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
    }
    setWhatsapp(formatted);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim()) {
      setError('Por favor, informe seu Nome de Usuário, WhatsApp ou E-mail.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await tenantService.login(loginIdentifier.trim(), loginPassword);
      onSuccess?.(user, tenantService.getActiveTenant());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha ao autenticar. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !whatsapp.trim() || !registerPassword.trim()) {
      setError('Preencha seu Nome de Usuário, WhatsApp e Senha.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await tenantService.register(
        username.trim(),
        undefined,
        registerPassword,
        workspaceName.trim(),
        username.trim(),
        whatsapp.trim()
      );
      onSuccess?.(user, tenantService.getActiveTenant());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha ao criar conta.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginWithTenantCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantCode.trim()) {
      setError('Informe o código do Workspace / Tenant.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await tenantService.login(guestIdentifier.trim() || 'colaborador@worksound.app', '', tenantCode.trim());
      onSuccess?.(user, tenantService.getActiveTenant());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Código de tenant inválido.');
    } finally {
      setLoading(false);
    }
  };

  const handlePersonaLogin = async (personaEmail: string) => {
    setLoading(true);
    setError(null);
    try {
      const user = await tenantService.login(personaEmail, '123');
      onSuccess?.(user, tenantService.getActiveTenant());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha ao autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#0e0e13] border border-white/10 rounded-3xl shadow-2xl overflow-hidden text-zinc-100 flex flex-col max-h-[92vh]">
        {/* Glow Header Banner */}
        <div className="relative p-6 border-b border-white/10 bg-gradient-to-r from-red-950/40 via-[#161622] to-[#121218] flex items-center justify-between overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex items-center gap-3.5 relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-red-600 to-red-500 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-red-900/40">
              <span className="material-symbols-outlined text-[26px]">headphones</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">WorkSound</h2>
                <span className="text-[10px] bg-red-500/20 text-red-400 font-bold px-2 py-0.5 rounded-full border border-red-500/30">
                  Login & Registro
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">Sua plataforma de streaming e foco para trabalho</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="relative z-10 p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-[#09090d] p-1.5 gap-1 text-xs">
          <button
            onClick={() => { setTab('login'); setError(null); }}
            className={`flex-1 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'login' ? 'bg-red-600 text-white shadow-md shadow-red-950/60' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">login</span>
            Entrar
          </button>
          <button
            onClick={() => { setTab('register'); setError(null); }}
            className={`flex-1 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'register' ? 'bg-red-600 text-white shadow-md shadow-red-950/60' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">person_add</span>
            Criar Conta
          </button>
          <button
            onClick={() => { setTab('tenant_code'); setError(null); }}
            className={`flex-1 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'tenant_code' ? 'bg-red-600 text-white shadow-md shadow-red-950/60' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">vpn_key</span>
            Workspace
          </button>
          <button
            onClick={() => { setTab('personas'); setError(null); }}
            className={`flex-1 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'personas' ? 'bg-red-600 text-white shadow-md shadow-red-950/60' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">groups</span>
            Demos
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-xs flex items-center gap-2.5 animate-shake">
              <span className="material-symbols-outlined text-[20px] text-red-400 shrink-0">error</span>
              <span className="font-medium">{error}</span>
            </div>
          )}

          {/* TAB 1: LOGIN */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Nome de Usuário, WhatsApp ou E-mail
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-zinc-500 text-[19px]">
                    account_circle
                  </span>
                  <input
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Ex: caio_dan ou (11) 98765-4321"
                    required
                    autoFocus
                    className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Senha</label>
                  <span className="text-[11px] text-zinc-500">Demo padrão: 123</span>
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-zinc-500 text-[19px]">
                    lock
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-3 pl-11 pr-11 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-zinc-500 hover:text-zinc-300 p-1"
                  >
                    <span className="material-symbols-outlined text-[19px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 text-white font-bold rounded-2xl text-sm transition-all shadow-lg shadow-red-950/60 flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">login</span>
                    Entrar no WorkSound
                  </>
                )}
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  className="text-xs text-zinc-400 hover:text-red-400 transition-colors"
                >
                  Não tem uma conta? <strong className="text-red-400 underline">Criar conta agora</strong>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: REGISTER (Nome de Usuário, WhatsApp, Senha) */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Nome de Usuário
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-zinc-500 text-[19px]">
                    person
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex: caio_dan ou caio_silva"
                    required
                    autoFocus
                    className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  WhatsApp (Telefone)
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-emerald-500 text-[19px]">
                    chat
                  </span>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => handleWhatsappChange(e.target.value)}
                    placeholder="(11) 98765-4321"
                    required
                    className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">Usado para identificação e recuperação rápida no navegador ou APK.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Senha de Acesso
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3.5 text-zinc-500 text-[19px]">
                    lock
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="Defina uma senha segura"
                    required
                    className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-3 pl-11 pr-11 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-zinc-500 hover:text-zinc-300 p-1"
                  >
                    <span className="material-symbols-outlined text-[19px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Nome do seu Espaço Musical (Opcional)
                </label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="Ex: Minhas Músicas, Estúdio Caio"
                  className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-3 px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-600 text-white font-bold rounded-2xl text-sm transition-all shadow-lg shadow-red-950/60 flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">how_to_reg</span>
                    Criar Conta & Entrar na Home
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 3: TENANT CODE */}
          {tab === 'tenant_code' && (
            <form onSubmit={handleLoginWithTenantCode} className="space-y-4">
              <div className="p-4 bg-red-950/20 border border-red-500/20 rounded-2xl text-xs text-zinc-300 flex items-start gap-3">
                <span className="material-symbols-outlined text-red-400 text-[20px] mt-0.5">vpn_key</span>
                <div>
                  <strong className="text-white block font-semibold mb-1">Acesso Direto por Código de Workspace</strong>
                  Digite o código compartilhado pelo gestor do seu espaço (Ex: <code className="text-red-300 bg-red-950/50 px-1.5 py-0.5 rounded font-mono">WS-HQ2026</code>, <code className="text-purple-300 bg-purple-950/50 px-1.5 py-0.5 rounded font-mono">DEV-7789</code> ou <code className="text-amber-300 bg-amber-950/50 px-1.5 py-0.5 rounded font-mono">COFFEE-404</code>).
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Código do Workspace
                </label>
                <input
                  type="text"
                  value={tenantCode}
                  onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
                  placeholder="EX: WS-HQ2026"
                  required
                  className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-3 px-4 text-center font-mono tracking-widest text-lg font-bold text-red-400 placeholder-zinc-600 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Seu Nome ou WhatsApp (Opcional)
                </label>
                <input
                  type="text"
                  value={guestIdentifier}
                  onChange={(e) => setGuestIdentifier(e.target.value)}
                  placeholder="Seu nome ou WhatsApp"
                  className="w-full bg-[#15151e] border border-white/10 rounded-2xl py-2.5 px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-2xl text-sm transition-all shadow-lg shadow-red-950/60 flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">vpn_key</span>
                    Entrar no Workspace
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 4: DEMO PERSONAS */}
          {tab === 'personas' && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-400">
                Selecione uma conta de teste com 1 clique para explorar o aplicativo:
              </p>

              {DEMO_PERSONAS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handlePersonaLogin(p.email)}
                  disabled={loading}
                  className="w-full p-3.5 bg-[#15151e] hover:bg-[#1f1f2b] border border-white/10 hover:border-white/20 rounded-2xl flex items-center gap-3 text-left transition-all active:scale-98 group"
                >
                  <img
                    src={p.avatar}
                    alt={p.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-white/10 shadow-sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white group-hover:text-red-400 transition-colors truncate">
                        {p.name}
                      </h4>
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                        style={{ backgroundColor: `${p.brandColor}20`, color: p.brandColor }}
                      >
                        {p.tenantsCount} Espaços
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-zinc-300 mt-0.5 truncate">
                      @{p.username} • {p.whatsapp}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1">{p.description}</p>
                  </div>
                  <span className="material-symbols-outlined text-zinc-500 group-hover:text-white transition-colors text-[20px]">
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
