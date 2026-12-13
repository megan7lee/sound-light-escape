# 聲光密室｜地下寶石工坊

繁體中文第三人稱 3D 網頁遊戲，供國小自然第三單元「有趣的聲光現象」使用。工坊場景取材自《地淵珠寶匠 Demo》的地底珠寶工坊設定。石牆、礦樣、照明與機關以 Babylon.js 建立。

## 試玩

在本資料夾啟動靜態伺服器，例如 `python3 -m http.server 8811`，再開啟 [本機網頁](http://localhost:8811/)。需支援 WebGL。網頁依賴已放在 `vendor/`，也可將整個資料夾部署到靜態網站主機或 GitHub Pages。

- 用 **WASD** 或**方向鍵**操控琥珀走路，拖曳畫面轉動跟拍鏡頭。觸控裝置可使用畫面下方的方向按鈕。
- 從 01 號門開始探索十間獨立密室，每間各有一張機關工作臺。靠近後按 **E** 或點「互動」。
- 在 3D 場景的工作臺上拖動零件、移動孔板或旋轉鏡面，琥珀會伸手跟著操作。選好答案或完成配置後按 E 檢查機關。解開後再按 E 回到走動模式，用 WASD 或方向鍵走向下一間。也可以直接按移動鍵繼續走，或在操作中按 Esc 離開工作臺。
- 走近任務台，按 E 或點「查看線索」。閱讀同一張卡上的線索和解謎任務後，按 E 或點「開始操作機關」即可原地操作。
- 總用時從輸入有效的學生代碼開始，包含測驗、探索、閱讀線索和操作機關。每關從第一次進入該關起算，解開後停止。成果顯示交後測時的總用時。
- 解完十道機關後，到升降門輸入筆記上的四位數字，按 E 或 Enter 解鎖。操控琥珀沿石坡走到戶外步道，會放煙火並顯示成果。成果頁的「重走戶外出口」可再走一次。
- 進度存在目前瀏覽器。使用「重新開始」可清除進度。通關後可從成果頁選「再試四格密碼鎖」。

## 前後測與 Google 試算表

1. 在目標 Google 試算表開啟「擴充功能 → Apps Script」，貼上 `Code.gs`。儲存後選擇並執行一次 `setupRecords`，依 Google 畫面授權。它會建立「解謎紀錄」、「測驗逐題」和「前後測總分」的表頭，並保留原有的解謎紀錄。
2. 將腳本部署為「網頁應用程式」，執行身分選「我」。若要讓 GitHub Pages 上的學生瀏覽器直接送出資料，部署須能接受未登入的請求。試算表本身可維持私人存取。若學校帳戶禁止匿名網頁應用程式，請先用學校允許的部署方式。 [Google 網頁應用程式部署說明](https://developers.google.com/apps-script/guides/web#deploy_a_script_as_a_web_app)
3. 將正式部署的 `/exec` 網址填入 `records-config.mjs` 的 `recordsUrl`，再部署遊戲檔。更新同一個部署時，可沿用原有網址。發給學生前，可用尚未分配的五位數代碼完成前測、至少一關與後測，核對三張工作表。

新一輪遊戲先輸入五位數學生代碼，再做 8 題前測。第一位是年級 4，接著是兩位班級和兩位座號，例如四年甲班 1 號填 `40101`，四年乙班 8 號填 `40208`。解開十關、走到戶外才會開啟 8 題後測。每題答對 1 分，空白或答錯 0 分。兩次測驗共用學生代碼與遊玩編號，重玩會建立新的遊玩編號。已開啟舊版前測的遊玩仍用每份 5 題，避免混用不同滿分的前後測。

- 「測驗逐題」寫入階段、題號、選項、對錯和迷思代碼。未答使用 `BLANK`，答對的迷思欄留空。第 4 題同時出現兩種迷思時，用 `|` 分隔。
- 「前後測總分」以遊玩編號合併兩份測驗，記錄前測總分、後測總分、差值及滿分（F 欄）。兩份都交卷後才會填入進步分數。更新前已完成的紀錄，若「滿分」空白，原滿分為 5 分。
- 「解謎紀錄」使用同一組學生代碼與遊玩編號，保留每關解謎秒數及累計用時。

| 迷思代碼 | 意義 |
|---|---|
| `VIB_UNSEEN`、`VIB_LARGE`、`VIB_ONLY_START` | 看不到就沒振動、只有大幅振動才發聲、只在開始時振動 |
| `AMP_REVERSED`、`AMP_SAME_OBJECT`、`AMP_UNRELATED` | 振幅與音量關係想反、同一物品只能發出同樣音量、振幅與音量無關 |
| `MEDIUM_AIR_ONLY`、`MEDIUM_SINGLE_ONLY`、`MEDIUM_VACUUM` | 只有空氣傳聲、只有某一種非空氣介質能傳聲、真空能傳聲 |
| `LIGHT_SELF`、`LIGHT_BENDS` | 把反光物體當成光源、光自行繞過不透明物體 |
| `REF_BRIGHTNESS`、`REF_THROUGH`、`REF_SELF_TURNS` | 調亮就會移動光點、反射光穿到鏡子背面、反射光自行轉彎 |
| `SIGNAL_*` | 把警示、指示、裝飾或娛樂用途混淆 |
| `PHONE_SLACK`、`PHONE_TENSION_IRRELEVANT`、`PHONE_SOLID_CANNOT_CARRY`、`PHONE_BROKEN_STILL_CARRIES` | 認為鬆線能清楚傳聲、線的鬆緊無關、固體不能傳聲、斷線還能傳遞杯底振動 |
| `MIRROR_COUNT_REVERSED`、`MIRROR_COUNT_FIXED`、`MIRROR_IMAGES_DISAPPEAR` | 判反夾角和影像數量的關係、認為影像數量固定、認為轉動鏡面會使影像全消失 |

學生在首頁輸入教師分發的代碼後，每完成一關即送出學生代碼、遊玩編號、關卡、首次檢查結果、檢查及提示次數、「解謎秒數」（K 欄）及「累計解謎秒數」（L 欄）。第 10 關的 L 欄是解開第十道機關時的累計用時。完整的遊玩用時會在後測交卷時顯示於成果頁。分段題的首次檢查結果指首次送出的當下那一段。新版 K 欄從進入當前關卡開始，包含找線索、閱讀等待和操作。新版 L 欄從錄入有效學生代碼起算，包含前測與探索。進度開始記錄後，重新載入頁面仍會依原起始時間計算。複習已解開的關卡和未輸入代碼的遊玩不會送出紀錄。尚未解開的關卡會累計目前操作資料，等解開才送出。

使用舊版後台時，換上新版 `Code.gs`，重新執行 `setupRecords` 新增 L 欄，再從「管理部署」更新現有部署至新版本。既有資料會保留，舊紀錄的 L 欄為空白。

送出失敗時會將紀錄留在同一瀏覽器並重試，服務端按遊玩編號和關卡去重。若希望限制可接受的學生代碼，可在 Apps Script 的「專案設定 → 指令碼屬性」新增 `STUDENT_CODES`，填入以逗號分隔的大寫代碼。請用課堂代碼，無須輸入姓名或電子郵件。本版已接上「期末遊戲」試算表，移作別班使用時可更換 `records-config.mjs` 的網址。

## 第三單元關卡對照

| 康軒活動 | 關卡 | 操作與觀察 |
|---|---|---|
| 活動一 聲音如何產生和傳播 | 01 橡皮筋的祕密 | 觀察發聲部位的振動，以及停止振動後的變化 |
| 活動一 | 02 鼓面的大小聲 | 用同一面鼓和四種力道比較聲音大小與振動幅度 |
| 活動一 | 03 動物的聲音訊息 | 辨認動物的發聲方式，以及用聲音溝通的例子 |
| 活動一 | 04 聲音走哪條路 | 比較空氣、水、木頭是否能傳聲，再以真空對照 |
| 活動二 光有什麼特性 | 05 暗櫃裡的光源 | 比較自行發光與受照後看得見的物體 |
| 活動二 | 06 小孔排成一線 | 觀察光直線前進與被遮擋後形成的影子 |
| 活動二 | 07 鏡面反射 | 改變鏡面角度，觀察反射光的行進方向 |
| 活動三 如何應用聲與光 | 08 工坊聲光值班 | 依目的操作警示、指示、裝飾與娛樂裝置 |
| 活動三 | 09 接通傳聲筒 | 實驗兩個紙杯與連線，驗證繃緊的線可傳遞振動 |
| 活動三 | 10 鏡中的寶石展 | 調整兩面鏡子的夾角並比較鏡中影像數量 |

關卡依公開教材資源中的活動與實作重點改寫。公開資源尚無可逐頁對照的習作完整版本。[康軒單元影音](https://digitalmaster.knsh.com.tw/all/video/e/nature_page.html?l1=4%E4%B8%8A&l2=%E7%AC%AC03%E5%96%AE%E5%85%83%E3%80%80%E6%9C%89%E8%B6%A3%E7%9A%84%E8%81%B2%E5%85%89%E7%8F%BE%E8%B1%A1) · [康軒版教學及習作評量計畫](https://liyues.mlc.edu.tw/FuncBlock/downloadfile.php?MCode=054625&aid=14&code=6429f3141db749fc71a5314bc615e9e0&download=2504#page=30)

## 錄音授權

遊戲從隨附的錄音擷取短段播放，並依音量滑桿調整播放音量。

| 錄音 | 錄音者及授權 |
|---|---|
| [橡皮筋撥弦](https://freesound.org/people/mudflea2/sounds/708182/) | mudflea2 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [雙斑蟋蟀](https://commons.wikimedia.org/wiki/File:Cricket_Gryllus_bimaculatus_Chirps.oga) | Rickjpelleg · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [紐西蘭的蟬](https://commons.wikimedia.org/wiki/File:New_Zealand_cicada_song.ogg) | T J McKenzie · 公有領域 |
| [歐洲林蛙](https://commons.wikimedia.org/wiki/File:Grasfrosch_Paarungsrufe.OGG) | Rabe19 · 公有領域 |
| [大山雀](https://commons.wikimedia.org/wiki/File:Great_Tit_%28Parus_major%29_%28W1CDR0001393_BD1%29.ogg) | Lawrence Shove／British Library · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

情境參考 [《地淵珠寶匠 Demo》Steam 頁面](https://store.steampowered.com/app/4736580/?l=tchinese)。

## 關卡古典錄音與音效

素材均依下列來源使用。關卡副本裁成指定片段、調整響度、加上淡入淡出，再轉成 AAC。

| 關卡 | 曲目與錄音 | 使用片段與權利 |
|---|---|---|
| 1 | 莫札特《土耳其進行曲》K. 331，Mutopia MIDI 鋼琴音源 | 0:00–0:16。[Wikimedia Commons 公有領域版本](https://commons.wikimedia.org/wiki/File:Rondo_Alla_Turka.ogg) |
| 2 | 佩措爾德《G 大調小步舞曲》BWV Anh. 114，KasraR 數位鋼琴 | 0:03.95–0:19.95，從第一個主旋律音開始擷取。[演奏者的全球公有領域聲明及無條件使用許可](https://commons.wikimedia.org/wiki/File:Minuet-G-Major-BWV-Anh-114.ogv) |
| 4 | 韋瓦第《四季：春》RV 269 第一樂章，摩德納室內樂團 | 0:00–0:18。[Wikimedia Commons，Public Domain Mark 1.0](https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Spring%2C_RV_269_-_I._Allegro.ogg) |
| 8 | 帕海貝爾《D 大調卡農》，〈Canon in D Major〉由 Kevin MacLeod 提供 | 0:24–0:45。[Incompetech 錄音與署名資訊](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100301)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 9 | 巴哈《C 大調前奏曲》BWV 846，Kimiko Ishizaka 鋼琴演奏 | 0:00–0:27。[Wikimedia Commons，CC0 1.0](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg) |

按鈕音與答對音效由 Web Audio API 即時合成，使用卡農風格的和聲與音符組合。
