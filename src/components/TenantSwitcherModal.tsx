import React, { useState } from 'react';
import { tenantService } from '../services/tenant/TenantService';
import { User, Tenant, TenantPlan } from '../types/auth';

interface TenantSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  activeTenant: Tenant | null;
  onManageTenant?: (tenant: Tenant) => void;
  onOpenAuth?: () => void;
}

export const TenantSwitcherModal: React.FC<TenantSwitcherModalProps> = ({
  isOpen,
  onClose,
  user,
  activeTenant,
  onManageTenant,
  onOpenAuth
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [newTenantName, setNewTenantName] = useState('');
  const [newTenantDesc, setNewTenantDesc] = useState('');
  const [newTenantColor, setNewTenantColor] = useState('#ef4444');
  const [newTenantPlan, setNewTenantPlan] = useState<TenantPlan>('pro');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSwitchTenant = async (tenantId: string) => {
    setLoading(true);
    setError(null);
    try {
      await tenantService.switchTenant(tenantId);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha ao trocar de espaço.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantName.trim()) {
      setError('Informe o nome do novo workspace.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await tenantService.createTenant({
        name: newTenantName.trim(),
        description: newTenantDesc.trim(),
        brandColor: newTenantColor,
        plan: newTenantPlan
      });
      setIsCreating(false);
      setNewTenantName('');
      setNewTenantDesc('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha ao criar workspace.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) {
      setError('Informe o código do tenant.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await tenantService.joinTenantByCode(joinCode.trim());
      setIsJoining(false);
      setJoinCode('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Código inválido.');
    } finally {
      setLoading(false);
    }
  };

  const COLOR_OPTIONS = [
    { label: 'Vermelho Sound', value: '#ef4444' },
    { label: 'Roxo Deep Focus', value: '#8b5cf6' },
    { label: 'Azul Coding', value: '#3b82f6' },
    { label: 'Âmbar Lounge', value: '#f59e0b' },
    { label: 'Esmeralda Studio', value: '#10b981' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#121217] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-zinc-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg"
              style={{ backgroundColor: activeTenant?.brandColor || '#ef4444' }}
            >
              <span className="material-symbols-outlined text-[24px]">workspaces</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Workspaces & Organizações</h2>
              <p className="text-xs text-zinc-400">
                Conectado como <strong className="text-zinc-200">{user?.name || 'Visitante'}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* Form: Create Tenant */}
          {isCreating ? (
            <form onSubmit={handleCreateTenant} className="space-y-4 bg-[#181822] p-4 rounded-xl border border-white/10 animate-fade-in">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-red-500 text-[18px]">add_circle</span>
                  Criar Novo Workspace / Tenant
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Cancelar
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome do Workspace</label>
                <input
                  type="text"
                  value={newTenantName}
                  onChange={(e) => setNewTenantName(e.target.value)}
                  placeholder="Ex: Studio Alpha, Agência Beat, etc."
                  required
                  className="w-full bg-[#121217] border border-white/10 rounded-xl py-2 px-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Descrição do Espaço</label>
                <input
                  type="text"
                  value={newTenantDesc}
                  onChange={(e) => setNewTenantDesc(e.target.value)}
                  placeholder="Ex: Espaço musical para o time de design e foco criativo"
                  className="w-full bg-[#121217] border border-white/10 rounded-xl py-2 px-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Cor da Identidade Visual</label>
                <div className="flex items-center gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setNewTenantColor(c.value)}
                      className={`w-8 h-8 rounded-xl transition-all flex items-center justify-center ${
                        newTenantColor === c.value ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                    >
                      {newTenantColor === c.value && (
                        <span className="material-symbols-outlined text-white text-[16px]">check</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Plano do Workspace</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewTenantPlan('pro')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      newTenantPlan === 'pro'
                        ? 'border-red-500 bg-red-500/10 text-white font-semibold'
                        : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold text-red-400">Plano Pro</div>
                    <div className="text-[10px] text-zinc-400">Até 25 membros + som HQ</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewTenantPlan('enterprise')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      newTenantPlan === 'enterprise'
                        ? 'border-purple-500 bg-purple-500/10 text-white font-semibold'
                        : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold text-purple-400">Enterprise</div>
                    <div className="text-[10px] text-zinc-400">Membros ilimitados + Auditoria</div>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-2"
              >
                {loading ? 'Criando...' : 'Salvar e Inicializar Workspace'}
              </button>
            </form>
          ) : isJoining ? (
            /* Form: Join with Code */
            <form onSubmit={handleJoinCode} className="space-y-4 bg-[#181822] p-4 rounded-xl border border-white/10 animate-fade-in">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-purple-400 text-[18px]">vpn_key</span>
                  Entrar em Workspace por Código
                </h3>
                <button
                  type="button"
                  onClick={() => setIsJoining(false)}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Cancelar
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Código de Convite do Workspace
                </label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="EX: WS-HQ2026"
                  required
                  className="w-full bg-[#121217] border border-white/10 rounded-xl py-2.5 px-3 font-mono font-bold tracking-widest text-center text-sm text-red-400 placeholder-zinc-600 focus:outline-none focus:border-red-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-2"
              >
                {loading ? 'Entrando...' : 'Confirmar e Ingressar no Tenant'}
              </button>
            </form>
          ) : (
            /* Workspaces List */
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  Seus Espaços Cadastrados ({user?.tenants?.length || 0})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setIsCreating(true); setIsJoining(false); }}
                    className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 font-semibold"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    Novo
                  </button>
                  <button
                    onClick={() => { setIsJoining(true); setIsCreating(false); }}
                    className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 font-semibold"
                  >
                    <span className="material-symbols-outlined text-[16px]">key</span>
                    Código
                  </button>
                </div>
              </div>

              {user?.tenants && user.tenants.length > 0 ? (
                user.tenants.map((t) => {
                  const isActive = activeTenant?.id === t.id;
                  const isOwnerOrAdmin = t.role === 'owner' || t.role === 'admin';

                  return (
                    <div
                      key={t.id}
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isActive
                          ? 'bg-red-950/20 border-red-500/50 shadow-md'
                          : 'bg-[#181822] hover:bg-[#20202c] border-white/5 hover:border-white/15'
                      }`}
                    >
                      <button
                        onClick={() => handleSwitchTenant(t.id)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0"
                          style={{ backgroundColor: t.brandColor || '#ef4444' }}
                        >
                          {t.name.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className={`text-sm font-bold truncate ${isActive ? 'text-white' : 'text-zinc-200'}`}>
                              {t.name}
                            </h4>
                            {isActive && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" title="Ativo no momento"></span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-zinc-400">
                            <span className="uppercase font-semibold text-zinc-300 bg-white/10 px-1.5 py-0.5 rounded text-[9px]">
                              {t.role || 'Member'}
                            </span>
                            <span>•</span>
                            <span className="capitalize">{t.plan || 'pro'}</span>
                            <span>•</span>
                            <span>{t.memberCount || 1} membros</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isOwnerOrAdmin && onManageTenant && (
                          <button
                            onClick={() => {
                              onManageTenant(t);
                              onClose();
                            }}
                            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                            title="Gerenciar membros e configurações do workspace"
                          >
                            <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
                          </button>
                        )}
                        {!isActive && (
                          <button
                            onClick={() => handleSwitchTenant(t.id)}
                            className="px-2.5 py-1 text-xs bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors font-medium"
                          >
                            Alternar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center text-zinc-500 bg-[#181822] rounded-xl border border-white/5">
                  <p className="text-xs">Nenhum workspace associado.</p>
                </div>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <button
              onClick={() => {
                onOpenAuth?.();
                onClose();
              }}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">switch_account</span>
              Trocar Conta / Personas
            </button>
            <button
              onClick={() => {
                tenantService.logout();
                onClose();
              }}
              className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">logout</span>
              Sair
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
