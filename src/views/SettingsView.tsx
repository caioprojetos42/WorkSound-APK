import React, { useState, useEffect, useRef } from 'react';
import { AppSettings } from '../types/music';
import { User, Tenant } from '../types/auth';
import { offlineStorage } from '../storage/OfflineStorage';
import { tenantService } from '../services/tenant/TenantService';

interface SettingsViewProps {
  onBack: () => void;
  onThemeChange?: (theme: 'black_red' | 'white_blue' | 'black_purple') => void;
  onAvatarChange?: (avatarUrl: string) => void;
  user?: User | null;
  activeTenant?: Tenant | null;
  onOpenTenantSwitcher?: () => void;
  onOpenTenantManagement?: (tenant: Tenant) => void;
  onOpenAuthModal?: () => void;
}

const PRESET_AVATARS = [
  { id: 'av1', name: 'Cyberpunk Girl', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80' },
  { id: 'av2', name: 'Futuristic DJ', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80' },
  { id: 'av3', name: 'Neon Cyber', url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80' },
  { id: 'av4', name: 'Space Astro', url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80' },
  { id: 'av5', name: 'Synth Wave', url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&auto=format&fit=crop&q=80' }
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  onBack,
  onThemeChange,
  onAvatarChange,
  user,
  activeTenant,
  onOpenTenantSwitcher,
  onOpenTenantManagement,
  onOpenAuthModal
}) => {
  const [settings, setSettings] = useState<AppSettings>({
    audioQuality: 'high',
    storageLimitGB: 10,
    wifiOnlyDownloads: true,
    autoplay: true,
    userName: 'Lucas',
    userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    theme: 'black_red'
  });

  const [message, setMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const res = await offlineStorage.getSettings();
    setSettings(res);
  };

  const handleUpdate = async (partial: Partial<AppSettings>) => {
    const updated = await offlineStorage.saveSettings(partial);
    setSettings(updated);
    if (partial.theme && onThemeChange) {
      onThemeChange(partial.theme);
    }
    if (partial.userAvatar && onAvatarChange) {
      onAvatarChange(partial.userAvatar);
    }
    showMessage('Configurações salvas!');
  };

  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 2500);
  };

  const handleCopyTenantCode = () => {
    if (!activeTenant?.code) return;
    navigator.clipboard.writeText(activeTenant.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('A imagem é muito grande. Escolha uma foto com até 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        handleUpdate({ userAvatar: dataUrl });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearDownloads = async () => {
    if (confirm('Tem certeza de que deseja apagar todas as faixas salvas offline?')) {
      await offlineStorage.clearDownloads();
      showMessage('Downloads offline apagados.');
    }
  };

  const handleClearHistory = async () => {
    if (confirm('Tem certeza de que deseja apagar o histórico de reprodução?')) {
      await offlineStorage.clearHistory();
      showMessage('Histórico limpo com sucesso.');
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-32 pt-4 px-4 md:px-8 max-w-[800px] mx-auto w-full text-gray-200">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 -ml-2 text-gray-400 hover:text-white rounded-full transition-colors"
        >
          <span className="material-symbols-outlined text-[28px]">arrow_back</span>
        </button>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">ORGANIZAÇÃO & CONTA</span>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">Configurações & Multitenant</h1>
        </div>
      </div>

      {message && (
        <div className="bg-red-600/20 border border-red-500/40 p-3.5 rounded-2xl text-center text-sm font-semibold text-red-300 animate-fade-in-up shadow-lg shadow-red-900/20">
          {message}
        </div>
      )}

      {/* MULTI-TENANT WORKSPACE CARD */}
      <section className="bg-gradient-to-b from-[#181824] to-[#12121a] border border-white/10 rounded-2xl p-6 flex flex-col gap-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-red-400">corporate_fare</span>
            Workspace Ativo & Governança Multitenant
          </h2>
          <button
            onClick={onOpenTenantSwitcher}
            className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 bg-red-600/10 px-3 py-1.5 rounded-xl border border-red-500/20 hover:border-red-500/40 transition-all active:scale-95"
          >
            <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            Alternar Espaço ({user?.tenants?.length || 1})
          </button>
        </div>

        {activeTenant ? (
          <div className="bg-white/[0.03] p-4 rounded-xl border border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shrink-0"
                style={{ backgroundColor: activeTenant.brandColor || '#ef4444' }}
              >
                {activeTenant.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">{activeTenant.name}</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-white/10 text-zinc-300">
                    {activeTenant.plan}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">{activeTenant.description || 'Workspace corporativo de música'}</p>
                <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-400">
                  <span className="text-red-400 font-bold uppercase text-[10px]">
                    Seu papel: {activeTenant.role || 'Owner'}
                  </span>
                  <span>•</span>
                  <span>{activeTenant.memberCount || 1} membros</span>
                  <span>•</span>
                  <span className="font-mono text-zinc-300">Código: {activeTenant.code}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={handleCopyTenantCode}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border border-white/10"
                title="Copiar código para convidar membros"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {copiedCode ? 'done' : 'content_copy'}
                </span>
                {copiedCode ? 'Copiado!' : 'Código'}
              </button>

              {(activeTenant.role === 'owner' || activeTenant.role === 'admin') && onOpenTenantManagement && (
                <button
                  onClick={() => onOpenTenantManagement(activeTenant)}
                  className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-red-950/50"
                >
                  <span className="material-symbols-outlined text-[16px]">manage_accounts</span>
                  Gerenciar Membros
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 bg-white/[0.02] rounded-xl text-center text-xs text-zinc-400">
            Nenhum workspace selecionado.
          </div>
        )}

        <div className="flex items-center justify-between pt-1 border-t border-white/5 text-xs">
          <span className="text-zinc-400">
            Usuário atual: <strong className="text-white">{user?.email || 'lucas@worksound.com'}</strong>
          </span>
          <button
            onClick={onOpenAuthModal}
            className="text-red-400 hover:text-red-300 font-semibold flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">switch_account</span>
            Trocar Usuário / Personas
          </button>
        </div>
      </section>

      {/* User Profile Settings & Custom Photo */}
      <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col gap-6 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <span className="material-symbols-outlined text-red-400">account_circle</span>
          Perfil do Usuário & Avatar
        </h2>

        {/* Current Avatar Display & Upload */}
        <div className="flex flex-col sm:flex-row items-center gap-5 bg-white/[0.02] p-4 rounded-xl border border-white/5">
          <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-red-500/60 shadow-[0_0_20px_rgba(239,68,68,0.4)] shrink-0 group">
            <img
              src={settings.userAvatar || PRESET_AVATARS[0].url}
              alt="Avatar do usuário"
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold gap-1"
            >
              <span className="material-symbols-outlined text-[20px]">photo_camera</span>
              Alterar
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2 w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-white">{settings.userName || 'Usuário WorkSound'}</p>
                <p className="text-xs text-gray-400">Escolha uma foto do seu dispositivo ou selecione um avatar</p>
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-900/30 transition-all active:scale-95 flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">upload_file</span>
                Enviar Foto
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Avatar Presets Grid */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-2">
            Avatares Estilosos Recomendados
          </label>
          <div className="grid grid-cols-5 gap-3">
            {PRESET_AVATARS.map((av) => (
              <button
                key={av.id}
                onClick={() => handleUpdate({ userAvatar: av.url })}
                className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all active:scale-95 ${
                  settings.userAvatar === av.url
                    ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.6)] scale-105'
                    : 'border-white/10 opacity-70 hover:opacity-100 hover:border-white/30'
                }`}
                title={av.name}
              >
                <img src={av.url} alt={av.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* User Name Input */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">
            Seu Nome no App
          </label>
          <input
            type="text"
            value={settings.userName}
            onChange={(e) => handleUpdate({ userName: e.target.value })}
            placeholder="Digite seu nome..."
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500 transition-colors"
          />
        </div>
      </section>

      {/* Theme & Design Appearance */}
      <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <span className="material-symbols-outlined text-red-400">palette</span>
          Tema & Estilo Visual Futurista
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Preto & Vermelho */}
          <button
            onClick={() => handleUpdate({ theme: 'black_red' })}
            className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all text-left ${
              settings.theme === 'black_red' || !settings.theme
                ? 'bg-gradient-to-br from-red-950/60 to-black border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.4)]'
                : 'bg-white/[0.02] border-white/10 hover:border-white/30'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-red-600 border border-white/30" />
              <span className="w-4 h-4 rounded-full bg-black border border-white/30" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Preto e Vermelho</p>
              <p className="text-[11px] text-gray-400">Cyberpunk Red Dark</p>
            </div>
          </button>

          {/* Branco & Azul */}
          <button
            onClick={() => handleUpdate({ theme: 'white_blue' })}
            className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all text-left ${
              settings.theme === 'white_blue'
                ? 'bg-gradient-to-br from-blue-900/60 to-slate-900 border-cyan-400 shadow-[0_0_20px_rgba(56,189,248,0.4)]'
                : 'bg-white/[0.02] border-white/10 hover:border-white/30'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-cyan-400 border border-white/30" />
              <span className="w-4 h-4 rounded-full bg-blue-600 border border-white/30" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Branco e Azul</p>
              <p className="text-[11px] text-gray-400">Futuristic Sky Light</p>
            </div>
          </button>

          {/* Preto & Roxo */}
          <button
            onClick={() => handleUpdate({ theme: 'black_purple' })}
            className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all text-left ${
              settings.theme === 'black_purple'
                ? 'bg-gradient-to-br from-purple-950/60 to-black border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.4)]'
                : 'bg-white/[0.02] border-white/10 hover:border-white/30'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-purple-600 border border-white/30" />
              <span className="w-4 h-4 rounded-full bg-indigo-600 border border-white/30" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Preto e Roxo</p>
              <p className="text-[11px] text-gray-400">Obsidian Neon Violet</p>
            </div>
          </button>
        </div>
      </section>

      {/* Audio & Downloads Settings */}
      <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col gap-6 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <span className="material-symbols-outlined text-red-400">graphic_eq</span>
          Áudio & Downloads
        </h2>

        {/* Audio Quality */}
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm font-semibold text-white">Qualidade de Áudio</p>
            <p className="text-xs text-gray-400">Ajuste a taxa de amostragem de streaming</p>
          </div>
          <select
            value={settings.audioQuality}
            onChange={(e) => handleUpdate({ audioQuality: e.target.value as any })}
            className="bg-[#080305] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
          >
            <option value="normal">Normal (128 kbps)</option>
            <option value="high">Alta (256 kbps)</option>
            <option value="very_high">Muito Alta (320 kbps)</option>
          </select>
        </div>

        {/* Wi-Fi Only Downloads */}
        <div className="flex justify-between items-center border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-semibold text-white">Baixar Somente por Wi-Fi</p>
            <p className="text-xs text-gray-400">Economiza dados de rede móvel durante downloads</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.wifiOnlyDownloads}
              onChange={(e) => handleUpdate({ wifiOnlyDownloads: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600" />
          </label>
        </div>

        {/* Offline Storage Limit Slider */}
        <div className="border-t border-white/10 pt-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-semibold text-white">Limite de Armazenamento Offline</span>
            <span className="text-red-400 font-bold">{settings.storageLimitGB} GB</span>
          </div>
          <input
            type="range"
            min={2}
            max={30}
            step={1}
            value={settings.storageLimitGB}
            onChange={(e) => handleUpdate({ storageLimitGB: parseInt(e.target.value) })}
            className="w-full accent-red-500"
          />
          <div className="flex justify-between text-[10px] text-gray-400">
            <span>2 GB</span>
            <span>10 GB (Padrão)</span>
            <span>30 GB</span>
          </div>
        </div>

        {/* Autoplay */}
        <div className="flex justify-between items-center border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-semibold text-white">Reprodução Automática</p>
            <p className="text-xs text-gray-400">Continuar tocando faixas recomendadas após a fila</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoplay}
              onChange={(e) => handleUpdate({ autoplay: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600" />
          </label>
        </div>
      </section>

      {/* Storage & Memory Management */}
      <section className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <span className="material-symbols-outlined text-red-400">sd_card</span>
          Limpeza & Armazenamento
        </h2>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={handleClearDownloads}
            className="flex-1 py-2.5 px-4 bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
            Limpar Downloads Offline
          </button>

          <button
            onClick={handleClearHistory}
            className="flex-1 py-2.5 px-4 bg-white/[0.04] border border-white/10 text-white hover:bg-white/10 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">history_toggle_off</span>
            Limpar Histórico
          </button>
        </div>
      </section>

      {/* App Info & Licensing */}
      <section className="text-center text-xs text-gray-400 space-y-2 py-4">
        <p className="font-mono font-bold text-white">WorkSound Vrs 1.2</p>
        <p>Músicas fornecidas através da <strong>YouTube & Audius API</strong>.</p>
      </section>
    </div>
  );
};
