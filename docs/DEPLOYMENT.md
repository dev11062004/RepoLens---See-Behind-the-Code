# Production & AWS Free-Tier Deployment Guide

RepoLens runs cleanly on a single Linux host (such as an AWS EC2 `t2.micro` / `t3.micro` instance) behind **Nginx**, paired with **Supabase Free Tier** for PostgreSQL + `pgvector`.

---

## 1. Production Environment Considerations

1. **IPv4 Database Pooler**:
   - Default EC2 VPCs use IPv4, whereas direct `db.<ref>.supabase.co:5432` endpoints are IPv6-only.
   - Set `DATABASE_URL` to Supabase's **Transaction Pooler** (`port 6543`, `?pgbouncer=true&connection_limit=5&pool_timeout=20`) and `DIRECT_URL` to the **Session Pooler** (`port 5432`).
2. **Python Virtual Environment (Ubuntu 24.04 / PEP 668)**:
   - Install `backend/requirements.txt` inside a virtualenv (`python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`) and set `GITINGEST_PYTHON_BIN=/path/to/.venv/bin/python`.
   - Ensure `git` is installed on the host (`gitingest` invokes `git` internally).
3. **Reverse Proxy Timeouts**:
   - Cold `POST /api/analyze`, `/api/analyze/refresh`, and `/api/analyze/preview` runs can take `30–45s`. Configure Nginx `proxy_read_timeout 90s;` (and ALB idle timeout >= `90s`).
4. **Swap on 1 GB RAM Instances**:
   - If building Next.js (`npm run build`) directly on a `1 GB` RAM instance (`t2.micro` / `t3.micro`), add a `2 GB` swap file first to avoid OOM kills.

---

## 2. Single-Host Deployment Steps (Ubuntu 24.04 LTS)

### Install System Dependencies
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git python3 python3-pip python3-venv nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### Clone & Build Backend (`:4000`)
```bash
git clone https://github.com/dev11062004/RepoLens---See-Behind-the-Code.git
cd RepoLens---See-Behind-the-Code/backend

npm ci
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

cp .env.example .env
# Edit .env with production secrets, IPv4 pooler URLs, FRONTEND_URL, and GITINGEST_PYTHON_BIN

npx prisma migrate deploy
npx prisma generate
npm run build
pm2 start dist/index.js --name repolens-api
```

### Build Frontend (`:3000`)
```bash
cd ../frontend
cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL=https://yourdomain.com (or http://<EC2_PUBLIC_IP>)

npm ci
npm run build
pm2 start npm --name repolens-web -- start
pm2 save
pm2 startup
```

### Nginx Reverse Proxy (`/etc/nginx/sites-available/repolens`)
```nginx
server {
    listen 80;
    server_name _;

    client_max_body_size 10M;

    location = /health {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 90s;
        proxy_send_timeout 90s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
