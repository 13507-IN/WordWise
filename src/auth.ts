import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import { z } from "zod";
import { logError, logInfo } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

class UseGoogleAuthError extends CredentialsSignin {
  code = "use_google";
}

const credentialsSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

const providers: NextAuthConfig["providers"] = [
  Credentials({
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const result = credentialsSchema.safeParse(credentials);
      if (!result.success) return null;

      const user = await prisma.user.findUnique({
        where: { email: result.data.email.toLowerCase() },
        select: {
          id: true,
          name: true,
          email: true,
          passwordHash: true,
          role: true,
          accounts: { select: { provider: true } },
        },
      });
      if (!user) return null;

      if (!user.passwordHash) {
        throw new UseGoogleAuthError();
      }

      if (!(await bcrypt.compare(result.data.password, user.passwordHash))) {
        return null;
      }

      return { id: user.id, name: user.name, email: user.email, role: user.role };
    },
  }),
];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  );
}

export const googleSignInEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/login" },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
          select: {
            id: true,
            email: true,
            passwordHash: true,
            accounts: { select: { provider: true } },
          },
        });

        const googleLinked = existingUser?.accounts.some(
          (acc) => acc.provider === "google",
        );

        if (existingUser && !googleLinked) {
          // If the user originally registered with email & password, never
          // silently merge a Google identity. Send them back to password login.
          if (existingUser.passwordHash) {
            return `/login?error=use-email&email=${encodeURIComponent(existingUser.email)}`;
          }

          // A passwordless account already exists but has no linked Google
          // account (e.g. an interrupted first sign-in). Link it explicitly so
          // the adapter doesn't throw OAuthAccountNotLinked.
          try {
            await prisma.account.create({
              data: {
                userId: existingUser.id,
                type: account.type,
                provider: account.provider,
                providerAccountId: account.providerAccountId,
                access_token: account.access_token ?? null,
                refresh_token: account.refresh_token ?? null,
                expires_at: account.expires_at ?? null,
                token_type: account.token_type ?? null,
                scope: account.scope ?? null,
                id_token: account.id_token ?? null,
              },
            });
            logInfo("google_account_autolinked", { userId: existingUser.id });
          } catch (error) {
            if (
              typeof error === "object" &&
              error !== null &&
              "code" in error &&
              error.code === "P2002"
            ) {
              return true;
            }
            logError("google_account_autolink_failed", error, {
              userId: existingUser.id,
            });
            return `/login?error=link-failed&email=${encodeURIComponent(existingUser.email)}`;
          }
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user && "role" in user) token.role = user.role;
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      if (session.user && token.role) session.user.role = token.role;
      return session;
    },
  },
});
