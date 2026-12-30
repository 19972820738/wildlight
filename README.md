# 星炬之野 · Wildlight

在栖灯营地整备，穿过赤枫林地、霜蓝峡湾和烬岩裂谷，击败三名首领，点亮星炬。这是一款可离线运行的俯视角 3D 动作 RPG，附带可逐版试玩的制作记录。

**[在线试玩与制作轨迹](https://19972820738.github.io/wildlight/)**　·　[直接进入游戏](https://19972820738.github.io/wildlight/Wildlight/Play.html)

![栖灯营地](Wildlight/preview/camp.jpg)

## 离线试玩

在 GitHub 的 **Code** 菜单选择 **Download ZIP**，完整解压后用支持 WebGL 的桌面浏览器打开文件。

| 文件 | 内容 |
| --- | --- |
| [index.html](index.html) | 对照 11 个制作阶段的源码，试玩第 4 至 11 阶段的重建版本 |
| [Wildlight/Play.html](Wildlight/Play.html) | 正式版，单文件即可运行，支持本地存档 |
| [Wildlight/README.md](Wildlight/README.md) | 操作手册、游戏机制和工程说明 |
| [制作记录.txt](制作记录.txt) | 分阶段的变更清单和核验范围 |

开局按 **E** 打开宝箱，按 **M** 选择目的地。用 **WASD** 移动，按住 **J** 攻击，**空格** 闪避，**Q** 施放技能。按 **H** 可查看完整操作说明。

![寒潮巨像的冰环](Wildlight/preview/boss2.jpg)

## 本地核验

在仓库根目录执行以下命令。文件核验使用 Python 3.9 以上版本的标准库，规则测试使用 Node.js。

```sh
python -B verify.py
python -B Wildlight/tools/record.py --verify
node Wildlight/tests/run.cjs
```

[verify.py](verify.py) 按顺序应用原有补丁，核对文件内容、字节数、SHA-256 和变更清单。历史版本基于本地文件记录重建，预览不保存进度。记录范围和限制见[制作记录](制作记录.txt)。

渲染库采用 Three.js，随项目附带[许可文件](Wildlight/vendor/THREE-LICENSE.txt)。
