// Firebase 網頁應用程式設定。Web config 不是伺服器密鑰；資料安全必須由 Firestore Rules 控制。
// 從 Firebase Console > Project settings > Your apps 複製設定值後填入。
export const firebaseConfig = {
  apiKey: 'AIzaSyBN-kNNi6QZQiHY6kInDsLahc6FadQckPo',
  authDomain: 'project-stocks-f55e0.firebaseapp.com',
  projectId: 'project-stocks-f55e0',
  storageBucket: 'project-stocks-f55e0.firebasestorage.app',
  messagingSenderId: '114252243015',
  appId: '1:114252243015:web:42050005648bd4c6ff5162',
  measurementId: 'G-NG1PCS27C4'
};
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
