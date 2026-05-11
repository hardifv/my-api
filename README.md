# my-api — DevOps Portfolio Project

Node.js/Express API con pipeline CI/CD completo usando GitHub Actions, ECR y EKS.

## Pipeline

```
PR abierto          →  CI: lint → tests → docker build → Trivy scan
Merge a main        →  CD: push ECR → helm deploy EKS → smoke test
```

## Configuración de Secrets en GitHub

Ve a tu repo → Settings → Secrets and variables → Actions y agrega:

| Secret | Descripción |
|--------|-------------|
| `AWS_ROLE_ARN` | ARN del IAM Role que GitHub Actions asume via OIDC |

## Configurar OIDC entre GitHub Actions y AWS

En lugar de usar access keys estáticas, el pipeline usa OIDC para asumir un IAM Role temporalmente.

### 1. Crear el Identity Provider en AWS

```bash
# En la consola de AWS IAM → Identity Providers → Add provider
# Provider type: OpenID Connect
# Provider URL: https://token.actions.githubusercontent.com
# Audience: sts.amazonaws.com
```

### 2. Crear el IAM Role

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        "StringLike": {
          "token.actions.githubusercontent.com:sub": "repo:TU_ORG/TU_REPO:*"
        }
      }
    }
  ]
}
```

### 3. Permisos mínimos para el Role

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:InitiateLayerUpload",
        "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload",
        "ecr:PutImage"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": ["eks:DescribeCluster"],
      "Resource": "arn:aws:eks:us-east-1:ACCOUNT_ID:cluster/my-cluster"
    }
  ]
}
```

## Correr localmente

```bash
npm install
npm test         # tests con coverage
npm run lint     # lint
npm start        # servidor en :3000

# Docker
docker build -t my-api .
docker run -p 3000:3000 my-api
```

## Decisiones de diseño

- **Dockerfile multi-stage**: imagen final sin devDependencies (~120MB vs ~400MB)
- **Usuario no-root**: el container corre como `appuser`, no como root
- **OIDC en lugar de access keys**: credenciales temporales, sin secretos estáticos en GitHub
- **`--atomic` en Helm**: rollback automático si el deploy falla
- **Trivy en CI**: bloquea PRs con vulnerabilidades CRITICAL/HIGH antes del merge
- **Commit SHA como image tag**: trazabilidad total entre deploy y código
# test
