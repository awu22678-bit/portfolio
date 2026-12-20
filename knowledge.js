// 参赛展示版中用于路由演示的两条路线样例，以及本地 FAQ 匹配逻辑。
const routeSamples = [
  {
    "exact": "南天门的路线推荐",
    "triggers": [
      "南天门",
      "路线"
    ],
    "needAll": true,
    "priority": 12,
    "answer": "从数据库获取\n\n1）环山观景线：主路—观景台，适合看峡谷与云海，建议清晨或雨后注意路滑。\n2）文化打卡线：门楼广场—长廊—文创驿站，停留点多、拍照友好。\n3）亲子缓坡线：选坡度缓和、休憩亭密集的区段，老人与儿童量力而行。\n请结合当日体力与景区公告选线；未开放区勿进入。"
  },
  {
    "exact": "南天门的线路推荐",
    "triggers": [
      "南天门",
      "线路"
    ],
    "needAll": true,
    "priority": 11,
    "answer": "从数据库获取\n\n1）环山观景线：主路—观景台，适合看峡谷与云海，建议清晨或雨后注意路滑。\n2）文化打卡线：门楼广场—长廊—文创驿站，停留点多、拍照友好。\n3）亲子缓坡线：选坡度缓和、休憩亭密集的区段，老人与儿童量力而行。\n请结合当日体力与景区公告选线；未开放区勿进入。"
  }
];

const matchCloud = (() => {
  const WEATHER_USER_RE =
    /天气|气温|温度|降雨|下雨|下雪|多云|晴天|阴天|气象|预报|风力|高低温|降温|升温/;
  
  function rowMatchesWeatherIntent(row) {
    const trig = row.triggers || [];
    for (let i = 0; i < trig.length; i++) {
      if (/天气|气象|气温|预报/.test(String(trig[i]))) return true;
    }
    return false;
  }
  
  function matchRows(rows, q) {
    const sorted = rows.slice().sort((a, b) => (b.priority || 0) - (a.priority || 0));
    const weatherAsk = WEATHER_USER_RE.test(q);
    for (let i = 0; i < sorted.length; i++) {
      const row = sorted[i];
      if (row.exact && row.exact === q && row.answer) return row.answer;
    }
    for (let j = 0; j < sorted.length; j++) {
      const row = sorted[j];
      if (!row.triggers || !row.triggers.length) continue;
      if (weatherAsk && !rowMatchesWeatherIntent(row)) continue;
      const needAll = row.needAll !== false;
      const ok = needAll
        ? row.triggers.every((t) => q.indexOf(t) !== -1)
        : row.triggers.some((t) => q.indexOf(t) !== -1);
      if (ok && row.answer) return row.answer;
    }
    return null;
  }
  return question => matchRows(routeSamples, question);
})();

const matchLocal = (() => {
  const WEATHER_USER_RE =
    /天气|气温|温度|降雨|下雨|下雪|多云|晴天|阴天|气象|预报|风力|高低温|降温|升温/;
  
  function rowMatchesWeatherIntent(row) {
    const trig = row.keywords || [];
    for (let i = 0; i < trig.length; i++) {
      if (/天气|气象|气温|预报/.test(String(trig[i]))) return true;
    }
    return false;
  }
  
  const KB_ROWS = [
    {
      exact: ["南天门的线路推荐"],
      keywords: ["南天门", "线路"],
      needAll: true,
      answer:
        "【资料库】南天门游览可结合体力选线：①环山观景：主路观景点、观景台看峡谷与云海；②文化休闲：门楼广场、长廊与文创驿站稳足；③亲子缓行：浅坡步道与休息亭较多。雨雪或维护时部分路段封闭，以当天园内公告为准。"
    },
    {
      exact: ["南天门的特色美食"],
      keywords: ["南天门", "美食"],
      needAll: true,
      answer:
        "【资料库】园内及門口商街常见：山笋、腊味、米酒、米粿等地方风味；建议选明码标价的店铺，冷食注意卫生。具体档口以当季运营为准。"
    },
    {
      exact: ["如何预订热门景区"],
      keywords: ["预订", "景区"],
      needAll: true,
      answer:
        "【资料库】可在本小程序「商城/票务」或官方合作渠道提前预约；旺季建议提前 1～3 天留意余票与分时入园政策，凭购票证件或核销码入园。"
    },
    {
      exact: ["南天门的自然美丽风光"],
      keywords: ["南天门", "风光"],
      needAll: true,
      answer:
        "【资料库】南天门以峡谷景深、雨后云海和日出时段的光影见长；观景台与步道多点可拍。请遵循护栏与警示标识，勿进入未开放区域。"
    }
  ];
  
  function findKnowledgeAnswer(query) {
    const s = String(query || "").trim();
    if (!s) return null;
    const weatherAsk = WEATHER_USER_RE.test(s);
    for (let i = 0; i < KB_ROWS.length; i++) {
      const row = KB_ROWS[i];
      if (row.exact && row.exact.indexOf(s) !== -1) return row.answer;
    }
    for (let j = 0; j < KB_ROWS.length; j++) {
      const row = KB_ROWS[j];
      if (!row.keywords || !row.keywords.length) continue;
      if (weatherAsk && !rowMatchesWeatherIntent(row)) continue;
      const needAll = row.needAll !== false;
      const ok = needAll
        ? row.keywords.every((k) => s.indexOf(k) !== -1)
        : row.keywords.some((k) => s.indexOf(k) !== -1);
      if (ok) return row.answer;
    }
    return null;
  }
  return findKnowledgeAnswer;
})();
