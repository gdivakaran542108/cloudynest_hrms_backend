const express = require('express');
const cors = require('cors');
const responseHandler = require('./middlewares/responseHandler');
const cookieParser = require("cookie-parser");

const app = express();


app.use(cookieParser());

app.use(cors({
  origin: [
    "http://10.160.238.227:5173",
    "http://192.168.0.11:5173",
    "http://192.168.0.3:5173",
    "http://localhost:5173",
    "http://10.237.8.227:5173"
  ],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(responseHandler);

// routes
app.use('/api', require('./routes'));

// base route
app.get('/', (req, res) => {
  res.send('Welcome to Cloudynest HRMS Backend');
});

module.exports = app;
