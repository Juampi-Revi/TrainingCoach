import { prisma } from "@/lib/prisma";

export type GoogleProfile = {
  googleId: string;
  email: string;
  name: string;
  picture: string | null;
  emailVerified: boolean;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

export function parseGoogleProfile(payload: unknown): GoogleProfile | null {
  if (!payload || typeof payload !== "object") return null;
  const data = payload as Record<string, unknown>;
  const googleId = readString(data.id);
  const email = readString(data.email).toLowerCase();
  if (!googleId || !email || !email.includes("@")) return null;

  return {
    googleId,
    email,
    name: readString(data.name) || email.split("@")[0] || email,
    picture: readString(data.picture) || null,
    emailVerified: data.verified_email === true,
  };
}

export function parseGoogleAccessToken(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const token = readString((payload as Record<string, unknown>).access_token);
  return token || null;
}

export async function findOrCreateGoogleUser(profile: GoogleProfile) {
  let user = await prisma.user.findFirst({
    where: { OR: [{ googleId: profile.googleId }, { email: profile.email }] },
  });

  if (user) {
    const data: { googleId?: string; avatarUrl?: string; emailVerified?: boolean } = {};
    if (!user.googleId) data.googleId = profile.googleId;
    if (!user.avatarUrl && profile.picture) data.avatarUrl = profile.picture;
    if (profile.emailVerified && !user.emailVerified) data.emailVerified = true;
    if (Object.keys(data).length > 0) {
      user = await prisma.user.update({ where: { id: user.id }, data });
    }
    return user;
  }

  return prisma.user.create({
    data: {
      email: profile.email,
      googleId: profile.googleId,
      displayName: profile.name,
      avatarUrl: profile.picture,
      role: "client",
      emailVerified: profile.emailVerified,
    },
  });
}

export async function acceptCoachInvite(userId: string, email: string, inviteToken?: string | null) {
  const token = inviteToken?.trim();
  if (!token) return false;

  const inviteRecord = await prisma.coachInvite.findFirst({
    where: { token, email, expiresAt: { gt: new Date() } },
    select: { id: true, coachUserId: true },
  });
  if (!inviteRecord) return false;

  const existing = await prisma.coachClient.findFirst({
    where: { coachUserId: inviteRecord.coachUserId, clientUserId: userId, status: "active" },
    select: { id: true },
  });
  if (!existing) {
    await prisma.coachClient.create({
      data: { coachUserId: inviteRecord.coachUserId, clientUserId: userId, status: "active" },
    });
  }

  await prisma.coachInvite.update({
    where: { id: inviteRecord.id },
    data: { acceptedAt: new Date() },
  });
  return true;
}
