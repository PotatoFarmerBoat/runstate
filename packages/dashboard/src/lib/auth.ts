import AzureADProvider from "next-auth/providers/azure-ad";
import type { NextAuthOptions } from "next-auth";

export const authOptions: NextAuthOptions = {
  providers: [
    AzureADProvider({
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      tenantId: process.env.AZURE_AD_TENANT_ID!,
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, account, profile }) {
      // Persist the Entra object ID on first sign-in
      if (account && profile) {
        // Entra puts the object ID in `oid` on the profile
        token.entraObjectId = (profile as Record<string, unknown>).oid as string ?? token.sub;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.entraObjectId = token.entraObjectId as string | undefined;
      return session;
    },
  },
};

// Extend next-auth types
declare module "next-auth" {
  interface Session {
    user: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
      entraObjectId?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    entraObjectId?: string;
  }
}
