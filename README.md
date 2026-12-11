# 衡見｜股票整理建議系統 GitHub Pages 原型

這是一個依《股票整理建議系統_最終系統規格書_v2》製作的響應式靜態網站原型，使用 HTML、CSS、原生 JavaScript，並附上 Firebase Authentication、Firestore Rules 與 GitHub Pages Actions 的整合起點。

> **目前頁面使用示範資料，並非即時行情。** 尚未設定 Firebase 專案、授權行情供應商與 AI 服務。請勿將畫面數字用於投資決策。GitHub Pages 只負責靜態前端；正式行情排程、API 密鑰及 AI 呼叫必須放在 Firebase Cloud Functions。

## 本機預覽

可使用任一靜態檔案伺服器預覽。以 Python 為例，在此資料夾執行：

```powershell
python -m http.server 8000
```

然後開啟 `http://localhost:8000`。因為登入設定尚未填入，預設以訪客示範模式瀏覽；投資條件暫存在瀏覽器 localStorage。

## 發佈到 GitHub Pages

1. 在 GitHub 建立空白 repository，或把此資料夾內容放入既有 repository 的根目錄。
2. 在此資料夾新增提交並推送程式碼（本資料夾已初始化 Git main 分支）：

   ```powershell
   git add .
   git commit -m "Create stock advisor Pages prototype"
   git remote add origin https://github.com/<帳號>/<repository>.git
   git push -u origin main
   ```

3. 在 GitHub repository 的 **Settings → Pages**，將建置來源設為 **GitHub Actions**。
4. 每次推送到 `main` 後，`.github/workflows/pages.yml` 會自動發布網站。發布網址格式為 `https://<帳號>.github.io/<repository>/`。

## 連接 Firebase Google 登入

1. 在 Firebase Console 建立 Web App，啟用 **Authentication → Google**，並建立 Cloud Firestore。
2. 將 Web App 設定值填入 `firebase-config.js`。Firebase Web API key 是前端識別設定，不是伺服器密鑰；真正的資料保護依靠 Firestore Security Rules。
3. 在 Firebase Authentication 的授權網域加入 `<帳號>.github.io`，以及本機測試所用網域。
4. 使用 Firebase CLI 將本專案的規則發布：

   ```powershell
   firebase login
   firebase use <firebase-project-id>
   firebase deploy --only firestore:rules
   ```

5. 重新整理 Pages 網站後即可使用 Google 登入。登入後儲存的投資條件會寫入 `users/{uid}`；尚未接後端資料服務前，市場報價仍是示範資料。

### Firebase 整合範圍

- `firebase/firestore.rules`：使用者只能讀寫自己的 `users/{uid}` 資料；市場資料只允許登入讀取，前端不能寫入。
- `firebase.json`：指定 Firestore 規則檔案位置。
- `firebase-config.js`：Firebase Web App 設定範本。
- `app.js`：Google 登入與個人條件雲端保存範本。

請先在 Firebase Emulator 或測試專案確認 Security Rules，避免把未保護的資料庫公開。正式市場資料須由 Cloud Functions 使用 Secret Manager 保存供應商金鑰並寫入 Firestore。不可把行情 API 或 AI 服務的私密金鑰放進前端、GitHub 或 Firebase Web App 設定。

## 目前可操作的介面

- 個股／ETF 清單切換、名稱與代號搜尋、建議分類篩選。
- 點選標的查看示範基本面、技術面、風險及圖表。
- Google 登入後，第一次登入會要求填寫買股目的、預計持有時間及目前持股；可勾選目前沒有持股。
- 投資條件與持股使用登入者 UID 分開保存至 Firestore；未登入預覽資料僅存於目前瀏覽器。
- 清楚標示示範行情，並提醒正式上線依賴授權供應商。

## 尚未接上的正式服務

- 全台股個股與 ETF 每分鐘行情、歷史行情、財報與 ETF 成分資料。
- Cloud Functions 排程、資料清理、指標與個人化規則計算。
- AI 白話說明服務及有證據代碼的輸出驗證。
- 使用者持倉 CRUD、情境試算歷史資料與個人分析 Firestore 寫入。

以上資料介接與雲端工作不適合放在 GitHub Pages 前端。請依規格書先確認供應商授權、全市場每分鐘更新能力、計費及 Firebase Functions 預算，再啟用正式模式。


