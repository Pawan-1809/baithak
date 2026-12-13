export const serverEnv = {
  sfuAppId: process.env.SFU_APP_ID ?? "",
  sfuAppSecret: process.env.SFU_APP_SECRET ?? "",
  geminiKey: process.env.GEMINI_API_KEY ?? "",
};

export const publicEnv = {
  firebase: {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  },
  stun: process.env.NEXT_PUBLIC_STUN_URL ?? "stun:stun.cloudflare.com:3478",
};

export function hasFirebase() {
  return Boolean(publicEnv.firebase.databaseURL && publicEnv.firebase.apiKey);
}
