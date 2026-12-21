# QuizMark Admin

Cổng quản trị web (Single-Admin) cho hệ thống chấm phiếu trắc nghiệm **QuizMark**.

## 1. Cấu hình 1 lần trên AWS (region `ap-southeast-2`)

Đăng nhập AWS CLI trước:

```bash
aws login
```

### Bước 1: Tạo tài khoản Admin duy nhất trên SSM (`/quizmark/admin-credentials`)

```bash
cd /Users/quochuongnguyen/Documents/TTCS/quizmark-infra
node scripts/setup-admin-credentials.mjs \
  --username admin \
  --password "MatKhauManhCuaBan123!" \
  --name "Nguyễn Quốc Hưởng" \
  --apply
```

### Bước 2: Đẩy Firebase Service Account lên SSM (`/quizmark/firebase-admin-sa`)

Tải file JSON Service Account từ Firebase Console (`quizmark-fa1de` → *Project Settings → Service accounts → Generate new private key*), sau đó chạy:

```bash
aws ssm put-parameter \
  --region ap-southeast-2 \
  --name "/quizmark/firebase-admin-sa" \
  --type "SecureString" \
  --value "file:///duong/dan/toi/quizmark-fa1de-firebase-adminsdk.json" \
  --overwrite
```

### Bước 3: Deploy AWS Serverless (`quizmark-infra/`)

```bash
cd /Users/quochuongnguyen/Documents/TTCS/quizmark-infra
sam build && sam deploy
```

## 2. Chạy Web Admin trên máy local

```bash
cd /Users/quochuongnguyen/Documents/TTCS/quizmark-admin
cp .env.example .env.local
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173` và đăng nhập bằng `username` + `password` vừa tạo ở Bước 1.
