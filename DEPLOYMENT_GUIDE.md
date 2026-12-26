# Deploy the backend and frontend

## Backend (Java Spring Boot)

### 1. Build the JAR
```bash
cd backend
mvn -q -DskipTests package
```

### 2. Build and push the Docker image
```bash
docker build -t baraka-backend:latest .
docker tag baraka-backend:latest <your-registry>/baraka-backend:latest
docker push <your-registry>/baraka-backend:latest
```

### 3. Run on a server with these env vars
```
DB_URL=jdbc:postgresql://<db-host>:5432/baraka
DB_USER=baraka
DB_PASSWORD=<password>
SERVER_PORT=8080
JWT_SECRET=<at-least-32-chars>
CORS_ORIGINS=https://baraka-rwanda-02crno-preview.freebuff.site
PUBLIC_URL=https://<your-backend-domain>
UPLOAD_DIR=/data/uploads
SPRING_PROFILES_ACTIVE=prod
```

### 4. Create the database
Run the Flyway migrations. The app runs them on startup if `spring.flyway.enabled=true`.

## Frontend (Sites)

### 1. Set the backend URL
Create `frontend/.env.production`:
```
VITE_API_BASE_URL=https://<your-backend-domain>/api/v1
```

### 2. Build
```bash
cd frontend
npm run build
```

### 3. Deploy
```bash
# from project root
npx sites deploy --manifest deploy.json --env preview
```

## Notes
- The backend must allow CORS from the frontend domain.
- Cookies use `COOKIE_SECURE=true` in production. Set it in the backend env.
- Uploads are stored on disk. Use a persistent volume or object storage.