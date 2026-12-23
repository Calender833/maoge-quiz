# 内置字体说明

以下字体为 SIL Open Font License 1.1（OFL）开源字体的字符子集，仅包含本站当前
界面与题库用到的字符，随站点一起分发，用于在未安装华文中宋 / 楷体 / Times New Roman
的设备（如手机）上保持原定字体角色。

| 文件 | 原名 | 角色 | 来源 | 许可 |
|---|---|---|---|---|
| maoge-serif.woff2 | 思源宋体 Noto Serif SC（可变字重） | 标题与题干 | https://github.com/notofonts/noto-cjk | SIL OFL 1.1 |
| maoge-kai.woff2 | 霞鹜文楷 LXGW WenKai（Medium 500） | 选项、解析与说明 | https://github.com/lxgw/LxgwWenKai | SIL OFL 1.1 |
| tinos-400.woff2 / tinos-700.woff2 | Tinos（Regular / Bold） | 英文与数字（Times 度量兼容） | https://github.com/google/fonts/tree/main/apache/tinos | SIL OFL 1.1 |

字体栈顺序：优先使用本机安装的 Times New Roman / 华文中宋 / 楷体（桌面端观感不变），
本机缺失时再使用上述内置子集；桌面端已安装对应字体时不会下载/使用这些子集字体。

子集由 `tools/build_fonts.py` 生成；修改界面文案或题库后请重跑该脚本。

OFL 许可全文见同目录 OFL.txt。
