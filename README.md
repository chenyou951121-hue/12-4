# TaiGood｜股票整理建議系統

這是一個使用 HTML、CSS、原生 JavaScript 的響應式網站，整合 Firebase Authentication、Firestore Rules、全市場公開行情快取及 GitHub Pages Actions。

> **資料來源與頻率：** 上市櫃股票及 TWSE 上市 ETF 名錄由 TWSE、TPEx 公開資料產生，每個平日更新。行情由 TWSE MIS 批次讀取全市場上市櫃股票與 ETF，每個交易日約每 5 分鐘更新；官方收盤日線、月營收、季報與估值資料另依交易所公布時程更新。資料可能延遲、停牌或缺值，介面會保留缺漏狀態，不以示範值取代。星號關注項目仍私密保存於登入者 Firestore 帳號。

## 本機預覽

可使用任一靜態檔案伺服器預覽。以 Python 為例，在此資料夾執行：

```powershell
python -m http.server 8000
```

然後開啟 `http://localhost:8000`。登入服務依 `firebase-config.js` 設定；若未設定 Firebase，登入及雲端個人資料功能無法使用。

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

5. 重新整理 Pages 網站後即可使用 Google 登入。登入後儲存的投資條件會寫入 `users/{uid}`；公開行情快取與分析資料由 GitHub Actions 發布在 `market-data` 分支。

### Firebase 整合範圍

- `firebase/firestore.rules`：使用者只能讀寫自己的 `users/{uid}` 設定、持倉、關注項目與模擬歷史；市場資料只允許登入讀取，前端不能寫入。
- `users/{uid}/riskScenarioHistory/{historyId}`：保存最近最多 50 次模擬快照，包含風險分數、評語、配置與試算時間；快照內容建立後不可修改，擁有者可在「模擬紀錄」中查看或刪除。
- `firebase.json`：指定 Firestore 規則檔案位置。
- `firebase-config.js`：Firebase Web App 設定範本。
- `app.js`：Google 登入與個人條件雲端保存範本。

請先在 Firebase Emulator 或測試專案確認 Security Rules，避免把未保護的資料庫公開。正式市場資料須由 Cloud Functions 使用 Secret Manager 保存供應商金鑰並寫入 Firestore。不可把行情 API 或 AI 服務的私密金鑰放進前端、GitHub 或 Firebase Web App 設定。

## 目前可操作的介面

- 上市櫃個股名錄、上市 ETF 名錄、名稱與代號搜尋、產業分類瀏覽；名錄每個平日自動更新。
- 各列星號可加入／移除「關注項目」，並透過 Firestore 僅保存在登入者自己的帳號；另有「所有台灣股票」與關注項目的獨立篩選。
- 點選標的查看可取得的月與年度累計營收趨勢、最近季報累計獲利與 EPS、營業利益率、本益比／股價淨值比／殖利率、官方收盤日線及技術指標；缺漏欄位會顯示尚無資料。
- Google 登入後，第一次登入會要求填寫買股目的、預計持有時間及目前持股；可勾選目前沒有持股。
- 投資條件與持股使用登入者 UID 分開保存至 Firestore；未登入使用者無法進入分析工作區。
- 總覽的投資風險試算可輸入股票／ETF與股數，依報價市值、持倉集中度、財報趨勢及技術資料產生相對風險分數與白話原因；估值倍數只供脈絡參考，不使用跨產業的固定門檻計分。結果會保存為個人模擬紀錄，不會變更雲端持倉。
- 首頁不直接列出模擬歷史；可由「模擬紀錄」按鈕開啟個人紀錄、搜尋及查看評估，並在確認後刪除不需要的紀錄。
- 股票新聞專區彙整台股市場、公司動態與 ETF 新聞，可依類別篩選及搜尋，並連至原發布媒體閱讀；新聞由免 API 金鑰的 Google News RSS 每小時更新。
- 清楚顯示行情、財報和技術資料的更新時間與缺漏情形。
- 首頁加權與櫃買指數卡可開啟近期市場圖表，含 K 線、VOL、MACD、KD；盤中行情約每 5 分鐘更新，技術圖表使用交易所每日指數資料。

## 資料限制

- 名錄目前涵蓋 TWSE／TPEx 上市櫃個股及 TWSE 公開 ETF 名錄；沒有被該等名錄發布的商品不會自動列入。
- 行情取自交易所公開行情介面，約每 5 分鐘輪詢；官方介面可能限流、暫停或延遲，未回傳的標的會沿用帶有過期標記的上次報價。
- 技術指標使用日收盤 OHLCV 資料，每日收盤後更新；KD 需要至少 9 個交易日，SMA20 至少 20 個交易日，MACD 完整訊號約需 35 個交易日。
- 指數 K 線由 TWSE／TPEx 每月官方日資料彙整；VOL 為同市場公開標的成交股數加總，受每檔日線可用範圍影響，較早日期可能缺資料。
- 財報使用交易所已公布的季報及月營收；季報欄位依報表種類合併，部分產業報表用語或公告延遲仍可能造成個別欄位缺值。綜合分析不會把缺值當成零或虧損。
- ETF 詳情以官方名錄可取得的基金類型、追蹤指數、境外成分與日線行情為主，不會把股票公司的損益表欄位套用到 ETF。
- 個人化研究分數依投資期間加權財報趨勢與日線指標；長期投資以基本面 55%、技術面 45% 計分，短期投資以基本面 35%、技術面 65% 計分。淨利與 EPS 合併看待，營收同時參考單月營收年增率及年度累計營收年增率，避免把相關訊號重複計分。估值需搭配歷史區間、預期獲利及可比同業，目前沒有完整一致的比較基準，因此只展示、不以單一本益比或淨值比門檻計分。
- 個股 VOL 以收盤日成交量對照該股前 5 日與前 20 日均量；只有兩種基準都顯示量增時，才稱為短、中期量能同向，不將原始成交股數拿來跨股票比較。盤中累積量未收盤前不與完整交易日均量比較。近 20 日日報酬標準差、下跌日平均跌幅及上漲日平均漲幅只描述近期波動型態，不預測方向；量能本身不直接加分。
- 本系統目前未納入完整資產負債表、現金流量表、多年度獲利趨勢、歷史估值區間、同業估值基準及 ETF 成分重疊；分數是公開資料整理，不是獲利預測或投資建議，股利與價格也可能變動。
- 交易量研究涵蓋的市場樣本、年代與月／日頻率各不相同；研究結果作為設計風險提示的參考，不直接轉成買賣策略或未來報酬承諾。
- Cloud Functions 排程、AI 白話說明及 ETF 成分股明細未納入目前這個靜態 Pages 資料流程。

行情排程由 `.github/workflows/market-data.yml` 執行；每日財報、估值及日線技術資料由 `.github/workflows/market-analysis.yml` 更新；股票新聞由 `.github/workflows/market-news.yml` 每小時彙整 Google News RSS。快取 JSON 存在 `market-data` 分支，Pages 前端讀取公開快取。官方免費介面並不承諾即時性或服務水準；若要作為正式商用服務，仍須確認交易所資料授權、服務條款及營運需求。


