import type { GameKey } from '@desi-brain/game-engine';

export type RuleGameKey = GameKey | 'ludo' | 'ashta' | 'moksha';

export type Lang = 'en' | 'hinglish' | 'hi';

export interface RuleStep {
  title: string;
  detail: string;
}

export interface RuleCard {
  shortSummary: string;
  goal: string;
  steps: RuleStep[];
  controls: string;
  proTip: string;
  tryOneMove: string;
}

export const UI_STRINGS: Record<
  Lang,
  {
    brandTitle: string;
    brandTag: string;
    mindScore: string;
    streak: string;
    passAndPlay: string;
    vsBot: string;
    onlineRoom: string;
    hintsOn: string;
    hintsOff: string;
    undo: string;
    reset: string;
    rematchSwap: string;
    rulesBtn: string;
    howToPlayTitle: string;
    howToPlayBtn: string;
    winGoalLabel: string;
    controlsLabel: string;
    proTipLabel: string;
    stepPrefix: string;
    flipTurn: string;
    dualUi: string;
  }
> = {
  en: {
    brandTitle: 'Desi Brain & Strategy Hub',
    brandTag: 'Zero-luck Indian strategy games · Chaturanga & Chal',
    mindScore: 'Mind Score',
    streak: 'Win Streak',
    passAndPlay: 'Pass & Play',
    vsBot: 'Play vs Bot',
    onlineRoom: 'Friends / Online',
    hintsOn: 'Hints: On',
    hintsOff: 'Hints: Off',
    undo: 'Undo',
    reset: 'New Match',
    rematchSwap: 'Rematch & Swap Sides',
    rulesBtn: 'How to Play',
    howToPlayTitle: 'How to Play',
    howToPlayBtn: 'Rules',
    winGoalLabel: 'Win Condition',
    controlsLabel: 'Controls',
    proTipLabel: 'Strategy Tip',
    stepPrefix: 'Step',
    flipTurn: 'Auto-Flip Board',
    dualUi: 'Dual-Facing',
  },
  hinglish: {
    brandTitle: 'Desi Mind Arena',
    brandTag: 'Pure dimag, zero luck · Bharatiya Strategy Hub',
    mindScore: 'Mind Score',
    streak: 'Jeet Streak',
    passAndPlay: '1 Phone (2P)',
    vsBot: 'Bot se Khelein',
    onlineRoom: 'Friends / Online',
    hintsOn: 'Hints: On',
    hintsOff: 'Hints: Off',
    undo: 'Undo',
    reset: 'Naya Match',
    rematchSwap: 'Rematch & Swap',
    rulesBtn: 'Kaise Khelein',
    howToPlayTitle: 'Kaise Khela Jayega',
    howToPlayBtn: 'Niyam',
    winGoalLabel: 'Jeet ka Niyam',
    controlsLabel: 'Kaise Chalayein',
    proTipLabel: 'Dimagi Tip',
    stepPrefix: 'Step',
    flipTurn: 'Auto-Flip',
    dualUi: 'Dual-Facing',
  },
  hi: {
    brandTitle: 'देसी ब्रेन और रणनीति हब',
    brandTag: 'शून्य किस्मत, शुद्ध दिमाग · चतुरंग एवं चाल',
    mindScore: 'माइंड स्कोर',
    streak: 'जीत स्ट्रीक',
    passAndPlay: 'पास एंड प्ले',
    vsBot: 'बॉट से खेलें',
    onlineRoom: 'दोस्त / ऑनलाइन',
    hintsOn: 'संकेत: चालू',
    hintsOff: 'संकेत: बंद',
    undo: 'वापस',
    reset: 'नया मैच',
    rematchSwap: 'रीमैच और अदला-बदली',
    rulesBtn: 'कैसे खेलें',
    howToPlayTitle: 'खेलने का तरीका',
    howToPlayBtn: 'नियम',
    winGoalLabel: 'जीत का लक्ष्य',
    controlsLabel: 'कैसे खेलें',
    proTipLabel: 'रणनीति टिप',
    stepPrefix: 'चरण',
    flipTurn: 'ऑटो-फ्लिप',
    dualUi: 'दोहरा दृश्य',
  },
};

export const RULE_CARDS: Record<RuleGameKey, Record<Lang, RuleCard>> = {
  kaooa: {
    en: {
      shortSummary: 'Place 7 Crows to trap the Vulture, or leap over Crows to capture 4.',
      goal: 'Vulture (V) wins by capturing 4 Crows. Crows (C) win by blocking all legal Vulture moves.',
      steps: [
        {
          title: 'Placement Phase',
          detail: 'Crows place 1 of their 7 pieces per turn on any empty star point. Vulture places on turn 1.',
        },
        {
          title: 'Slide & Jump Capture',
          detail: 'Vulture slides 1 step along a line OR jumps straight over an adjacent Crow into an empty point to capture it.',
        },
        {
          title: 'Final Surround',
          detail: 'Once all 7 Crows are on the star, Crows slide along lines to corner the Vulture with zero moves.',
        },
      ],
      controls: 'During placement, tap any glowing green dot. During movement, tap your piece first, then tap a glowing destination dot.',
      proTip: 'As Crows, protect inner pentagon nodes in pairs so the Vulture has no empty landing spot behind a Crow.',
      tryOneMove: 'Tap any glowing green dot on the star to place your first Crow!',
    },
    hinglish: {
      shortSummary: '7 Kawwe rakh kar Baaz ko gherein, ya Baaz bankar 4 Kawwe jump karke pakdein.',
      goal: 'Baaz (V) 4 Kawwe capture karke jeetega; Kawwe (C) tab jeetenge jab Baaz ke paas koi chal na bache.',
      steps: [
        {
          title: 'Goti Rakhna (Placement)',
          detail: 'Pehle 7 Kawwe ek-ek karke star ke khali points par rakhe jaate hain. Baaz apni pehli chal mein kahin bhi rakha jaata hai.',
        },
        {
          title: 'Baaz ki Chhalang (Capture)',
          detail: 'Baaz ek step chal sakta hai ya seedhi line mein Kawwa ke upar jump karke usse capture kar sakta hai.',
        },
        {
          title: 'Ghera Bandi (Trap)',
          detail: 'Saare 7 Kawwe rakhne ke baad Kawwe lines par slide karke Baaz ke saare raste band karte hain.',
        },
      ],
      controls: 'Rakhne ke liye seedha green dot par click karein. Chalane ke liye pehle apni goti chunein, phir green dot par tap karein.',
      proTip: 'Kawwe khelte waqt inner star points par jodi mein Kawwe rakhein taaki Baaz jump na kar paaye.',
      tryOneMove: 'Star ke kisi bhi chamakte green dot par tap karke pehla Kawwa rakhein!',
    },
    hi: {
      shortSummary: '7 कौवों से बाज़ को घेरें, या बाज़ बनकर छलांग से 4 कौवे पकड़ें।',
      goal: 'बाज़ (V) 4 कौवे पकड़कर जीतता है; कौवे (C) बाज़ की सभी चालें बंद करके जीतते हैं।',
      steps: [
        {
          title: 'गोटी रखना',
          detail: 'कौवे बारी-बारी से 7 गोटियाँ खाली बिंदुओं पर रखते हैं। बाज़ अपनी पहली चाल में किसी भी खाली बिंदु पर आता है।',
        },
        {
          title: 'बाज़ की छलांग',
          detail: 'बाज़ एक कदम सरक सकता है या सीधी रेखा में पास के कौवे के ऊपर कूदकर उसे पकड़ सकता है।',
        },
        {
          title: 'घेराबंदी',
          detail: 'सभी 7 कौवे रखने के बाद वे रेखाओं पर चलकर बाज़ को पूरी तरह घेर लेते हैं।',
        },
      ],
      controls: 'रखने के लिए हरे बिंदु पर टैप करें। सरकाने के लिए पहले अपनी गोटी चुनें, फिर हरे बिंदु पर टैप करें।',
      proTip: 'कौवों के साथ खेलते समय अंदर के बिंदुओं पर जोड़े में खड़े रहें ताकि बाज़ को कूदने की खाली जगह न मिले।',
      tryOneMove: 'शुरू करने के लिए चमकते हरे बिंदु पर टैप करें!',
    },
  },
  navakankari: {
    en: {
      shortSummary: 'Align 3 stones in a row (Mill) to capture opponent pieces.',
      goal: 'Reduce opponent below 3 stones or block all their legal moves.',
      steps: [
        {
          title: 'Drop Stones',
          detail: 'Take turns placing your stones (6, 9, or 12 depending on variant) onto intersections.',
        },
        {
          title: 'Form a 3-in-a-Row Mill',
          detail: 'Any straight line of 3 stones lets you click & remove 1 opponent stone (non-mill stones first).',
        },
        {
          title: 'Slide & Fly',
          detail: 'After all stones are placed, slide along lines. With Flying Rule ON, down to 3 stones lets you jump anywhere.',
        },
      ],
      controls: 'Tap glowing dots to place. When you form a Mill, tap any red-ringed opponent stone to remove it.',
      proTip: 'Aim for corner intersections with 3–4 connecting lines to build double-mill traps.',
      tryOneMove: 'Tap any glowing intersection to place your first stone and build toward a 3-in-a-row!',
    },
    hinglish: {
      shortSummary: '3 ek line (Mill) banakar opponent ki gotiyan hatayein.',
      goal: 'Opponent ki gotiyan 3 se kam karein ya unki saari chaalein block karein.',
      steps: [
        {
          title: 'Gotiyan Rakhna',
          detail: 'Apne variant (6, 9, ya 12) ke hisab se ek-ek karke khali points par gotiyan rakhein.',
        },
        {
          title: 'Mill (Char-Bhar) Banana',
          detail: 'Seedhi line mein 3 gotiyan bante hi opponent ki ek goti hata sakte hain (pehle non-mill goti).',
        },
        {
          title: 'Slide & Flying Rule',
          detail: 'Saari gotiyan rakhne ke baad slide karein. Flying ON ho toh 3 gotiyan bachne par kahin bhi jump karein.',
        },
      ],
      controls: 'Place karne ke liye green dot tap karein. Mill banne par red-ring waali opponent goti tap karke hatayein.',
      proTip: 'Aise intersections pakdein jahan 3–4 lines milti hain taaki do taraf se Mill ban sake.',
      tryOneMove: 'Apni pehli goti kisi bhi corner ya mid-point par rakhein!',
    },
    hi: {
      shortSummary: '3 की सीधी कतार (मिल) बनाकर विपक्षी की गोटियाँ हटाएं।',
      goal: 'विपक्षी की गोटियाँ 3 से कम करें या उसकी सभी चालें बंद कर दें।',
      steps: [
        {
          title: 'गोटियाँ रखना',
          detail: 'चुने हुए वेरिएंट (6, 9 या 12) के अनुसार बारी-बारी खाली बिंदुओं पर गोटियाँ रखें।',
        },
        {
          title: 'तीन की कतार (मिल)',
          detail: 'सीधी रेखा में 3 गोटियाँ बनते ही विपक्षी की एक गोटी हटाएं (पहले जो मिल में न हो)।',
        },
        {
          title: 'सरकाना और फ्लाइंग नियम',
          detail: 'सभी गोटियाँ रखने के बाद रेखाओं पर चलें। फ्लाइंग चालू होने पर 3 गोटियाँ बचने पर कहीं भी जा सकते हैं।',
        },
      ],
      controls: 'रखने के लिए हरे बिंदु पर टैप करें। मिल बनने पर लाल घेरे वाली विपक्षी गोटी पर टैप करके हटाएं।',
      proTip: 'ऐसे मोड़ चुनें जहाँ 3–4 रेखाएँ जुड़ती हैं ताकि दोहरे मिल का जाल बन सके।',
      tryOneMove: 'किसी भी हरे बिंदु पर टैप करके पहली गोटी रखें!',
    },
  },
  bagh_bakri: {
    en: {
      shortSummary: 'Tigers leap over Goats to hunt; Goats surround and freeze all Tigers.',
      goal: 'Tigers (T) win by capturing 5 Goats (4 in Mini). Goats (G) win when no Tiger can move.',
      steps: [
        {
          title: 'Goats Enter the Board',
          detail: 'Goats place 1 piece per turn (15 in Standard, 8 in Mini) before they are allowed to slide.',
        },
        {
          title: 'Tigers Hunt by Jumping',
          detail: 'Tigers can slide 1 step or jump straight over an adjacent Goat onto an empty point to capture it.',
        },
        {
          title: 'Trap the Tigers',
          detail: 'Once all Goats are placed, Goats slide along lines to block every Tiger ray and adjacent node.',
        },
      ],
      controls: 'Tap green dots to place Goats. Select a Tiger/Goat then tap a green move dot or red capture ring.',
      proTip: 'Keep Goats on outer edges or backed up by another Goat along the same line so Tigers cannot jump.',
      tryOneMove: 'Place a Goat away from an unprotected Tiger jump ray to stay safe!',
    },
    hinglish: {
      shortSummary: 'Bagh chhalang se Bakri pakde; Bakriyan milkar Bagh ke raste band karein.',
      goal: 'Bagh (T) 5 Bakri pakad kar jeetega (Mini mein 4). Bakri (G) jeetegi jab saare Bagh lock ho jayein.',
      steps: [
        {
          title: 'Bakriyan Rakhna',
          detail: 'Bakri pehle ek-ek karke board par rakhi jaati hain (15 Standard, 8 Mini), uske baad hi chal sakti hain.',
        },
        {
          title: 'Bagh ka Shikar',
          detail: 'Bagh 1 step slide kar sakta hai ya seedhi line mein Bakri ke upar jump karke capture kar sakta hai.',
        },
        {
          title: 'Bagh ko Band Karna',
          detail: 'Saari Bakriyan rakhne ke baad slide karke teeno Bagh ke saare options band kar dein.',
        },
      ],
      controls: 'Bakri rakhne ke liye green dot tap karein. Move ke liye goti chunein, capture ke liye red ring tap karein.',
      proTip: 'Bakri ko hamesha aise rakhein ki uske peeche wali jagah khali na ho ya wahan dusri Bakri ho.',
      tryOneMove: 'Kisi safe green dot par tap karke pehli Bakri rakhein!',
    },
    hi: {
      shortSummary: 'बाघ छलांग लगाकर बकरियाँ पकड़ते हैं; बकरियाँ सभी बाघों को घेरकर रोकती हैं।',
      goal: 'बाघ (T) 5 बकरियाँ पकड़कर जीतते हैं (मिनी में 4); बकरियाँ (G) सभी बाघों की चाल बंद करके जीतती हैं।',
      steps: [
        {
          title: 'बकरियाँ रखना',
          detail: 'पहले सभी बकरियाँ (स्टैंडर्ड में 15, मिनी में 8) एक-एक करके बोर्ड पर रखी जाती हैं।',
        },
        {
          title: 'बाघ की छलांग',
          detail: 'बाघ एक कदम चल सकता है या सीधी रेखा में पास की बकरी के ऊपर कूदकर शिकार कर सकता है।',
        },
        {
          title: 'बाघ की घेराबंदी',
          detail: 'सभी बकरियाँ रखने के बाद सरककर हर बाघ के चलने और कूदने के रास्ते बंद करें।',
        },
      ],
      controls: 'बकरी रखने के लिए हरे बिंदु पर टैप करें। चलने या शिकार करने के लिए मोहरा चुनकर लाल/हरे बिंदु पर टैप करें।',
      proTip: 'बकरी के पीछे दूसरा मोहरा या किनारा रखें ताकि बाघ छलांग न लगा सके।',
      tryOneMove: 'पहले सुरक्षित बिंदु पर अपनी पहली बकरी रखें!',
    },
  },
  pallanguzhi: {
    en: {
      shortSummary: 'Pick a pit on your row for relay sowing & capture empty-pit neighbors.',
      goal: 'Collect more captured seeds than your opponent before either row runs empty.',
      steps: [
        {
          title: 'Choose Your Pit',
          detail: 'Tap any non-empty pit on your side (bottom row for P1, top row for P2) to pick up all its seeds.',
        },
        {
          title: 'Relay Sowing',
          detail: 'Seeds drop 1-by-1 around the loop. Landing in a non-empty pit picks up its seeds and continues!',
        },
        {
          title: 'Empty-Pit Capture',
          detail: 'When your last seed lands in an empty pit, you capture all seeds in the very next pit!',
        },
      ],
      controls: 'Simply tap any glowing pit on your active row — the board sows and captures automatically.',
      proTip: 'Look for pits whose seed count lands right onto an empty pit directly before your opponent’s fullest pit!',
      tryOneMove: 'Tap any pit on your bottom row to start your first relay-sowing turn!',
    },
    hinglish: {
      shortSummary: 'Apni row ka pit chunein, relay sowing karein aur agle pit ke seeds jeetein.',
      goal: 'Khel khatam hone tak opponent se zyada seeds apne score mein jama karein.',
      steps: [
        {
          title: 'Pit Chunein',
          detail: 'Apni side (P1 bottom, P2 top) ke kisi bhi bhare pit par tap karke uske saare seeds uthayein.',
        },
        {
          title: 'Relay Sowing',
          detail: '1-1 seed har pit mein girta hai. Agar aakhri seed bhare pit mein gire toh wahan se phir aage baantein!',
        },
        {
          title: 'Pit Capture',
          detail: 'Agar aakhri seed khali pit mein gire, toh uske turant agle pit ke saare seeds aapke!',
        },
      ],
      controls: 'Apni active row ke kisi bhi green-border pit par tap karein — sowing auto chalti hai.',
      proTip: 'Aisa pit chunein jiska last seed khali pit mein ruke aur uske aage opponent ka bada pit ho.',
      tryOneMove: 'Apni row ke kisi bhi pit par tap karke sowing shuru karein!',
    },
    hi: {
      shortSummary: 'अपनी पंक्ति का गड्ढा चुनें, बीज बोते जाएं और अगले गड्ढे के बीज जीतें।',
      goal: 'किसी एक पंक्ति के खाली होने तक विपक्षी से अधिक बीज इकट्ठा करें।',
      steps: [
        {
          title: 'गड्ढा चुनें',
          detail: 'अपनी पंक्ति (नीचे P1, ऊपर P2) के किसी भी भरे गड्ढे पर टैप करके सभी बीज उठाएं।',
        },
        {
          title: 'लगातार बुवाई (रिले)',
          detail: 'हर गड्ढे में 1-1 बीज गिरता है। अंतिम बीज भरे गड्ढे में गिरे तो वहां से फिर आगे बोते जाएं!',
        },
        {
          title: 'बीज जीतना (कैप्चर)',
          detail: 'अंतिम बीज खाली गड्ढे में गिरने पर ठीक अगले गड्ढे के सभी बीज आपके खाते में आ जाते हैं।',
        },
      ],
      controls: 'अपनी पंक्ति के किसी भी हरे घेरे वाले गड्ढे पर टैप करें — बुवाई अपने-आप पूरी होती है।',
      proTip: 'ऐसा गड्ढा चुनें जिससे अंतिम बीज किसी बड़े गड्ढे से ठीक पहले वाले खाली गड्ढे में रुके।',
      tryOneMove: 'नीचे की पंक्ति के किसी भी गड्ढे पर टैप करें!',
    },
  },
  chess: {
    en: {
      shortSummary: 'Classic 8×8 Chess with Bullet, Blitz, Rapid clocks and Bot levels.',
      goal: 'Checkmate the opponent King before your timer expires.',
      steps: [
        {
          title: 'Open the Center',
          detail: 'Advance central Pawns (e4/d4) and develop Knights & Bishops early.',
        },
        {
          title: 'Protect Your King',
          detail: 'Castle early (tap King then move 2 squares) and watch for check alerts.',
        },
        {
          title: 'Checkmate or Flag',
          detail: 'Corner the enemy King or outplay the clock in Bullet (1m), Blitz (3m/5m), or Rapid (10m).',
        },
      ],
      controls: 'Tap any piece of your color to highlight legal squares (dots) and captures (green rings). Pawns auto-promote to Queen.',
      proTip: 'Control the center 4 squares (d4, e4, d5, e5) and avoid moving the same piece twice in the opening.',
      tryOneMove: 'Tap e2 Pawn or g1 Knight to see glowing opening moves!',
    },
    hinglish: {
      shortSummary: 'Full 8×8 Shatranj — Bullet, Blitz, Rapid clocks aur smart AI bot ke saath.',
      goal: 'Time khatam hone se pehle opponent King ko Checkmate karein.',
      steps: [
        {
          title: 'Center Control Karein',
          detail: 'Shuru mein beech ke Pawns (e4/d4) aur Knights/Bishops ko bahar nikalein.',
        },
        {
          title: 'King ko Safe Rakhein',
          detail: 'Jaldi Castling karein aur Check warnings par dhyan dein.',
        },
        {
          title: 'Checkmate Karein',
          detail: 'Bullet (1m), Blitz (3m/5m), ya Rapid (10m) clock sambhalte hue opponent King ko gherein.',
        },
      ],
      controls: 'Apne rang ki goti tap karein — green dot valid move aur green ring capture dikhata hai.',
      proTip: 'Opening mein kam se kam ek baar Castling zaroor karein aur Queen ko jaldi bahar na bhejein.',
      tryOneMove: 'e2 Pawn ya g1 Knight par tap karke pehli chaal chalein!',
    },
    hi: {
      shortSummary: 'बुलेट, ब्लिट्ज़ और रैपिड घड़ी के साथ संपूर्ण 8×8 शतरंज।',
      goal: 'समय समाप्त होने से पहले विपक्षी राजा को शह और मात दें।',
      steps: [
        {
          title: 'केंद्र पर नियंत्रण',
          detail: 'शुरुआत में बीच के प्यादे (e4/d4) आगे बढ़ाएं और घोड़े-ऊंट बाहर निकालें।',
        },
        {
          title: 'राजा की सुरक्षा',
          detail: 'जल्दी कैसलिंग करें और शह (Check) की चेतावनी पर ध्यान दें।',
        },
        {
          title: 'शह और मात',
          detail: 'बुलेट (1m), ब्लिट्ज़ (3m/5m) या रैपिड (10m) समय के अंदर विपक्षी राजा को मात दें।',
        },
      ],
      controls: 'अपने रंग के मोहरे पर टैप करें — हरा बिंदु चाल और हरा घेरा मारने की जगह दिखाता है।',
      proTip: 'शुरुआत में एक ही मोहरे को बार-बार न चलें और सभी मोहरों को सक्रिय करें।',
      tryOneMove: 'पैदल या घोड़े पर टैप करके पहली चाल चलें!',
    },
  },
  chaturanga_4p: {
    en: {
      shortSummary: '4 armies march from the corners in Free-for-All or 2v2 Alliance warfare.',
      goal: 'Capture enemy Rajas (Kings)! Last army standing wins FFA; capturing both enemy Rajas wins 2v2.',
      steps: [
        {
          title: '4-Corner Armies',
          detail: 'Red, Green, Yellow, and Blue take turns clockwise. Each starts with 1 Raja, Rook, Knight, Bishop & 4 Pawns.',
        },
        {
          title: 'Eliminate Enemy Rajas',
          detail: 'Capturing an enemy Raja removes their entire army and awards +10 capture points.',
        },
        {
          title: '2v2 Allies & Promotion',
          detail: 'In 2v2, Red + Yellow team up vs Green + Blue (allies cannot capture each other). Pawns promote at the far edge.',
        },
      ],
      controls: 'On your army’s turn, tap a piece to see legal moves. Red starts at the bottom-left corner.',
      proTip: 'Watch diagonals from opposite corners before advancing your Pawns—protect your Raja behind your Knight & Bishop.',
      tryOneMove: 'Tap a Red Pawn or Knight in the bottom-left army to open the battle!',
    },
    hinglish: {
      shortSummary: '4 senayein kono se clockwise ladti hain — Free-for-All ya 2v2 Jodi mein.',
      goal: 'Dushman Rajas ko capture karein! FFA mein aakhri bachi sena aur 2v2 mein dono enemy Rajas harane wali team jeetti hai.',
      steps: [
        {
          title: 'Clockwise Turn Order',
          detail: 'Red → Green → Yellow → Blue ki baari aati hai. Har sena ke paas Raja, Hathi/Rook, Ghoda, Nauka/Bishop aur 4 Sipahi hote hain.',
        },
        {
          title: 'Raja Capture = Elimination',
          detail: 'Kisi ka Raja capture hote hi uski poori sena board se hat jaati hai aur aapko +10 points milte hain.',
        },
        {
          title: '2v2 Alliance & Promotion',
          detail: '2v2 mein Red+Yellow aur Green+Blue dost hote hain. Far edge par pahunchne par Pawn Queen ban jaata hai.',
        },
      ],
      controls: 'Apni sena ki baari par goti tap karein aur green dots par chalein. Red bottom-left se shuru karta hai.',
      proTip: 'Do taraf se hamle se bachne ke liye apne Raja ko corner mein safe rakhein aur pehle diagonal kholein.',
      tryOneMove: 'Bottom-left Red army ki kisi goti par tap karke shuru karein!',
    },
    hi: {
      shortSummary: 'चार सेनाएं कोनों से एक साथ युद्ध करती हैं — फ्री-फॉर-ऑल या 2v2 गठबंधन में।',
      goal: 'विपक्षी राजाओं को पकड़ें! FFA में अंतिम बची सेना और 2v2 में दोनों शत्रु राजाओं को हराने वाली टीम जीतती है।',
      steps: [
        {
          title: 'चार सेनाओं की बारी',
          detail: 'लाल → हरा → पीला → नीला क्रम से चलते हैं। हर सेना में राजा, रथ, अश्व, गज/नौका और 4 प्यादे होते हैं।',
        },
        {
          title: 'राजा का पतन',
          detail: 'किसी सेना का राजा पकड़े जाने पर उसकी पूरी सेना बाहर हो जाती है और आपको +10 अंक मिलते हैं।',
        },
        {
          title: '2v2 टीम और प्रमोशन',
          detail: '2v2 में लाल+पीला बनाम हरा+नीला की टीम होती है। विपरीत छोर पर पहुँचकर प्यादा वज़ीर बनता है।',
        },
      ],
      controls: 'अपनी बारी पर मोहरा टैप करें और हरे बिंदु पर चलें। लाल सेना नीचे-बाएँ से शुरू करती है।',
      proTip: 'दो तरफ के हमलों से बचने के लिए अपने राजा को सुरक्षित रखकर तिरछी चालें खोलें।',
      tryOneMove: 'नीचे-बाएँ लाल सेना के मोहरे पर टैप करें!',
    },
  },
  ludo: {
    en: {
      shortSummary: 'Roll the dice to free gotis on a 6, claim safe stars, cut rivals, and reach Home.',
      goal: 'Move all 1–4 of your tokens clockwise around the board and enter your center Home triangle first.',
      steps: [
        {
          title: 'Spawn on 6',
          detail: 'Roll a 6 (or 1 in Express mode) to bring a token onto your colored starting star. Rolling a 6 grants a bonus roll.',
        },
        {
          title: 'Cut & Safe Stars',
          detail: 'Land on an unprotected rival token to send it back to base and earn a bonus turn. Star cells protect all tokens.',
        },
        {
          title: 'Exact Home Entry',
          detail: 'Enter your private home lane and roll the exact number needed to land inside the center Home triangle.',
        },
      ],
      controls: 'Tap the 3D corner Dice when glowing, then tap any highlighted token to advance it.',
      proTip: 'In 6-Player Hex or Express Ludo, keep two tokens active early so you can always use rolls safely.',
      tryOneMove: 'Switch to Race & Dice Hub and tap Roll Dice to launch your first Ludo token!',
    },
    hinglish: {
      shortSummary: '6 laakar goti bahar nikaalein, star cells par surakshit rahein aur Home pahunchein.',
      goal: 'Apni saari gotiyan board ke chakkar lagakar beech ke Home triangle mein sabse pehle pahunchayein.',
      steps: [
        {
          title: '6 Se Shuruat',
          detail: 'Goti bahar nikaalne ke liye 6 (ya Express mode mein 1) laayein. 6 aane par extra roll milta hai.',
        },
        {
          title: 'Cut Aur Star Suraksha',
          detail: 'Kisi rival goti ko kaatne par uski goti ghar wapas jaati hai aur aapko bonus chal milti hai. Star cells safe hoti hain.',
        },
        {
          title: 'Seedha Home Triangle',
          detail: 'Apni home lane mein ghuskar exact number laayein taaki goti center Home mein pahuche.',
        },
      ],
      controls: 'Apni baari par corner 3D Dice par tap karein, phir chamakti hui goti chunein.',
      proTip: 'Do gotiyan bahar rakhne se 6 ya badi chaal par hamesha behtar option milta hai.',
      tryOneMove: 'Race & Dice Hub par jaakar Roll Dice dabayein!',
    },
    hi: {
      shortSummary: 'पासा फेंककर गोटी बाहर निकालें, स्टार पर सुरक्षित रहें और सबसे पहले घर पहुँचें।',
      goal: 'अपनी सभी गोटियाँ घड़ी की दिशा में घुमाकर केंद्र के होम त्रिकोण में सबसे पहले पहुँचाएँ।',
      steps: [
        {
          title: '6 से शुरुआत',
          detail: 'गोटी निकालने के लिए 6 (या एक्सप्रेस मोड में 1) लाएँ। 6 आने पर अतिरिक्त चाल मिलती है।',
        },
        {
          title: 'कट और सुरक्षित स्टार',
          detail: 'विरोधी की अकेली गोटी काटने पर बोनस चाल मिलती है। स्टार खानों पर कोई किसी को नहीं काट सकता।',
        },
        {
          title: 'सटीक होम प्रवेश',
          detail: 'अपनी रंगीन लेन से होकर सटीक अंक से केंद्र में प्रवेश करें।',
        },
      ],
      controls: 'अपनी बारी पर चमकते 3D पासे को दबाएँ और फिर हाइलाइट हुई गोटी चुनें।',
      proTip: 'एक साथ कम से कम दो गोटियाँ खेल में सक्रिय रखें ताकि सुरक्षित विकल्प बना रहे।',
      tryOneMove: 'रेस और डाइस हब खोलकर पासा फेंकें!',
    },
  },
  ashta: {
    en: {
      shortSummary: 'Toss 4 Kaudi cowrie shells, sprint around the spiral grid, and unlock the inner ring via a capture.',
      goal: 'Race all 4 of your tokens clockwise through the outer ring and counter-clockwise inside to reach the center Sanctum.',
      steps: [
        {
          title: 'Kaudi Shell Toss',
          detail: 'Mouth-up cowries score 1, 2, or 3; all down scores 4 (Chamma); all 4 up scores 8 (Ashta) with an extra throw.',
        },
        {
          title: 'Capture to Enter Inner Ring',
          detail: 'Your tokens must capture at least one opponent on the outer ring (or hit a house capture) before spiralling inward.',
        },
        {
          title: 'Cross-Marked Safe Squares',
          detail: 'Corner & cardinal cross-marked squares keep tokens safe from capture on both 5×5 and 7×7 boards.',
        },
      ],
      controls: 'Tap the 4 cowrie shells to toss, then click any highlighted token to advance along the spiral.',
      proTip: 'Leave a sentinel near an opponent home square to secure your mandatory capture early.',
      tryOneMove: 'Open Race & Dice Hub and pick Ashta Chamma (Kaudi) to throw the shells!',
    },
    hinglish: {
      shortSummary: '4 Kaudi shells uchhalein, bahari chakkar poora karke capture ke baad inner spiral se center pahunchein.',
      goal: 'Apni 4 gotiyan spiral path se center Sanctum (Moth) mein sabse pehle pahunchayein.',
      steps: [
        {
          title: 'Kaudi Score (1, 2, 3, 4, 8)',
          detail: 'Seedhi Kaudi se 1-3 milte hain, chaaron ulta padne par 4 (Chamma) aur chaaron seedhi padne par 8 (Ashta) + bonus turn milta hai.',
        },
        {
          title: 'Inner Ring Ke Liye Capture',
          detail: 'Ander ki gali mein jaane ke liye bahari chakkar par kam se kam ek dushman goti kaatna zaroori hai.',
        },
        {
          title: 'Cross Safe Ghar',
          detail: 'Cross (X) bane hue gharon par koi bhi goti safe rehti hai aur kaati nahi ja sakti.',
        },
      ],
      controls: '4 Kaudi shells par tap karein aur phir glowing goti par click karke chalein.',
      proTip: 'Shuru mein ek goti aage bhejkar jaldi capture lena sabse tezi se inner ring kholta hai.',
      tryOneMove: 'Race & Dice Hub mein Ashta Chamma chunein aur Kaudi fekein!',
    },
    hi: {
      shortSummary: '4 कौड़ियाँ उछालकर बाहरी चक्र पार करें और एक कट के बाद भीतरी चक्र से केंद्र में पहुँचें।',
      goal: 'अपनी चारों गोटियों को सर्पिल पथ से सबसे पहले केंद्र के मुख्य घर में पहुँचाएँ।',
      steps: [
        {
          title: 'कौड़ी के अंक',
          detail: 'सीधी कौड़ियों से 1-3 अंक, सभी उल्टी पर 4 (चम्मा) और चारों सीधी पर 8 (अष्टा) व बोनस बारी मिलती है।',
        },
        {
          title: 'भीतरी चक्र का नियम',
          detail: 'भीतरी पथ में जाने से पहले बाहरी पथ पर कम से कम एक विरोधी गोटी काटना आवश्यक है।',
        },
        {
          title: 'क्रॉस सुरक्षित घर',
          detail: 'क्रॉस चिह्न वाले घरों में कोई भी गोटी काटी नहीं जा सकती।',
        },
      ],
      controls: 'कौड़ियों पर टैप करके उछालें और चमकती गोटी चुनें।',
      proTip: 'शुरुआत में ही एक विरोधी गोटी काटने का मौका ढूँढ़ें ताकि भीतर प्रवेश खुल सके।',
      tryOneMove: 'रेस और डाइस हब में अष्टा चम्मा खोलकर कौड़ी उछालें!',
    },
  },
  moksha: {
    en: {
      shortSummary: 'Climb virtue ladders (Seedi) and avoid vice serpents (Saanp) to reach cell 100 or 50 first.',
      goal: 'Be the first player to reach the final Nirvana square (100 in Classic or 50 in Express) on exact dice count.',
      steps: [
        {
          title: 'Roll & Advance',
          detail: 'Roll the 6-sided die to march along the zig-zag numbered grid from square 1 upward.',
        },
        {
          title: 'Ladders Boost, Snakes Drop',
          detail: 'Landing on the base of a ladder rockets your token upward; landing on a snake head drops it down the board.',
        },
        {
          title: 'Exact Nirvana Finish',
          detail: 'Roll the exact remaining count to step onto 100 (or 50). Bonus rolls trigger on a 6!',
        },
      ],
      controls: 'Tap Roll Dice on your corner pod; tokens automatically glide up ladders and down snakes.',
      proTip: 'Choose 1–50 Express mode for quick 2-minute family battles or 1–100 Classic for dramatic comebacks.',
      tryOneMove: 'Launch Moksha Patam from the Race & Dice Hub and roll your first turn!',
    },
    hinglish: {
      shortSummary: 'Seedi par chadhkar tezi se aage badhein aur Saanp se bachkar 100 (ya 50) par pahunchein.',
      goal: 'Exact dice score laakar sabse pehle antim ghar 100 (ya Express mein 50) par pahunchein.',
      steps: [
        {
          title: 'Dice Chalayein',
          detail: '1 se 100 (ya 50) tak zig-zag numbers par dice ke hisab se aage badhein.',
        },
        {
          title: 'Seedi Upar, Saanp Neeche',
          detail: 'Seedi ke neeche aane par goti seedhi upar chadh jaati hai; Saanp ke munh par aane se neeche fisalti hai.',
        },
        {
          title: 'Exact Moksha Jeet',
          detail: 'Antim ghar par pahunchne ke liye exact number laayein; 6 aane par bonus roll milta hai.',
        },
      ],
      controls: 'Apni baari par corner 3D Dice dabayein; seedi aur saanp par goti apne aap move hogi.',
      proTip: 'Tez match ke liye Express 1–50 mode ya classic excitement ke liye 1–100 mode chunein.',
      tryOneMove: 'Race & Dice Hub se Moksha Patam chunein aur dice roll karein!',
    },
    hi: {
      shortSummary: 'सीढ़ी से ऊपर चढ़ें और साँपों से बचते हुए 100 (या 50) के मोक्ष घर तक सबसे पहले पहुँचें।',
      goal: 'सटीक अंक के साथ अंतिम खाने 100 (या एक्सप्रेस में 50) पर सबसे पहले पहुँचकर जीतें।',
      steps: [
        {
          title: 'पासा फेंकें',
          detail: 'पासे के अंकों के अनुसार क्रमांकित खानों पर आगे बढ़ें।',
        },
        {
          title: 'सीढ़ी और साँप',
          detail: 'सीढ़ी के आधार पर पहुँचने से गोटी ऊपर चढ़ती है और साँप के मुँह पर आने से नीचे उतरती है।',
        },
        {
          title: 'सटीक अंतिम चाल',
          detail: 'अंतिम खाने में प्रवेश के लिए सटीक अंक आवश्यक है। 6 आने पर अतिरिक्त चाल मिलती है।',
        },
      ],
      controls: 'अपनी बारी पर 3D पासा दबाएँ।',
      proTip: 'तेज़ मुकाबले के लिए 1–50 एक्सप्रेस या पारंपरिक आनंद के लिए 1–100 चुनें।',
      tryOneMove: 'रेस और डाइस हब में मोक्ष पटम खोलकर पहला पासा फेंकें!',
    },
  },
};
