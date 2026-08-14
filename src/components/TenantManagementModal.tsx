import React, { useState, useEffect } from 'react';
import { tenantService } from '../services/tenant/TenantService';
import { Tenant, TenantMember, TenantActivity, TenantRole } from '../types/auth';

interface TenantManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: Tenant | null;
}

export const TenantManagementModal: React.FC<TenantManagementModalProps> = ({
  isOpen,
  onClose,
  tenant
}) => {
  const [tab, setTab] = useState<'members' | 'settings' | 'activity'>('members');
  const [members, setMembers] = useState<TenantMember[]>([]);
  const [activities, setActivities] = useState<TenantActivity[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TenantRole>('listener');
  const [copiedCode, setCopiedCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Settings State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [brandColor, setBrandColor] = useState('#ef4444');
  const [focusMode, setFocusMode] = useState<'intense' | 'balanced' | 'chill'>('balanced');
  const [allowUploads, setAllowUploads] = useState(true);
  const [enforceVolume, setEnforceVolume] = useState(false);

  useEffect(() => {
    if (isOpen && tenant) {
      setName(tenant.name);
      setDescription(tenant.description || '');
      setBrandColor(tenant.brandColor || '#ef4444');
      setFocusMode(tenant.settings?.audioFocusMode || 'balanced');
      setAllowUploads(tenant.settings?.allowMemberUploads ?? true);
      setEnforceVolume(tenant.settings?.enforceAmbientVolume ?? false);

      loadMembers();
      loadActivities();
    }
  }, [isOpen, tenant]);

  const loadMembers = async () => {
    if (!tenant) return;
    const list = await tenantService.getMembers(tenant.id);
    setMembers(list);
  };

  const loadActivities = async () => {
    if (!tenant) return;
    const acts = await tenantService.getActivityLog(tenant.id);
    setActivities(acts);
  };

  const showStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  if (!isOpen || !tenant) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(tenant.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setLoading(true);
    try {
      await tenantService.inviteMember(inviteEmail.trim(), inviteRole, tenant.id);
      setInviteEmail('');
      await loadMembers();
      showStatus(`Convite enviado com sucesso para ${inviteEmail}!`);
    } catch (err: any) {
      showStatus(err.message || 'Falha ao convidar.');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (memberId: string, role: TenantRole) => {
    try {
      await tenantService.updateMemberRole(memberId, role, tenant.id);
      await loadMembers();
      showStatus('Papel do membro atualizado!');
    } catch (err: any) {
      showStatus(err.message || 'Falha ao atualizar papel.');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (confirm('Tem certeza de que deseja remover este membro do workspace?')) {
      try {
        await tenantService.removeMember(memberId, tenant.id);
        await loadMembers();
        showStatus('Membro removido do workspace.');
      } catch (err: any) {
        showStatus(err.message || 'Falha ao remover.');
      }
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await tenantService.updateTenantSettings(
        {
          audioFocusMode: focusMode,
          allowMemberUploads: allowUploads,
          enforceAmbientVolume: enforceVolume
        },
        {
          name: name.trim(),
          description: description.trim(),
          brandColor
        },
        tenant.id
      );
      showStatus('Configurações do workspace salvas com sucesso!');
    } catch (err: any) {
      showStatus(err.message || 'Falha ao salvar configurações.');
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
      <div className="relative w-full max-w-2xl bg-[#121217] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-zinc-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg"
              style={{ backgroundColor: tenant.brandColor || '#ef4444' }}
            >
              {tenant.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">{tenant.name}</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-white/10 text-zinc-300">
                  {tenant.plan}
                </span>
              </div>
              <p className="text-xs text-zinc-400">Gestão e Governança Multitenant</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-[#0d0d11] p-1.5 gap-1 text-xs">
          <button
            onClick={() => setTab('members')}
            className={`flex-1 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-1.5 ${
              tab === 'members' ? 'bg-red-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">group</span>
            Membros ({members.length})
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`flex-1 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-1.5 ${
              tab === 'settings' ? 'bg-red-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">tune</span>
            Políticas & Áudio
          </button>
          <button
            onClick={() => setTab('activity')}
            className={`flex-1 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-1.5 ${
              tab === 'activity' ? 'bg-red-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">history</span>
            Auditoria & Logs
          </button>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div className="mx-6 mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2 animate-fade-in">
            <span className="material-symbols-outlined text-[18px]">info</span>
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* TAB 1: MEMBERS */}
          {tab === 'members' && (
            <div className="space-y-6">
              {/* Invite Code Card */}
              <div className="p-4 bg-[#181822] border border-white/10 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    Código de Convite do Tenant
                  </div>
                  <div className="text-lg font-mono font-bold text-red-400 tracking-wider mt-0.5">
                    {tenant.code}
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    Qualquer colaborador pode usar este código para entrar diretamente neste espaço.
                  </p>
                </div>
                <button
                  onClick={handleCopyCode}
                  className="px-3.5 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {copiedCode ? 'done' : 'content_copy'}
                  </span>
                  {copiedCode ? 'Copiado!' : 'Copiar Código'}
                </button>
              </div>

              {/* Invite by Email */}
              <form onSubmit={handleInvite} className="space-y-3 bg-[#181822] p-4 rounded-xl border border-white/10">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-red-400 text-[16px]">person_add</span>
                  Convidar Novo Membro por E-mail
                </h3>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="email.colaborador@empresa.com"
                    required
                    className="flex-1 bg-[#121217] border border-white/10 rounded-xl py-2 px-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as TenantRole)}
                    className="bg-[#121217] border border-white/10 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="listener">Ouvinte (Listener)</option>
                    <option value="curator">Curador de Playlists</option>
                    <option value="admin">Administrador</option>
                    <option value="owner">Proprietário (Owner)</option>
                  </select>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1"
                  >
                    Convidar
                  </button>
                </div>
              </form>

              {/* Members List */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  Membros Ativos ({members.length})
                </span>
                <div className="space-y-2">
                  {members.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 bg-[#181822] border border-white/5 rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={m.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                          alt={m.name}
                          className="w-9 h-9 rounded-xl object-cover border border-white/10"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-white truncate">{m.name}</span>
                            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded font-medium">
                              Ativo
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">{m.email}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.id, e.target.value as TenantRole)}
                          className="bg-[#121217] border border-white/10 rounded-lg py-1 px-2 text-xs text-zinc-200 focus:outline-none focus:border-red-500 uppercase font-semibold text-[10px]"
                        >
                          <option value="owner">Owner</option>
                          <option value="admin">Admin</option>
                          <option value="curator">Curator</option>
                          <option value="listener">Listener</option>
                        </select>
                        <button
                          onClick={() => handleRemoveMember(m.id)}
                          className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          title="Remover membro"
                        >
                          <span className="material-symbols-outlined text-[18px]">person_remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SETTINGS */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Nome do Workspace</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#181822] border border-white/10 rounded-xl py-2 px-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Descrição</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#181822] border border-white/10 rounded-xl py-2 px-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Cor de Marca do Workspace</label>
                <div className="flex items-center gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setBrandColor(c.value)}
                      className={`w-8 h-8 rounded-xl transition-all flex items-center justify-center ${
                        brandColor === c.value ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                    >
                      {brandColor === c.value && (
                        <span className="material-symbols-outlined text-white text-[16px]">check</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Modo Padrão de Foco Sonoro</label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setFocusMode('chill')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      focusMode === 'chill' ? 'border-amber-500 bg-amber-500/10 text-amber-300 font-bold' : 'border-white/10 bg-white/5 text-zinc-400'
                    }`}
                  >
                    ☕ Chill / Lo-fi
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusMode('balanced')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      focusMode === 'balanced' ? 'border-red-500 bg-red-500/10 text-red-300 font-bold' : 'border-white/10 bg-white/5 text-zinc-400'
                    }`}
                  >
                    ⚖️ Equilibrado
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusMode('intense')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      focusMode === 'intense' ? 'border-purple-500 bg-purple-500/10 text-purple-300 font-bold' : 'border-white/10 bg-white/5 text-zinc-400'
                    }`}
                  >
                    ⚡ Foco Intenso
                  </button>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 p-3 bg-[#181822] rounded-xl border border-white/5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowUploads}
                    onChange={(e) => setAllowUploads(e.target.checked)}
                    className="w-4 h-4 rounded text-red-600 focus:ring-0 focus:outline-none"
                  />
                  <div className="text-xs">
                    <strong className="text-white block font-semibold">Permitir importação de áudio pelos membros</strong>
                    <span className="text-zinc-400 text-[11px]">Membros podem adicionar faixas locais aos repositórios do tenant.</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-[#181822] rounded-xl border border-white/5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enforceVolume}
                    onChange={(e) => setEnforceVolume(e.target.checked)}
                    className="w-4 h-4 rounded text-red-600 focus:ring-0 focus:outline-none"
                  />
                  <div className="text-xs">
                    <strong className="text-white block font-semibold">Limitar teto de volume ambiente corporativo</strong>
                    <span className="text-zinc-400 text-[11px]">Evita distorções acústicas em salas compartilhadas.</span>
                  </div>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl text-sm transition-all shadow-md mt-4"
              >
                {loading ? 'Salvando...' : 'Atualizar Políticas do Workspace'}
              </button>
            </form>
          )}

          {/* TAB 3: ACTIVITY LOGS */}
          {tab === 'activity' && (
            <div className="space-y-3">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Trilha de Auditoria do Tenant ({activities.length})
              </span>

              {activities.length > 0 ? (
                <div className="space-y-2">
                  {activities.map((a) => (
                    <div
                      key={a.id}
                      className="p-3 bg-[#181822] border border-white/5 rounded-xl flex items-start gap-3 text-xs"
                    >
                      <img
                        src={a.userAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                        alt={a.userName}
                        className="w-8 h-8 rounded-xl object-cover border border-white/10 mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-white font-semibold truncate">{a.userName}</strong>
                          <span className="text-[10px] text-zinc-500">
                            {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-zinc-300 mt-0.5">{a.details}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-zinc-500 bg-[#181822] rounded-xl border border-white/5">
                  <span className="material-symbols-outlined text-[32px] mb-1">history_edu</span>
                  <p className="text-xs">Nenhum evento registrado ainda neste workspace.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
