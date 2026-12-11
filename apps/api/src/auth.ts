// Who is asking (ADR 0025). With the messenger set up, it's the session
// cookie sign-in made (`sessionAuth`, specs/281); without it, nobody is
// signed in, so nothing that needs a session runs.

export interface Session {
  /** Our own id for the person, never the auth service's (ADR 0025). */
  account: string;
  household: string;
}

export interface Auth {
  session(request: Request): Promise<Session | null>;
}

export const noSignInYet: Auth = {
  session: () => Promise.resolve(null),
};
