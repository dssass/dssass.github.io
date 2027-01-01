/* 複製文清單。要加新的一篇，在最上面多放一項就好，版面、換櫃、搜尋都會自己處理。

   每一項上線時會自動有自己的網頁 /CopyPasta/<id> 和分享預覽圖。id 就是網址，上線後不要改。

   必填
     id    英文代號，不能重複，也是分享連結的結尾
     cat   分類，可以放好幾個：eat 吃的、fight 吵架、love 感情、work 上班上課、money 投資、junk 幹話
     see   標題        tag 架上的短名（8 個字內最好看）
     text  全文，會原封不動進剪貼簿，換行用 \n
   選填
     hot:1 最近在紅的，會排前面、貼「最近」標籤（同時在 cat 放 'hot'）；退燒就拿掉
     note  什麼時候貼      src 出處：[名字, 網址]，或 'dcard'
     en    英文：[標題, 架上短名, 大意]，不寫就顯示中文
     word  罐子上的字（1 到 3 個字），不寫就用 tag 前兩個字
     shape 罐形、c 配色、art 圖案，不寫就自動配一個

   改完這個檔，把 index.html 裡 texts.js?v= 後面的數字加 1，大家才會馬上看到新的。 */
window.COPYPASTA = [
  { id:'street', cat:['hot','fight'], shape:'slim', word:'國安', c:['#56703a','#33472a','#f5e8bf'], art:'camo', hot:1,
    see:'看到台灣人拍街景', tag:'台灣人拍街景',
    text:'版主，你的影片拍到街景，請你下架，這嚴重涉及到國安危機，在這敏感的時刻，你為什麼要把台灣的街景拍影片還上傳到網路上，你不知道你這樣的行為已經嚴重影響國家安全了嗎？',
    en:['Someone films a street in Taiwan','Filming a street','Your video shows a street. Please take it down, this is a national security crisis. At such a sensitive time, why would you film Taiwan\'s streets and put them online?'],
    noteEn:'From December 2026, when a passer-by told a streamer that filming a street was a security risk' },
  { id:'beitou', cat:['hot','eat'], shape:'can', word:'北投', c:['#fff3d6','#f0b13a','#9a2d12'], art:'egg', hot:1,
    see:'北投早餐', tag:'北投早餐', note:'有人問哪裡好吃，整串貼上去', src:['@kozuje','https://www.threads.com/@kozuje/post/DgCGXQBEUgH'],
    text:`漂亮 北投早餐你問我
我跟你講 你比問一百個北投人都準

北投早餐來 我先給你來齁
北投早餐 中式先給你來一套 阿輝伯蘿蔔絲餅
A先給你來一套 早上六點就開始排隊了
這個狗幹好吃 記得加蛋加辣先來一份

然後這個你 如果你早上買了這個會餓的話
再去旁邊市場高記 自己路線找一下啦
北投高記茶莊 路線自己找一下

然後這個 你以為結束了 還沒有 還有這招
傳統豆花堂 中式的 這家也穩到不行

這個你再不喜歡 沒關係 再往豆花堂上面走
早安勇士 不用多說包C的 炸雞沙拉直接點起來

再不行 再往上走 都是同一條路
哈柔早餐 卡拉雞腿堡加蛋加辣 過癮 嘎嘣脆

還要是不是 還要是不是 還要去甲S啦 羚羊那麼多tmd 先吃一吃再來講`,
    en:['Breakfast in Beitou','Beitou breakfast','A breathless local guide to breakfast in Beitou, Taipei: one shop after another, all of them worth the queue.'], noteEn:'For anyone asking where to eat' },
  { id:'leave', cat:['hot','junk'], shape:'box', word:'再見', c:['#58b7e6','#2479b5','#ffffff'], art:'plane', hot:1,
    see:'我決定離開台灣了', tag:'離開台灣了', note:'有人自爆糗事，陪他一起走', src:['@thewho0711','https://www.threads.com/@thewho0711/post/Dg7Jwp4k1ib'],
    text:'我決定離開台灣了\n因為我剛剛在八方點了15個\n鍋哩咖貼\n再見',
    en:['I have decided to leave Taiwan','Leaving Taiwan','I have decided to leave Taiwan, because I just mixed up the words "curry potstickers" while ordering fifteen of them. Goodbye.'], noteEn:'When someone shares an embarrassing moment' },
  { id:'tofu', cat:['hot','junk'], shape:'box', word:'霉', c:['#f4f6f1','#c9d6cf','#3c5a4b'], art:'mold', hot:1,
    see:'霉豆腐，不能摸', tag:'霉豆腐', note:'有人發雪景，就當他在賣豆腐',
    text:'欸不能摸，不能摸呀這是霉豆腐，欸你別揪我豆腐啊，我這是要賣的你揪了我怎麼賣啊，你都要了是吧，行行行這是我們家手工製作的霉豆腐，平時吃什麼口味，微辣麻辣？',
    en:['Don\'t touch the fuzzy tofu','Fuzzy tofu','Don\'t touch that, it\'s my fuzzy tofu. I\'m selling it, how can I sell it if you pinch it? You\'re taking all of it? Fine. Mild or numbing hot?'], noteEn:'For snow photos: pretend the snow is fermented tofu for sale' },
  { id:'rotten', cat:['eat'], shape:'pet', word:'爛', c:['#ffcf2b','#a8501b','#c3201b'], art:'burst',
    see:'看到有人發爛', tag:'有人發爛', note:'學杜力拿著東西自拍，說「爛○○」的那種貼文',
    text:'如果你知道店家花了多少人力和金錢擺出這櫃冰箱 而你因為花了很多時間在模仿杜力的角度跟表情想拍照結果導致整個冰箱的飲料都賣不出去了 你是不是會收回「爛」這個形容詞',
    en:['Someone posts a "rotten!" selfie','A "rotten!" selfie','If you knew how much work and money went into stocking this fridge, and that your long Ray Du impression kept every drink in it from selling, would you take back the word "rotten"?'],
    noteEn:'The meme: pose like YouTuber Ray Du with something overpriced and call it rotten (爛)' },
  { id:'redbean', cat:['eat','fight'], shape:'can', word:'紅豆', c:['#8e2a2c','#5f1719','#ffe6bd'], art:'cake',
    see:'紅豆餅之亂', tag:'紅豆餅之亂', note:'有人在抓支語的時候', src:['@chenyiming19','https://www.threads.com/@chenyiming19/post/DW0lHIjkQWH'],
    text:'剛剛辦公室發生紅豆餅之亂…😳\n有一位同事說他要去買紅豆餅，問大家要什麼口味。\n然後另一位女同事說紅豆餅是「支語」，台灣人講車輪餅。以紅豆餅統稱蘿蔔絲、奶油、等等的餡料是扁平化的支語用法。\n結果馬上爆發激烈衝突，十幾個人圍剿一個人，現在那位女同事在旁邊哭，我也不敢上前安慰她……\n附註：我們辦公室20人、男女各半，全都20幾歲的年輕人。老實說有點難以想像會爆發這麼激烈的衝突……😓',
    en:['The red bean cake riot','Red bean cake riot','An office falls apart because one colleague says "red bean cake" is a mainland Chinese word and the proper Taiwanese name is "wheel cake".'], noteEn:'For arguments about which words are Taiwanese' },
  { id:'delete', cat:['love','junk'], shape:'slim', word:'刪了', c:['#3b8be0','#1c559c','#ffffff'], art:'sweat',
    see:'兄弟刪了吧', tag:'兄弟刪了吧', note:'看到太真實的貼文，受傷的是我朋友',
    text:'兄弟刪了吧，我朋友有點破防了，我是無所謂的，沒那麼容易的，不輕易破防的，但是我一個朋友可能有點汗流浹背了，他不太舒服想睡了，當然不是我，我一直都是行的，以一個旁觀者的心態看吧，也不至於破防吧，就是想照顧下我朋友的感受，他有點破防了，還是建議刪了吧，當然刪不刪隨你，我是沒感覺的。',
    en:['Delete this, bro','Delete this, bro','Delete this, bro. I\'m fine, but a friend of mine is a little hurt by it. He\'s sweating and wants to lie down. Not me, obviously. Keep it up if you like, I feel nothing.'], noteEn:'When a post hits too close to home' },
  { id:'saint', cat:['fight'], shape:'milk', word:'聖母', c:['#86abe0','#3f69ad','#ffffff'], art:'halo',
    see:'這麼喜歡當聖母', tag:'喜歡當聖母', note:'有人在留言區當聖母',
    text:`既然這麼喜歡當聖母
那我給你點建議

你可以先坐飛機到羅馬達芬奇機場，然後坐地鐵a線（紅線）到ottaviano san pietro站下車，跟著人流，或者看路邊的牌子，按標注”St Peter’s Basilica”的指示牌走，大概步行15分鐘就能到聖彼得廣場，然後跟著廣場上的隊伍排隊，旺季可能要1小時，排到你後就可以進去聖彼得大教堂，免費的，裡面有米開朗基羅的成名之作，是聖母瑪利亞抱著耶穌的雕塑，用錘子把聖母敲掉，你坐上去抱著耶穌。`,
    en:['Since you love playing the saint','Playing the saint','Detailed directions, airport to basilica, to the famous statue of Mary in Rome, so that you can take her place.'], noteEn:'For someone being holier-than-thou in the comments' },
  { id:'medal', cat:['fight'], shape:'can', word:'獎牌', c:['#d5d9df','#9aa1ab','#b3211c'], art:'crack',
    see:'哲哲摔獎牌', tag:'哲哲摔獎牌', note:'有人吵架要選邊站，不管他們在吵什麼',
    text:'媽的勒 哲哲摔獎牌整個黃氏兄弟頻道工作人員誰都可以說這句話就唯獨你瑋瑋不行 瑋瑋要是真的很看重這個頻道這份工作就不會開會的時候度估 這不只是不尊重哲哲和其他工作人員 同時也是不把頻道當回事 這就好比說兩個人住一起一個衛生習慣很差衣服襪子永遠不洗總是亂丟 垃圾也隨手扔 懶得去廁所所以尿尿在寶特瓶裡全部積在床底下 然後有一天另一個人突然爆發了拿錘子把房間敲爛 對雖然這很不理智 但如果不是那個衛生習慣很差的人搞事哪會發生這種事情 砸爛房間也好哲哲摔獎牌也好我覺得這些的責任歸屬是一開始就做不對的人 如果他沒有起個頭哪會有後面一連串的事情發生 再說了哲哲也不是什麼精神有狀況的人一定是像影片裡瑋瑋那樣一直屢勸不聽哲哲才會爆發的 其實比起心疼瑋瑋這個開會睡覺的巨嬰 我更心疼扮黑臉的哲哲 甚至在事後承擔安慰瑋瑋的角色 就像瑋瑋當下說的這頻道不是只有一個人在做的 瑋瑋對工作對頻道是如此散漫他看到獎牌被摔的當下情緒都已經激動成這樣了 更何況是對頻道更上心的哲哲 如果不是為了警惕瑋瑋再加上知道獎牌是假的了 他又何嘗願意做出這種事情呢 我覺得 瑋瑋於情於理都沒資格對哲哲摔獎牌的行為說出這種重話 畢竟他自己有錯在先',
    en:['The smashed YouTube award','Smashed award','A very long, very serious ruling on an old argument between two YouTuber brothers, one of whom smashed their play button award.'], noteEn:'For any argument, whatever it is about' },
  { id:'concrete', cat:['junk'], shape:'tall', word:'混泥土', c:['#c4c1b7','#8b887f','#b2361d'], art:'mix',
    see:'42號混泥土', tag:'42號混泥土', note:'看不懂對方在講什麼，就讓他也看不懂',
    text:'我個人認為義大利麵就應該拌42號混泥土，因為這個螺絲釘的長度很容易直接影響到挖掘機的扭矩。你往裡砸的時候，一瞬間他就會產生大量的高能蛋白，俗稱UFO，會嚴重影響經濟的發展，以至於對整個太平洋，和充電器的核污染。再或者說透過這勾股定理很容易推斷出人工飼養的東條英機，他是可以捕獲野生的三角函數，所以說不管這秦始皇的切面是否具有放射性，川普的N次方是否有沈澱物，都不會影響到沃爾瑪跟維爾康在南極匯合。',
    en:['Spaghetti with no. 42 concrete','No. 42 concrete','I believe spaghetti should be served with no. 42 concrete, because the length of the screw affects the torque of the excavator. It goes on like this.'], noteEn:'Pure nonsense, for posts that make no sense either' },
  { id:'nostep', cat:['fight'], shape:'slim', word:'沒退', c:['#ef3b2d','#17161a','#ffffff'], art:'split',
    see:'統神一步沒退', tag:'一步都沒退', note:'輸了，但是不能認',
    text:`這是一個不公平的比賽啊
欸笑死人欸
他剛剛打我我有退嗎
我一步都沒有退欸
欸你們裁判是怎麼判的啊
欸不是
我一步都沒有退然後判我輸喔
被我打到流鼻血的贏喔
有沒有邏輯啊不是啊
我把他打到噴鼻血 這樣算我輸喔
他打我 我一步都沒有退ㄟ
啊這樣算我輸喔
你們裁判怎麼判的啦
好啦 我要回家了啦
50萬匯給你啦 乞丐`,
    en:['I never took one step back','Not one step back','This match was unfair. Did I step back when he hit me? Not once. He has the nosebleed and I lose? Who judges like this? Fine, I\'m going home.'], noteEn:'A streamer after losing a boxing match. For sore losers' },
  { id:'breakfast', cat:['eat'], shape:'pet', word:'吃飽', c:['#fff0d2','#c98d55','#8a3a12'], art:'burst',
    see:'早餐吃到飽', tag:'早餐吃到飽', note:'有人發早餐照，或說自己吃飽了',
    text:'好 那今天呢 風光明媚風和日麗 因為我以前在唸書的時候 我常常覺得很奇怪就是我到學校然後看他們吃什麼早餐都是吃一份蛋餅配一杯奶茶 或是 一個漢堡配一杯奶茶 或是一份蘿蔔糕配一杯奶茶 每次吃完都說啊我吃飽了我心裡就想說：「這真的可以吃飽？」因為你知道我通常早餐我都點3份可能 3個 我想說這樣就能吃飽？一定是唬人的嘛 我才想到說大家都是要面子的：「沒有沒有 我都帶好幾份去吃」「那是你嘛 你不要臉嘛 我說正常的」 我就想說 不行 我們一定要做個企劃 就是有一天要讓自己的胃滿足 大滿足 所以今天的企劃就是 早餐吃到飽',
    en:['All-you-can-eat breakfast','All-day breakfast','A YouTuber\'s video intro: how can anyone be full after one egg crepe and a milk tea? They must be lying. So today we eat breakfast until we are actually full.'], noteEn:'For breakfast photos' },
  { id:'soldier', cat:['hot','love'], word:'吃苦', see:'軍人不怕吃苦', tag:'軍人不怕吃苦', hot:1, note:'「離開台灣」的另一罐，適合有人問感情', src:['@stv__l_i_n','https://www.threads.com/@stv__l_i_n/post/DhjthXICHGL/%E6%88%91%E6%B1%BA%E5%AE%9A%E8%A6%81%E9%9B%A2%E9%96%8B%E5%8F%B0%E7%81%A3%E4%BA%86%E5%89%9B%E5%89%9B%E8%80%81%E5%A9%86%E5%95%8F%E6%88%91%E7%82%BA%E4%BB%80%E9%BA%BC%E5%A8%B6%E5%A5%B9%E6%88%91%E8%AA%AA%E8%BB%8D%E4%BA%BA%E4%B8%8D%E6%80%95%E5%90%83%E8%8B%A6%E5%A4%A7%E5%AE%B6%E5%86%8D%E8%A6%8B/'],
    text:'我決定要離開台灣了。\n剛剛老婆問我為什麼娶她。\n我說軍人不怕吃苦。\n大家再見。',
    en:['A soldier fears no hardship', 'Hardship','I have decided to leave Taiwan. My wife asked why I married her. I said a soldier is not afraid of hardship. Goodbye, everyone.'] },
  { id:'dingwang', cat:['eat'], word:'冰水', shape:'pet', see:'鼎王低消 650', tag:'鼎王低消650', note:'有人在聊吃到飽、火鍋、怎麼省錢', src:['統神直播','https://dailyview.tw/popular/detail/33446'],
    text:'你說的對，但這就是鼎王麻辣鍋，一桌4個人低消650元任你吃啊！一個人150元湯底，再點個50元的油條，就坐在那邊吃，不用受那個鳥氣，白飯無限盛啊！若飯不夠，店員會跟你90度鞠躬：『貴賓對不起，我們現在白飯在煮，需要等一下，不好意思，貴賓。』我去過鼎王啊！這種態度的啊！鼎王把你當貴賓，點菜的、送菜的還是個美女，不吃飯還有得看，喝完水『欸，我要水』冰水一壺。去鼎王我是不點飲料的啊，冰水一壺、冰水一壺、冰水一壺，豆腐鴨血、豆腐鴨血、豆腐鴨血，冰水、冰水、冰水、冰水……就吃飽啦！',
    en:['Hot pot for the minimum spend', 'Iced water','A streamer explains how four people can fill up at a hot pot chain on the minimum spend: free rice, free tofu, and jug after jug of iced water.'] },
  { id:'erlou', cat:['eat'], word:'續杯', shape:'box', see:'貳樓無限續', tag:'貳樓無限續', note:'鼎王那篇的早午餐版', src:['@oh_wen1102','https://dailyview.tw/popular/detail/33446'],
    text:'貳樓一桌2-4個人沒有低消限制，只要每人點一份主餐，一個300元起的義大利麵再點個歐式麵包盤，就坐在那邊吃，不用受那個鳥氣，歐式麵包無限續啊！若麵包不夠，店員會熱情地跟你說：『沒問題！這就幫您現烤，稍等一下喔，馬上來。』去貳樓我是只點一杯飲料無限續的啊，可樂一杯可樂一杯可樂一杯麵包麵包麵包麵包奶茶奶茶奶茶奶茶，飽到天靈蓋的啊！',
    en:['Endless bread and cola', 'Free refills','The brunch version of the hot pot speech: one main, endless bread, endless cola, endless milk tea.'] },
  { id:'t1', cat:['fight'], word:'翻盤', shape:'slim', see:'T1 開局不利', tag:'T1開局不利', note:'有人快輸了，或剛剛翻盤',
    text:'T1開局不利→T1昏招頻出→T1陷入苦戰→T1垂死掙扎→T1全盤崩潰→T1敗局已定→T1發表獲勝感言',
    en:['T1 are losing', 'T1 comeback','T1 start badly, make terrible calls, struggle, collapse, have surely lost, and give the winner\'s speech.'] },
  { id:'scold', cat:['fight'], word:'罵你', see:'我看到他們都在罵你', tag:'他們都在罵你', note:'有人被留言區圍剿', src:'dcard',
    text:'我看到他們都在罵你，我一直在哭。\n我怎麼就沒想到那些話。',
    en:['I saw them insulting you', 'They insult you','I saw everyone insulting you and I couldn\'t stop crying. Why didn\'t I think of those lines?'] },
  { id:'weiwei', cat:['fight'], word:'挺你', see:'這波我挺瑋瑋', tag:'這波我挺瑋瑋', note:'哲哲摔獎牌的反方', src:['@anseltai_11_26','https://www.threads.com/@anseltai_11_26/post/C5WHScsy2bv'],
    text:'這波我挺瑋瑋，雖然瑋瑋開會睡覺也有不對的地方，可是哲哲摔獎牌真的讓人很傷心，但隨著頻道的成長，不完美的地方也一步一步改善，相信大家都很喜歡黃氏兄弟，這件事已經過滿久了，大家要心平氣和的討論，不能只用一件事去判斷他是怎樣的人喔！那些說很娘的人，他們比其他人還要努力，而且他們影片，不比其他百萬YouTuber來的差，他們的每個企劃，做的都很棒......而且為什麼會哭？這代表說，他珍惜他們兄弟倆一起得到的獎勵，再說了，那塊百萬獎牌是他們事前先去訂做的，你們可以去看完整版影片！',
    en:['I side with the other brother', 'Other brother','The reply to the smashed award speech: a gentle, equally long defence of the other brother.'] },
  { id:'dajia', cat:['fight'], word:'大甲', shape:'milk', see:'當聖母，大甲版', tag:'聖母大甲版', note:'喜歡當聖母的台灣路線', src:['@hlljc_','https://www.threads.com/@hlljc_/post/DB3Pca9yFXB'],
    text:'這樣，你聽我的：\n路線大約十分鐘，從大甲火車站出發，沿著站前路向東走。走到文曲路交叉口後左轉，繼續沿文曲路前行。繼續走，直到文昌路，再右轉。沿著文昌路走幾分鐘，您就會看到大甲鎮瀾宮。\n裡面有一尊天上聖母，你把她搬下來，你坐上去。',
    en:['Playing the saint, Taiwan edition', 'Saint, Dajia','The same directions, but to a famous temple in Dajia, Taiwan.'] },
  { id:'faker', cat:['fight','junk'], word:'請神', see:'有時候覺得 Faker 很煩', tag:'Faker請神', note:'有人在看比賽', src:'dcard',
    text:'有的時候真的覺得FAKER很煩\n因為他每次閉眼請神的時候，\n我在家都會突然失去意識',
    en:['Faker is so annoying', 'Faker','Sometimes Faker really annoys me. Every time he closes his eyes to summon a god, I pass out at home.'] },
  { id:'handsome', cat:['love'], word:'帥', shape:'milk', see:'豈是一個帥字能形容', tag:'不只是帥', note:'有人發自拍，用力誇到底', src:'dcard',
    text:'剛剛竟然有人說你「帥」！我反手就給了他一巴掌。你那是——劍眉星眸、清新俊逸、挺鼻朱唇、英俊瀟灑、風流倜儻、明眸皓齒；古雕刻畫、貌若潘安、探扇淺笑；俊美無鑄、風華絕代、英俊臉龐、面如冠玉、才貌雙全；精緻面孔、玉質金相、玉樹臨風、城北徐公、面如冠玉、逸群之才、品貌非凡；淑人君子、才貌雙絕、天下無雙；眉清目秀、神采奕奕、驚才風逸、風流才子、雅人深致；挺鼻薄唇、淡定優雅、落落大方；盛世美顏、相貌堂堂、斯文白淨、擲果潘安、眉星劍目、明眸皓齒；清新脫俗、飄逸寧人、氣宇軒昂、玉樹臨風、風度翩翩；濃眉大眼、氣質非凡、逸群之才、温文爾雅、英俊瀟灑、眉清目秀——豈是你區區一個「帥」字就能形容的？',
    en:['"Handsome" is an insult', 'Too handsome','Someone called you handsome, so I slapped them. Then every four-character compliment in Chinese, because one word is not enough.'] },
  { id:'meaning', cat:['love'], word:'什麼', see:'什麼？你的意思是', tag:'你的意思是', note:'有人說怎麼都交不到女朋友', src:'dcard',
    text:'什麼？你的意思是\n你每天待在宿舍打LOL\n偶爾跑去健身房也沒有參加社團\n然後就會從天而降一個\n身高160-165、日系穿搭、短頭髮、長得可愛、聰明、樂觀、幽默、成熟、獨立、專情、對其他人都很冷漠，只有對你熱情、睡相像小貓、會陪你一起去健身打排球打電動、每天睡前在你懷裡跟你分享她的今天過得怎麼樣，說她有多愛你、吵架時永遠可以好好溝通一起冷靜解決問題的溫柔大姐姐愛上你嗎？',
    en:['So what you are saying is', 'Dream girl','You stay in your room playing games all day, and you expect the perfect partner to fall from the sky?'] },
  { id:'boyfriend', cat:['love','work'], word:'不考', see:'希望我的男朋友', tag:'什麼破考試', note:'有人考前崩潰', src:'dcard',
    text:'希望我的男朋友 可以撕掉我的書\n對我說：什麼破考試啊我們不考了\n我家有五個公司 億萬家產 十套別墅\n我帶你環遊世界',
    en:['Forget that stupid exam', 'Forget exams','I hope my boyfriend tears up my books and says: forget that stupid exam. My family owns five companies and ten villas. Let\'s travel the world.'] },
  { id:'newton', cat:['love'], word:'光', shape:'slim', see:'牛頓認為光是粒子', tag:'牛頓的光', note:'有人曬恩愛，或你想告白', src:'dcard',
    text:'牛頓他認為光是粒子，但我認為，光是跟你在一起就夠了',
    en:['Newton on light', 'Newton','A pun on 光, which means both "light" and "just": Newton thought light was particles. I think just being with you is enough.'] },
  { id:'stem', cat:['love'], word:'理工', shape:'can', see:'理工男最好養了', tag:'理工男最好養', note:'有人在聊理工男', src:'dcard',
    text:'理工男最好養了\n無聊的時候就叫他過來\n覺得很煩了就叫他滾去旁邊玩皇室戰爭\n想要他滾遠一點就叫他去玩世紀帝國\n大概三個小時都不會來煩你\n不知道要聊什麼就假裝對他的電路板很有興趣應該也可以講個半小時👍',
    en:['Engineers are easy to keep', 'Engineers','Bored? Call him over. Annoyed? Send him to play a strategy game, that buys you three hours. Nothing to say? Ask about his circuit board.'] },
  { id:'poya', cat:['love'], word:'寶雅', see:'想把妹的朋友們', tag:'去寶雅', note:'有人問去哪裡認識女生', src:'dcard',
    text:'*溫馨提醒*\n想把妹的朋友們\n建議不要去夜店了\n去寶雅 男女比例一比十\n而且女孩們去那裡，就是為了帶一些沒有用的東西回家',
    en:['Where to meet girls', 'Meet girls','Forget nightclubs, go to the drugstore. Ten girls to every boy, and they all go there to take something useless home.'] },
  { id:'badwoman', cat:['love','junk'], word:'裝壞', see:'我不是當壞女人的料', tag:'當不成壞女人', note:'有人發美照，或你要發美照', src:'dcard',
    text:'我發現我真的不是當壞女人這塊料\n我無論怎麼刻意裝壞\n都會透露出一股可愛呆萌無辜水靈大方俏麗感',
    en:['Not cut out to be a bad woman', 'Bad woman','However hard I try to look bad, I still give off an air of adorable innocence.'] },
  { id:'monday', cat:['work'], word:'週一', shape:'can', see:'不再討厭星期一了', tag:'不討厭星期一', note:'有人在喊不想上班', src:'dcard',
    text:'我不再討厭星期一了\n我已經成熟了\n我討厭一整個星期',
    en:['I no longer hate Mondays', 'Mondays','I no longer hate Mondays. I have matured. I hate the whole week.'] },
  { id:'dino', cat:['work','junk'], word:'恐龍', see:'我是騎恐龍天才', tag:'騎恐龍天才', note:'有人說自己一事無成', src:'dcard',
    text:'其實有時候會覺得，我也許不是一個真的什麼天賦都沒有的人，搞不好我是一個騎恐龍天才，只是恐龍剛好滅絕了而已',
    en:['A gifted dinosaur rider', 'Dino rider','Maybe I do have a talent. Maybe I am a genius at riding dinosaurs, and they just happen to be extinct.'] },
  { id:'professor', cat:['work'], word:'請假', see:'教授，我必須放棄區段考', tag:'教授我要請假', note:'有人不想考試、不想上班', src:'dcard',
    text:'教授，很抱歉我必須放棄區段考。\n我必須請假一陣子了。我即將前往舊金山\nSteve Kerr已經撥打多通電話給我了，說他們需要我。避免球隊無人可用的窘境。\n並且我將會聯合Jimmy Butler\n協助 Stephen Curry 取得勝利\n拿下那該死的第五冠',
    en:['Professor, I must skip the exam', 'Skip the exam','Professor, I must give up the midterm. The Warriors have called me several times and they need me in San Francisco.'] },
  { id:'trump', cat:['money'], word:'開玩笑', shape:'tall', see:'每天的川普和股票', tag:'每天川普', note:'股市又在亂跳', src:'dcard',
    text:'每天\n川普：我可能做一些瘋狂的事情\n股票：📉\n川普：可能也不做\n股票：📈\n川普：但是如果我做\n股票：📉\n川普：算了，我開玩笑的\n股票：📈\n川普：其實我沒在開玩笑\n股票：📉\n川普：哈哈，我就是在開玩笑\n股票：📈',
    en:['Trump and the market, daily', 'Daily Trump','Trump: I might do something crazy. Stocks: down. Trump: or I might not. Stocks: up. Repeat.'] },
  { id:'rich', cat:['money'], word:'三年', see:'投資炒股快三年', tag:'炒股快3年', note:'有人曬對帳單', src:'dcard',
    text:'投資炒股已經快3年\n早就不需要工作。\n今天悠閒地逛街時，碰到一位大學同學，他過得並不好。\n我看得出來他沒什麼錢，因為他只往我的碗裡放了10塊錢。',
    en:['Three years of trading stocks', '3 years in','I no longer need a job. Today I ran into an old classmate who is clearly struggling, because he only put ten dollars in my bowl.'] },
  { id:'bank', cat:['money'], word:'貸款', shape:'can', see:'如果你跟銀行貸款', tag:'理財建議', note:'有人問房貸、問怎麼理財', src:'dcard',
    text:'如果你跟銀行貸款\n你要花30年才能把錢還完\n但如果你直接搶銀行\n你10年後就會出來\n關注我 給你更多理財建議',
    en:['Financial advice', 'Bank loan','A bank loan takes 30 years to pay off. If you rob the bank, you are out in 10. Follow me for more financial advice.'] },
  { id:'overthink', cat:['money','junk'], word:'在家', see:'待在家會過度思考', tag:'出門就花錢', note:'假日不知道要不要出門', src:'dcard',
    text:'待在家裡我會過度思考，但出去我又會過度消費',
    en:['Stay in or go out', 'Stay or go','If I stay home I overthink. If I go out I overspend.'] },
  { id:'kebug', cat:['junk'], word:'客蟲', shape:'pet', see:'這是客蟲', tag:'這是客蟲', note:'有人問這是什麼蟲', src:['@patrickstar_jie','https://www.threads.com/@patrickstar_jie/post/DAIeBjsTMbi'],
    text:'這其實叫做客蟲\n客蟲屬於昆蟲半翅目，獵捕的時候非常兇殘，用體內的毒素慢慢殺死獵物，最早的時候出現在唐朝，被唐朝詩人「賀知章」發現，並為客蟲寫了一首唐詩。\n詩中說道：兒童相見不相識，笑問客蟲何處來。',
    en:['It is a guest bug', 'Guest bug','A very serious insect entry that turns out to be a pun on a Tang dynasty poem. For anyone asking what bug this is.'] },
  { id:'wanbug', cat:['junk'], word:'萬蟲', see:'這是萬蟲', tag:'這是萬蟲', note:'有人問這是什麼蟲', src:['@patrickstar_jie','https://www.threads.com/@patrickstar_jie/post/DAIeBjsTMbi'],
    text:'這是萬蟲 是脆上的猴子最愛吃的蟲子\n因為他常常跟著蝗蟲一起過境\n然而他的速度始終超級快\n而猴子常常吃不到而用叫聲來叫著它\n所以古人才有一首詩是這樣念的\n「兩岸猿聲啼不住 輕舟已過萬蟲山」',
    en:['It is a ten-thousand bug', '10,000 bug','Another fake insect entry, this one a pun on a famous line by Li Bai.'] },
  { id:'sticky', cat:['junk','fight'], word:'可蓮', shape:'milk', see:'這是口黏蟲', tag:'這是口黏蟲', note:'有人在裝可憐', src:['@yuehang_','https://www.threads.com/@yuehang_/post/C_AhbetTnW-'],
    text:'這是口黏蟲喔，口黏蟲屬於昆蟲綱淚目，雜食非常凶殘，在猿人時代就已經出現。口黏蟲會寄身在人身上，且口黏蟲本身帶有劇毒，叫做孤毒，是一種神經毒素，中毒者身體會產生EMO反應，若不及時解毒，時間一長就會在身上長出蓮花，俗稱「可蓮」，牠便是以此得名。',
    en:['It is a pity bug', 'Pity bug','A fake insect entry for people who fish for sympathy. Its name sounds like "poor thing".'] },
  { id:'xmas', cat:['junk'], word:'耶誕', shape:'can', see:'耶誕城守則', tag:'耶誕城守則', note:'有人要去耶誕城，或剛從那裡回來', src:'dcard',
    text:'耶誕城守則\n1. 不要去耶誕城。\n2. 如果你不得已要去，請隱瞞你住在板橋區的朋友。\n3.如果你只是路過板橋沒有要去耶誕城，請不要在假日晚上前往。\n4.看到帶著LED燈動物頭飾的人，那不是人類，他們已經變成猴子了。\n5.如果你下班下課需要從捷運轉乘火車回家，請選擇台北車站。\n6.盡量不要毆打帶著LED燈動物頭飾的人。\n7.請抑制你想拿LED燈公主魔杖攻擊小孩的想法。\n8.如果你的朋友要約你去那他應該不是板橋人。\n9.聖誕節期間為了自身安全請不要在板橋人面前提起耶誕城三個字。',
    en:['Christmasland rules', 'Xmas rules','Nine survival rules for the Christmas festival in Banqiao, written by someone who has to commute through it.'] },
  { id:'berlin', cat:['junk'], word:'兩德', see:'修築柏林牆', tag:'一舉兩德', note:'有人說一舉兩得', src:'dcard',
    text:'修築柏林牆真是一件一舉兩德的事情啊',
    en:['The Berlin Wall', 'Berlin Wall','A pun: "two birds with one stone" sounds exactly like "one act, two Germanys".'] },
  { id:'abandon', cat:['junk','work'], word:'椅子', shape:'box', see:'一張椅子的英文', tag:'一張椅子英文', note:'有人在背單字', src:'dcard',
    text:'一張椅子用英語怎麼說？\na chair？\n不對應該是abandon',
    en:['How to say "a chair"', 'A chair','A pun: 板凳 (bandeng) is a stool, so one stool must be "abandon".'] }
];
