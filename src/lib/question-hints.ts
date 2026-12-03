export type HintWord = {
  term: string;
  meaning: string;
};

export type QuestionHints = {
  hint1: HintWord[];
  hint2: HintWord[];
  translation: string;
  contextTranslation?: string;
};

export const QUESTION_HINTS_BY_SLUG: Record<string, QuestionHints> = {
  // ==========================================
  // STARTER QUESTIONS (seed.ts) — JLPT
  // ==========================================
  "jlpt-n5-1": {
    hint1: [
      { term: "山 (やま)", meaning: "a high natural landform" },
      { term: "意味 (いみ)", meaning: "meaning" },
    ],
    hint2: [
      { term: "〜の意味", meaning: "the meaning of 〜" },
      { term: "どれですか", meaning: "which one is it?" },
    ],
    translation: "Which one is the meaning of 「山」?",
  },
  "jlpt-n5-2": {
    hint1: [
      { term: "毎朝 (まいあさ)", meaning: "every morning" },
      { term: "水 (みず)", meaning: "water" },
    ],
    hint2: [
      { term: "文を完成してください", meaning: "please complete the sentence" },
      { term: "私 (わたし) は", meaning: "I (topic)" },
      { term: "〜を", meaning: "direct object marker" },
    ],
    translation: "Please complete the sentence. Every morning, I ____ water.",
  },
  "jlpt-n4-1": {
    hint1: [
      { term: "週末 (しゅうまつ)", meaning: "weekend" },
      { term: "映画 (えいが)", meaning: "movie" },
    ],
    hint2: [
      { term: "友だち (ともだち)", meaning: "friend" },
      { term: "見に行きました", meaning: "went to see" },
      { term: "いつ", meaning: "when" },
    ],
    translation: "“I went to see a movie with a friend on the weekend.” When did I see the movie?",
  },
  "jlpt-n4-2": {
    hint1: [
      { term: "駅 (えき)", meaning: "train station" },
      { term: "友だち (ともだち)", meaning: "friend" },
    ],
    hint2: [
      { term: "文を完成してください", meaning: "please complete the sentence" },
      { term: "〜で / 〜に", meaning: "at (location) / to (person met)" },
    ],
    translation: "Please complete the sentence. I ____ my friend at the station.",
  },
  "jlpt-n3-1": {
    hint1: [
      { term: "雨が降っていた (あめがふっていた)", meaning: "it was raining" },
      { term: "試合 (しあい)", meaning: "match / game" },
    ],
    hint2: [
      { term: "予定どおり (よていどおり)", meaning: "as scheduled / as planned" },
      { term: "行われた (おこなわれた)", meaning: "was held / took place" },
    ],
    translation: "____ it was raining, the match took place as scheduled.",
  },
  "jlpt-n3-2": {
    hint1: [
      { term: "製品 (せいひん)", meaning: "product" },
      { term: "担当している (たんとうしている)", meaning: "is in charge of" },
    ],
    hint2: [
      { term: "開発 (かいはつ)", meaning: "development" },
      { term: "近い意味 (ちかいいみ)", meaning: "closest meaning" },
      { term: "新しい会社", meaning: "new company" },
    ],
    translation: "“He is in charge of product development at a new company.” Which is closest in meaning to 開発?",
  },
  "jlpt-n2-1": {
    hint1: [
      { term: "十分に検討した (じゅうぶんにけんとうした)", meaning: "examined / considered thoroughly" },
      { term: "計画 (けいかく)", meaning: "plan" },
    ],
    hint2: [
      { term: "変更する (へんこうする)", meaning: "to change / modify" },
      { term: "〜ことにした", meaning: "decided to 〜" },
    ],
    translation: "____ carefully considering the matter, we decided to change the plan.",
  },
  "jlpt-n2-2": {
    hint1: [
      { term: "申込者 (もうしこみしゃ)", meaning: "applicants" },
      { term: "定員 (ていいん)", meaning: "capacity / maximum limit" },
    ],
    hint2: [
      { term: "超えた場合 (こえたばあい)", meaning: "in the event of exceeding" },
      { term: "抽選 (ちゅうせん)", meaning: "lottery / random drawing" },
      { term: "参加者 (さんかしゃ)", meaning: "participants" },
    ],
    translation: "“If applicants exceed capacity, participants will be chosen by 抽選.” How are participants selected?",
  },
  "jlpt-n1-1": {
    hint1: [
      { term: "新制度 (しんせいど)", meaning: "new system / policy" },
      { term: "実情 (じつじょう)", meaning: "actual conditions on the ground" },
    ],
    hint2: [
      { term: "踏まえた (ふまえた)", meaning: "based upon / taking into account" },
      { term: "見直し (みなおし)", meaning: "review / revision" },
      { term: "運用 (うんよう)", meaning: "operation / implementation" },
    ],
    translation: "For the new system, ____ taking actual on-the-ground conditions into account, a review of its operation is necessary.",
  },
  "jlpt-n1-2": {
    hint1: [
      { term: "数値の改善 (すうちのかいぜん)", meaning: "improvement in numbers/metrics" },
      { term: "検証すべきだ (けんしょうすべきだ)", meaning: "should examine / verify" },
    ],
    hint2: [
      { term: "成果とみなす", meaning: "regard as an achievement" },
      { term: "どのような影響を与えたか", meaning: "what kind of impact it had" },
      { term: "筆者が重視すること", meaning: "what the author emphasizes" },
    ],
    translation: "“Rather than treating numerical improvement alone as success, we should verify who was affected by the change and how.” What does the author value most?",
  },

  // ==========================================
  // STARTER QUESTIONS (seed.ts) — DELE
  // ==========================================
  "dele-a1-1": {
    hint1: [
      { term: "¿Cómo se dice...?", meaning: "How do you say...?" },
    ],
    hint2: [
      { term: "en español", meaning: "in Spanish" },
    ],
    translation: "How do you say “Good morning” in Spanish?",
  },
  "dele-a1-2": {
    hint1: [
      { term: "la biblioteca", meaning: "the library" },
      { term: "abre", meaning: "opens" },
    ],
    hint2: [
      { term: "de lunes a viernes", meaning: "from Monday to Friday" },
      { term: "de nueve a seis", meaning: "from nine to six" },
      { term: "¿Cuándo?", meaning: "When?" },
    ],
    translation: "Read: “The library opens Monday to Friday, from nine to six.” When does the library open?",
  },
  "dele-a2-1": {
    hint1: [
      { term: "ayer", meaning: "yesterday" },
      { term: "museo", meaning: "museum" },
    ],
    hint2: [
      { term: "nosotros", meaning: "we" },
      { term: "del centro", meaning: "downtown / in the city center" },
    ],
    translation: "Yesterday we ____ to the downtown museum.",
  },
  "dele-a2-2": {
    hint1: [
      { term: "se alquila", meaning: "for rent" },
      { term: "habitación exterior", meaning: "outside-facing room" },
    ],
    hint2: [
      { term: "a dos minutos", meaning: "two minutes away" },
      { term: "el precio incluye", meaning: "the price includes" },
      { term: "¿Qué está incluido?", meaning: "What is included?" },
    ],
    translation: "Read: “Outside room for rent. Metro two minutes away and the price includes water.” What is included?",
  },
  "dele-b1-1": {
    hint1: [
      { term: "si tuviera", meaning: "if I had (imperfect subjunctive)" },
      { term: "más tiempo", meaning: "more time" },
    ],
    hint2: [
      { term: "por el norte de España", meaning: "through northern Spain" },
      { term: "viajar (infinitive)", meaning: "to travel" },
    ],
    translation: "If I had more time, I ____ through northern Spain.",
  },
  "dele-b1-2": {
    hint1: [
      { term: "el ayuntamiento", meaning: "the city council / town hall" },
      { term: "amplía el horario", meaning: "extends the schedule/hours" },
    ],
    hint2: [
      { term: "reducir el uso del coche", meaning: "reduce car usage" },
      { term: "¿Por qué amplía el servicio?", meaning: "Why does it expand the service?" },
    ],
    translation: "Read: “The city council is extending bus hours during the festival to reduce car use.” Why is it extending the service?",
  },
  "dele-b2-1": {
    hint1: [
      { term: "aunque", meaning: "even though / although" },
      { term: "cansado", meaning: "tired" },
    ],
    hint2: [
      { term: "terminó el informe", meaning: "he/she finished the report" },
      { term: "antes de salir", meaning: "before leaving" },
    ],
    translation: "Although he ____ tired, he finished the report before leaving.",
  },
  "dele-b2-2": {
    hint1: [
      { term: "no cuestiona", meaning: "does not question/challenge" },
      { term: "advierte", meaning: "warns / points out" },
    ],
    hint2: [
      { term: "servicios presenciales", meaning: "in-person services" },
      { term: "sigan disponibles", meaning: "remain available" },
      { term: "¿Cuál es la postura?", meaning: "What is the stance?" },
    ],
    translation: "Read: “The report does not question digitalization, but warns that its success depends on in-person services remaining available.” What is the position?",
  },
  "dele-c1-1": {
    hint1: [
      { term: "por novedosa que...", meaning: "however novel / innovative..." },
      { term: "la medida", meaning: "the measure / policy" },
    ],
    hint2: [
      { term: "debe evaluarse", meaning: "must be evaluated" },
      { term: "datos a largo plazo", meaning: "long-term data" },
    ],
    translation: "The policy, however novel it ____, must be evaluated with long-term data.",
  },
  "dele-c1-2": {
    hint1: [
      { term: "no fracasó por falta de", meaning: "did not fail due to a lack of" },
      { term: "recursos", meaning: "resources" },
    ],
    hint2: [
      { term: "sin consultar a", meaning: "without consulting" },
      { term: "quienes debían aplicarla", meaning: "those who had to implement it" },
    ],
    translation: "Read: “The reform did not fail due to lack of resources, but because its goals were defined without consulting those who had to implement it.” What does the text explain?",
  },
  "dele-c2-1": {
    hint1: [
      { term: "carezca de mérito", meaning: "lacks merit" },
      { term: "exige precisar", meaning: "requires specifying" },
    ],
    hint2: [
      { term: "no es que...", meaning: "it is not that..." },
      { term: "criterios de evaluación", meaning: "evaluation criteria" },
    ],
    translation: "It is not that the proposal lacks merit; ____, its implementation requires specifying the evaluation criteria.",
  },
  "dele-c2-2": {
    hint1: [
      { term: "sustituir", meaning: "replace" },
      { term: "indicadores", meaning: "indicators / metrics" },
    ],
    hint2: [
      { term: "juicio intuitivo", meaning: "intuitive judgment" },
      { term: "pasar por alto", meaning: "overlook" },
      { term: "¿Qué relación plantea?", meaning: "What relationship does it propose?" },
    ],
    translation: "Read: “The author does not propose replacing experience with indicators, but rather using them to make visible aspects that intuitive judgment tends to overlook.” What relationship is proposed?",
  },

  // ==========================================
  // STARTER QUESTIONS (seed.ts) — DALF
  // ==========================================
  "dalf-c1-1": {
    hint1: [
      { term: "texte argumentatif", meaning: "argumentative text" },
      { term: "connecteur", meaning: "discourse connector" },
    ],
    hint2: [
      { term: "quelle fonction remplit", meaning: "what function does ... fulfill" },
      { term: "néanmoins", meaning: "nevertheless / nonetheless" },
    ],
    translation: "In an argumentative text, what function does the connector “néanmoins” serve?",
  },
  "dalf-c1-2": {
    hint1: [
      { term: "synthèse de documents", meaning: "synthesis of source documents" },
      { term: "convient le mieux", meaning: "is most suitable" },
    ],
    hint2: [
      { term: "quelle organisation", meaning: "what structure / organization" },
    ],
    translation: "Which organization is best suited for a document synthesis?",
  },
  "dalf-c2-1": {
    hint1: [
      { term: "sources contradictoires", meaning: "conflicting sources" },
      { term: "démarche rigoureuse", meaning: "rigorous approach" },
    ],
    hint2: [
      { term: "constats partagés", meaning: "shared findings" },
      { term: "interprétations divergentes", meaning: "divergent interpretations" },
    ],
    translation: "In a synthesis of conflicting sources, which approach is the most rigorous?",
  },
  "dalf-c2-2": {
    hint1: [
      { term: "position nuancée", meaning: "nuanced stance" },
      { term: "défendre à l'oral", meaning: "defend orally / in speaking" },
    ],
    hint2: [
      { term: "stratégie efficace", meaning: "effective strategy" },
    ],
    translation: "To defend a nuanced position orally, which strategy is the most effective?",
  },

  // ==========================================
  // REAL EXAM PREP QUESTIONS — JLPT
  // ==========================================
  "jlpt-n5-vocab-shinbun": {
    hint1: [
      { term: "下線の言葉 (かせんのことば)", meaning: "underlined word" },
      { term: "毎朝 (まいあさ)", meaning: "every morning" },
    ],
    hint2: [
      { term: "父 (ちち)", meaning: "father" },
      { term: "読みます (よみます)", meaning: "reads" },
      { term: "どう書きますか", meaning: "how is it written?" },
    ],
    translation: "How do you write the underlined word? Every morning, my father reads the 【shinbun】.",
    contextTranslation: "This sentence is about everyday daily habits.",
  },
  "jlpt-n5-grammar-particles-ni": {
    hint1: [
      { term: "教室 (きょうしつ)", meaning: "classroom" },
      { term: "机の上 (つくえのうえ)", meaning: "on top of the desk" },
    ],
    hint2: [
      { term: "辞書 (じしょ)", meaning: "dictionary" },
      { term: "あります", meaning: "there is / exists (inanimate)" },
      { term: "最もよいもの", meaning: "the best choice" },
    ],
    translation: "Choose the best option for (   ). There is a dictionary (   ) the top of the desk in the classroom.",
    contextTranslation: "Explaining the location of an item inside a classroom.",
  },
  "jlpt-n5-reading-library-notice": {
    hint1: [
      { term: "図書館 (としょかん)", meaning: "library" },
      { term: "休館日 (きゅうかんび)", meaning: "closed day / day closed" },
    ],
    hint2: [
      { term: "月曜日〜金曜日", meaning: "Monday to Friday" },
      { term: "祝日 (しゅくじつ)", meaning: "public holiday" },
      { term: "何曜日 (なんようび)", meaning: "what day of the week" },
    ],
    translation: "What day of the week is the library closed?",
    contextTranslation: "[Notice from the Library] Monday to Friday we are open from 9:00 AM to 7:00 PM. Saturday until 5:00 PM. Closed on Sundays and public holidays.",
  },
  "jlpt-n4-grammar-conditional-tara": {
    hint1: [
      { term: "明日 (あした)", meaning: "tomorrow" },
      { term: "中止になります (ちゅうしになります)", meaning: "will be canceled" },
    ],
    hint2: [
      { term: "雨が降る (あめがふる)", meaning: "rain falls / it rains" },
      { term: "ピクニック", meaning: "picnic" },
    ],
    translation: "Choose the best fit for (   ). Tomorrow, if it (   ), the picnic will be canceled.",
    contextTranslation: "Discussing a change of plans depending on tomorrow’s weather.",
  },
  "jlpt-n4-vocab-intransitive": {
    hint1: [
      { term: "風が強くて (かぜがつよくて)", meaning: "because the wind was strong" },
      { term: "ドアが", meaning: "the door (subject particle が)" },
    ],
    hint2: [
      { term: "〜てしまいました", meaning: "ended up doing 〜 (unintended)" },
      { term: "自動詞 vs 他動詞", meaning: "intransitive (used with が) vs transitive (used with を)" },
    ],
    translation: "The wind was strong, so the door ended up (   ).",
    contextTranslation: "Describing a change in the door’s state caused by the weather.",
  },
  "jlpt-n4-grammar-keigo-itadaku": {
    hint1: [
      { term: "先生 (せんせい)", meaning: "teacher / professor" },
      { term: "レポート", meaning: "report" },
    ],
    hint2: [
      { term: "〜ていただけますか", meaning: "polite request: could you please do 〜 for me?" },
      { term: "見る (みる)", meaning: "to look at / check" },
    ],
    translation: "Professor, could you please (   ) this report for me?",
    contextTranslation: "A student politely asking a teacher to review/check an assignment.",
  },
  "jlpt-n3-grammar-wake-dewa-nai": {
    hint1: [
      { term: "一人暮らし (ひとりぐらし)", meaning: "living alone" },
      { term: "寂しいと言っても", meaning: "even though I say it’s lonely" },
    ],
    hint2: [
      { term: "全くいない (まったくいない)", meaning: "there aren’t any at all" },
      { term: "部分否定 (ぶぶんひてい)", meaning: "partial negation (it doesn’t mean that...)" },
    ],
    translation: "Even though I say living alone is lonely, (   ) that I have no friends at all.",
    contextTranslation: "Clarifying one’s true feelings about living alone.",
  },
  "jlpt-n3-vocab-girigiri": {
    hint1: [
      { term: "発車時刻 (はっしゃじこく)", meaning: "departure time" },
      { term: "何とか間に合った (なんとかまにあった)", meaning: "barely made it in time" },
    ],
    hint2: [
      { term: "電車の〜", meaning: "train’s 〜" },
      { term: "着いた (ついた)", meaning: "arrived" },
    ],
    translation: "Because I reached the station (   ) the train’s departure time, I somehow made it in time.",
    contextTranslation: "Describing arriving at the station with almost no spare time.",
  },
  "jlpt-n3-reading-recycle": {
    hint1: [
      { term: "不用品 (ふようひん)", meaning: "unwanted / unused items" },
      { term: "再利用 (さいりよう)", meaning: "reuse / recycling" },
    ],
    hint2: [
      { term: "環境負荷 (かんきょうふか)", meaning: "environmental burden / load" },
      { term: "小さな工夫 (ちいさなくふう)", meaning: "small creative efforts" },
      { term: "最も伝えたいこと", meaning: "what the author most wants to convey" },
    ],
    translation: "What is the main point the author wants to convey in this passage?",
    contextTranslation: "Before throwing unwanted items away as trash, we should think if there is a way to reuse them. When small individual efforts add up, we can steadily reduce the environmental burden on society as a whole.",
  },
  "jlpt-n2-grammar-zaru-wo-enai": {
    hint1: [
      { term: "赤字 (あかじ)", meaning: "financial deficit / operating in the red" },
      { term: "不採算部門 (ふさいさんぶもん)", meaning: "unprofitable division" },
    ],
    hint2: [
      { term: "閉鎖 (へいさ)", meaning: "closure / shutting down" },
      { term: "これ以上〜ようであれば", meaning: "if 〜 continues any further" },
    ],
    translation: "If deficits continue any longer, we (   ) close down the unprofitable division.",
    contextTranslation: "A difficult management decision voiced during a company executive meeting.",
  },
  "jlpt-n2-vocab-kaneru": {
    hint1: [
      { term: "個人情報 (こじんじょうほう)", meaning: "personal information" },
      { term: "管理上 (かんりじょう)", meaning: "for management / security reasons" },
    ],
    hint2: [
      { term: "お答え〜", meaning: "polite verb stem of answer" },
      { term: "丁寧な断り (ていねいなことわり)", meaning: "formal polite refusal (unable to)" },
    ],
    translation: "Due to personal information management policies, we are (   ) answer such questions.",
    contextTranslation: "A polite refusal phrase used in corporate customer support.",
  },
  "jlpt-n2-reading-ai-ethics": {
    hint1: [
      { term: "計り知れない恩恵 (はかりしれないおんけい)", meaning: "immeasurable benefits" },
      { term: "倫理規範 (りんりきはん)", meaning: "ethical standards / norms" },
    ],
    hint2: [
      { term: "透明性・責任の所在", meaning: "transparency & locus of accountability" },
      { term: "初期段階から", meaning: "from the initial stage" },
      { term: "設計思想が不可欠", meaning: "design philosophy is indispensable" },
    ],
    translation: "Regarding the relationship between technological innovation and ethical norms, which matches the author’s view?",
    contextTranslation: "While AI brings immeasurable benefits to industry, it poses unresolved ethical questions regarding decision transparency and accountability. To prevent technology from running out of control, it is indispensable to build multi-faceted ethical guidelines into the design from the initial development stage.",
  },
  "jlpt-n1-grammar-wo-kawagiri-ni": {
    hint1: [
      { term: "東京公演 (とうきょうこうえん)", meaning: "Tokyo performance / show" },
      { term: "巡る (めぐる)", meaning: "touring around (12 cities)" },
    ],
    hint2: [
      { term: "幕を開けた (まくをあけた)", meaning: "raised the curtain / kicked off" },
      { term: "大規模な (だいきぼな)", meaning: "large-scale" },
    ],
    translation: "(   ) last week’s Tokyo performance, a large-scale world tour across 12 cities nationwide has begun.",
    contextTranslation: "A news report on the launch of a world-renowned theater troupe’s national tour.",
  },
  "jlpt-n1-vocab-kairi": {
    hint1: [
      { term: "理想と現実 (りそうとげんじつ)", meaning: "ideals and reality" },
      { term: "苦しみながらも", meaning: "while struggling with" },
    ],
    hint2: [
      { term: "信念を貫き通した", meaning: "stuck firmly to his convictions" },
      { term: "大きくかけ離れること", meaning: "a wide gap / divergence" },
    ],
    translation: "While struggling with the (   ) between ideals and reality, he stayed true to his convictions.",
    contextTranslation: "Describing inner psychological conflict during difficult circumstances.",
  },
  "jlpt-n1-reading-cultural-preservation": {
    hint1: [
      { term: "伝統の墨守 (でんとうのぼくしゅ)", meaning: "rigidly clinging to tradition" },
      { term: "形骸化 (けいがいか)", meaning: "becoming an empty shell" },
    ],
    hint2: [
      { term: "古典の精神を土台に", meaning: "building on the classical spirit" },
      { term: "再解釈と創造的変革", meaning: "reinterpretation and creative transformation" },
    ],
    translation: "Which option best captures the author’s argument regarding the inheritance of traditional culture?",
    contextTranslation: "Rigidly clinging to tradition may appear virtuous, yet heritage that rejects change and cross-cultural contact soon loses vitality and turns into an empty museum exhibit. True transmission lies in grounding oneself in the classical spirit while continually reinterpreting and creatively transforming it for modern needs.",
  },

  // ==========================================
  // REAL EXAM PREP QUESTIONS — DELE
  // ==========================================
  "dele-a1-grammar-ser-estar": {
    hint1: [
      { term: "médico", meaning: "doctor (permanent profession)" },
      { term: "enfermo", meaning: "sick / ill (temporary state)" },
    ],
    hint2: [
      { term: "hoy", meaning: "today" },
      { term: "en casa", meaning: "at home" },
    ],
    translation: "Choose the correct option: Carlos is a doctor, but today he ____ sick at home.",
    contextTranslation: "A conversation about a colleague’s health condition.",
  },
  "dele-a1-vocab-family": {
    hint1: [
      { term: "el hermano de tu padre", meaning: "your father’s brother" },
    ],
    hint2: [
      { term: "¿Cómo se llama...?", meaning: "What do you call...?" },
    ],
    translation: "What is your father’s brother called?",
    contextTranslation: "Questions about family relationships.",
  },
  "dele-a1-reading-schedule": {
    hint1: [
      { term: "la panadería", meaning: "the bakery" },
      { term: "los domingos", meaning: "on Sundays" },
    ],
    hint2: [
      { term: "horario comercial", meaning: "business hours" },
      { term: "festivos", meaning: "public holidays" },
    ],
    translation: "What time does the bakery open on Sundays?",
    contextTranslation: "Information sign: “Business hours: Monday to Saturday 08:00 to 20:00. Sundays and holidays 09:00 to 14:00.”",
  },
  "dele-a2-grammar-indefinido-imperfecto": {
    hint1: [
      { term: "mientras", meaning: "while (ongoing background action)" },
      { term: "sonó el teléfono", meaning: "the phone rang (sudden interruption)" },
    ],
    hint2: [
      { term: "la cena", meaning: "dinner" },
      { term: "preparar", meaning: "to prepare / make" },
    ],
    translation: "Complete the sentence: While I ____ dinner, the phone rang.",
    contextTranslation: "Describing two past actions: an ongoing action interrupted by a sudden event.",
  },
  "dele-a2-grammar-pronouns-se-la": {
    hint1: [
      { term: "la invitación", meaning: "the invitation (feminine singular)" },
      { term: "a Elena", meaning: "to Elena (indirect object)" },
    ],
    hint2: [
      { term: "¿Le diste...?", meaning: "Did you give her...?" },
      { term: "ayer", meaning: "yesterday" },
    ],
    translation: "Did you give Elena the invitation? — Yes, yesterday I gave ____.",
    contextTranslation: "Replacing direct and indirect objects with pronouns in a quick reply.",
  },
  "dele-a2-reading-hotel-reservation": {
    hint1: [
      { term: "coste adicional", meaning: "additional cost / surcharge" },
      { term: "suplemento", meaning: "extra fee / supplement" },
    ],
    hint2: [
      { term: "desayuno buffet", meaning: "buffet breakfast" },
      { term: "traslado privado al aeropuerto", meaning: "private airport transfer" },
      { term: "están incluidos", meaning: "are included" },
    ],
    translation: "According to the confirmation email, which service has an additional cost?",
    contextTranslation: "Dear guest: We confirm your stay at Hotel Sol. Buffet breakfast and access to the heated pool are included in the rate. Private airport transfer requires a €15 surcharge.",
  },
  "dele-b1-grammar-subjunctive-desire": {
    hint1: [
      { term: "quiere que...", meaning: "wants that... (expresses desire)" },
      { term: "ir a verla", meaning: "go see her" },
    ],
    hint2: [
      { term: "nosotros", meaning: "we (change of subject triggers subjunctive)" },
      { term: "este fin de semana", meaning: "this weekend" },
    ],
    translation: "Choose the correct form: My mother wants us ____ to see her this weekend.",
    contextTranslation: "Expressing a wish/desire with two different subjects.",
  },
  "dele-b1-grammar-por-para": {
    hint1: [
      { term: "poder comprarme", meaning: "to be able to buy myself" },
      { term: "finalidad u objetivo", meaning: "purpose / goal (in order to)" },
    ],
    hint2: [
      { term: "trabajo duro", meaning: "I work hard" },
      { term: "a finales de año", meaning: "by the end of the year" },
    ],
    translation: "I work hard ____ be able to buy myself a new car at the end of the year.",
    contextTranslation: "Expressing purpose or objective.",
  },
  "dele-b1-vocab-collocations": {
    hint1: [
      { term: "reunión extraordinaria", meaning: "special / extraordinary meeting" },
      { term: "presupuesto", meaning: "budget" },
    ],
    hint2: [
      { term: "el nuevo director", meaning: "the new director" },
      { term: "revisar", meaning: "review" },
    ],
    translation: "The new director wants to ____ a special meeting to review the budget.",
    contextTranslation: "Business and management vocabulary.",
  },
  "dele-b2-grammar-concessive-subjunctive": {
    hint1: [
      { term: "aunque", meaning: "even if / although" },
      { term: "mal tiempo", meaning: "bad weather" },
    ],
    hint2: [
      { term: "iremos a la excursión", meaning: "we will go on the hike (future event)" },
      { term: "incertidumbre", meaning: "uncertainty -> subjunctive" },
    ],
    translation: "We will go on the mountain trip even if it ____ bad weather.",
    contextTranslation: "Concessive clause projected into the future with uncertainty.",
  },
  "dele-b2-vocab-discourse-connectors": {
    hint1: [
      { term: "irregularidades contables", meaning: "accounting irregularities" },
      { term: "posponer la certificación", meaning: "postpone certification" },
    ],
    hint2: [
      { term: "el auditor", meaning: "the auditor" },
      { term: "conector consecutivo", meaning: "therefore / consequently" },
    ],
    translation: "The report shows certain accounting irregularities; ____, the auditor has decided to postpone certification.",
    contextTranslation: "Formal corporate argumentative text.",
  },
  "dele-b2-reading-urban-mobility": {
    hint1: [
      { term: "peatonalización", meaning: "pedestrianization" },
      { term: "mitigar la contaminación", meaning: "mitigate pollution" },
    ],
    hint2: [
      { term: "descongestionar las arterias", meaning: "relieve traffic congestion on main streets" },
      { term: "comercio de proximidad", meaning: "local neighborhood shops" },
      { term: "objetivo primordial", meaning: "primary goal" },
    ],
    translation: "What is the primary goal of the municipal pedestrianization plan outlined in the article?",
    contextTranslation: "The traffic-reordering initiative in the historic center primarily aims to relieve main roads and mitigate noise and air pollution, while revitalizing local neighborhood shops against large suburban malls.",
  },
  "dele-c1-grammar-negative-relative": {
    hint1: [
      { term: "no hay nadie que...", meaning: "there is no one who... (negated antecedent)" },
      { term: "asumir la responsabilidad", meaning: "take responsibility" },
    ],
    hint2: [
      { term: "fracaso de la campaña", meaning: "failure of the campaign" },
      { term: "querer (to want)", meaning: "non-existent/unknown subject takes subjunctive" },
    ],
    translation: "In this company there is no one who ____ take responsibility for the campaign’s failure.",
    contextTranslation: "Relative clause with a negative antecedent.",
  },
  "dele-c1-vocab-idioms-hincapie": {
    hint1: [
      { term: "comparecencia", meaning: "public/parliamentary appearance" },
      { term: "salvaguardar", meaning: "safeguard" },
    ],
    hint2: [
      { term: "estado de bienestar", meaning: "welfare state" },
      { term: "hacer ___ en", meaning: "fixed idiom meaning ‘to emphasize / stress’" },
    ],
    translation: "During his address, the minister placed special ____ on the need to safeguard the welfare state.",
    contextTranslation: "Political speech and elevated institutional register.",
  },
  "dele-c1-reading-epistemology": {
    hint1: [
      { term: "cientificismo dogmático", meaning: "dogmatic scientism" },
      { term: "descalificar", meaning: "dismiss / discredit" },
    ],
    hint2: [
      { term: "métricas cuantificables", meaning: "quantifiable metrics" },
      { term: "mutila la capacidad crítica", meaning: "cripples critical thinking" },
      { term: "dilemas éticos", meaning: "ethical dilemmas" },
    ],
    translation: "What stance does the author adopt regarding contemporary scientism?",
    contextTranslation: "Dogmatic contemporary scientism tends to dismiss any humanistic or hermeneutic approach as mere subjective speculation. Yet reducing human experience to algorithms and quantifiable metrics cripples critical thinking when facing ethical dilemmas beyond math.",
  },
  "dele-c2-grammar-discursive-inversion": {
    hint1: [
      { term: "De haber sabido...", meaning: "Had I known... (unreal past condition)" },
      { term: "semejante contrato", meaning: "such a contract" },
    ],
    hint2: [
      { term: "consecuencias legales", meaning: "legal consequences" },
      { term: "jamás lo ___ firmado", meaning: "I never ____ signed it (compound conditional)" },
    ],
    translation: "Had I known the legal consequences of such a contract, I would never ____ signed it.",
    contextTranslation: "Formal unreal past conditional structure.",
  },
  "dele-c2-vocab-juicio-tela": {
    hint1: [
      { term: "hallazgos arqueológicos", meaning: "archaeological findings" },
      { term: "poblamiento del valle", meaning: "settlement of the valley" },
    ],
    hint2: [
      { term: "poner en tela de ___", meaning: "idiom meaning ‘to call into question’" },
      { term: "teorías cronológicas", meaning: "chronological theories" },
    ],
    translation: "Recent archaeological findings have called into ____ traditional chronological theories on the settlement of the valley.",
    contextTranslation: "High-rigor academic scientific debate.",
  },

  // ==========================================
  // REAL EXAM PREP QUESTIONS — DALF
  // ==========================================
  "dalf-c1-grammar-concession-bien-que": {
    hint1: [
      { term: "Bien que...", meaning: "Although / Even though (always triggers subjunctive)" },
      { term: "rentabilité incertaine", meaning: "uncertain profitability" },
    ],
    hint2: [
      { term: "indéniables qualités", meaning: "undeniable qualities" },
      { term: "demeure", meaning: "remains" },
    ],
    translation: "Choose the correct verb form: Although this project ____ undeniable technical qualities, its profitability remains uncertain.",
    contextTranslation: "Evaluating an investment file in an executive committee.",
  },
  "dalf-c1-vocab-connecteurs-des-lors": {
    hint1: [
      { term: "cours des matières premières", meaning: "commodity prices" },
      { term: "se sont effondrés", meaning: "collapsed / plunged" },
    ],
    hint2: [
      { term: "perspectives de croissance", meaning: "growth outlook" },
      { term: "brutalement révisées", meaning: "sharply revised" },
    ],
    translation: "Complete: Commodity prices have plunged; ____ growth forecasts have been sharply revised.",
    contextTranslation: "Macroeconomic outlook analysis.",
  },
  "dalf-c1-reading-biodiversity": {
    hint1: [
      { term: "prisme comptable", meaning: "accounting lens / perspective" },
      { term: "subordonnant", meaning: "subordinating" },
    ],
    hint2: [
      { term: "utilité économique immédiate", meaning: "immediate economic utility" },
      { term: "non rentables", meaning: "unprofitable" },
      { term: "thèse centrale", meaning: "central thesis" },
    ],
    translation: "What is the central thesis developed by the author in this excerpt?",
    contextTranslation: "Preserving biodiversity cannot be viewed solely through the accounting lens of marketable ecosystem services. By subordinating species protection to immediate economic usefulness, one insidiously condones destroying vast areas deemed unprofitable.",
  },
  "dalf-c2-grammar-ne-expletif": {
    hint1: [
      { term: "« ne » explétif", meaning: "formal non-negative ‘ne’ after expressions of fear/doubt" },
      { term: "registre soutenu", meaning: "elevated / literary register" },
    ],
    hint2: [
      { term: "craindre que...", meaning: "to fear that... (affirmative fear takes expletive ‘ne’)" },
      { term: "syntaxiquement irréprochable", meaning: "syntactically impeccable" },
    ],
    translation: "In which sentence is the use of the expletive “ne” syntactically impeccable in formal French?",
    contextTranslation: "Analysis of literary and academic stylistic syntax.",
  },
  "dalf-c2-vocab-aporie-episteme": {
    hint1: [
      { term: "terme philosophique", meaning: "philosophical term" },
      { term: "argumentation critique", meaning: "critical argumentation" },
    ],
    hint2: [
      { term: "que désigne précisément", meaning: "what does ... precisely refer to" },
    ],
    translation: "What does the philosophical term “aporie” specifically designate in critical argumentation?",
    contextTranslation: "Vocabulary of rhetorical and epistemological criticism.",
  },
  "dalf-c2-reading-critique-litteraire": {
    hint1: [
      { term: "intention auctoriale", meaning: "authorial intent" },
      { term: "vertige solipsiste", meaning: "solipsistic vertigo" },
    ],
    hint2: [
      { term: "toute interprétation équivalente", meaning: "every interpretation deemed equal" },
      { term: "discerner le vrai du faux", meaning: "distinguish truth from falsehood" },
    ],
    translation: "According to the essayist, what is the trap inherent in postmodern hermeneutics?",
    contextTranslation: "By deconstructing the text until authorial intent dissolves into endless subjective readings, the postmodern critic becomes trapped in solipsistic vertigo. Once every interpretation is declared equal, criticism gives up distinguishing truth from falsehood.",
  },
};

// Lightweight vocabulary glossary fallback for custom Admin-created questions
const FALLBACK_GLOSSARY: { pattern: RegExp; term: string; meaning: string }[] = [
  { pattern: /完成/, term: "完成 (かんせい)", meaning: "complete / finish" },
  { pattern: /毎朝/, term: "毎朝 (まいあさ)", meaning: "every morning" },
  { pattern: /毎日/, term: "毎日 (まいにち)", meaning: "every day" },
  { pattern: /水/, term: "水 (みず)", meaning: "water" },
  { pattern: /電車/, term: "電車 (でんしゃ)", meaning: "train" },
  { pattern: /駅/, term: "駅 (えき)", meaning: "station" },
  { pattern: /会社/, term: "会社 (かいしゃ)", meaning: "company / office" },
  { pattern: /友だち|友達/, term: "友だち (ともだち)", meaning: "friend" },
  { pattern: /先生/, term: "先生 (せんせい)", meaning: "teacher" },
  { pattern: /図書館/, term: "図書館 (としょかん)", meaning: "library" },
  { pattern: /意味/, term: "意味 (いみ)", meaning: "meaning" },
  { pattern: /時間/, term: "時間 (じかん)", meaning: "time" },
  { pattern: /明日/, term: "明日 (あした)", meaning: "tomorrow" },
  { pattern: /昨日/, term: "昨日 (きのう)", meaning: "yesterday" },
  { pattern: /今日/, term: "今日 (きょう)", meaning: "today" },
  { pattern: /\bayer\b/i, term: "ayer", meaning: "yesterday" },
  { pattern: /\bmañana\b/i, term: "mañana", meaning: "tomorrow / morning" },
  { pattern: /\baunque\b/i, term: "aunque", meaning: "although / even if" },
  { pattern: /\bsiempre\b/i, term: "siempre", meaning: "always" },
  { pattern: /\btrabajo\b/i, term: "trabajo", meaning: "work / job" },
  { pattern: /\btiempo\b/i, term: "tiempo", meaning: "time / weather" },
  { pattern: /\bbien que\b/i, term: "bien que", meaning: "although (takes subjunctive)" },
  { pattern: /\bcependant|néanmoins\b/i, term: "néanmoins", meaning: "nevertheless" },
  { pattern: /\btoujours\b/i, term: "toujours", meaning: "always" },
];

function isValidHintsShape(value: unknown): value is QuestionHints {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    Array.isArray(v.hint1) &&
    Array.isArray(v.hint2) &&
    typeof v.translation === "string"
  );
}

/**
 * Resolves progressive 3-tier hints for any question:
 * 1. Explicit `prompt.hints` stored in PostgreSQL
 * 2. Curated map by question `slug`
 * 3. Dictionary-backed fallback analysis for newly created Admin questions
 */
export function resolveQuestionHints(
  slug: string,
  promptJson: unknown,
  promptText: string,
  contextText: string,
  explanation: string,
): QuestionHints {
  if (promptJson && typeof promptJson === "object" && !Array.isArray(promptJson)) {
    const maybeHints = (promptJson as Record<string, unknown>).hints;
    if (isValidHintsShape(maybeHints)) {
      return maybeHints;
    }
  }

  const curated = QUESTION_HINTS_BY_SLUG[slug];
  if (curated) return curated;

  const combined = `${promptText} ${contextText}`;
  const matched = FALLBACK_GLOSSARY.filter((entry) => entry.pattern.test(combined));
  const hint1 = matched.slice(0, 3).map((m) => ({ term: m.term, meaning: m.meaning }));
  const hint2 = matched.slice(3, 6).map((m) => ({ term: m.term, meaning: m.meaning }));

  return {
    hint1: hint1.length
      ? hint1
      : [{ term: "Key focus", meaning: "Read the core nouns and verb endings carefully." }],
    hint2: hint2.length
      ? hint2
      : [{ term: "Sentence structure", meaning: "Check time markers, particles, or verb tense cues." }],
    translation: explanation
      ? `Study cue: ${explanation}`
      : "Use the word hints and audio button to break down the sentence meaning.",
  };
}
