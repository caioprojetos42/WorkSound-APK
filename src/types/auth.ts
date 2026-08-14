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
  code: string; // Invite / join code
  plan: TenantPlan;
  logo: string;
  description: string;
  brandColor: string; // e.g. '#ef4444', '#8b5cf6', '#10b981', '#3b82f6', '#f59e0b'
  role: TenantRole;
  memberCount: number;
  createdAt: string;
  settings?: TenantSettings;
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

export interface User {
  id: string;
  username?: string;
  whatsapp?: string;
  email: string;
  name: string;
  avatar: string;
  bio?: string;
  tenants: Tenant[];
  activeTenantId: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  activeTenant: Tenant | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}
