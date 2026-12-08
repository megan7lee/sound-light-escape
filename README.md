# 聲光密室｜地下寶石工坊

繁體中文第三人稱 3D 網頁遊戲，供國小自然第三單元「有趣的聲光現象」使用。工坊場景取材自《地淵珠寶匠 Demo》的地底珠寶工坊設定。石牆、礦樣、照明與機關以 Babylon.js 建立。

## 試玩

在本資料夾啟動靜態伺服器，例如 `python3 -m http.server 8811`，再開啟 [本機網頁](http://localhost:8811/)。需支援 WebGL。網頁依賴已放在 `vendor/`，也可將整個資料夾部署到靜態網站主機或 GitHub Pages。

- 用 **WASD** 或**方向鍵**操控琥珀走路，拖曳畫面轉動跟拍鏡頭。觸控裝置可使用畫面下方的方向按鈕。
- 從 01 號門開始探索十間獨立密室，每間各有一張機關工作臺。靠近後按 **E** 或點「互動」。
- 在 3D 場景的工作臺上拖動零件、移動孔板或旋轉鏡面，琥珀會伸手跟著操作。符合任務條件後按「檢查機關」。鍵盤玩家可使用「鍵盤操作」。按 Esc 可離開工作臺。
- 先在各房找到師傅的紀錄並按 E 閱讀。故事裡留下現象或觀察線索，回到工作臺後依任務目標推理操作。
- 解完十道機關後，到升降門輸入筆記上收集到的四個數字。
- 進度存在目前瀏覽器。使用「重新開始」可清除進度。通關後可從成果頁選「再試四格密碼鎖」。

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
