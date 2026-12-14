# 小宝桌宠 · 多宠物版（multi-pet 分支）

这是一个 EXE 里装四只宠物的版本：小宝（内置）+ 豆豆、黄黄、胖宝宝（外部宠物包）。
右键桌宠或托盘 → 切换宠物；也可以用宠物面板点头像卡片切。切换后程序会自动重启一次换皮肤，属于正常现象。

> 目录结构和 `main` 不一样：`main` 是 `README.md + v1/ + v2/` 的历史布局，本分支把整个工程放在根目录，方便直接 `npm ci` 跑起来。

## 跑起来

```bash
npm ci
npm run check          # 类型检查 + 素材/UI/体验门禁
npm run test:dev-smoke
npm run dev
```

打包 Windows 免安装版：

```powershell
$env:PET_BUILD_AUTHORIZED='1'
npm run package:win
```

产物在 `release\<应用>-win32-x64-ready-to-run\`，**EXE 不能单独拷走**，要和同目录所有文件放一起。

## 宠物怎么组织

- 小宝：内置，走 webpack + `pet-spec.json` + `src/assets`，是默认 `activePetId`
- 豆豆 / 黄黄 / 胖宝宝：运行时外部包 `pet-packs/<id>/`，主进程扫描后单独 `loadFile` 播放
- `pet-packs/_switcher`：切换面板，头像卡片列表
- 切换时写 userData 下的 `pet-roster.json`，再 `app.relaunch()` 重启换肤

## 一个宠物包里有什么

```
pet-packs/<id>/
  pet.json     清单（名字、id、主题色、画布 512、anchorY、帧时长、气泡台词）
  frames/      动作帧 PNG，统一 512×512、脚底基线对齐
  tray.png     托盘图标
  poster.png   切换面板里的头像
  runtime/     静态播放页（pet.html / pet.css / pet.js）
```

## 关于大文件

`incoming-assets/` 是 AI 生成的原始大图，130MB 以上，只留在本地不进仓库；仓库里保留的是裁切处理后的帧和打包好的宠物包。`node_modules`、`.webpack`、`release` 同样忽略。
