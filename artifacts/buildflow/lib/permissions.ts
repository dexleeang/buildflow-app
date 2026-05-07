export type UserRole = "builder" | "contractor" | "client";
export type SubscriptionTier = "free" | "builder" | "contractor_basic" | "contractor_pro";
export type SubscriptionStatus = "free" | "active" | "past_due" | "cancelled";

export interface PermissionContext {
  role: UserRole;
  subscriptionTier: SubscriptionTier | null;
  subscriptionStatus: SubscriptionStatus;
  isProjectAdmin: boolean;
  isProjectOwner: boolean;
}

export const permissions = {

  canCreateProject: (ctx: PermissionContext): boolean => {
    if (ctx.role === "client") return false;
    if (ctx.role === "builder") return ctx.subscriptionStatus === "active";
    if (ctx.role === "contractor") return ctx.subscriptionStatus === "active";
    return false;
  },

  canInviteToProject: (ctx: PermissionContext): boolean => {
    return ctx.isProjectAdmin && ctx.subscriptionStatus === "active";
  },

  canPostRFP: (ctx: PermissionContext, rfpUnlocked: boolean): boolean => {
    if (ctx.role === "client") return false;
    if (ctx.role === "builder") return ctx.isProjectAdmin && ctx.subscriptionStatus === "active";
    if (ctx.role === "contractor") return ctx.isProjectAdmin && rfpUnlocked && ctx.subscriptionStatus === "active";
    return false;
  },

  canSendProposal: (ctx: PermissionContext): boolean => {
    return ctx.isProjectAdmin && ctx.subscriptionStatus === "active";
  },

  canCreateInvoice: (ctx: PermissionContext): boolean => {
    return ctx.isProjectAdmin && ctx.subscriptionStatus === "active";
  },

  canPostUpdate: (ctx: PermissionContext): boolean => {
    if (ctx.role === "client") return false;
    return ctx.subscriptionStatus !== "cancelled";
  },

  canApprove: (ctx: PermissionContext): boolean => {
    if (ctx.role === "client") return true;
    return ctx.isProjectAdmin;
  },

  canViewProject: (_ctx: PermissionContext): boolean => {
    return true;
  },

  isReadOnly: (ctx: PermissionContext): boolean => {
    if (ctx.role === "client") return false;
    if (ctx.subscriptionStatus === "past_due") return true;
    if (ctx.subscriptionStatus === "cancelled") return true;
    return false;
  },

  pricing: {
    builder: { monthly: 49900, label: "$499/month" },
    contractor_basic: { monthly: 29900, label: "$299/month" },
    contractor_pro_upgrade: { oneTime: 19900, label: "$199 one-time" },
  },
};
