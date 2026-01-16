/* ========= 你只要改这里 3 个值 ========= */
const EMAILJS_PUBLIC_KEY = "PASTE_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "PASTE_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "PASTE_TEMPLATE_ID";

/* ========= 公共工具 ========= */
function qs(id){ return document.getElementById(id); }
function getRoomFromUrl(){
  const u = new URL(location.href);
  console.log("URL room param:", u.searchParams.get("room"));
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
  return String(s ?? "").replace(/\s+/g, " ").trim();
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

/* ========= PDF：样例同款“字段：值”逐行 ========= */
function generatePdfLikeNotice({ title, lines, footerLines = [] }) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const W = 595, H = 842;
  const margin = 40;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(title, margin, 60);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  let y = 90;
  const lineGap = 16;
  const maxWidth = W - margin * 2;

  for (const [k, v] of lines) {
    const text = `${k}：${v ?? ""}`;
    const wrapped = doc.splitTextToSize(text, maxWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * lineGap;

    if (y > H - 120) {
      doc.addPage();
      y = 60;
    }
  }

  if (footerLines.length) {
    y += 10;
    doc.setDrawColor(200);
    doc.line(margin, y, W - margin, y);
    y += 18;

    for (const t of footerLines) {
      const wrapped = doc.splitTextToSize(t, maxWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * lineGap;

      if (y > H - 80) {
        doc.addPage();
        y = 60;
      }
    }
  }

  return doc.output("datauristring");
}

/* ========= 邮件发送（带 Variable Attachment） ========= */
async function sendPdfByEmail({ room, type, pdfDataUrl, filename, extraText }) {
  if (EMAILJS_PUBLIC_KEY.includes("PASTE_") ||
      EMAILJS_SERVICE_ID.includes("PASTE_") ||
      EMAILJS_TEMPLATE_ID.includes("PASTE_")) {
    throw new Error("请先在 assets/app.js 填入 EmailJS 的 PUBLIC_KEY / SERVICE_ID / TEMPLATE_ID");
  }

  initEmailJS();

  // 关键：pdf_content 要和 EmailJS 模板附件的 “Parameter name” 一致
  const params = {
    room: room || "-",
    type: type || "-",
    time: fmtTimeJP(),
    filename: filename || `room_${room || "NA"}_${Date.now()}.pdf`,
    pdf_content: pdfDataUrl,
    extra: extraText || ""
  };

  return await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, params);
}

/* ========= 页面逻辑：提交按钮（支持 transform） ========= */
async function handleSubmit({ formId, type, docTitle, filenamePrefix, fieldMap, footerMode="default" }) {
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
  status.textContent = "正在生成 PDF 并发送邮件…";

  try {
    const ua = navigator.userAgent;
    const ip = "-"; // 纯静态无法可靠获取公网IP（除非调用外部IP API或后端）

    const footerLines = [
      "------------------------------------------------------------------------",
      `IP：${ip}`,
      `ユーザーエージェント：${ua}`,
      "------------------------------------------------------------------------"
    ];

    // 报修页我们也做同样“通知”风格
    const pdfDataUrl = generatePdfLikeNotice({
      title: docTitle,
      lines,
      footerLines
    });

    const filename = `${filenamePrefix || type}_room_${room}_${new Date().toISOString().slice(0,10)}.pdf`;

    await sendPdfByEmail({
      room,
      type,
      pdfDataUrl,
      filename,
      extraText: "请查看附件 PDF。"
    });

    status.textContent = "✅ 提交成功，我们已收到。";
    form.reset();
    form.querySelector('input[name="room"]').value = room;
  } catch (e) {
    console.error(e);
    status.textContent = "❌ 发送失败，请稍后重试或联系管理员。";
    alert(`发送失败：${e.message || e}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "提交并发送PDF到公司邮箱";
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
