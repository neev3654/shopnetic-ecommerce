import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { checkRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";
import { User } from "@/models/User";

const providers: NextAuthConfig["providers"] = [
  Credentials({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) {
        return null;
      }

      const rate = checkRateLimit(
        `auth-credentials:${parsed.data.email}`,
        15,
        15 * 60_000
      );
      if (!rate.allowed) {
        return null;
      }

      await connectToDatabase();

      const dbUser = await User.findOne({ email: parsed.data.email })
        .select("+password")
        .lean();

      if (!dbUser || !dbUser.password) {
        return null;
      }

      const isPasswordValid = await bcrypt.compare(
        parsed.data.password,
        dbUser.password
      );
      if (!isPasswordValid) {
        return null;
      }

      return {
        id: dbUser._id.toString(),
        name: dbUser.name,
        email: dbUser.email,
        image: dbUser.image ?? null,
        role: dbUser.role,
      };
    },
  }),
];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        const email = user.email?.trim().toLowerCase();
        if (!email) {
          return false;
        }

        await connectToDatabase();

        let dbUser = await User.findOne({ email });
        if (!dbUser) {
          dbUser = await User.create({
            name: user.name?.trim() || email.split("@")[0] || "Shopnetic User",
            email,
            image: user.image ?? undefined,
            role: "USER",
          });
        } else if (!dbUser.image && user.image) {
          dbUser.image = user.image;
          await dbUser.save();
        }

        user.id = dbUser._id.toString();
        user.role = dbUser.role;
      }

      return true;
    },

    async jwt({ token, user }) {
      await connectToDatabase();

      let dbUser: {
        _id: Types.ObjectId;
        name: string;
        image?: string;
        role: "USER" | "ADMIN";
      } | null = null;

      if (user) {
        if (user.id && Types.ObjectId.isValid(user.id)) {
          dbUser = await User.findById(user.id)
            .select("name image role")
            .lean();
        } else if (user.email) {
          dbUser = await User.findOne({ email: user.email.toLowerCase() })
            .select("name image role")
            .lean();
        }
      } else if (typeof token.id === "string" && Types.ObjectId.isValid(token.id)) {
        dbUser = await User.findById(token.id)
          .select("name image role")
          .lean();
      }

      if (dbUser) {
        token.id = dbUser._id.toString();
        token.role = dbUser.role;
        token.name = dbUser.name;
        token.picture = dbUser.image ?? token.picture;
      } else {
        delete token.id;
        delete token.role;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        if (typeof token.id === "string" && token.id.length > 0) {
          session.user.id = token.id;
          session.user.role = token.role ?? "USER";
        } else {
          session.user.id = "";
          session.user.role = "USER";
        }
      }

      return session;
    },
  },
});
