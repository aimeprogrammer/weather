# Quick Start Guide - Weather App

## 🚀 Getting Started

### Prerequisites
- Node.js and npm installed
- MySQL database running
- Database `weatherapi` created

### Setup Instructions

#### 1. Backend Setup
```bash
cd AngularAuthApi
npm install
npm start
```
The backend will run on `http://localhost:5260`

#### 2. Frontend Setup
```bash
cd WeatherApp
npm install
ng serve
```
The frontend will run on `http://localhost:4200`

### Database Setup
Ensure MySQL is running with:
- Host: localhost
- User: root
- Database: weatherapi

The server automatically creates all necessary tables on startup.

---

## 📱 Accessing Features

### 1. **Register/Login**
- Visit `http://localhost:4200/login`
- Create new account or login

### 2. **Favorites** 
- Route: `http://localhost:4200/favorites`
- Add/remove favorite cities
- View current weather

### 3. **Search History**
- Route: `http://localhost:4200/history`
- View all searches
- Sort by recent or frequent

### 4. **Weather Alerts**
- Route: `http://localhost:4200/alerts`
- Create temperature/humidity/wind alerts
- Set thresholds and conditions

### 5. **User Profile**
- Route: `http://localhost:4200/profile`
- Edit profile information
- Toggle dark/light mode

### 6. **Weather Forecast**
- Route: `http://localhost:4200/weather-forecast`
- Search 7-day forecast
- View hourly breakdown

### 7. **Admin Dashboard**
- Route: `http://localhost:4200/admin`
- View statistics (admin only)
- Manage users

---

## 🌙 Dark Mode

1. Navigate to `/profile`
2. Click "🌙 Dark Mode" button
3. Theme applies globally
4. Preference saved in database

---

## 📊 Admin Access

**Note:** Only users with `Admin` role can access admin dashboard.

To make a user admin:
1. Connect to MySQL
2. Run: `UPDATE users SET role = 'Admin' WHERE username = 'your_username'`
3. Refresh page

---

## 🔧 API Endpoints Reference

### Profile Management
```
GET    /api/Profile/user/:userId
PUT    /api/Profile/update/:userId
```

### Favorites
```
GET    /api/Favorites/:userId
POST   /api/Favorites/add
DELETE /api/Favorites/remove/:favoriteId
```

### History
```
GET    /api/History/:userId
POST   /api/History/add
DELETE /api/History/remove/:historyId
```

### Alerts
```
GET    /api/Alerts/:userId
POST   /api/Alerts/create
PUT    /api/Alerts/update/:alertId
DELETE /api/Alerts/remove/:alertId
```

### Admin
```
GET    /api/Admin/stats
GET    /api/Admin/users-detailed
```

---

## 🛠️ Troubleshooting

### "Cannot connect to database"
- Check MySQL is running
- Verify credentials in server.js
- Ensure database exists: `CREATE DATABASE weatherapi`

### "API not responding"
- Check backend is running on port 5260
- Check CORS settings in server.js
- Verify frontend is on http://localhost:4200

### "Components not loading"
- Clear browser cache (Ctrl+Shift+Delete)
- Verify FormsModule is in app.module.ts
- Check browser console for errors

### "Tables not created"
- Check MySQL connection
- Verify user has CREATE TABLE privileges
- Check server.js console for initialization messages

---

## 📚 File Structure

```
FullStack-WeatherApp-main/
├── AngularAuthApi/
│   ├── server.js           (Backend with new endpoints)
│   ├── package.json
│   └── TODO.md
│
├── WeatherApp/
│   ├── src/app/
│   │   ├── components/
│   │   │   ├── favorites/
│   │   │   ├── city-history/
│   │   │   ├── weather-alerts/
│   │   │   ├── user-profile/
│   │   │   ├── weather-forecast/
│   │   │   └── admin-dashboard/
│   │   ├── services/
│   │   │   ├── favorites.service.ts
│   │   │   ├── history.service.ts
│   │   │   ├── alerts.service.ts
│   │   │   ├── profile.service.ts
│   │   │   └── admin.service.ts
│   │   ├── app-routing.module.ts
│   │   └── app.module.ts
│   ├── src/styles.scss      (Dark mode styles)
│   └── package.json
│
└── IMPLEMENTATION_GUIDE.md  (Detailed documentation)
```

---

## ✅ Feature Checklist

- [x] Weather Forecast
- [x] User Profile Management
- [x] Search History
- [x] Weather Alerts
- [x] Favorites
- [x] Dark Mode
- [x] Admin Dashboard
- [x] Modern UI with Animations
- [ ] Weather Maps (Future)
- [ ] Temperature Charts (Future)

---

## 🤝 Support

For detailed information, see `IMPLEMENTATION_GUIDE.md`

---

Last Updated: May 1, 2026
