export type TenantRole = 'owner' | 'admin' | 'curator' | 'listener';
export type TenantPlan = 'free' | 'pro' | 'enterprise';

export interface TenantSettings {
  audioFocusMode?: 'intense' | 'balanced' | 'chill';
  allowOfflineSync?: boolean;
  allowMemberUploads?: boolean;
  defaultPlaylistId?: string;
  enforceAmbientVolume?: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  code: string;
  plan: TenantPlan;
  logo: string;
  description: string;
  brandColor: string;
  role?: TenantRole;
  memberCount: number;
  createdAt: string;
  settings: TenantSettings;
}

export interface TenantMember {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  name: string;
  avatar: string;
  role: TenantRole;
  joinedAt: string;
  status: 'active' | 'invited' | 'suspended';
}

export interface TenantActivity {
  id: string;
  tenantId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  action: 'joined' | 'played_track' | 'created_playlist' | 'downloaded_track' | 'switched_workspace' | 'updated_settings';
  details: string;
  timestamp: string;
}

export interface UserRecord {
  id: string;
  username?: string;
  whatsapp?: string;
  email: string;
  password?: string;
  name: string;
  avatar: string;
  bio?: string;
  activeTenantId: string;
  createdAt: string;
}

// Initial In-Memory Multi-Tenant Store
class TenantStore {
  private tenants: Map<string, Tenant> = new Map();
  private users: Map<string, UserRecord> = new Map();
  private members: Map<string, TenantMember[]> = new Map(); // tenantId -> members
  private activities: Map<string, TenantActivity[]> = new Map(); // tenantId -> activity logs

  constructor() {
    this.seedInitialData();
  }

  private seedInitialData() {
    // 1. Initial Tenants
    const tenant1: Tenant = {
      id: 'tenant-work-hq',
      name: 'WorkSound Headquarters',
      slug: 'worksound-hq',
      code: 'WS-HQ2026',
      plan: 'enterprise',
      logo: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=200&auto=format&fit=crop&q=80',
      description: 'Sede central de áudio produtivo e trilhas corporativas em alta fidelidade.',
      brandColor: '#ef4444',
      memberCount: 5,
      createdAt: '2026-01-10T10:00:00.000Z',
      settings: {
        audioFocusMode: 'balanced',
        allowOfflineSync: true,
        allowMemberUploads: true,
        enforceAmbientVolume: false
      }
    };

    const tenant2: Tenant = {
      id: 'tenant-dev-studio',
      name: 'DevStudio Hub',
      slug: 'devstudio',
      code: 'DEV-7789',
      plan: 'pro',
      logo: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=200&auto=format&fit=crop&q=80',
      description: 'Espaço de engenharia, programação e concentração máxima com foco sintético.',
      brandColor: '#8b5cf6',
      memberCount: 3,
      createdAt: '2026-02-01T12:00:00.000Z',
      settings: {
        audioFocusMode: 'intense',
        allowOfflineSync: true,
        allowMemberUploads: true,
        enforceAmbientVolume: true
      }
    };

    const tenant3: Tenant = {
      id: 'tenant-coffee-lounge',
      name: 'Café & Lounge Bar',
      slug: 'cafelounge',
      code: 'COFFEE-404',
      plan: 'pro',
      logo: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=200&auto=format&fit=crop&q=80',
      description: 'Ambiente acústico, chillout e batidas lo-fi para espaços abertos e clientes.',
      brandColor: '#f59e0b',
      memberCount: 4,
      createdAt: '2026-03-15T09:00:00.000Z',
      settings: {
        audioFocusMode: 'chill',
        allowOfflineSync: true,
        allowMemberUploads: false,
        enforceAmbientVolume: true
      }
    };

    const tenant4: Tenant = {
      id: 'tenant-personal-lucas',
      name: 'Espaço Pessoal de Lucas',
      slug: 'lucas-solo',
      code: 'LUCAS-01',
      plan: 'free',
      logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      description: 'Meu espaço de audição individual particular.',
      brandColor: '#3b82f6',
      memberCount: 1,
      createdAt: '2026-04-01T08:00:00.000Z',
      settings: {
        audioFocusMode: 'balanced',
        allowOfflineSync: true,
        allowMemberUploads: true
      }
    };

    this.tenants.set(tenant1.id, tenant1);
    this.tenants.set(tenant2.id, tenant2);
    this.tenants.set(tenant3.id, tenant3);
    this.tenants.set(tenant4.id, tenant4);

    // 2. Initial Users
    const userLucas: UserRecord = {
      id: 'user-lucas',
      username: 'lucas_silveira',
      whatsapp: '11988887777',
      email: 'lucas@worksound.com',
      password: '123',
      name: 'Lucas Silveira',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
      bio: 'Head of Sound Experience & Tech Lead',
      activeTenantId: tenant1.id,
      createdAt: '2026-01-10T10:00:00.000Z'
    };

    const userCamila: UserRecord = {
      id: 'user-camila',
      username: 'camila_rocha',
      whatsapp: '11977776666',
      email: 'camila@devstudio.io',
      password: '123',
      name: 'Camila Rocha',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80',
      bio: 'Lead Audio Curator @ DevStudio',
      activeTenantId: tenant2.id,
      createdAt: '2026-02-01T12:00:00.000Z'
    };

    const userRafael: UserRecord = {
      id: 'user-rafael',
      username: 'rafael_dj',
      whatsapp: '11966665555',
      email: 'rafael@cafelounge.com',
      password: '123',
      name: 'Rafael Mendonça',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
      bio: 'Sommelier Musical & Lounge DJ',
      activeTenantId: tenant3.id,
      createdAt: '2026-03-15T09:00:00.000Z'
    };

    this.users.set(userLucas.id, userLucas);
    this.users.set(userCamila.id, userCamila);
    this.users.set(userRafael.id, userRafael);

    // 3. Memberships
    this.members.set(tenant1.id, [
      {
        id: 'mem-1',
        tenantId: tenant1.id,
        userId: userLucas.id,
        email: userLucas.email,
        name: userLucas.name,
        avatar: userLucas.avatar,
        role: 'owner',
        joinedAt: '2026-01-10T10:00:00.000Z',
        status: 'active'
      },
      {
        id: 'mem-2',
        tenantId: tenant1.id,
        userId: userCamila.id,
        email: userCamila.email,
        name: userCamila.name,
        avatar: userCamila.avatar,
        role: 'admin',
        joinedAt: '2026-02-15T10:00:00.000Z',
        status: 'active'
      },
      {
        id: 'mem-3',
        tenantId: tenant1.id,
        userId: userRafael.id,
        email: userRafael.email,
        name: userRafael.name,
        avatar: userRafael.avatar,
        role: 'curator',
        joinedAt: '2026-03-20T10:00:00.000Z',
        status: 'active'
      }
    ]);

    this.members.set(tenant2.id, [
      {
        id: 'mem-4',
        tenantId: tenant2.id,
        userId: userCamila.id,
        email: userCamila.email,
        name: userCamila.name,
        avatar: userCamila.avatar,
        role: 'owner',
        joinedAt: '2026-02-01T12:00:00.000Z',
        status: 'active'
      },
      {
        id: 'mem-5',
        tenantId: tenant2.id,
        userId: userLucas.id,
        email: userLucas.email,
        name: userLucas.name,
        avatar: userLucas.avatar,
        role: 'admin',
        joinedAt: '2026-02-05T10:00:00.000Z',
        status: 'active'
      }
    ]);

    this.members.set(tenant3.id, [
      {
        id: 'mem-6',
        tenantId: tenant3.id,
        userId: userRafael.id,
        email: userRafael.email,
        name: userRafael.name,
        avatar: userRafael.avatar,
        role: 'owner',
        joinedAt: '2026-03-15T09:00:00.000Z',
        status: 'active'
      },
      {
        id: 'mem-7',
        tenantId: tenant3.id,
        userId: userLucas.id,
        email: userLucas.email,
        name: userLucas.name,
        avatar: userLucas.avatar,
        role: 'listener',
        joinedAt: '2026-03-22T14:00:00.000Z',
        status: 'active'
      }
    ]);

    this.members.set(tenant4.id, [
      {
        id: 'mem-8',
        tenantId: tenant4.id,
        userId: userLucas.id,
        email: userLucas.email,
        name: userLucas.name,
        avatar: userLucas.avatar,
        role: 'owner',
        joinedAt: '2026-04-01T08:00:00.000Z',
        status: 'active'
      }
    ]);

    // 4. Activity Logs
    this.activities.set(tenant1.id, [
      {
        id: 'act-1',
        tenantId: tenant1.id,
        userId: userLucas.id,
        userName: userLucas.name,
        userAvatar: userLucas.avatar,
        action: 'created_playlist',
        details: 'Criou a playlist "Deep Focus Coding"',
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString()
      },
      {
        id: 'act-2',
        tenantId: tenant1.id,
        userId: userCamila.id,
        userName: userCamila.name,
        userAvatar: userCamila.avatar,
        action: 'downloaded_track',
        details: 'Sincronizou 12 faixas para reprodução offline do time',
        timestamp: new Date(Date.now() - 3600000 * 5).toISOString()
      }
    ]);

    this.activities.set(tenant2.id, [
      {
        id: 'act-3',
        tenantId: tenant2.id,
        userId: userCamila.id,
        userName: userCamila.name,
        userAvatar: userCamila.avatar,
        action: 'switched_workspace',
        details: 'Iniciou sessão de programação com som binaural',
        timestamp: new Date(Date.now() - 3600000 * 1).toISOString()
      }
    ]);
  }

  // Get user with all their accessible tenants and roles
  public getUserProfile(userId: string) {
    const user = this.users.get(userId);
    if (!user) return null;

    const userTenants: Tenant[] = [];

    for (const [tenantId, memberList] of this.members.entries()) {
      const mem = memberList.find(m => m.userId === userId && m.status === 'active');
      if (mem) {
        const tenant = this.tenants.get(tenantId);
        if (tenant) {
          userTenants.push({
            ...tenant,
            role: mem.role,
            memberCount: memberList.length
          });
        }
      }
    }

    // Fallback if activeTenantId is not among user's tenants
    let activeTenantId = user.activeTenantId;
    if (!userTenants.some(t => t.id === activeTenantId) && userTenants.length > 0) {
      activeTenantId = userTenants[0].id;
      user.activeTenantId = activeTenantId;
    }

    const activeTenant = userTenants.find(t => t.id === activeTenantId) || userTenants[0] || null;

    return {
      id: user.id,
      username: user.username,
      whatsapp: user.whatsapp,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      bio: user.bio,
      activeTenantId: activeTenant?.id || '',
      tenants: userTenants,
      activeTenant,
      createdAt: user.createdAt
    };
  }

  public login(identifier: string, password?: string, tenantCode?: string) {
    let targetUser: UserRecord | undefined;
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanDigits = (identifier || '').replace(/\D/g, '');

    // 1. Direct match by email, username, or whatsapp
    for (const u of this.users.values()) {
      const uEmail = (u.email || '').toLowerCase();
      const uUsername = (u.username || '').toLowerCase();
      const uWhatsappDigits = (u.whatsapp || '').replace(/\D/g, '');

      if (
        (cleanId && (uEmail === cleanId || uUsername === cleanId)) ||
        (cleanDigits && uWhatsappDigits && uWhatsappDigits === cleanDigits)
      ) {
        targetUser = u;
        break;
      }
    }

    // 2. If login by tenant code, find tenant and join/switch
    if (tenantCode) {
      const codeUpper = tenantCode.trim().toUpperCase();
      let matchedTenant: Tenant | undefined;
      for (const t of this.tenants.values()) {
        if (t.code.toUpperCase() === codeUpper) {
          matchedTenant = t;
          break;
        }
      }

      if (matchedTenant) {
        if (!targetUser) {
          // Create quick guest/listener user for this tenant
          const newUserId = `user-${Date.now()}`;
          const isPhone = /^\d+$/.test(cleanDigits) && cleanDigits.length >= 8;
          targetUser = {
            id: newUserId,
            username: isPhone ? `user_${cleanDigits.slice(-4)}` : (cleanId.split('@')[0] || `user_${Date.now().toString().slice(-4)}`),
            whatsapp: isPhone ? cleanDigits : undefined,
            email: isPhone ? `${cleanDigits}@worksound.app` : (identifier.includes('@') ? identifier : `${cleanId}@worksound.app`),
            name: identifier ? identifier.split('@')[0] : 'Colaborador',
            avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
            activeTenantId: matchedTenant.id,
            createdAt: new Date().toISOString()
          };
          this.users.set(targetUser.id, targetUser);
        }

        // Add user as member if not already
        const memList = this.members.get(matchedTenant.id) || [];
        if (!memList.some(m => m.userId === targetUser!.id)) {
          memList.push({
            id: `mem-${Date.now()}`,
            tenantId: matchedTenant.id,
            userId: targetUser.id,
            email: targetUser.email,
            name: targetUser.name,
            avatar: targetUser.avatar,
            role: 'listener',
            joinedAt: new Date().toISOString(),
            status: 'active'
          });
          this.members.set(matchedTenant.id, memList);
          matchedTenant.memberCount = memList.length;
        }
        targetUser.activeTenantId = matchedTenant.id;
      }
    }

    if (!targetUser) {
      // Auto-register user with a fresh personal tenant workspace
      const newUserId = `user-${Date.now()}`;
      const isPhone = /^\d+$/.test(cleanDigits) && cleanDigits.length >= 8;
      const cleanName = identifier ? identifier.split('@')[0] : 'Usuário';
      const formattedName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

      const personalTenant: Tenant = {
        id: `tenant-${Date.now()}`,
        name: `Espaço de ${formattedName}`,
        slug: cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        code: `WS-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        plan: 'free',
        logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80',
        description: `Ambiente de música e produtividade particular de ${formattedName}`,
        brandColor: '#ef4444',
        memberCount: 1,
        createdAt: new Date().toISOString(),
        settings: {
          audioFocusMode: 'balanced',
          allowOfflineSync: true,
          allowMemberUploads: true
        }
      };

      this.tenants.set(personalTenant.id, personalTenant);

      targetUser = {
        id: newUserId,
        username: isPhone ? `user_${cleanDigits.slice(-4)}` : cleanName.toLowerCase().replace(/\s+/g, '_'),
        whatsapp: isPhone ? cleanDigits : undefined,
        email: identifier.includes('@') ? identifier : `${cleanName.toLowerCase().replace(/\s+/g, '')}@worksound.app`,
        password: password || '123',
        name: formattedName,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
        activeTenantId: personalTenant.id,
        createdAt: new Date().toISOString()
      };

      this.users.set(targetUser.id, targetUser);

      this.members.set(personalTenant.id, [
        {
          id: `mem-${Date.now()}`,
          tenantId: personalTenant.id,
          userId: targetUser.id,
          email: targetUser.email,
          name: targetUser.name,
          avatar: targetUser.avatar,
          role: 'owner',
          joinedAt: new Date().toISOString(),
          status: 'active'
        }
      ]);
    }

    return this.getUserProfile(targetUser.id);
  }

  public register(
    name: string,
    email?: string,
    password?: string,
    workspaceName?: string,
    username?: string,
    whatsapp?: string
  ) {
    const cleanUsername = (username || name || '').trim().toLowerCase().replace(/\s+/g, '_');
    const cleanWhatsapp = (whatsapp || '').trim();
    const cleanWhatsappDigits = cleanWhatsapp.replace(/\D/g, '');
    const cleanEmail = (email || (cleanWhatsappDigits ? `${cleanWhatsappDigits}@worksound.app` : `${cleanUsername}@worksound.app`)).trim().toLowerCase();

    // Check if user exists by email, username, or whatsapp
    for (const u of this.users.values()) {
      const uEmail = (u.email || '').toLowerCase();
      const uUsername = (u.username || '').toLowerCase();
      const uWhatsappDigits = (u.whatsapp || '').replace(/\D/g, '');

      if (
        (cleanEmail && uEmail === cleanEmail) ||
        (cleanUsername && uUsername === cleanUsername) ||
        (cleanWhatsappDigits && uWhatsappDigits && uWhatsappDigits === cleanWhatsappDigits)
      ) {
        return this.getUserProfile(u.id);
      }
    }

    const userId = `user-${Date.now()}`;
    const cleanName = name || cleanUsername || 'Usuário';
    const tenantTitle = workspaceName || `Espaço de ${cleanName}`;

    const newTenant: Tenant = {
      id: `tenant-${Date.now()}`,
      name: tenantTitle,
      slug: tenantTitle.toLowerCase().replace(/[^a-z0-9]/g, '-'),
      code: `WS-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      plan: 'pro',
      logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80',
      description: `Workspace multitenant de música de ${cleanName}`,
      brandColor: '#ef4444',
      memberCount: 1,
      createdAt: new Date().toISOString(),
      settings: {
        audioFocusMode: 'balanced',
        allowOfflineSync: true,
        allowMemberUploads: true
      }
    };

    this.tenants.set(newTenant.id, newTenant);

    const newUser: UserRecord = {
      id: userId,
      username: cleanUsername,
      whatsapp: cleanWhatsapp,
      email: cleanEmail,
      password: password || '123',
      name: cleanName,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
      activeTenantId: newTenant.id,
      createdAt: new Date().toISOString()
    };

    this.users.set(newUser.id, newUser);

    this.members.set(newTenant.id, [
      {
        id: `mem-${Date.now()}`,
        tenantId: newTenant.id,
        userId: newUser.id,
        email: newUser.email,
        name: newUser.name,
        avatar: newUser.avatar,
        role: 'owner',
        joinedAt: new Date().toISOString(),
        status: 'active'
      }
    ]);

    this.logActivity(newTenant.id, newUser.id, newUser.name, newUser.avatar, 'joined', `Criou o workspace "${newTenant.name}"`);

    return this.getUserProfile(newUser.id);
  }

  public switchTenant(userId: string, targetTenantId: string) {
    const user = this.users.get(userId);
    if (!user) throw new Error('Usuário não encontrado');

    const memList = this.members.get(targetTenantId) || [];
    const isMember = memList.some(m => m.userId === userId && m.status === 'active');
    if (!isMember) {
      throw new Error('Você não é membro deste workspace / tenant');
    }

    user.activeTenantId = targetTenantId;
    this.logActivity(targetTenantId, user.id, user.name, user.avatar, 'switched_workspace', 'Entrou na sessão de áudio do workspace');

    return this.getUserProfile(userId);
  }

  public createTenant(userId: string, tenantData: { name: string; description?: string; brandColor?: string; plan?: TenantPlan }) {
    const user = this.users.get(userId);
    if (!user) throw new Error('Usuário não encontrado');

    const tenantId = `tenant-${Date.now()}`;
    const code = `WS-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const newTenant: Tenant = {
      id: tenantId,
      name: tenantData.name,
      slug: tenantData.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
      code,
      plan: tenantData.plan || 'pro',
      logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80',
      description: tenantData.description || 'Novo espaço de trabalho musical compartilhado.',
      brandColor: tenantData.brandColor || '#ef4444',
      memberCount: 1,
      createdAt: new Date().toISOString(),
      settings: {
        audioFocusMode: 'balanced',
        allowOfflineSync: true,
        allowMemberUploads: true
      }
    };

    this.tenants.set(tenantId, newTenant);

    this.members.set(tenantId, [
      {
        id: `mem-${Date.now()}`,
        tenantId: tenantId,
        userId: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: 'owner',
        joinedAt: new Date().toISOString(),
        status: 'active'
      }
    ]);

    user.activeTenantId = tenantId;
    this.logActivity(tenantId, user.id, user.name, user.avatar, 'joined', `Criou o tenant "${newTenant.name}"`);

    return this.getUserProfile(userId);
  }

  public joinTenantByCode(userId: string, code: string) {
    const user = this.users.get(userId);
    if (!user) throw new Error('Usuário não autenticado');

    const codeClean = code.trim().toUpperCase();
    let targetTenant: Tenant | undefined;
    for (const t of this.tenants.values()) {
      if (t.code.toUpperCase() === codeClean) {
        targetTenant = t;
        break;
      }
    }

    if (!targetTenant) {
      throw new Error(`Código de Tenant "${code}" inválido ou não encontrado.`);
    }

    const memList = this.members.get(targetTenant.id) || [];
    const existing = memList.find(m => m.userId === userId);
    if (!existing) {
      memList.push({
        id: `mem-${Date.now()}`,
        tenantId: targetTenant.id,
        userId: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: 'listener',
        joinedAt: new Date().toISOString(),
        status: 'active'
      });
      this.members.set(targetTenant.id, memList);
      targetTenant.memberCount = memList.length;
    }

    user.activeTenantId = targetTenant.id;
    this.logActivity(targetTenant.id, user.id, user.name, user.avatar, 'joined', `Ingressou no workspace via código ${codeClean}`);

    return this.getUserProfile(userId);
  }

  public getTenantMembers(tenantId: string) {
    return this.members.get(tenantId) || [];
  }

  public inviteMember(tenantId: string, email: string, role: TenantRole = 'listener') {
    const memList = this.members.get(tenantId) || [];
    if (memList.some(m => m.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('Este usuário já é membro deste workspace');
    }

    const cleanName = email.split('@')[0];
    const newMember: TenantMember = {
      id: `mem-${Date.now()}`,
      tenantId,
      userId: `user-inv-${Date.now()}`,
      email,
      name: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
      role,
      joinedAt: new Date().toISOString(),
      status: 'active'
    };

    memList.push(newMember);
    this.members.set(tenantId, memList);

    const tenant = this.tenants.get(tenantId);
    if (tenant) tenant.memberCount = memList.length;

    return newMember;
  }

  public updateMemberRole(tenantId: string, memberId: string, newRole: TenantRole) {
    const memList = this.members.get(tenantId) || [];
    const mem = memList.find(m => m.id === memberId);
    if (!mem) throw new Error('Membro não encontrado');
    mem.role = newRole;
    return mem;
  }

  public removeMember(tenantId: string, memberId: string) {
    let memList = this.members.get(tenantId) || [];
    memList = memList.filter(m => m.id !== memberId);
    this.members.set(tenantId, memList);

    const tenant = this.tenants.get(tenantId);
    if (tenant) tenant.memberCount = memList.length;

    return { success: true };
  }

  public getTenantActivity(tenantId: string) {
    return this.activities.get(tenantId) || [];
  }

  public logActivity(
    tenantId: string,
    userId: string,
    userName: string,
    userAvatar: string,
    action: TenantActivity['action'],
    details: string
  ) {
    const actList = this.activities.get(tenantId) || [];
    const newAct: TenantActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      tenantId,
      userId,
      userName,
      userAvatar,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    actList.unshift(newAct);
    if (actList.length > 50) actList.pop();
    this.activities.set(tenantId, actList);
    return newAct;
  }

  public updateTenantSettings(tenantId: string, settings: Partial<TenantSettings>, branding?: { name?: string; brandColor?: string; description?: string }) {
    const tenant = this.tenants.get(tenantId);
    if (!tenant) throw new Error('Tenant não encontrado');

    if (settings) {
      tenant.settings = { ...tenant.settings, ...settings };
    }
    if (branding?.name) tenant.name = branding.name;
    if (branding?.brandColor) tenant.brandColor = branding.brandColor;
    if (branding?.description) tenant.description = branding.description;

    return tenant;
  }
}

export const tenantStore = new TenantStore();
