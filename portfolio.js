const filters = document.querySelector(".filters");
const buttons = [...filters.querySelectorAll("button")];
const cards = [...document.querySelectorAll(".card[data-categories]")];
const status = document.querySelector("#filter-status");
let activeFilter = "all";

function showProjects(category) {
  activeFilter = category;
  let visible = 0;
  for (const card of cards) {
    const matches = category === "all" || card.dataset.categories.split(" ").includes(category);
    card.hidden = !matches;
    if (matches) visible += 1;
  }
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === category));
  }
  status.textContent = `显示 ${visible} 个项目`;
}

function ensureLinkedProjectIsVisible(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target?.matches(".card") && target.hidden) showProjects("all");
}

filters.hidden = false;
for (const button of buttons) {
  button.addEventListener("click", () => {
    if (activeFilter !== button.dataset.filter) showProjects(button.dataset.filter);
  });
}
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener("click", () => ensureLinkedProjectIsVisible(link.hash));
}
window.addEventListener("hashchange", () => ensureLinkedProjectIsVisible(location.hash));

function bindChoices(selector, select) {
  const choices = [...document.querySelectorAll(selector)];
  for (const choice of choices) {
    choice.addEventListener("click", () => {
      for (const item of choices) {
        item.setAttribute("aria-pressed", String(item === choice));
      }
      select(choice.dataset);
    });
  }
}

const byId = id => document.getElementById(id);
const panels = document.querySelectorAll(".lab-panel");
bindChoices("[data-lab]", ({lab}) => {
  for (const panel of panels) panel.hidden = panel.id !== lab;
  updateMotion();
});
for (const link of document.querySelectorAll("[data-open]")) {
  link.addEventListener("click", () => {
    document.querySelector('[data-lab="' + link.dataset.open + '"]').click();
  });
}

// Fan simulation mirrors the external CLI and the board's internal mode numbering.
const fanLabels = ["关闭风扇", "调到低速", "调到中速", "调到高速", "开启自动温控"];
const firmwareModes = [4, 1, 2, 3, 0];
const boardLabels = ["自动温控", "低速", "中速", "高速", "关机"];
let action = 2;
let boardMode = 2;
let animation;
let angle = 0;
let last = 0;
let visible = true;
let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const rotor = byId("rotor");
const ctx = rotor.getContext("2d");

function drawRotor() {
  ctx.clearRect(0, 0, 520, 520);
  ctx.save();
  ctx.translate(260,260);
  ctx.strokeStyle = "#657981";
  for (const radius of [190,199,227]) {
    ctx.beginPath();
    ctx.arc(0,0,radius,0,Math.PI*2);
    ctx.lineWidth = radius === 199 ? 4 : 1;
    ctx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    ctx.rotate(Math.PI/30);
    ctx.fillStyle = i % 5 === 0 ? "#f2f4ef" : "#617078";
    ctx.fillRect(-1.5,208,3,i % 5 === 0 ? 15 : 6);
  }
  ctx.rotate(angle);
  const blade = ctx.createLinearGradient(0,-180,75,0);
  blade.addColorStop(0,boardMode === 4 ? "#a6b2bc" : "#c9f588");
  blade.addColorStop(1,"#395758");
  for (let i = 0; i < 7; i++) {
    ctx.rotate(2*Math.PI/7);
    ctx.beginPath();
    ctx.moveTo(-7,-31);
    ctx.bezierCurveTo(-68,-78,-64,-169,20,-176);
    ctx.bezierCurveTo(58,-179,94,-148,67,-123);
    ctx.quadraticCurveTo(17,-82,24,-18);
    ctx.closePath();
    ctx.fillStyle = blade;
    ctx.fill();
  }
  for (const [radius,color] of [[45,"#102127"],[39,"#36484c"],[31,"#192a30"],[9,"#ecfbdb"]]) {
    ctx.beginPath();
    ctx.arc(0,0,radius,0,2*Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}
function spin(time) {
  const elapsed = Math.min(time - last, 60);
  angle += elapsed * [1.5, 0.65, 1.7, 3.7, 0][boardMode] / 1000;
  last = time;
  drawRotor();
  animation = requestAnimationFrame(spin);
}
function updateMotion() {
  cancelAnimationFrame(animation);
  drawRotor();
  byId("motion").textContent = paused ? "播放示意" : "暂停动画";
  byId("motion").hidden = boardMode === 4;
  if (visible && !paused && boardMode !== 4 && !byId("lab-fan").hidden) {
    last = performance.now();
    animation = requestAnimationFrame(spin);
  }
}
byId("motion").onclick = () => { paused = !paused; updateMotion(); };
new IntersectionObserver(entries => {
  visible = entries[0].isIntersecting;
  updateMotion();
}).observe(rotor);

function renderFan() {
  const fault = byId("fault").value;
  const previous = boardMode;
  if (fault !== "busy") boardMode = fault === "mapping" ? action : firmwareModes[action];
  const name = boardLabels[boardMode];
  byId("command").textContent = fanLabels[action];
  byId("byte").textContent = "ASCII '" + action + "'  ·  0x3" + action;
  byId("mode").textContent = "mode " + boardMode + " / " + name;
  const confused = action === 0 || action === 4;
  const explanations = {
    normal: confused ? "固件交换了 0 和 4 的含义，动作 " + action + " 对应板端模式 " + boardMode + "。试试忽略编号转换。" : "试试“自动温控”，再模拟“忽略编号转换”。观察同一条指令怎样让风扇停下。",
    mapping: confused ? "编号直传导致误动作，要求“" + fanLabels[action] + "”，实际模拟状态却是“" + name + "”。选择正常连接即可恢复映射。" : "低、中、高速编号相同，故障被掩盖了。切换到关机或自动温控就能复现。",
    busy: "sys_mode ≠ 0，固件跳过这一帧，保留之前的“" + boardLabels[previous] + "”。串口写入成功也可能没有动作。",
    quiet: "板端按指令模拟执行，但网关没有收到状态。对话端应报告“指令已发送，动作未确认”。"
  };
  byId("diagnosis").textContent = explanations[fault];
  updateMotion();
}
bindChoices("[data-speed]", ({speed}) => { action = Number(speed); renderFan(); });
byId("fault").onchange = renderFan;
byId("reset-fan").onclick = () => {
  byId("fault").value = "normal";
  document.querySelector('[data-speed="2"]').click();
};
renderFan();

// Appendix B, first attempt only. Dots visualize counts, not paired sample IDs.
const groups = [
  [500,394,455], [150,132,150], [200,187,200], [150,75,105]
];
const findings = [
  "完整提示增加检索规则、全局约束和 JOIN 模板。91% 是首轮规则通过率，三项改动共同影响结果。",
  "150 条简单查询全部通过首轮规则校验，基线漏掉 18 条。",
  "200 条中等查询多通过 13 条。规则校验通过后，仍需另行检查执行结果。",
  "仍有 45 条未通过。它们在读取参考逻辑触发 JOIN 修复后才通过，首轮得分保留 70%。"
];
function evaluateGroup({level}) {
  const [count,base,full] = groups[level];
  for (const [key,passed] of [["base",base],["full",full]]) {
    byId(key+"-value").textContent = (100*passed/count).toFixed(1) + "%";
    byId(key+"-count").textContent = passed + " / " + count + " 条";
  }
  byId("delta").textContent = "+" + (full-base);
  byId("eval-note").textContent = findings[level];
  const dots = document.createDocumentFragment();
  for (let i=0; i<count; i++) {
    const dot = document.createElement("i");
    dot.className = i < base ? "base" : i < full ? "gain" : "miss";
    dots.append(dot);
  }
  byId("matrix").replaceChildren(dots);
  byId("matrix").classList.toggle("subset", count < 500);
}
bindChoices("[data-level]",evaluateGroup);
evaluateGroup({level:0});

// Table A2 contains five edges for each known-start synthetic campaign.
for (let i=0; i<20; i++) {
  const button = document.createElement("button");
  button.textContent = "C" + String(i).padStart(2,"0");
  button.dataset.campaign = i;
  if (i===4 || i===5) button.className = "improved";
  byId("campaigns").append(button);
}
bindChoices("[data-campaign]", ({campaign}) => {
  const index = Number(campaign);
  const rule = index < 6 ? 0.6 : 1;
  const semantic = index < 4 ? 0.6 : 1;
  const reason = index === 4
    ? "两条路径的动作标签相同。规则误选另一个会话的归档事件，语义评分选回正确会话，匹配边从 3 条增至 5 条。"
    : index === 5 ? "语义评分选对了全部 5 条边，规则路径匹配 3 条。"
    : index < 4 ? "两种方法都只匹配了 5 条边中的 3 条，仍有 2 条偏差。"
    : "两种方法都匹配完整路径的 5 条边。";
  byId("comparison").textContent = "C" + campaign.padStart(2,"0") + " · 规则 " + rule.toFixed(1) + " → 语义 " + semantic.toFixed(1) + "。" + reason;
});
document.querySelector('[data-campaign="4"]').click();

function ask() {
  const query = byId("question").value.trim();
  const offline = byId("offline").checked;
  const cloud = !offline && query ? matchCloud(query) : null;
  const local = !cloud && query ? matchLocal(query) : null;
  const source = byId("source");
  const answer = byId("answer");
  if (!query) {
    source.textContent = "请输入问题";
    answer.textContent = "";
  } else if (cloud) {
    source.textContent = routeSamples.some(row=>row.exact===query) ? "路线样例 · 完整问句命中" : "路线样例 · 关键词匹配";
    answer.textContent = cloud.replace(/^从数据库获取\s*/,"");
  } else {
    source.textContent = (offline ? "云端断开" : "路线样例未命中") + (local ? " → 本地 FAQ" : " → 本地未命中");
    answer.textContent = local || "小程序会继续请求模型。此处只运行本地检索，未连接模型或实时天气服务。";
  }
}
byId("ask").onsubmit = event => { event.preventDefault(); ask(); };
byId("offline").onchange = ask;
for (const prompt of document.querySelectorAll(".prompts button")) {
  prompt.onclick = () => { byId("question").value = prompt.textContent; ask(); };
}
ask();

const pad = byId("drift");
const graph = pad.getContext("2d");
let stroke = [];
let drawing = null;
let example = 0;

function drawDrift() {
  const bias = Number(byId("bias").value);
  byId("bias-label").textContent = bias.toFixed(1) + " mm/s²";
  byId("drift-result").textContent = "持续 10 秒后，位置偏差为 " + (bias * 5).toFixed(1) + " cm。";
  // Each 60px square spans 10 cm. Keep the entire input and its shifted copy in view.
  const shift = bias * 30;
  const left = Math.min(...stroke.map(point => point.x));
  const right = Math.max(...stroke.map(point => point.x)) + shift;
  const scale = drawing === null ? Math.min(1, 862 / Math.max(1, right - left)) : 1;
  const offset = drawing === null ? Math.min(Math.max(0, 18-left*scale), 882-right*scale) : 0;
  graph.clearRect(0,0,pad.width,pad.height);
  graph.save();
  graph.translate(offset,215);
  graph.scale(scale,scale);
  graph.translate(0,-215);
  graph.lineWidth = 1.5;
  graph.strokeStyle = "#dce5df";
  graph.beginPath();
  for (let x = -360; x <= 1380; x+=60) {
    graph.moveTo(x,-180);
    graph.lineTo(x,650);
  }
  for (let y = -180; y<=650; y+=60) {
    graph.moveTo(-360,y);
    graph.lineTo(1380,y);
  }
  graph.stroke();
  for (const drifted of [false,true]) {
    graph.beginPath();
    graph.strokeStyle = drifted ? "#e5582e" : "#086955";
    graph.lineWidth = 6;
    graph.lineCap = "round";
    graph.lineJoin = "round";
    graph.setLineDash(drifted ? [13,10] : []);
    stroke.forEach(({x,y},index) => {
      const fraction = index / Math.max(1, stroke.length-1);
      graph.lineTo(x + (drifted ? shift * fraction ** 2 : 0), y);
    });
    graph.stroke();
  }
  graph.restore();
}

function loadExample() {
  stroke = Array.from({length:181},(_,index)=>{
    const t = index * 2 * Math.PI / 180;
    if (example === 0) return {x:360+230*Math.sin(t), y:210-135*Math.sin(2*t)};
    return {x:335+(20+13*t)*Math.cos(t*3), y:205+(25+16*t)*Math.sin(t*3)};
  });
  drawDrift();
}
function addPoint(event) {
  const rect = pad.getBoundingClientRect();
  const x = (event.clientX-rect.left)*pad.width/rect.width;
  const y = (event.clientY-rect.top)*pad.height/rect.height;
  stroke.push({x:Math.max(18,Math.min(882,x)),y:Math.max(12,Math.min(418,y))});
}
pad.onpointerdown = event => {
  if (drawing !== null || event.button !== 0) return;
  drawing = event.pointerId;
  pad.setPointerCapture(drawing);
  stroke = [];
  addPoint(event);
  drawDrift();
};
pad.onpointermove = event => {
  if (event.pointerId !== drawing || stroke.length >= 4000) return;
  addPoint(event);
  drawDrift();
};
pad.onlostpointercapture = event => {
  if (drawing !== event.pointerId) return;
  drawing = null;
  if (stroke.length < 2) loadExample();
  else drawDrift();
};
byId("example").onclick = () => { example = 1-example; loadExample(); };
byId("bias").oninput = drawDrift;
loadExample();

// Even parity, check bits occupy positions 1, 2 and 4.
const word = [0,1,1,0,0,1,1];
function flip(index) {
  const bits = word.map((bit,i)=> i===index ? bit^1 : bit);
  const syndrome = bits.reduce((s,bit,i)=>bit ? s^(i+1) : s,0);
  [...byId("bits").children].forEach((button,i)=>{
    button.textContent = bits[i];
    button.setAttribute("aria-pressed",String(index===i));
    button.setAttribute("aria-label","第 " + (i+1) + " 位，当前值 " + bits[i]);
  });
  if (syndrome) bits[syndrome-1] ^= 1;
  const original = [2,4,5,6].map(i=>bits[i]).join("");
  byId("decoded").textContent = syndrome ? "校验综合为 " + syndrome.toString(2).padStart(3,"0") + "，翻回第 " + syndrome + " 位，恢复数据 " + original + "。" : "校验综合为 000，当前码字正确。";
}
word.forEach((_,index)=>{
  const button = document.createElement("button");
  button.onclick = () => flip(index);
  byId("bits").append(button);
});
byId("restore").onclick = () => flip(-1);
flip(-1);

const dialog = document.querySelector("#demo-dialog");
const video = dialog.querySelector("video");
const videoTitle = dialog.querySelector("h2");
const externalVideo = dialog.querySelector(".external-video");
let trigger;

if (typeof dialog.showModal === "function") {
  for (const link of document.querySelectorAll("[data-video]")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      const start = Number(link.dataset.start || 0);
      const title = link.dataset.title || link.closest("article").querySelector("h3").textContent;
      videoTitle.textContent = title + " · 项目演示";
      externalVideo.href = link.href + (start ? "#t=" + start : "");
      video.onloadedmetadata = start ? () => { video.currentTime = Math.min(start, video.duration); } : null;
      video.src = link.href;
      dialog.showModal();
      video.play().catch(() => {});
    });
  }
  dialog.querySelector(".close-dialog").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    video.onloadedmetadata = null;
    video.pause();
    video.removeAttribute("src");
    video.load();
    trigger?.focus();
  });
}
