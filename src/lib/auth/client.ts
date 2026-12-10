
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  type Auth,
} from "firebase/auth";

import { firebaseAuth } from "../firebase";

type AuthError = {
  message: string;
  code?: string;
};

function errorOf(error: unknown): AuthError {
  const code =
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : undefined;

  return {
    code,
    message:
      error instanceof Error
        ? error.message
        : "Falha na autenticação",
  };
}

// Recebe uma instância válida do Firebase Authentication.
// Assim o TypeScript sabe que auth nunca será null aqui.
function createAuthClient(auth: Auth) {
  function setEmailLanguage(language: string) {
    auth.languageCode = language === "pt-BR" ? "pt-BR" : "en";
  }
  const actionSettings = () => ({ url: `${window.location.origin}/login` });
  return {
    signUp: {
      email: async ({
        name,
        email,
        password,
        language = "pt-BR",
      }: {
        language?: string;
        name: string;
        email: string;
        password: string;
      }) => {
        try {
          const result = await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

          try {
            await updateProfile(result.user, {
              displayName: name,
            });
          } catch (profileError) {
            console.warn(
              "Conta criada, mas não foi possível atualizar o nome:",
              profileError
            );
          }

          try {
            setEmailLanguage(language);
            await sendEmailVerification(result.user, actionSettings());
          } catch (verificationError) {
            console.warn("Verification email failed", verificationError);
            return { error: null, verificationSent: false };
          }

          return {
            error: null as AuthError | null, verificationSent: true,
          };
        } catch (error) {
          return {
            error: errorOf(error), verificationSent: false,
          };
        }
      },
    },

    signIn: {
      email: async ({
        email,
        password,
      }: {
        email: string;
        password: string;
      }) => {
        try {
          const credential = await signInWithEmailAndPassword(
            auth,
            email,
            password
          );

          if (!credential.user.emailVerified) {
            await signOut(auth);
            return {
              error: {
                code: "auth/email-not-verified",
                message: "E-mail ainda não verificado.",
              } as AuthError,
            };
          }

          return {
            error: null as AuthError | null,
          };
        } catch (error) {
          return {
            error: errorOf(error),
          };
        }
      },
    },

    resendVerification: async (email: string, password: string, language: string) => {
      try {
        const { user } = await signInWithEmailAndPassword(auth, email, password);
        try {
          if (!user.emailVerified) {
            setEmailLanguage(language);
            await sendEmailVerification(user, actionSettings());
          }
        } finally { await signOut(auth); }
        return { error: null };
      } catch (error) { return { error: errorOf(error) }; }
    },
    resetPassword: async (email: string, language: string) => {
      try {
        setEmailLanguage(language);
        await sendPasswordResetEmail(auth, email, actionSettings());
        return { error: null };
      } catch (error) {
        const e = errorOf(error);
        return { error: e.code === "auth/user-not-found" ? null : e };
      }
    },

    getSession: async () => {
      await auth.authStateReady();

      const user = auth.currentUser;

      return {
        data: user
          ? {
              user: {
                id: user.uid,
                name: user.displayName ?? "",
                email: user.email ?? "",
              },
            }
          : null,
      };
    },

    signOut: async () => {
      try {
        await signOut(auth);

        return {
          error: null as AuthError | null,
        };
      } catch (error) {
        return {
          error: errorOf(error),
        };
      }
    },
  };
}

// Só cria o cliente quando o Firebase estiver configurado.
export const authClient = firebaseAuth
  ? createAuthClient(firebaseAuth)
  : null;
