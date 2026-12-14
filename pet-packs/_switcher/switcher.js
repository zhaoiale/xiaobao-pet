/* 宠物切换面板：通过 petAPI.pets 与主进程通信。 */
(function () {
  "use strict";

  var grid = document.getElementById("grid");
  var msg = document.getElementById("msg");

  function api() { return window.petAPI; }

  function fileUrl(p) {
    if (!p) return "";
    // 主进程已尽量传 file:// URL；这里兜底把 Windows 路径转成 file URL
    if (/^file:\/\//i.test(p)) return p;
    var normalized = p.replace(/\\/g, "/");
    if (/^[A-Za-z]:\//.test(normalized)) return "file:///" + encodeURI(normalized).replace(/#/g, "%23");
    return encodeURI(normalized);
  }

  function setMsg(text, isError) {
    msg.textContent = text || "";
    msg.style.color = isError ? "#c0563f" : "#b07a3c";
  }

  function card(pet) {
    var el = document.createElement("div");
    el.className = "card" + (pet.active ? " active" : "");
    el.setAttribute("role", "button");
    el.tabIndex = 0;

    var badge = document.createElement("span");
    badge.className = "badge" + (pet.builtin ? " builtin" : "");
    badge.textContent = pet.active ? "使用中" : (pet.builtin ? "内置" : "宠物包");
    el.appendChild(badge);

    var avatar = document.createElement("div");
    avatar.className = "avatar";
    var img = document.createElement("img");
    img.alt = pet.name;
    img.src = fileUrl(pet.posterUrl || pet.trayUrl);
    avatar.appendChild(img);
    el.appendChild(avatar);

    var name = document.createElement("div");
    name.className = "name";
    name.textContent = pet.name;
    el.appendChild(name);

    var breed = document.createElement("div");
    breed.className = "breed";
    breed.textContent = pet.breed || "";
    el.appendChild(breed);

    function activate() {
      if (pet.active) return;
      setMsg("正在切换到「" + pet.name + "」…");
      var a = api();
      if (!a || !a.pets) { setMsg("当前版本不支持切换接口", true); return; }
      a.pets.activate(pet.id).catch(function (e) {
        setMsg("切换失败：" + (e && e.message ? e.message : e), true);
      });
    }

    el.addEventListener("click", activate);
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
    });
    return el;
  }

  async function load() {
    var a = api();
    if (!a || !a.pets) {
      grid.innerHTML = '<div class="empty">切换接口未就绪，请确认是新版本桌宠。</div>';
      return;
    }
    try {
      var pets = await a.pets.list();
      grid.innerHTML = "";
      if (!pets.length) {
        grid.innerHTML = '<div class="empty">还没有宠物包。点下面按钮打开文件夹，把宠物包放进去。</div>';
        return;
      }
      pets.forEach(function (p) { grid.appendChild(card(p)); });
    } catch (e) {
      grid.innerHTML = '<div class="empty">读取宠物列表失败：' + (e && e.message ? e.message : e) + "</div>";
    }
  }

  document.getElementById("close-btn").addEventListener("click", function () { window.close(); });

  document.getElementById("open-folder-btn").addEventListener("click", function () {
    var a = api();
    if (a && a.pets) a.pets.openFolder().catch(function () {});
  });

  document.getElementById("import-btn").addEventListener("click", async function () {
    var a = api();
    if (!a || !a.pets) return;
    setMsg("请选择包含 pet.json 的宠物包文件夹…");
    try {
      var res = await a.pets.importPack();
      if (res && res.ok) {
        setMsg("已导入：" + (res.name || res.id));
        await load();
      } else if (res && res.canceled) {
        setMsg("");
      } else {
        setMsg("导入失败：" + ((res && res.error) || "未知错误"), true);
      }
    } catch (e) {
      setMsg("导入失败：" + (e && e.message ? e.message : e), true);
    }
  });

  load();
})();
