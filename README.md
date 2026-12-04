# Egern-Football

Egern 足球赛程模块：下一场与月历小组件，覆盖 PSG、FC Barcelona、西班牙、法国四支球队。

数据源为 ESPN 公开接口（`site.api.espn.com`），未更换数据源，不显示比分。安装模块后无需手动创建 JS 脚本，脚本会随模块一起安装。

## 安装

1. 在 Egern 中打开 **工具 → 模块**，点右上角 `+` 添加模块。
2. 粘贴下面的模块地址并保存：

   ```text
   https://raw.githubusercontent.com/thisisanickname1/Egern-Football/main/football.yaml
   ```

3. 回到模块列表，确认 **Football Calendar** 已启用。
4. 打开底部 **分析** 页，点左上角进入小组件库，在 **模块小组件** 里找到本模块提供的小组件，添加到主屏幕或锁屏。
5. 长按已添加的小组件 → **编辑小组件**，选择要显示的小组件名称。

模块和小组件脚本默认每天（86400 秒）检查一次更新。

## 提供的小组件

| 小组件 | 说明 |
| --- | --- |
| Football · Next Match | 下一场，默认 FC Barcelona，可在模块参数里改队 |
| Football · Calendar | 月历，默认全部四队 |
| Football · FCB · Next | 下一场：FC Barcelona |
| Football · PSG · Next | 下一场：PSG |
| Football · ESP · Next | 下一场：西班牙 |
| Football · FRA · Next | 下一场：法国 |

下一场小组件支持小、中、大尺寸和锁屏尺寸；月历小组件在大尺寸下还会列出本月接下来的比赛。

## 参数设置

在模块详情页的 **Env** / 参数设置里修改，改完后小组件刷新即生效。

| 参数 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- |
| `NEXT_TEAM` | `FCB` | `FCB` / `PSG` / `ESP` / `FRA` / `ALL` | 下一场 · 球队 |
| `CALENDAR_TEAM` | `ALL` | `ALL` / `FCB` / `PSG` / `ESP` / `FRA` | 月历 · 球队 |
| `NEXT_TIME` | `MY` | `MY` / `LOCAL` | 下一场 · 时间：`MY` = 我的时间，`LOCAL` = 比赛举办地时间 |
| `CALENDAR_TIME` | `MY` | `MY` / `LOCAL` | 月历 · 时间，同上 |
| `MY_TZ` | `DEVICE` | `DEVICE` / `Asia/Shanghai` / `Europe/Madrid` / `Europe/Paris` / `UTC` | 我的时间 · 时区，`DEVICE` = 跟随设备 |
| `THEME` | `AUTO` | `AUTO` / `LIGHT` / `DARK` | 外观 |
| `TEAM_NAME` | `FULL` | `FULL` / `SHORT` | 队名：全名 / 缩写 |
| `MONTH` | `0` | `0` / `1` | 月历 · 月份：`0` = 本月，`1` = 下月 |
| `COUNTDOWN` | `true` | `true` / `false` | 倒计时开关 |

注意：按 Egern 官方文档，`env_schema` 里的 `default_value` 只是界面上的占位提示，不填时不会写入 Env；脚本本身已有同样的默认值（下一场默认 FCB、月历默认 ALL、时间默认我的时间），所以不改参数也能直接用。

`LOCAL` 时间依赖比赛场馆时区：脚本先用 ESPN 返回的场馆信息推断时区，推断不到时在小组件上标注 `UTC`；未知场馆时间的比赛在月历底部会提示 `* Unknown venue = UTC`。

## 文件说明

| 文件 | 说明 |
| --- | --- |
| `football.yaml` | 模块文件：`env_schema`、`scriptings`、`widgets` |
| `football.js` | 通用（generic）小组件脚本，ESPN 数据接口与全部小组件功能都在这里 |
| `README.md` | 本说明 |
| `LICENSE` | MIT 开源协议 |

`football.yaml` 里脚本地址用的是 GitHub Raw 地址，不再是本地文件路径：

```text
https://raw.githubusercontent.com/thisisanickname1/Egern-Football/main/football.js
```

## 数据与缓存

- 赛程接口：`https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/{id}/schedule`
  - PSG：160；FC Barcelona：83；西班牙：164；法国：478
- 赛程缓存 45 分钟；接口失败时最多沿用 7 天内的旧数据，并标注为缓存数据。
- 队徽缓存 30 天，来自 ESPN CDN（`a.espncdn.com`）。

## License

MIT，见 [LICENSE](LICENSE)。
