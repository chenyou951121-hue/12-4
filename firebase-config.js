// Firebase 網頁應用程式設定。Web config 不是伺服器密鑰；資料安全必須由 Firestore Rules 控制。
// 從 Firebase Console > Project settings > Your apps 複製設定值後填入。
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
