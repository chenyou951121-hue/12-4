# 衡見｜股票整理建議系統 GitHub Pages 原型

這是一個依《股票整理建議系統_最終系統規格書_v2》製作的響應式靜態網站原型，使用 HTML、CSS、原生 JavaScript，並附上 Firebase Authentication、Firestore Rules 與 GitHub Pages Actions 的整合起點。

> **全市場名錄與行情範圍不同：** 頁面名錄由 TWSE、TPEx 公司名錄及 TWSE ETF 名錄產生，工作流程每個平日約台灣時間 08:37 更新。每列的星號會把關注標的私密保存至目前登入者的 Firestore 帳號。即時行情原型仍只涵蓋六檔示範標的（2330、2317、2454、0050、00878、006208）與加權／櫃買指數，每 5 分鐘左右更新；其他標的仍會列出，但會標示尚未取得行情、財報或分析資料。基本面、技術指標、適合度及歷史圖表仍是示範資料，請勿據此直接交易。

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

- `firebase/firestore.rules`：使用者只能讀寫自己的 `users/{uid}` 資料與關注項目；市場資料只允許登入讀取，前端不能寫入。
- `firebase.json`：指定 Firestore 規則檔案位置。
- `firebase-config.js`：Firebase Web App 設定範本。
- `app.js`：Google 登入與個人條件雲端保存範本。

請先在 Firebase Emulator 或測試專案確認 Security Rules，避免把未保護的資料庫公開。正式市場資料須由 Cloud Functions 使用 Secret Manager 保存供應商金鑰並寫入 Firestore。不可把行情 API 或 AI 服務的私密金鑰放進前端、GitHub 或 Firebase Web App 設定。

## 目前可操作的介面

- 上市櫃個股名錄、上市 ETF 名錄、名稱與代號搜尋、產業分類瀏覽；名錄每個平日自動更新。
- 各列星號可加入／移除「關注項目」，並透過 Firestore 僅保存在登入者自己的帳號；另有「所有台灣股票」與關注項目的獨立篩選。
- 點選標的查看示範基本面、技術面、風險及圖表。
- Google 登入後，第一次登入會要求填寫買股目的、預計持有時間及目前持股；可勾選目前沒有持股。
- 投資條件與持股使用登入者 UID 分開保存至 Firestore；未登入預覽資料僅存於目前瀏覽器。
- 清楚標示示範行情，並提醒正式上線依賴授權供應商。

## 尚未接上的正式服務

- 全市場個股與 ETF 行情、歷史行情、財報與 ETF 成分資料；目前名錄涵蓋上市櫃個股及 TWSE 上市 ETF，行情原型僅涵蓋六檔標的與兩個指數。
- Cloud Functions 排程、資料清理、指標與個人化規則計算。
- AI 白話說明服務及有證據代碼的輸出驗證。
- 使用者持倉 CRUD、情境試算歷史資料與個人分析 Firestore 寫入。

目前行情排程由 `.github/workflows/market-data.yml` 執行，報價快取存於 `market-data` 分支的 `market-data/market-quotes.json`；個股與 ETF 名錄由 `.github/workflows/instrument-list.yml` 每個平日更新，寫入網站的 `market-data/instruments.json`。完整名錄不代表已有完整行情或投資分析。若要擴充至全市場或更可靠的即時行情，需先確認資料供應商授權與服務條款，再評估付費行情服務及後端預算。不可把行情服務私密金鑰放進前端或公開 GitHub。


