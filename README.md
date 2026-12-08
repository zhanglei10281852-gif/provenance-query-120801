# 馆区离线档案口
`records.json` 是两处馆区的合成清单，不同版本都可单独打开。各条记录的编号仅在来源内唯一。来源配置给出可执行的读取类型、费用及按凭据声明完整的时间段。先用 `createWindow(budget)` 打开单次阅档窗口，再向各个 `createArchive(section, consume)` 传入同一个扣费函数。 `lookup(id)` 按编号计费， `range(start,end)` 读取半开时间区间，`covers(start,end)` 使用同一窗口预算登记完备性查询。访问轨迹仅记录真实成功的请求。旧版通过明确指定档案版本读取。
`display.pq` 记录馆区草稿，用 `evidence` 指定最小证据级别，`at` 表示归档时间区间。记录的时间为事件在节目中的相对秒数。
Node.js 22 或 24 下用 `npm test` 核对来源能力、读取额度和旧版访问。
