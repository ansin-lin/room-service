/* ========= 你只要改这里 3 个值 ========= */
// const EMAILJS_PUBLIC_KEY = "PASTE_PUBLIC_KEY";
const EMAILJS_PUBLIC_KEY = "lniTbYM6QkfJCuIVy";
// const EMAILJS_SERVICE_ID = "PASTE_SERVICE_ID";
const EMAILJS_SERVICE_ID = "service_fy2qdce";
// const EMAILJS_TEMPLATE_ID = "PASTE_TEMPLATE_ID";
const EMAILJS_TEMPLATE_ID = "template_7tbnnrh";

/* ========= 公共工具 ========= */
function qs(id){ return document.getElementById(id); }
function getRoomFromUrl(){
  const u = new URL(location.href);
  return (u.searchParams.get("room") || "").trim();
}
function setRoomToInputs(room){
  const el = document.querySelector('input[name="room"]');
  if (el && room) el.value = room;
}
function fmtTimeJP(){
  return new Date().toLocaleString("ja-JP");
}
function escapeText(s){
  return String(s ?? "").replace(/\r/g, "").trim();
}

/* ========= EmailJS 初始化 ========= */
function initEmailJS(){
  if (!window.emailjs) throw new Error("EmailJS 未加载");
  window.emailjs.init(EMAILJS_PUBLIC_KEY);
}

/* ========= 生成一个“看起来像样例”的 ID ========= */
function makeNoticeId(room) {
  const sec = Math.floor(Date.now() / 1000);
  return `${room}_${sec}`;
}

/* ========= 邮件发送 ========= */
async function sendEmail(params) {
  if (EMAILJS_PUBLIC_KEY.includes("PASTE_") ||
      EMAILJS_SERVICE_ID.includes("PASTE_") ||
      EMAILJS_TEMPLATE_ID.includes("PASTE_")) {
    throw new Error("请先在 assets/app.js 填入 EmailJS 的 PUBLIC_KEY / SERVICE_ID / TEMPLATE_ID");
  }
  initEmailJS();
  return await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, params);
}

/* ========= 把字段拼成邮件正文（样例字段清单风格） ========= */
function buildMailContent({ title, lines }) {
  const ua = navigator.userAgent;
  const ip = "-"; // 纯静态无法可靠获取公网IP（除非调用外部IP API或后端）

  const parts = [];
  parts.push(title);
  parts.push("");
  for (const [k, v] of lines) {
    parts.push(`${k}：${v ?? ""}`);
  }
  parts.push("");
  parts.push("------------------------------------------------------------------------");
  parts.push(`IP：${ip}`);
  parts.push(`ユーザーエージェント：${ua}`);
  parts.push("------------------------------------------------------------------------");

  return parts.join("\n");
}

/* ========= 提交处理 ========= */
/**
 * 说明：
 * - 不再生成 PDF、不再发送附件
 * - 将字段清单作为邮件正文发送
 *
 * EmailJS 模板正文里请使用变量：{{mail_content}}
 */
async function handleSubmit({ formId, type, mailTitle, fieldMap }) {
  const form = qs(formId);
  const btn = form.querySelector('button[type="submit"]');
  const status = form.querySelector('[data-status]');
  const room = escapeText(form.querySelector('input[name="room"]').value);

  if (!room) {
    alert("请填写房间号");
    return;
  }

  const lines = [];
  for (const item of fieldMap) {
    const el = form.querySelector(item.sel);
    let val = escapeText(el ? el.value : "");

    if (item.required && !val) {
      alert(`请填写：${item.label}`);
      return;
    }

    if (typeof item.transform === "function") {
      val = item.transform(val, form);
    }

    lines.push([item.label, val]);
  }

  btn.disabled = true;
  btn.textContent = "提交中…";
  status.textContent = "正在发送邮件…";

  try {
    const mail_content = buildMailContent({ title: mailTitle, lines });

    const params = {
      room: room || "-",
      type: type || "-",
      time: fmtTimeJP(),
      mail_content
    };

    await sendEmail(params);

    status.textContent = "✅ 提交成功，我们已收到。";
    form.reset();
    form.querySelector('input[name="room"]').value = room;
  } catch (e) {
    console.error(e);
    status.textContent = "❌ 发送失败，请稍后重试或联系管理员。";
    alert(`发送失败：${e.message || e}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "提交并发送到公司邮箱";
  }
}

/* ========= 页面启动 ========= */
function bootCommon(){
  const room = getRoomFromUrl();
  setRoomToInputs(room);

  // 把 room 参数继续带到页面跳转
  const links = document.querySelectorAll("a[data-keep-room]");
  links.forEach(a => {
    const u = new URL(a.getAttribute("href"), location.origin + location.pathname);
    if (room) u.searchParams.set("room", room);
    a.setAttribute("href", u.pathname + u.search);
  });
}
