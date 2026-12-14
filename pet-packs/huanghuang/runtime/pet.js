/* 外部宠物包通用运行时。配置由构建生成的 pet-config.js 注入 window.__PET_CONFIG__。 */
(function () {
  "use strict";

  var cfg = window.__PET_CONFIG__ || {};
  var states = cfg.states || {};
  var idle = states.idle || { frames: [cfg.poster || ""], frameDurationMs: 180, loop: true };
  if (!idle.frames || !idle.frames.length) idle.frames = [cfg.poster || ""];

  // 多久没互动后自动进入睡觉状态（仅当宠物包提供 sleep 状态时生效）
  var SLEEP_AFTER_MS = typeof cfg.sleepAfterMs === "number" ? cfg.sleepAfterMs : 45000;

  var stage = document.getElementById("stage");
  var petEl = document.getElementById("pet");
  var img = document.getElementById("pet-frame");
  var bubbleEl = document.getElementById("bubble");

  if (cfg.theme && cfg.theme.bubbleBorder) {
    document.documentElement.style.setProperty("--bubble-border", cfg.theme.bubbleBorder);
  }

  var stateName = "idle";
  var frameIndex = 0;
  var lastTick = 0;
  var rafId = 0;
  var bubbleTimer = 0;
  var sleepTimer = 0;

  function currentState() {
    return states[stateName] || idle;
  }

  function renderFrame() {
    var st = currentState();
    var frames = st.frames && st.frames.length ? st.frames : idle.frames;
    var src = frames[frameIndex % frames.length];
    if (src && img.getAttribute("src") !== src) img.setAttribute("src", src);
  }

  function loop(ts) {
    var st = currentState();
    var duration = st.frameDurationMs || 180;
    if (!lastTick) lastTick = ts;
    if (ts - lastTick >= duration) {
      lastTick = ts;
      var frames = st.frames && st.frames.length ? st.frames : idle.frames;
      frameIndex = (frameIndex + 1) % frames.length;
      renderFrame();
    }
    rafId = window.requestAnimationFrame(loop);
  }

  function clearSleepTimer() {
    if (sleepTimer) {
      window.clearTimeout(sleepTimer);
      sleepTimer = 0;
    }
  }

  // 闲置一段时间后自动睡觉；任何点击/拖拽/状态播放结束回到 idle 时重新计时
  function scheduleSleep() {
    clearSleepTimer();
    if (!states.sleep || SLEEP_AFTER_MS <= 0) return;
    sleepTimer = window.setTimeout(function () {
      sleepTimer = 0;
      if (stateName === "idle") setState("sleep");
    }, SLEEP_AFTER_MS);
  }

  function setState(next, holdMs) {
    if (!states[next]) return;
    clearSleepTimer();
    stateName = next;
    frameIndex = 0;
    lastTick = 0;
    renderFrame();
    if (holdMs && holdMs > 0) {
      window.setTimeout(function () {
        if (stateName === next) {
          setState("idle");
        }
      }, holdMs);
    } else if (next !== "sleep") {
      scheduleSleep();
    }
  }

  var tapLines = cfg.tapLines && cfg.tapLines.length
    ? cfg.tapLines
    : ["汪！", "摸摸头~", "嘿嘿", "再摸一下嘛"];

  function showBubble(text) {
    if (!text) return;
    bubbleEl.textContent = text;
    bubbleEl.hidden = false;
    // 强制重排后加 class，保证过渡生效
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add("show");
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(function () {
      bubbleEl.classList.remove("show");
      window.setTimeout(function () { bubbleEl.hidden = true; }, 180);
    }, 2200);
  }

  function pop() {
    petEl.classList.remove("pop");
    void petEl.offsetWidth;
    petEl.classList.add("pop");
  }

  function onTap() {
    pop();
    var line = tapLines[Math.floor(Math.random() * tapLines.length)];
    showBubble(line);

    var wasSleeping = stateName === "sleep";
    if (states.tap) {
      var hold = Math.max(900, (states.tap.frames.length || 1) * (states.tap.frameDurationMs || 160));
      setState("tap", hold);
    } else if (wasSleeping) {
      // 没有专门 tap 动作时，点醒后回到待机
      setState("idle");
    } else {
      scheduleSleep();
    }
  }

  // ===== 拖拽（位移由主进程根据全局光标完成）=====
  var dragging = false;
  var moved = false;
  var downX = 0;
  var downY = 0;
  var DRAG_THRESHOLD = 5;

  function api() { return window.petAPI; }

  petEl.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    dragging = true;
    moved = false;
    downX = e.clientX;
    downY = e.clientY;
    clearSleepTimer();
    // 睡着时被抓起，先醒过来
    if (stateName === "sleep") setState("idle");
    try { petEl.setPointerCapture(e.pointerId); } catch (_) {}
    var a = api();
    if (a && a.window) a.window.beginDrag();
  });

  window.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) > DRAG_THRESHOLD) moved = true;
    if (moved) {
      var a = api();
      if (a && a.window) a.window.updateDrag();
    }
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    var wasClick = !moved;
    var a = api();
    if (a && a.window) a.window.endDrag();
    if (wasClick) onTap();
    else scheduleSleep();
  }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  // 右键菜单
  petEl.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    var a = api();
    if (a && a.window) a.window.showContextMenu();
  });

  // 防止图片加载失败时静默空白：上报失败由主进程记录
  img.addEventListener("error", function () {
    var a = api();
    if (a && a.runtime) a.runtime.fail({ message: "external frame load failed: " + img.getAttribute("src") });
  });

  // ===== 启动动画并向主进程报到（role=pet）=====
  renderFrame();
  rafId = window.requestAnimationFrame(loop);
  scheduleSleep();

  function reportReady() {
    var a = api();
    if (!a || !a.runtime) return;
    var firstFrame = idle.frames[0] || "";
    var report = {
      stateId: "idle",
      frame: firstFrame,
      assetCount: Object.keys(states).reduce(function (n, key) {
        return n + ((states[key].frames && states[key].frames.length) || 0);
      }, 0),
      naturalWidth: cfg.canvas || 512,
      naturalHeight: cfg.canvas || 512,
      petVisible: true,
      ipcReady: true
    };
    a.runtime.ready(report).catch(function () {});
  }

  if (img.complete && img.naturalWidth > 0) {
    reportReady();
  } else {
    img.addEventListener("load", reportReady, { once: true });
    // 即使首帧 decode 较慢也在 1.2s 后报到，避免主进程一直等 renderer report
    window.setTimeout(reportReady, 1200);
  }
})();
