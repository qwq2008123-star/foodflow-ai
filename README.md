# 食忆 FoodFlow AI

[公网演示](https://qwq2008123-star.github.io/foodflow-demo/) · [从业务工作台开始](https://qwq2008123-star.github.io/foodflow-demo/command/?journey=1)

## 本机运行

使用 Node.js 24，在仓库根目录运行以下命令。

```sh
npm ci
npm run build
npm start
```

打开 http://127.0.0.1:3796/ 。本机数据在 foodflow/.local 中。桌面 Chrome 可运行 npm test 检查全流程。部分单独的云端测试会调用外部接口并消耗额度。

## 公网演示

GitHub Pages 发布目录为 public-build/foodflow-demo，运行 npm run build:public 生成。将目录内容单独推送至 qwq2008123-star/foodflow-demo 的 main 分支。私有仓库的提交不会触发公开发布。

浏览器版使用模拟数据和本地规则。订单状态存储在当前浏览器，演示期间仅填写虚构信息。公网版不连接本机 SQLite、云端模型、相机识别或企业接口。清除站点数据会重置浏览器记录。
