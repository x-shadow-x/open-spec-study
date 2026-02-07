# AWS Lambda Project

这是一个使用 JavaScript 编写的 AWS Lambda 函数项目。

## 项目结构

```
.
├── src/
│   └── index.js          # Lambda 处理函数
├── tests/                 # 测试文件目录
├── package.json          # npm 配置文件
├── template.yaml         # SAM 模板文件
└── README.md            # 项目说明
```

## 安装依赖

```bash
npm install
```

## 本地测试

```bash
npm run local
```

## 部署

### 使用 AWS SAM

1. 安装 AWS SAM CLI
2. 构建和部署:

```bash
sam build
sam deploy --guided
```

### 使用 AWS CLI

1. 打包代码:

```bash
npm run deploy
```

2. 创建或更新 Lambda 函数:

```bash
aws lambda create-function \
  --function-name my-lambda-function \
  --runtime nodejs20.x \
  --role arn:aws:iam::ACCOUNT_ID:role/lambda-role \
  --handler src/index.handler \
  --zip-file fileb://function.zip
```

## 环境变量

在 Lambda 控制台或 template.yaml 中配置所需的环境变量。

## 配置

- Runtime: Node.js 20.x
- Handler: src/index.handler
- Timeout: 30 秒
- Memory: 512 MB
