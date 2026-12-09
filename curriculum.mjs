const option=(label,message)=>({label,message});
export const curriculum={
  2:{
    name:'動物的聲音訊息',group:'聲音',concept:'動物利用聲音傳遞訊息',
    well:'錄音臺',kind:'animal',answer:'cricket',
    conclusion:'動物能用聲音傳遞訊息。蟋蟀用兩片前翅互相摩擦發聲，可以吸引同伴。有些蟬也會用翅膀發聲，牠們是快速甩翅。',
    options:{
      cricket:option('蟋蟀','雄蟋蟀摩擦翅膀發出鳴聲，吸引雌蟋蟀。'),
      cicada:option('蟬','雄蟬常用腹部的發音構造鳴叫，吸引雌蟬。'),
      frog:option('青蛙','雄蛙的鳴叫可以吸引同伴。'),
      bird:option('大山雀','這段是雄性大山雀的鳴唱。鳥類可以用鳴唱傳遞訊息。')
    }
  },
  3:{
    name:'聲音走哪條路',group:'聲音',concept:'固體、液體和氣體都能傳聲',
    well:'傳聲測試槽',kind:'medium',answer:'water',
    conclusion:'在這組樣本中，聲音沿木紋傳得最快，其次是水，最後是空氣。真空沒有可以傳聲的物質。',
    options:{
      air:option('空氣','同學隔著空氣講話時，聲音會透過空氣傳播。'),
      wood:option('木頭','觀察振動沿木紋傳到另一端。木材不同，傳播速度也會不同。'),
      water:option('水','聲音可以透過水傳播。'),
      vacuum:option('真空','聲源仍在振動。真空中沒有可以傳遞振動的物質。')
    }
  },
  4:{
    name:'暗櫃裡的光源',group:'光線',concept:'物體自行發光或反射光後才看得見',
    well:'暗櫃試驗槽',kind:'source',answer:'lamp',
    conclusion:'能自行發光的物體叫光源。有光照在其他物體上，反射的光進入眼睛，我們才看得見它。',
    options:{
      gem:option('寶石','外燈亮時看得到寶石。關掉外燈，寶石自己不會發光。'),
      mirror:option('鏡片','外燈亮時能反射光。關掉外燈，鏡片不會自己發光。'),
      lamp:option('亮著的手電筒','關掉外燈，手電筒仍會發光，也能照亮旁邊的石牌。'),
      coin:option('銅片','外燈亮時看得到銅片。關掉外燈就看不到了。')
    }
  },
  7:{
    name:'工坊聲光值班',group:'聲光應用',concept:'聲光可以警示、指示、裝飾或娛樂',
    well:'值班裝置座',kind:'signal',
    conclusion:'不同的聲音和光可以提醒危險、指示方向、裝飾場景或帶來娛樂。',
    options:{
      garland:option('裝飾燈串','燈串點亮後裝飾入口。'),
      alarm:option('警示鈴','警示鈴發出聲音，提醒附近的人注意。'),
      music:option('音樂盒','音樂盒播放旋律，讓人欣賞。'),
      beacon:option('出口指示燈','指示燈讓人看清楚出口方向。')
    },
    tasks:[
      ['alarm','搬運員背對彎道，礦車就要轉進來了。選一件能提醒搬運員停步的裝置，拖進金框試用，再按 E 檢查。'],
      ['beacon','出口附近停電，訪客在兩條岔路前找不到方向。選一件能標示正確出口的裝置，拖進金框試用，再按 E 檢查。'],
      ['garland','訪客快到了，值班員想在入口布置一排彩色亮點。選一件能完成布置的裝置，拖進金框試用，再按 E 檢查。'],
      ['music','大家安全抵達休息區，想坐下來聽一小段旋律。選一件能在休息時播放旋律的裝置，拖進金框試用，再按 E 檢查。']
    ]
  },
  8:{
    name:'接通傳聲筒',group:'聲光應用',concept:'繃緊的線可以把杯底的振動傳出去',
    well:'傳聲筒測試座',kind:'phone',answer:'taut',
    conclusion:'說話使杯底振動，振動沿著繃緊的線傳到另一個杯底，最後傳到耳朵。',
    options:{
      loose:option('鬆弛的線','線鬆鬆垂下，另一個杯底收到的振動很微弱。'),
      broken:option('斷開的線','線中間斷開，振動無法沿線傳到另一個杯底。'),
      held:option('捏住中段','線雖繃緊，捏住中段會妨礙振動傳過去。'),
      taut:option('拉緊接通','杯底振動沿著繃緊的線傳到另一個杯底，可以聽見。')
    }
  },
  9:{
    name:'鏡中的寶石展',group:'聲光應用',concept:'兩面鏡子多次反射形成多個影像',
    well:'雙面鏡轉盤',kind:'mirrors',answer:'60',
    conclusion:'光能在兩面鏡子之間多次反射。這個展臺的寶石放在中線上，鏡子夾角越小，看到的影像通常越多。',
    options:{
      '45':{...option('45°','數到 7 個鏡中影像。'),images:7},
      '60':{...option('60°','數到 5 個鏡中影像。'),images:5},
      '90':{...option('90°','數到 3 個鏡中影像。'),images:3},
      '120':{...option('120°','數到 2 個鏡中影像。'),images:2}
    }
  }
};
