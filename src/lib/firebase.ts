import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim(),
};

const requiredConfig = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
];
const configured = requiredConfig.every(Boolean);
const app = configured ? (getApps().length ? getApp() : initializeApp(firebaseConfig)) : null;

// Estas configurações identificam o projeto Firebase; não são senhas do banco.
// A proteção real depende do Firebase Auth e das Security Rules do Firestore.
export const firebaseAuth = app ? getAuth(app) : null;
export const firebaseDb = app ? getFirestore(app) : null;

// Analytics é opcional e só é ativado quando o Measurement ID do GA4 estiver configurado.
// A inicialização é assíncrona para não bloquear login, cadastro ou carregamento do portal.
let analyticsPromise: Promise<Analytics | null> | null = null;

export function getPortalAnalytics(): Promise<Analytics | null> {
  if (!app || !firebaseConfig.measurementId || typeof window === "undefined") {
    return Promise.resolve(null);
  }

  if (!analyticsPromise) {
    analyticsPromise = isSupported()
      .then((supported) => supported ? getAnalytics(app) : null)
      .catch((error) => {
        console.warn("Firebase Analytics indisponível neste navegador:", error);
        return null;
      });
  }

  return analyticsPromise;
}
