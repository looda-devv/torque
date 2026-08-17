import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      role: string;
      orgId: string;
      orgName: string;
    };
  }
  interface User {
    id: string;
    role: string;
    orgId: string;
    orgName: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    orgId: string;
    orgName: string;
  }
}
