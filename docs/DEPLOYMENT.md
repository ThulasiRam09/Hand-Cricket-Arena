# HandCricket Arena — Deployment Guide

This guide walks you through deploying **HandCricket Arena** to production using **Render** for the Spring Boot backend + PostgreSQL database, and **Vercel** for the React frontend.

---

## 1. Push to GitHub

1. Inside `handcricket-arena/`, initialize git:
   ```bash
   git init
   git add .
   git commit -m "feat: complete HandCricket Arena full-stack platform"
   ```

2. Create a new repository on [GitHub](https://github.com/new) named `handcricket-arena`.

3. Push your repository:
   ```bash
   git remote add origin https://github.com/<your-username>/handcricket-arena.git
   git branch -M main
   git push -u origin main
   ```

---

## 2. Deploy PostgreSQL Database on Render

1. Log in to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** -> **PostgreSQL**.
3. Configure your database:
   - **Name**: `handcricket-db`
   - **Database**: `handcricket_db`
   - **User**: `handcricket_user`
   - **Region**: Choose the region closest to you (e.g., Singapore, Oregon, Frankfurt).
4. Click **Create Database**.
5. Once created, copy the **Internal Database URL** (for Render services) or **External Database URL**.
   - Note: For JDBC connection in Spring Boot, prefix with `jdbc:` if not present:
     `jdbc:postgresql://<host>:5432/handcricket_db?sslmode=require`

---

## 3. Deploy Spring Boot Backend on Render

1. On the Render Dashboard, click **New +** -> **Web Service**.
2. Connect your GitHub repository: `handcricket-arena`.
3. Configure the service:
   - **Root Directory**: `backend`
   - **Environment**: `Docker` (uses the included multi-stage `Dockerfile`) OR `Java` with build command:
     ```bash
     mvn clean package -DskipTests
     ```
     and start command:
     ```bash
     java -jar target/handcricket-arena-1.0.0.jar
     ```
4. Set the **Environment Variables**:
   | Variable | Value |
   |---|---|
   | `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<render-db-host>:5432/handcricket_db?sslmode=require` |
   | `SPRING_DATASOURCE_USERNAME` | `handcricket_user` |
   | `SPRING_DATASOURCE_PASSWORD` | `<your-render-db-password>` |
   | `SPRING_DATASOURCE_DRIVER` | `org.postgresql.Driver` |
   | `SPRING_JPA_DATABASE_PLATFORM` | `org.hibernate.dialect.PostgreSQLDialect` |
   | `JWT_SECRET` | `404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970` |
   | `CORS_ALLOWED_ORIGINS` | `http://localhost:4000,http://localhost:5173,https://*.vercel.app,https://<your-app>.vercel.app` |
5. Click **Deploy Web Service**.
6. Render will generate a URL: `https://handcricket-arena-backend.onrender.com`.

> [!NOTE]
> On Render's Free tier, services spin down after 15 minutes of inactivity. When a request arrives, it may take 30–50 seconds to wake up. Persistent WebSocket connections remain active while players are in a match.

---

## 4. Deploy Frontend on Vercel

1. Log in to [Vercel](https://vercel.com).
2. Click **Add New** -> **Project**.
3. Import your GitHub repository `handcricket-arena`.
4. Configure the project:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click edit and select `frontend`.
5. Under **Environment Variables**, add:
   - `VITE_API_URL`: `https://handcricket-arena-backend.onrender.com/api`
   - `VITE_WS_URL`: `https://handcricket-arena-backend.onrender.com/ws`
6. Click **Deploy**.
7. Your frontend will be live at `https://handcricket-arena.vercel.app`!

---

## 5. Local Docker Compose Deployment

If you want to run the full stack locally with one command:
```bash
docker-compose up --build
```
- Frontend: `http://localhost:80`
- Backend: `http://localhost:8080`
- PostgreSQL: `localhost:5432`
