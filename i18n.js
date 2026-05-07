(() => {
  const STORAGE_KEY = "battle-simulator-language";
  const DEFAULT_LANG = "ja";
  const SUPPORTED = ["ja", "en", "ru", "zh"];

  const messages = {
    "栄光の頂きシミュレーター": {
      en: "Summit of Glory Simulator",
      ru: "Симулятор Вершины славы",
      zh: "荣耀之巅模拟器",
    },
    "兵種別内訳、兵士バフ、恐竜の表示戦力、実測損耗を使って、3戦の勝敗を近似します。": {
      en: "Estimate the three-match outcome from troop composition, soldier buffs, beast power, and measured losses.",
      ru: "Оценивает исход трех боев по составу войск, баффам, силе зверей и фактическим потерям.",
      zh: "根据兵种构成、士兵增益、猛兽战力和实测损耗，估算三场战斗结果。",
    },
    "表示言語": { en: "Language", ru: "Язык", zh: "显示语言" },
    "推定勝者": { en: "Estimated winner", ru: "Прогноз победителя", zh: "预测胜方" },
    "計算中": { en: "Calculating", ru: "Расчет", zh: "计算中" },
    "勝率差": { en: "Win-rate edge", ru: "Разница шансов", zh: "胜率差" },
    "実測一致": { en: "Result matches", ru: "Совпадение", zh: "实测命中" },
    "計算条件": { en: "Calculation settings", ru: "Параметры расчета", zh: "计算条件" },
    "シミュレーション回数": { en: "Simulation runs", ru: "Число симуляций", zh: "模拟次数" },
    "乱数幅": { en: "Random variance", ru: "Разброс случайности", zh: "随机幅度" },
    "実測損耗の重み": { en: "Measured-loss weight", ru: "Вес фактических потерь", zh: "实测损耗权重" },
    "恐竜戦力の重み": { en: "Beast power weight", ru: "Вес силы зверей", zh: "猛兽战力权重" },
    "今回発動しない扱いのスキルを補正に入れる": {
      en: "Include skills treated as inactive this time",
      ru: "Учитывать навыки, которые сейчас считаются неактивными",
      zh: "把本次视为不触发的技能也纳入修正",
    },
    "調整値は固定中です。変更が必要な場合はCodex側で調整します。": {
      en: "Calibration values are locked. If they need to change, adjust them through Codex.",
      ru: "Калибровочные значения заблокированы. Если их нужно изменить, настройте их через Codex.",
      zh: "校准值已锁定。如需更改，请通过Codex调整。",
    },
    "予想入力": { en: "Prediction Input", ru: "Ввод прогноза", zh: "预测输入" },
    "動画の予想段階で見える猛獣と兵士Tier内訳だけを入れて、同じ判定モデルで1対1を試算します。": {
      en: "Enter only the beasts and troop Tier rows visible before the result, then run the same 1v1 model.",
      ru: "Введите только зверей и строки войск по Tier, видимые до результата, и запустите ту же модель 1 на 1.",
      zh: "只输入结果前可见的猛兽和士兵Tier内訳，用同一模型试算1对1。",
    },
    "計算": { en: "Run", ru: "Расчет", zh: "计算" },
    "例を入れる": { en: "Load Example", ru: "Пример", zh: "填入示例" },
    "クリア": { en: "Clear", ru: "Очистить", zh: "清空" },
    "動画とスクショから入力候補を作る": {
      en: "Create input candidates from a video or screenshot",
      ru: "Создать варианты ввода из видео или скриншота",
      zh: "从视频或截图生成输入候选",
    },
    "動画/スクショ": { en: "Video / Screenshot", ru: "Видео / скриншот", zh: "视频/截图" },
    "反映先": { en: "Target side", ru: "Сторона", zh: "反映到" },
    "A側": { en: "Side A", ru: "Сторона A", zh: "A侧" },
    "B側": { en: "Side B", ru: "Сторона B", zh: "B侧" },
    "種類": { en: "Type", ru: "Тип", zh: "类型" },
    "兵士内訳": { en: "Troop rows", ru: "Состав войск", zh: "士兵内訳" },
    "猛獣": { en: "Beasts", ru: "Звери", zh: "猛兽" },
    "OCRモード": { en: "OCR mode", ru: "Режим OCR", zh: "OCR模式" },
    "兵士行": { en: "Troop rows", ru: "Строки войск", zh: "士兵行" },
    "数字重視": { en: "Numbers first", ru: "Числа", zh: "数字优先" },
    "猛獣名/Lv": { en: "Beast name / Lv", ru: "Имя зверя / ур.", zh: "猛兽名/Lv" },
    "そのまま": { en: "Raw", ru: "Как есть", zh: "原样" },
    "拡大": { en: "Scale", ru: "Масштаб", zh: "放大" },
    "2倍": { en: "2x", ru: "2x", zh: "2倍" },
    "3倍": { en: "3x", ru: "3x", zh: "3倍" },
    "4倍": { en: "4x", ru: "4x", zh: "4倍" },
    "現在フレーム": { en: "Current frame", ru: "Текущий кадр", zh: "当前帧" },
    "フォームへ追加": { en: "Add to form", ru: "Добавить в форму", zh: "添加到表单" },
    "読み込んだスクショまたは切り出しフレーム": {
      en: "Loaded screenshot or captured frame",
      ru: "Загруженный скриншот или кадр",
      zh: "已读取的截图或截取帧",
    },
    "OCR/手直し候補": { en: "OCR / edited candidates", ru: "OCR / правка", zh: "OCR/手动修正候选" },
    "OCRは精度不足のため主導線から外しました。ここは動画/スクショを表示し、見えた数値を下のクイック追加へ入れる補助として使います。": {
      en: "OCR is kept secondary because accuracy is still weak. Use this area to view the video/screenshot, then enter visible values with Quick Add below.",
      ru: "OCR оставлен как вспомогательный режим из-за низкой точности. Здесь смотрите видео/скриншот и вводите видимые значения через быстрый ввод ниже.",
      zh: "OCR精度仍不足，因此这里只作为辅助。请在这里查看视频/截图，并把看到的数值用下方快速添加输入。",
    },
    "見えた数値を素早く追加する": {
      en: "Quickly add visible values",
      ru: "Быстро добавить видимые значения",
      zh: "快速添加可见数值",
    },
    "追加先": { en: "Add to", ru: "Добавить к", zh: "添加到" },
    "兵種": { en: "Family", ru: "Тип войск", zh: "兵种" },
    "蛮兵": { en: "Brute", ru: "Грубияны", zh: "蛮兵" },
    "騎兵": { en: "Cavalry", ru: "Кавалерия", zh: "骑兵" },
    "射兵": { en: "Ranged", ru: "Стрелки", zh: "射兵" },
    "巨獣": { en: "Beast", ru: "Гиганты", zh: "巨兽" },
    "兵士数": { en: "Soldiers", ru: "Солдаты", zh: "士兵数" },
    "兵士を追加": { en: "Add troop row", ru: "Добавить войска", zh: "添加士兵" },
    "猛獣名": { en: "Beast name", ru: "Имя зверя", zh: "猛兽名" },
    "星": { en: "Stars", ru: "Звезды", zh: "星级" },
    "スキルLv": { en: "Skill Lv", ru: "Ур. навыков", zh: "技能Lv" },
    "猛獣を追加": { en: "Add beast", ru: "Добавить зверя", zh: "添加猛兽" },
    "Enterで兵士数を追加できます。動画を見ながら、Tier・兵種・数だけを連続で入れる想定です。": {
      en: "Press Enter to add a troop row. This is for entering Tier, family, and count quickly while watching a video.",
      ru: "Нажмите Enter, чтобы добавить строку войск. Это для быстрого ввода Tier, типа и числа во время просмотра видео.",
      zh: "按Enter可以添加士兵行。适合边看视频边连续输入Tier、兵种和数量。",
    },
    "A側 名前": { en: "Side A Name", ru: "Имя стороны A", zh: "A侧 名称" },
    "A側 猛獣": { en: "Side A Beasts", ru: "Звери стороны A", zh: "A侧 猛兽" },
    "A側 兵士内訳": { en: "Side A Troop Rows", ru: "Войска стороны A", zh: "A侧 士兵内訳" },
    "B側 名前": { en: "Side B Name", ru: "Имя стороны B", zh: "B侧 名称" },
    "B側 猛獣": { en: "Side B Beasts", ru: "Звери стороны B", zh: "B侧 猛兽" },
    "B側 兵士内訳": { en: "Side B Troop Rows", ru: "Войска стороны B", zh: "B侧 士兵内訳" },
    "A側 3戦勝利率": { en: "Side A series win rate", ru: "Шанс серии стороны A", zh: "A侧三战胜率" },
    "B側 3戦勝利率": { en: "Side B series win rate", ru: "Шанс серии стороны B", zh: "B侧三战胜率" },
    "最頻スコア": { en: "Most common score", ru: "Частый счет", zh: "最常见比分" },
    "読み込みデータ": { en: "Loaded data", ru: "Данные", zh: "读取数据" },
    "samples から読み込みます": { en: "Loaded from samples", ru: "Загружается из samples", zh: "从samples读取" },
    "戦闘別の推定": { en: "Per-battle estimates", ru: "Оценки по боям", zh: "各战斗预测" },
    "今のモデルでできること": { en: "What This Model Does", ru: "Что делает модель", zh: "当前模型能做什么" },
    "これは確定式ではなく、実測レポートで校正する近似モデルです。兵士ステータスとバフから基礎攻撃・基礎耐久を作り、 恐竜の表示戦力を加え、最後に実際の死亡率と撃破効率をどれくらい信用するかをスライダーで調整します。 追加レポートが増えるほど、兵種ごとの配置順やスキル発動差の係数を絞り込めます。": {
      en: "This is not an exact formula. It is an approximation calibrated by real battle reports. It builds base attack and durability from troop stats and buffs, adds beast power, then lets the sliders control how much measured death rate and kill efficiency are trusted. More reports make row order and skill-trigger coefficients easier to narrow down.",
      ru: "Это не точная формула, а приближенная модель, калибруемая реальными отчетами. Она строит базовую атаку и прочность из статов и баффов войск, добавляет силу зверей, а ползунки задают доверие к фактической смертности и эффективности убийств. Чем больше отчетов, тем точнее порядок рядов и коэффициенты срабатывания навыков.",
      zh: "这不是确定公式，而是用实战报告校准的近似模型。它根据士兵属性和增益生成基础攻击与耐久，加入猛兽战力，再用滑块调节对实际死亡率和击破效率的信任程度。报告越多，越能收敛兵种站位顺序和技能触发差异系数。",
    },
    "推定": { en: "Estimate", ru: "Оценка", zh: "预测" },
    "実測勝者": { en: "Actual winner", ru: "Факт. победитель", zh: "实测胜者" },
    "予測判定": { en: "Prediction check", ru: "Проверка прогноза", zh: "预测判定" },
    "主な差": { en: "Main edge", ru: "Главное отличие", zh: "主要差异" },
    "兵数": { en: "Troops", ru: "Войска", zh: "兵数" },
    "撃破": { en: "Kills", ru: "Убийства", zh: "击破" },
    "死亡": { en: "Deaths", ru: "Потери", zh: "死亡" },
    "生存": { en: "Survivors", ru: "Выжившие", zh: "生存" },
    "基礎攻撃": { en: "Base attack", ru: "Баз. атака", zh: "基础攻击" },
    "基礎耐久": { en: "Base durability", ru: "Баз. прочность", zh: "基础耐久" },
    "恐竜補正": { en: "Beast bonus", ru: "Бонус зверей", zh: "猛兽修正" },
    "損耗率": { en: "Loss rate", ru: "Доля потерь", zh: "损耗率" },
    "shield": { ja: "盾役", en: "Shield", ru: "Щит", zh: "盾役" },
    "firepower": { ja: "火力役", en: "Firepower", ru: "Огневая сила", zh: "火力" },
    "kept fire": { ja: "保護火力", en: "Kept fire", ru: "Сохраненная сила", zh: "受保护火力" },
    "cover": { ja: "防護", en: "Cover", ru: "Прикрытие", zh: "保护" },
    "T9+ pressure": { ja: "T9+圧力", en: "T9+ pressure", ru: "Давление T9+", zh: "T9+压力" },
    "breakthrough": { ja: "突破力", en: "Breakthrough", ru: "Прорыв", zh: "突破力" },
    "shield plan": { ja: "盾構成", en: "Shield plan", ru: "План щита", zh: "盾构成" },
    "non-brute trg": { ja: "非蛮兵誘発", en: "Non-brute trg", ru: "Триггер не-грубиян", zh: "非蛮兵触发" },
    "cav mortal trg": { ja: "騎兵瀕死誘発", en: "Cav mortal trg", ru: "Триггер кав. при смерти", zh: "骑兵濒死触发" },
    "brute trg": { ja: "蛮兵誘発", en: "Brute trg", ru: "Триггер грубиян", zh: "蛮兵触发" },
    "death power": { ja: "死亡パワー", en: "Death power", ru: "Сила потерь", zh: "死亡战力" },
    "predicted": { ja: "予測損失", en: "Predicted", ru: "Прогноз", zh: "预测" },
    "power diff": { ja: "パワー差分", en: "Power diff", ru: "Разница силы", zh: "战力差" },
    "予測損害率": { en: "Predicted loss rate", ru: "Прогноз потерь", zh: "预测损害率" },
    "予測死亡数": { en: "Predicted deaths", ru: "Прогноз смертей", zh: "预测死亡数" },
    "予測Δ(低)": { en: "Pred. delta low", ru: "Мин. Δ", zh: "预测Δ(低)" },
    "予測Δ(高)": { en: "Pred. delta high", ru: "Макс. Δ", zh: "预测Δ(高)" },
    "最大Δ": { en: "Max delta", ru: "Макс. Δ", zh: "最大Δ" },
    "Δ比率": { en: "Delta ratio", ru: "Отношение Δ", zh: "Δ比率" },
    "損失幅": { en: "Loss range", ru: "Диапазон потерь", zh: "损失幅度" },
    "通常": { en: "Normal", ru: "Обычный", zh: "通常" },
    "近接ミラー": { en: "Close mirror", ru: "Близкое зеркало", zh: "近似镜像" },
    "front": { ja: "前列", en: "Front", ru: "Перед", zh: "前列" },
    "mid": { ja: "中列", en: "Mid", ru: "Середина", zh: "中列" },
    "protected": { ja: "保護列", en: "Protected", ru: "Защита", zh: "保护列" },
    "rear": { ja: "後列", en: "Rear", ru: "Тыл", zh: "后列" },
    "line": { ja: "列", en: "Line", ru: "Линия", zh: "列" },
    "未入力": { en: "Not entered", ru: "Не введено", zh: "未输入" },
    "計算待ち": { en: "Waiting", ru: "Ожидание", zh: "等待计算" },
    "未読込": { en: "Not loaded", ru: "Не загружено", zh: "未读取" },
    "99%以上級": { en: "99%+ class", ru: "Класс 99%+", zh: "99%以上级" },
    "かなり明確": { en: "Very clear", ru: "Очень явно", zh: "相当明确" },
    "明確有利": { en: "Clear edge", ru: "Явное преимущество", zh: "明确优势" },
    "有利": { en: "Favored", ru: "Преимущество", zh: "有利" },
    "接戦": { en: "Close", ru: "Близко", zh: "接战" },
    "データを読み込めませんでした": { en: "Could not load data", ru: "Не удалось загрузить данные", zh: "无法读取数据" },
    "この画面は samples のJSONを読み込みます。フォルダでローカルサーバーを起動してから開くと動きます。": {
      en: "This page reads JSON from samples. Start the local server from the project folder, then open the page.",
      ru: "Эта страница читает JSON из samples. Запустите локальный сервер из папки проекта и откройте страницу.",
      zh: "此页面会读取samples中的JSON。请在项目文件夹启动本地服务器后再打开。",
    },
  };

  const placeholders = {
    "67837": { en: "67837", ru: "67837", zh: "67837" },
    "怪力コング": { en: "Kairiki Kong", ru: "Кайрики Конг", zh: "怪力金刚" },
    "65": { en: "65", ru: "65", zh: "65" },
    "5/5/5": { en: "5/5/5", ru: "5/5/5", zh: "5/5/5" },
    "例: Skip60": { en: "Example: Skip60", ru: "Пример: Skip60", zh: "例: Skip60" },
    "例: AssassinJohn": { en: "Example: AssassinJohn", ru: "Пример: AssassinJohn", zh: "例: AssassinJohn" },
    "OCR候補、または手で整えた行を入れます\n兵士: T7,蛮兵,67837\n猛獣: 怪力コング,65,5,5/5/5": {
      en: "Paste OCR candidates or edited rows\nTroop: T7,Brute,67837\nBeast: Kairiki Kong,65,5,5/5/5",
      ru: "Вставьте OCR или исправленные строки\nВойска: T7,Грубияны,67837\nЗверь: Кайрики Конг,65,5,5/5/5",
      zh: "输入OCR候选或手动修正行\n士兵: T7,蛮兵,67837\n猛兽: 怪力金刚,65,5,5/5/5",
    },
    "1行に1体: 猛獣名,Lv,星,スキルLv\n例: 怪力コング,65,5,5/5/5": {
      en: "One beast per line: name,Lv,stars,skill Lv\nExample: Kairiki Kong,65,5,5/5/5",
      ru: "Один зверь в строке: имя,ур.,звезды,ур. навыков\nПример: Кайрики Конг,65,5,5/5/5",
      zh: "每行1只: 猛兽名,Lv,星级,技能Lv\n例: 怪力金刚,65,5,5/5/5",
    },
    "1行に1体: 猛獣名,Lv,星,スキルLv\n例: 鉱石レックス,54,3,6/2/2": {
      en: "One beast per line: name,Lv,stars,skill Lv\nExample: Ore Rex,54,3,6/2/2",
      ru: "Один зверь в строке: имя,ур.,звезды,ур. навыков\nПример: Рудный Рекс,54,3,6/2/2",
      zh: "每行1只: 猛兽名,Lv,星级,技能Lv\n例: 矿石雷克斯,54,3,6/2/2",
    },
    "1行に1兵種: Tier,兵種,数\n例: T7,蛮兵,67837\nT8,蛮兵,36080\nT9,騎兵,50000": {
      en: "One troop row per line: Tier,family,count\nExample: T7,Brute,67837\nT8,Brute,36080\nT9,Cavalry,50000",
      ru: "Одна строка войск: Tier,тип,число\nПример: T7,Грубияны,67837\nT8,Грубияны,36080\nT9,Кавалерия,50000",
      zh: "每行1个兵种: Tier,兵种,数量\n例: T7,蛮兵,67837\nT8,蛮兵,36080\nT9,骑兵,50000",
    },
    "1行に1兵種: Tier,兵種,数\n例: T8,騎兵,40000\nT9,射兵,52000": {
      en: "One troop row per line: Tier,family,count\nExample: T8,Cavalry,40000\nT9,Ranged,52000",
      ru: "Одна строка войск: Tier,тип,число\nПример: T8,Кавалерия,40000\nT9,Стрелки,52000",
      zh: "每行1个兵种: Tier,兵种,数量\n例: T8,骑兵,40000\nT9,射兵,52000",
    },
  };

  const completeMessages = Object.fromEntries(
    Object.entries(messages).map(([ja, values]) => [ja, { ja, ...values }]),
  );
  const completePlaceholders = Object.fromEntries(
    Object.entries(placeholders).map(([ja, values]) => [ja, { ja, ...values }]),
  );
  const reverse = new Map();
  Object.entries(completeMessages).forEach(([key, values]) => {
    reverse.set(key, key);
    Object.values(values).forEach((value) => reverse.set(value, key));
  });
  const reversePlaceholder = new Map();
  Object.entries(completePlaceholders).forEach(([key, values]) => {
    reversePlaceholder.set(key, key);
    Object.values(values).forEach((value) => reversePlaceholder.set(value, key));
  });

  let currentLang = SUPPORTED.includes(localStorage.getItem(STORAGE_KEY))
    ? localStorage.getItem(STORAGE_KEY)
    : DEFAULT_LANG;
  let observer = null;
  let queued = false;

  function lookupText(text) {
    const trimmed = text.trim();
    const key = reverse.get(trimmed);
    if (!key) return text;
    const translated = completeMessages[key][currentLang] || key;
    return text.replace(trimmed, translated);
  }

  function lookupPlaceholder(value) {
    const key = reversePlaceholder.get(value);
    if (!key) return value;
    return completePlaceholders[key][currentLang] || key;
  }

  function translateTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (["SCRIPT", "STYLE", "TEXTAREA"].includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const next = lookupText(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
    });
  }

  function translateAttributes(root) {
    root.querySelectorAll("[placeholder]").forEach((el) => {
      const next = lookupPlaceholder(el.getAttribute("placeholder"));
      if (next !== el.getAttribute("placeholder")) el.setAttribute("placeholder", next);
    });
    root.querySelectorAll("[aria-label]").forEach((el) => {
      const next = lookupText(el.getAttribute("aria-label"));
      if (next !== el.getAttribute("aria-label")) el.setAttribute("aria-label", next);
    });
    const title = reverse.get(document.title);
    if (title) document.title = completeMessages[title][currentLang] || title;
  }

  function applyTranslations() {
    if (observer) observer.disconnect();
    document.documentElement.lang = currentLang;
    translateTextNodes(document.body);
    translateAttributes(document);
    const select = document.querySelector("#language-select");
    if (select) select.value = currentLang;
    if (observer) observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function scheduleTranslations() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      applyTranslations();
    });
  }

  function setLanguage(lang) {
    if (!SUPPORTED.includes(lang)) return;
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    applyTranslations();
  }

  window.AppI18n = { setLanguage, refresh: applyTranslations, get language() { return currentLang; } };

  window.addEventListener("DOMContentLoaded", () => {
    const select = document.querySelector("#language-select");
    if (select) {
      select.value = currentLang;
      select.addEventListener("change", (event) => setLanguage(event.target.value));
    }
    observer = new MutationObserver(scheduleTranslations);
    applyTranslations();
  });
})();
