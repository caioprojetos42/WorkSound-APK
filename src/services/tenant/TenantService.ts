import { User, Tenant, TenantMember, TenantActivity, TenantSettings, TenantRole, TenantPlan } from '../../types/auth';

type AuthListener = (user: User | null, activeTenant: Tenant | null) => void;

class TenantService {
  private user: User | null = null;
  private activeTenant: Tenant | null = null;
  private listeners: Set<AuthListener> = new Set();
  private isOffline = !navigator.onLine;

  constructor() {
    this.initSession();

    window.addEventListener('online', () => {
      this.isOffline = false;
      this.refreshSession();
    });
    window.addEventListener('offline', () => {
      this.isOffline = true;
    });
  }

  private async initSession() {
    try {
      const savedUserStr = localStorage.getItem('worksound_auth_user');
      const savedTenantStr = localStorage.getItem('worksound_active_tenant');

      if (savedUserStr) {
        this.user = JSON.parse(savedUserStr);
      }
      if (savedTenantStr) {
        this.activeTenant = JSON.parse(savedTenantStr);
      }

      // If user exists, try refreshing from server
      if (this.user?.id && !this.isOffline) {
        await this.refreshSession();
      } else if (!this.user) {
        // Log in default user (Lucas) initially
        await this.login('lucas@worksound.com', '123');
      }
    } catch (err) {
      console.warn('Failed restoring tenant session from localStorage:', err);
    }
  }

  public subscribe(listener: AuthListener): () => void {
    this.listeners.add(listener);
    listener(this.user, this.activeTenant);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((listener) => listener(this.user, this.activeTenant));
  }

  private persistSession() {
    if (this.user) {
      localStorage.setItem('worksound_auth_user', JSON.stringify(this.user));
    } else {
      localStorage.removeItem('worksound_auth_user');
    }

    if (this.activeTenant) {
      localStorage.setItem('worksound_active_tenant', JSON.stringify(this.activeTenant));
    } else {
      localStorage.removeItem('worksound_active_tenant');
    }
  }

  public getUser(): User | null {
    return this.user;
  }

  public getCurrentUser(): User | null {
    return this.user;
  }

  public getActiveTenant(): Tenant | null {
    return this.activeTenant;
  }

  public async refreshSession(): Promise<User | null> {
    if (!this.user?.id || this.isOffline) return this.user;
    try {
      const res = await fetch(`/api/auth/me?userId=${this.user.id}`);
      if (res.ok) {
        const data = await res.json();
        this.user = data;
        this.activeTenant = data.activeTenant || (data.tenants && data.tenants[0]) || null;
        this.persistSession();
        this.notify();
        return this.user;
      }
    } catch (err) {
      console.warn('Could not refresh session online:', err);
    }
    return this.user;
  }

  public async login(
    identifier: string,
    password?: string,
    tenantCode?: string
  ): Promise<User> {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, email: identifier, password, tenantCode })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Falha no login');
      }

      const data = await res.json();
      this.user = data;
      this.activeTenant = data.activeTenant || (data.tenants && data.tenants[0]) || null;
      this.persistSession();
      this.notify();
      return this.user!;
    } catch (err: any) {
      // Offline fallback: if network down, synthesize/find persona offline
      if (this.isOffline || err.message?.includes('Failed to fetch')) {
        const fallbackTenant: Tenant = {
          id: tenantCode ? `tenant-${tenantCode.toLowerCase()}` : 'tenant-offline-ws',
          name: tenantCode ? `Workspace (${tenantCode.toUpperCase()})` : 'WorkSound Offline Workspace',
          slug: 'offline-ws',
          code: tenantCode || 'OFFLINE-01',
          plan: 'pro',
          logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80',
          description: 'Sessão local operando em modo offline.',
          brandColor: '#ef4444',
          role: 'owner',
          memberCount: 1,
          createdAt: new Date().toISOString()
        };

        const cleanDigits = (identifier || '').replace(/\D/g, '');
        const isPhone = /^\d+$/.test(cleanDigits) && cleanDigits.length >= 8;
        const cleanName = identifier.split('@')[0] || 'Usuário';

        this.user = {
          id: `user-offline-${cleanName.toLowerCase()}`,
          username: isPhone ? `user_${cleanDigits.slice(-4)}` : cleanName.toLowerCase().replace(/\s+/g, '_'),
          whatsapp: isPhone ? cleanDigits : undefined,
          email: identifier.includes('@') ? identifier : `${cleanName.toLowerCase()}@worksound.app`,
          name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
          activeTenantId: fallbackTenant.id,
          tenants: [fallbackTenant],
          createdAt: new Date().toISOString()
        };
        this.activeTenant = fallbackTenant;
        this.persistSession();
        this.notify();
        return this.user;
      }
      throw err;
    }
  }

  public async register(
    name: string,
    email?: string,
    password?: string,
    workspaceName?: string,
    username?: string,
    whatsapp?: string
  ): Promise<User> {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, workspaceName, username, whatsapp })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Falha no cadastro');
      }

      const data = await res.json();
      this.user = data;
      this.activeTenant = data.activeTenant || (data.tenants && data.tenants[0]) || null;
      this.persistSession();
      this.notify();
      return this.user!;
    } catch (err: any) {
      if (this.isOffline || err.message?.includes('Failed to fetch')) {
        const cleanName = name || username || 'Usuário';
        const fallbackTenant: Tenant = {
          id: `tenant-offline-${Date.now()}`,
          name: workspaceName || `Espaço de ${cleanName}`,
          slug: 'offline-ws',
          code: 'WS-LOCAL',
          plan: 'pro',
          logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80',
          description: 'Espaço criado em modo offline.',
          brandColor: '#ef4444',
          role: 'owner',
          memberCount: 1,
          createdAt: new Date().toISOString()
        };

        this.user = {
          id: `user-offline-${Date.now()}`,
          username: username || cleanName.toLowerCase().replace(/\s+/g, '_'),
          whatsapp: whatsapp,
          email: email || `${cleanName.toLowerCase()}@worksound.app`,
          name: cleanName,
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
          activeTenantId: fallbackTenant.id,
          tenants: [fallbackTenant],
          createdAt: new Date().toISOString()
        };
        this.activeTenant = fallbackTenant;
        this.persistSession();
        this.notify();
        return this.user;
      }
      throw err;
    }
  }

  public logout() {
    this.user = null;
    this.activeTenant = null;
    this.persistSession();
    this.notify();
  }

  public async switchTenant(tenantId: string): Promise<Tenant> {
    if (!this.user) throw new Error('Usuário não autenticado');

    // Optimistic local switch
    const found = this.user.tenants.find((t) => t.id === tenantId);
    if (found) {
      this.user.activeTenantId = tenantId;
      this.activeTenant = found;
      this.persistSession();
      this.notify();
    }

    if (!this.isOffline) {
      try {
        const res = await fetch('/api/auth/switch-tenant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: this.user.id, tenantId })
        });
        if (res.ok) {
          const data = await res.json();
          this.user = data;
          this.activeTenant = data.activeTenant || found || null;
          this.persistSession();
          this.notify();
        }
      } catch (err) {
        console.warn('Online switch tenant error, keeping local switch:', err);
      }
    }

    return this.activeTenant!;
  }

  public async createTenant(tenantData: { name: string; description?: string; brandColor?: string; plan?: TenantPlan }): Promise<Tenant> {
    if (!this.user) throw new Error('Usuário não autenticado');

    const res = await fetch('/api/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: this.user.id, ...tenantData })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Falha ao criar workspace / tenant');
    }

    const data = await res.json();
    this.user = data;
    this.activeTenant = data.activeTenant || null;
    this.persistSession();
    this.notify();
    return this.activeTenant!;
  }

  public async joinTenantByCode(code: string): Promise<Tenant> {
    if (!this.user) throw new Error('Usuário não autenticado');

    const res = await fetch('/api/tenants/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: this.user.id, code })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Código de tenant inválido ou não encontrado');
    }

    const data = await res.json();
    this.user = data;
    this.activeTenant = data.activeTenant || null;
    this.persistSession();
    this.notify();
    return this.activeTenant!;
  }

  public async getMembers(tenantId?: string): Promise<TenantMember[]> {
    const tid = tenantId || this.activeTenant?.id;
    if (!tid) return [];

    try {
      const res = await fetch(`/api/tenants/${tid}/members`);
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn('Error getting tenant members:', err);
    }

    // Local fallback members if offline
    return [
      {
        id: 'mem-self',
        tenantId: tid,
        userId: this.user?.id || 'user-1',
        email: this.user?.email || 'user@workspace.io',
        name: this.user?.name || 'Você',
        avatar: this.user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
        role: this.activeTenant?.role || 'owner',
        joinedAt: new Date().toISOString(),
        status: 'active'
      }
    ];
  }

  public async inviteMember(email: string, role: TenantRole = 'listener', tenantId?: string): Promise<TenantMember> {
    const tid = tenantId || this.activeTenant?.id;
    if (!tid) throw new Error('Tenant não selecionado');

    const res = await fetch(`/api/tenants/${tid}/members/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Falha ao convidar membro');
    }

    const member = await res.json();
    // Refresh user to update member count
    this.refreshSession();
    return member;
  }

  public async updateMemberRole(memberId: string, role: TenantRole, tenantId?: string): Promise<TenantMember> {
    const tid = tenantId || this.activeTenant?.id;
    if (!tid) throw new Error('Tenant não selecionado');

    const res = await fetch(`/api/tenants/${tid}/members/${memberId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Falha ao alterar papel do membro');
    }

    return await res.json();
  }

  public async removeMember(memberId: string, tenantId?: string): Promise<void> {
    const tid = tenantId || this.activeTenant?.id;
    if (!tid) throw new Error('Tenant não selecionado');

    const res = await fetch(`/api/tenants/${tid}/members/${memberId}`, {
      method: 'DELETE'
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Falha ao remover membro');
    }

    this.refreshSession();
  }

  public async getActivityLog(tenantId?: string): Promise<TenantActivity[]> {
    const tid = tenantId || this.activeTenant?.id;
    if (!tid) return [];

    try {
      const res = await fetch(`/api/tenants/${tid}/activity`);
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn('Error getting tenant activities:', err);
    }
    return [];
  }

  public async logActivity(action: TenantActivity['action'], details: string, tenantId?: string) {
    const tid = tenantId || this.activeTenant?.id;
    if (!tid || !this.user) return;

    try {
      await fetch(`/api/tenants/${tid}/activity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.user.id,
          userName: this.user.name,
          userAvatar: this.user.avatar,
          action,
          details
        })
      });
    } catch (err) {
      // Non-blocking log failure
    }
  }

  public async updateTenantSettings(
    settings: Partial<TenantSettings>,
    branding?: { name?: string; brandColor?: string; description?: string },
    tenantId?: string
  ): Promise<Tenant> {
    const tid = tenantId || this.activeTenant?.id;
    if (!tid) throw new Error('Tenant não selecionado');

    const res = await fetch(`/api/tenants/${tid}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings, branding })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Falha ao atualizar configurações do tenant');
    }

    const updated = await res.json();
    if (this.activeTenant && this.activeTenant.id === tid) {
      this.activeTenant = { ...this.activeTenant, ...updated };
      this.persistSession();
      this.notify();
    }
    return updated;
  }
}

export const tenantService = new TenantService();
